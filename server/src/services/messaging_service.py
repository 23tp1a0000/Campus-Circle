"""
Buyer <-> seller messaging.

A conversation belongs to exactly one listing and two students (the buyer who
started it and the listing's seller). Only participants can read or write it; a
conversation the caller is not part of is reported as 404.

Per-participant state (never shared with the other student):
  * hidden_at / cleared_at - "delete chat": the thread leaves my list and my
    history before cleared_at is never shown again. It comes back (with only new
    messages) when anyone writes, or when I open the listing's chat again.
  * is_muted               - no new_message notifications, no header badge count.
  * MessageUserDeletion    - "delete for me" on single messages.
A sender can also "unsend": the row stays as a tombstone and the text is erased.
"""

import uuid
from datetime import datetime, timezone
from typing import Optional

from fastapi import UploadFile
from sqlalchemy import and_, delete, exists, func, or_, select, update
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session, selectinload

from src.core.exceptions import ConflictError, ForbiddenError, NotFoundError, ValidationAppError
from src.core.logging import get_logger
from src.models.college import College
from src.models.conversation import Conversation
from src.models.conversation_participant import ConversationParticipant
from src.models.listing import Listing, ListingStatus
from src.models.message import Message, MessageType
from src.models.message_user_deletion import MessageUserDeletion
from src.models.notification import Notification
from src.models.user import User
from src.models.user_block import UserBlock
from src.schemas.messaging import (
    BlockedUserOut,
    ConversationInfoOut,
    ConversationListingBrief,
    ConversationOut,
    LastMessageOut,
    MessageOut,
    PersonBrief,
    SharedMediaItem,
)
from src.services import listing_service
from src.services.message_attachment_validation import validate_chat_image, validate_voice_note
from src.services.notification_service import notify
from src.services.storage.base import StorageService

LIST_LIMIT = 100
MESSAGE_PAGE = 200
logger = get_logger("messaging")


def _now() -> datetime:
    return datetime.now(timezone.utc)


def _snippet(text: str) -> str:
    return text if len(text) <= 80 else text[:77] + "…"


def _message_preview(message: Message) -> str:
    if message.message_type == MessageType.IMAGE:
        return "📷 Photo"
    if message.message_type == MessageType.AUDIO:
        return "🎤 Voice note"
    return _snippet(message.message_text)


def _person(user: User) -> PersonBrief:
    return PersonBrief(
        id=user.id,
        full_name=user.full_name,
        profile_image_url=user.profile_image_url,
        is_verified=user.is_verified,
    )


def _blocked(db: Session, a: uuid.UUID, b: uuid.UUID) -> bool:
    return (
        db.execute(
            select(UserBlock.id).where(
                ((UserBlock.blocker_id == a) & (UserBlock.blocked_id == b))
                | ((UserBlock.blocker_id == b) & (UserBlock.blocked_id == a))
            )
        ).first()
        is not None
    )


def _participant_row(
    db: Session, conversation_id: uuid.UUID, user_id: uuid.UUID
) -> Optional[ConversationParticipant]:
    return db.execute(
        select(ConversationParticipant).where(
            ConversationParticipant.conversation_id == conversation_id,
            ConversationParticipant.user_id == user_id,
        )
    ).scalar_one_or_none()


def _visible_to(user_id: uuid.UUID):
    """WHERE-clause: messages `user_id` may see. Needs ConversationParticipant joined
    on (conversation_id, user_id == user_id) — see _mine_join()."""
    return and_(
        or_(
            ConversationParticipant.cleared_at.is_(None),
            Message.created_at > ConversationParticipant.cleared_at,
        ),
        ~exists().where(
            MessageUserDeletion.message_id == Message.id, MessageUserDeletion.user_id == user_id
        ),
    )


def _mine_join(user_id: uuid.UUID):
    return and_(
        ConversationParticipant.conversation_id == Message.conversation_id,
        ConversationParticipant.user_id == user_id,
    )


def get_conversation_for(
    db: Session, user: User, conversation_id: uuid.UUID, *, allow_hidden: bool = False
) -> Conversation:
    conversation = db.execute(
        select(Conversation)
        .where(Conversation.id == conversation_id)
        .options(selectinload(Conversation.participants))
    ).scalar_one_or_none()
    if conversation is None:
        raise NotFoundError("Conversation not found")
    mine = next((p for p in conversation.participants if p.user_id == user.id), None)
    if mine is None or (mine.hidden_at is not None and not allow_hidden):
        raise NotFoundError("Conversation not found")
    return conversation


def _message_out(message: Message, user_id: uuid.UUID) -> MessageOut:
    deleted = message.deleted_for_everyone_at is not None
    return MessageOut(
        id=message.id,
        conversation_id=message.conversation_id,
        sender_id=message.sender_id,
        text=None if deleted or message.attachment_key else message.message_text,
        message_type=message.message_type.value,
        is_mine=message.sender_id == user_id,
        media_url=(
            f"/conversations/{message.conversation_id}/messages/{message.id}/media"
            if not deleted and message.attachment_key
            else None
        ),
        created_at=message.created_at,
        updated_at=message.updated_at,
        is_deleted=deleted,
        is_seen=bool(message.is_read),
    )


def unread_total(db: Session, user_id: uuid.UUID, *, include_muted: bool = False) -> int:
    """Unread messages for the header badge / dashboard. Unsent, cleared and
    deleted-for-me messages never count; muted chats only count in the chat list."""
    stmt = (
        select(func.count(Message.id))
        .join(ConversationParticipant, _mine_join(user_id))
        .where(
            Message.sender_id != user_id,
            Message.is_read.is_(False),
            Message.deleted_for_everyone_at.is_(None),
            ConversationParticipant.hidden_at.is_(None),
            _visible_to(user_id),
        )
    )
    if not include_muted:
        stmt = stmt.where(ConversationParticipant.is_muted.is_(False))
    return db.execute(stmt).scalar_one()


def _serialize(db: Session, user: User, conversations: list[Conversation]) -> list[ConversationOut]:
    if not conversations:
        return []
    ids = [c.id for c in conversations]

    last_by_conversation = {
        m.conversation_id: m
        for m in db.execute(
            select(Message)
            .join(ConversationParticipant, _mine_join(user.id))
            .where(Message.conversation_id.in_(ids), _visible_to(user.id))
            .distinct(Message.conversation_id)
            .order_by(Message.conversation_id, Message.created_at.desc())
        )
        .scalars()
        .all()
    }
    unread_by_conversation: dict[uuid.UUID, int] = dict(
        db.execute(
            select(Message.conversation_id, func.count(Message.id))
            .join(ConversationParticipant, _mine_join(user.id))
            .where(
                Message.conversation_id.in_(ids),
                Message.sender_id != user.id,
                Message.is_read.is_(False),
                Message.deleted_for_everyone_at.is_(None),
                _visible_to(user.id),
            )
            .group_by(Message.conversation_id)
        )
        .tuples()
        .all()
    )
    other_ids = {p.user_id for c in conversations for p in c.participants if p.user_id != user.id}
    others = {
        u.id: u for u in db.execute(select(User).where(User.id.in_(other_ids))).scalars().all()
    }
    blocks = db.execute(
        select(UserBlock.blocker_id, UserBlock.blocked_id).where(
            or_(
                and_(UserBlock.blocker_id == user.id, UserBlock.blocked_id.in_(other_ids)),
                and_(UserBlock.blocked_id == user.id, UserBlock.blocker_id.in_(other_ids)),
            )
        )
    ).all()
    blocked_by_me = {blocked for blocker, blocked in blocks if blocker == user.id}
    blocked_me = {blocker for blocker, blocked in blocks if blocked == user.id}

    out: list[ConversationOut] = []
    for conversation in conversations:
        other_id = next(
            (p.user_id for p in conversation.participants if p.user_id != user.id), None
        )
        other = others.get(other_id) if other_id is not None else None
        mine = next((p for p in conversation.participants if p.user_id == user.id), None)
        if other is None or mine is None:
            continue
        last = last_by_conversation.get(conversation.id)
        listing = conversation.listing
        brief = None
        if listing is not None:
            primary = next(
                (m for m in listing.media if m.is_primary),
                listing.media[0] if listing.media else None,
            )
            brief = ConversationListingBrief(
                id=listing.id,
                title=listing.title,
                price=float(listing.price),
                status=listing.status.value,
                primary_image_url=primary.media_url if primary else None,
            )
        deleted = last is not None and last.deleted_for_everyone_at is not None
        out.append(
            ConversationOut(
                id=conversation.id,
                listing=brief,
                other_user=_person(other),
                last_message=(
                    LastMessageOut(
                        text=None if deleted else _message_preview(last),
                        sender_id=last.sender_id,
                        created_at=last.created_at,
                        is_deleted=deleted,
                    )
                    if last
                    else None
                ),
                unread_count=unread_by_conversation.get(conversation.id, 0),
                updated_at=last.created_at if last else conversation.created_at,
                is_muted=bool(mine.is_muted),
                is_blocked_by_me=other_id in blocked_by_me,
                blocked_me=other_id in blocked_me,
            )
        )
    out.sort(key=lambda item: item.updated_at, reverse=True)
    return out


def _load_options():
    return (
        selectinload(Conversation.participants),
        selectinload(Conversation.listing).selectinload(Listing.media),
    )


def list_conversations(db: Session, user: User) -> list[ConversationOut]:
    mine = select(ConversationParticipant.conversation_id).where(
        ConversationParticipant.user_id == user.id, ConversationParticipant.hidden_at.is_(None)
    )
    conversations = (
        db.execute(
            select(Conversation)
            .where(Conversation.id.in_(mine))
            .options(*_load_options())
            .limit(LIST_LIMIT)
        )
        .scalars()
        .all()
    )
    return _serialize(db, user, list(conversations))


def one_conversation(db: Session, user: User, conversation_id: uuid.UUID) -> ConversationOut:
    get_conversation_for(db, user, conversation_id)
    conversation = db.execute(
        select(Conversation).where(Conversation.id == conversation_id).options(*_load_options())
    ).scalar_one()
    return _serialize(db, user, [conversation])[0]


def start_conversation(
    db: Session,
    buyer: User,
    listing_id: Optional[uuid.UUID] = None,
    user_id: Optional[uuid.UUID] = None,
) -> uuid.UUID:
    """Conversation id for (buyer, listing) or (buyer, user_id), created on first contact.
    A chat deleted earlier is brought back instead of duplicated."""
    if listing_id is not None:
        listing = listing_service.get_visible_listing(db, buyer, listing_id)
        if listing.seller_id == buyer.id:
            raise ValidationAppError(
                "This is your own listing — there is nobody to message.", code="own_listing"
            )

        mine = select(ConversationParticipant.conversation_id).where(
            ConversationParticipant.user_id == buyer.id
        )
        existing = (
            db.execute(
                select(Conversation.id).where(
                    Conversation.listing_id == listing.id, Conversation.id.in_(mine)
                )
            )
            .scalars()
            .first()
        )
        if existing is not None:
            participant = _participant_row(db, existing, buyer.id)
            if participant is not None and participant.hidden_at is not None:
                participant.hidden_at = None
                db.commit()
            return existing

        if listing.status not in (ListingStatus.ACTIVE, ListingStatus.RESERVED):
            raise ConflictError("This item is no longer available.", code="listing_unavailable")
        if _blocked(db, buyer.id, listing.seller_id):
            raise ForbiddenError("You can't message this student.", code="blocked")

        now = _now()
        conversation = Conversation(listing_id=listing.id)
        db.add(conversation)
        db.flush()
        db.add_all(
            [
                ConversationParticipant(
                    conversation_id=conversation.id,
                    user_id=buyer.id,
                    joined_at=now,
                    last_read_at=now,
                ),
                ConversationParticipant(
                    conversation_id=conversation.id, user_id=listing.seller_id, joined_at=now
                ),
            ]
        )
        db.commit()
        return conversation.id

    if user_id is not None:
        if user_id == buyer.id:
            raise ValidationAppError("You cannot message yourself.", code="self_message")
        other = db.execute(
            select(User).where(User.id == user_id, User.is_active.is_(True))
        ).scalar_one_or_none()
        if other is None:
            raise NotFoundError("Student not found")
        # Match public-profile visibility: a user with a college can only start
        # direct chats with students at that college. Keep the response as 404
        # so this endpoint does not disclose whether another-campus account IDs
        # exist.
        if buyer.college_id is not None and other.college_id != buyer.college_id:
            raise NotFoundError("Student not found")
        if _blocked(db, buyer.id, other.id):
            raise ForbiddenError("You can't message this student.", code="blocked")

        # Find existing conversation between buyer and other student
        subq = (
            select(ConversationParticipant.conversation_id)
            .where(ConversationParticipant.user_id.in_([buyer.id, other.id]))
            .group_by(ConversationParticipant.conversation_id)
            .having(func.count(ConversationParticipant.user_id) == 2)
        )
        existing = db.execute(subq).scalars().first()
        if existing is not None:
            participant = _participant_row(db, existing, buyer.id)
            if participant is not None and participant.hidden_at is not None:
                participant.hidden_at = None
                db.commit()
            return existing

        now = _now()
        conversation = Conversation(listing_id=None)
        db.add(conversation)
        db.flush()
        db.add_all(
            [
                ConversationParticipant(
                    conversation_id=conversation.id,
                    user_id=buyer.id,
                    joined_at=now,
                    last_read_at=now,
                ),
                ConversationParticipant(
                    conversation_id=conversation.id, user_id=other.id, joined_at=now
                ),
            ]
        )
        db.commit()
        return conversation.id

    raise ValidationAppError("A listing or recipient student is required.")


def list_messages(
    db: Session, user: User, conversation_id: uuid.UUID, *, after: Optional[datetime] = None
) -> list[MessageOut]:
    """`after` returns everything that CHANGED since then: new messages (created_at)
    and edited ones (updated_at: unsent, or read by the other person), so a polling
    client sees an unsend as it happens. Clients merge the result by id."""
    get_conversation_for(db, user, conversation_id)
    stmt = (
        select(Message)
        .join(ConversationParticipant, _mine_join(user.id))
        .where(Message.conversation_id == conversation_id, _visible_to(user.id))
    )
    if after is not None:
        rows = (
            db.execute(
                stmt.where(or_(Message.created_at > after, Message.updated_at > after)).order_by(
                    Message.created_at.asc()
                )
            )
            .scalars()
            .all()
        )
    else:  # newest page, returned oldest -> newest
        newest = (
            db.execute(stmt.order_by(Message.created_at.desc()).limit(MESSAGE_PAGE)).scalars().all()
        )
        rows = list(reversed(newest))
    return [_message_out(m, user.id) for m in rows]


def mark_read(db: Session, user: User, conversation_id: uuid.UUID) -> int:
    get_conversation_for(db, user, conversation_id)
    now = _now()
    result = db.execute(
        update(Message)
        .where(
            Message.conversation_id == conversation_id,
            Message.sender_id != user.id,
            Message.is_read.is_(False),
        )
        # bump updated_at so the sender's polling picks up "Seen"
        .values(is_read=True, updated_at=now)
        .execution_options(synchronize_session=False)
    )
    participant = _participant_row(db, conversation_id, user.id)
    if participant is not None:
        participant.last_read_at = now
    db.commit()
    return result.rowcount or 0


def send_message(db: Session, sender: User, conversation_id: uuid.UUID, text: str) -> MessageOut:
    conversation = get_conversation_for(db, sender, conversation_id)
    recipient_part = next(p for p in conversation.participants if p.user_id != sender.id)
    recipient_id = recipient_part.user_id
    if _blocked(db, sender.id, recipient_id):
        raise ForbiddenError("You can't message this student.", code="blocked")

    now = _now()
    message = Message(
        conversation_id=conversation.id,
        sender_id=sender.id,
        message_text=text,
        message_type=MessageType.TEXT,
        created_at=now,
        updated_at=now,
    )
    db.add(message)
    db.flush()
    # A new message brings back a chat the recipient had deleted (history stays cleared).
    for participant in conversation.participants:
        if participant.hidden_at is not None:
            participant.hidden_at = None
    if not recipient_part.is_muted:
        notify(
            db,
            recipient_id=recipient_id,
            notification_type="new_message",
            message=f"{sender.full_name}: {_snippet(text)}",
            actor_id=sender.id,
            listing_id=conversation.listing_id,
            conversation_id=conversation.id,
            collapse_unread=True,
        )
    conversation.updated_at = now
    db.commit()
    db.refresh(message)
    return _message_out(message, sender.id)


def send_attachment(
    db: Session,
    sender: User,
    conversation_id: uuid.UUID,
    upload: UploadFile,
    kind: str,
    storage: StorageService,
) -> MessageOut:
    conversation = get_conversation_for(db, sender, conversation_id)
    recipient_part = next(p for p in conversation.participants if p.user_id != sender.id)
    if _blocked(db, sender.id, recipient_part.user_id):
        raise ForbiddenError("You can't message this student.", code="blocked")

    attachment = validate_chat_image(upload) if kind == "image" else validate_voice_note(upload)
    now = _now()
    message_id = uuid.uuid4()
    key = f"messages/{conversation.id}/{message_id.hex}.{attachment.extension}"
    storage.upload(attachment.content, key, attachment.content_type)
    message = Message(
        id=message_id,
        conversation_id=conversation.id,
        sender_id=sender.id,
        message_text="",
        message_type=MessageType.IMAGE if kind == "image" else MessageType.AUDIO,
        attachment_key=key,
        attachment_content_type=attachment.content_type,
        created_at=now,
        updated_at=now,
    )
    try:
        db.add(message)
        db.flush()
        for participant in conversation.participants:
            if participant.hidden_at is not None:
                participant.hidden_at = None
        if not recipient_part.is_muted:
            notify(
                db,
                recipient_id=recipient_part.user_id,
                notification_type="new_message",
                message=f"{sender.full_name}: {_message_preview(message)}",
                actor_id=sender.id,
                listing_id=conversation.listing_id,
                conversation_id=conversation.id,
                collapse_unread=True,
            )
        conversation.updated_at = now
        db.commit()
        db.refresh(message)
    except Exception:
        db.rollback()
        try:
            storage.delete(key)
        except Exception:
            logger.warning("Could not clean up failed chat attachment %s", key)
        raise
    return _message_out(message, sender.id)


def message_attachment(
    db: Session, user: User, conversation_id: uuid.UUID, message_id: uuid.UUID
) -> tuple[str, str]:
    get_conversation_for(db, user, conversation_id)
    message = db.execute(
        select(Message)
        .join(ConversationParticipant, _mine_join(user.id))
        .where(
            Message.id == message_id,
            Message.conversation_id == conversation_id,
            _visible_to(user.id),
            Message.deleted_for_everyone_at.is_(None),
        )
    ).scalar_one_or_none()
    if message is None or not message.attachment_key or not message.attachment_content_type:
        raise NotFoundError("Attachment not found")
    return message.attachment_key, message.attachment_content_type


# ------------------------------------------------------------ message actions
def _redact_message_notifications(
    db: Session, conversation: Conversation, sender: User, recipient_id: uuid.UUID, old_preview: str
) -> None:
    """The collapsed `new_message` notification quotes the latest message; once that
    message is unsent its text must not remain readable through /notifications."""
    old = f"{sender.full_name}: {old_preview}"
    notes = (
        db.execute(
            select(Notification).where(
                Notification.recipient_id == recipient_id,
                Notification.type == "new_message",
                Notification.conversation_id == conversation.id,
                Notification.message == old,
            )
        )
        .scalars()
        .all()
    )
    for note in notes:
        if note.is_read:
            note.message = f"{sender.full_name} unsent a message"
            continue
        remaining = (
            db.execute(
                select(Message)
                .join(ConversationParticipant, _mine_join(recipient_id))
                .where(
                    Message.conversation_id == conversation.id,
                    Message.sender_id == sender.id,
                    Message.is_read.is_(False),
                    Message.deleted_for_everyone_at.is_(None),
                    _visible_to(recipient_id),
                )
                .order_by(Message.created_at.desc())
                .limit(1)
            )
            .scalars()
            .first()
        )
        if remaining is None:
            db.delete(note)
        else:
            note.message = f"{sender.full_name}: {_message_preview(remaining)}"


def delete_message(
    db: Session,
    user: User,
    conversation_id: uuid.UUID,
    message_id: uuid.UUID,
    scope: str,
    storage: StorageService,
) -> Optional[MessageOut]:
    """scope='me'       - hide from my own view (any participant); returns None.
    scope='everyone' - unsend (sender only); returns the tombstone."""
    conversation = get_conversation_for(db, user, conversation_id)
    message = db.execute(
        select(Message)
        .join(ConversationParticipant, _mine_join(user.id))
        .where(
            Message.id == message_id,
            Message.conversation_id == conversation_id,
            _visible_to(user.id),
        )
    ).scalar_one_or_none()
    if message is None:
        raise NotFoundError("Message not found")

    if scope == "everyone":
        if message.sender_id != user.id:
            raise ForbiddenError("You can only unsend your own messages.", code="not_sender")
        if message.deleted_for_everyone_at is None:
            old_preview = _message_preview(message)
            attachment_key = message.attachment_key
            message.attachment_key = None
            message.attachment_content_type = None
            now = _now()
            message.message_text = ""  # the text is erased, not just hidden
            message.deleted_for_everyone_at = now
            message.deleted_by_id = user.id
            message.updated_at = now
            db.flush()  # the redaction queries must see the tombstone
            recipient_id = next(
                p.user_id for p in conversation.participants if p.user_id != user.id
            )
            _redact_message_notifications(db, conversation, user, recipient_id, old_preview)
            db.commit()
            db.refresh(message)
            if attachment_key:
                try:
                    storage.delete(attachment_key)
                except Exception:
                    logger.warning("Could not remove unsent chat attachment %s", attachment_key)
        return _message_out(message, user.id)

    # Portable "insert if not already deleted-for-me" (replaces a Postgres
    # INSERT ... ON CONFLICT DO NOTHING so the service also runs on SQLite).
    existing = db.execute(
        select(MessageUserDeletion).where(
            MessageUserDeletion.message_id == message.id,
            MessageUserDeletion.user_id == user.id,
        )
    ).scalar_one_or_none()
    if existing is None:
        db.add(
            MessageUserDeletion(
                id=uuid.uuid4(),
                message_id=message.id,
                user_id=user.id,
                created_at=_now(),
            )
        )
        db.commit()
    return None


# --------------------------------------------------------- conversation actions
def _require_participant(
    db: Session, conversation_id: uuid.UUID, user_id: uuid.UUID
) -> ConversationParticipant:
    """The caller's participant row, or 404. Callers must have already proven
    membership via get_conversation_for()."""
    participant = _participant_row(db, conversation_id, user_id)
    if participant is None:
        raise NotFoundError("Conversation not found")
    return participant


def delete_conversation(db: Session, user: User, conversation_id: uuid.UUID) -> None:
    """Delete chat for me only. Idempotent."""
    get_conversation_for(db, user, conversation_id, allow_hidden=True)
    participant = _require_participant(db, conversation_id, user.id)
    now = _now()
    participant.hidden_at = now
    participant.cleared_at = now
    db.execute(
        update(Notification)
        .where(
            Notification.recipient_id == user.id,
            Notification.type == "new_message",
            Notification.conversation_id == conversation_id,
            Notification.is_read.is_(False),
        )
        .values(is_read=True)
    )
    db.commit()


def set_muted(db: Session, user: User, conversation_id: uuid.UUID, muted: bool) -> ConversationOut:
    get_conversation_for(db, user, conversation_id)
    participant = _require_participant(db, conversation_id, user.id)
    participant.is_muted = muted
    db.commit()
    return one_conversation(db, user, conversation_id)


# ---------------------------------------------------------------------- blocks
def block_user(db: Session, user: User, target_id: uuid.UUID) -> None:
    if target_id == user.id:
        raise ValidationAppError("You can't block yourself.", code="self_block")
    if db.get(User, target_id) is None:
        raise NotFoundError("Student not found")
    exists_already = db.execute(
        select(UserBlock.id).where(
            UserBlock.blocker_id == user.id, UserBlock.blocked_id == target_id
        )
    ).first()
    if exists_already is not None:
        return
    db.add(UserBlock(blocker_id=user.id, blocked_id=target_id))
    try:
        db.commit()
    except IntegrityError:  # a concurrent identical request won the race — still idempotent
        db.rollback()


def unblock_user(db: Session, user: User, target_id: uuid.UUID) -> None:
    db.execute(
        delete(UserBlock).where(UserBlock.blocker_id == user.id, UserBlock.blocked_id == target_id)
    )
    db.commit()


def list_blocks(db: Session, user: User) -> list[BlockedUserOut]:
    rows = db.execute(
        select(User, UserBlock.created_at)
        .join(UserBlock, UserBlock.blocked_id == User.id)
        .where(UserBlock.blocker_id == user.id)
        .order_by(UserBlock.created_at.desc())
    ).all()
    return [
        BlockedUserOut(
            id=u.id,
            full_name=u.full_name,
            username=u.username,
            profile_image_url=u.profile_image_url,
            is_verified=u.is_verified,
            blocked_at=blocked_at,
        )
        for u, blocked_at in rows
    ]


def conversation_info(
    db: Session, user: User, conversation_id: uuid.UUID, media_limit: int = 12
) -> ConversationInfoOut:
    """Sidebar payload for one chat: the other student, chat stats, shared media.

    Only participants can ask; anything else is a 404, same as the thread itself.
    Messages the caller deleted for themselves are excluded, so the panel never
    reveals something that has been removed from their view.
    """
    conversation = get_conversation_for(db, user, conversation_id)
    other_id = next((p.user_id for p in conversation.participants if p.user_id != user.id), None)
    other = db.get(User, other_id) if other_id is not None else None
    if other is None:
        raise NotFoundError("Conversation not found")

    hidden = (
        select(MessageUserDeletion.message_id)
        .where(MessageUserDeletion.user_id == user.id)
        .scalar_subquery()
    )
    base = [
        Message.conversation_id == conversation_id,
        Message.id.notin_(hidden),
        Message.deleted_for_everyone_at.is_(None),
    ]

    totals = db.execute(
        select(
            func.count(Message.id),
            func.min(Message.created_at),
            func.max(Message.created_at),
            func.count(Message.id).filter(Message.sender_id == user.id),
        ).where(*base)
    ).one()

    media_filter = [
        *base,
        Message.attachment_key.isnot(None),
        Message.message_type != MessageType.TEXT,
    ]
    media_rows = (
        db.execute(
            select(Message)
            .where(*media_filter)
            .order_by(Message.created_at.desc())
            .limit(media_limit)
        )
        .scalars()
        .all()
    )
    media_total = db.execute(select(func.count(Message.id)).where(*media_filter)).scalar_one()

    sold = db.execute(
        select(func.count(Listing.id)).where(
            Listing.seller_id == other.id, Listing.status == ListingStatus.SOLD
        )
    ).scalar_one()
    active = db.execute(
        select(func.count(Listing.id)).where(
            Listing.seller_id == other.id, Listing.status == ListingStatus.ACTIVE
        )
    ).scalar_one()

    college_name = None
    if other.college_id:
        college_name = db.execute(
            select(College.name).where(College.id == other.college_id)
        ).scalar_one_or_none()

    total, first_at, last_at, mine = totals
    return ConversationInfoOut(
        id=conversation.id,
        other_user=_person(other),
        college_name=college_name,
        member_since=other.created_at,
        active_listings=active,
        listings_sold=sold,
        message_count=total,
        first_message_at=first_at,
        last_message_at=last_at,
        my_messages=mine,
        their_messages=total - mine,
        shared_media=[
            SharedMediaItem(
                id=row.id,
                message_type=(
                    row.message_type.value
                    if hasattr(row.message_type, "value")
                    else str(row.message_type)
                ),
                media_url=f"/api/v1/conversations/{conversation_id}/messages/{row.id}/media",
                created_at=row.created_at,
                sender_id=row.sender_id,
            )
            for row in media_rows
        ],
        shared_media_total=media_total,
        is_muted=bool(
            db.execute(
                select(ConversationParticipant.is_muted).where(
                    ConversationParticipant.conversation_id == conversation_id,
                    ConversationParticipant.user_id == user.id,
                )
            ).scalar_one_or_none()
            or False
        ),
        is_blocked_by_me=_blocked(db, user.id, other.id),
        blocked_me=_blocked(db, other.id, user.id),
    )
