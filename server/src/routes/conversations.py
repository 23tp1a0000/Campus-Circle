import uuid
from datetime import datetime
from typing import Annotated, Literal, Optional

from fastapi import APIRouter, Depends, File, Query, Response, UploadFile, status

from src.core.dependencies import CurrentUser, DbSession
from src.core.exceptions import NotFoundError, ValidationAppError
from src.core.rate_limit import chat_manage_limiter, message_delete_limiter, message_limiter
from src.schemas.messaging import (
    ConversationCreateRequest,
    ConversationInfoOut,
    ConversationOut,
    MessageCreateRequest,
    MessageOut,
    UnreadCountOut,
)
from src.services import messaging_service
from src.services.storage.base import StorageService
from src.services.storage.factory import get_storage_service

router = APIRouter(prefix="/conversations", tags=["conversations"])
Storage = Annotated[StorageService, Depends(get_storage_service)]


@router.get("", response_model=list[ConversationOut])
def list_my_conversations(db: DbSession, user: CurrentUser) -> list[ConversationOut]:
    return messaging_service.list_conversations(db, user)


@router.get("/unread-count", response_model=UnreadCountOut)
def unread_message_count(db: DbSession, user: CurrentUser) -> UnreadCountOut:
    # Header badge: muted chats are excluded (they still show a dot in the chat list).
    return UnreadCountOut(unread=messaging_service.unread_total(db, user.id))


@router.post("", response_model=ConversationOut, status_code=status.HTTP_200_OK)
def start_conversation(
    payload: ConversationCreateRequest, db: DbSession, user: CurrentUser
) -> ConversationOut:
    """Open (or reuse / un-hide) the conversation between the caller and a student or listing's seller."""
    if not payload.listing_id and not payload.user_id:
        raise ValidationAppError("A listing or recipient student is required.")
    conversation_id = messaging_service.start_conversation(
        db, user, listing_id=payload.listing_id, user_id=payload.user_id
    )
    return messaging_service.one_conversation(db, user, conversation_id)


@router.get("/{conversation_id}", response_model=ConversationOut)
def read_conversation(
    conversation_id: uuid.UUID, db: DbSession, user: CurrentUser
) -> ConversationOut:
    return messaging_service.one_conversation(db, user, conversation_id)


@router.get("/{conversation_id}/info", response_model=ConversationInfoOut)
def read_conversation_info(
    conversation_id: uuid.UUID,
    db: DbSession,
    user: CurrentUser,
    media_limit: int = Query(12, ge=1, le=48),
) -> ConversationInfoOut:
    return messaging_service.conversation_info(db, user, conversation_id, media_limit)


@router.delete(
    "/{conversation_id}",
    status_code=status.HTTP_204_NO_CONTENT,
    dependencies=[Depends(message_delete_limiter)],
)
def delete_conversation(conversation_id: uuid.UUID, db: DbSession, user: CurrentUser) -> Response:
    """Delete the chat for the caller only; the other student keeps their copy."""
    messaging_service.delete_conversation(db, user, conversation_id)
    return Response(status_code=status.HTTP_204_NO_CONTENT)


@router.post(
    "/{conversation_id}/mute",
    response_model=ConversationOut,
    dependencies=[Depends(chat_manage_limiter)],
)
def mute_conversation(
    conversation_id: uuid.UUID, db: DbSession, user: CurrentUser
) -> ConversationOut:
    return messaging_service.set_muted(db, user, conversation_id, True)


@router.delete(
    "/{conversation_id}/mute",
    response_model=ConversationOut,
    dependencies=[Depends(chat_manage_limiter)],
)
def unmute_conversation(
    conversation_id: uuid.UUID, db: DbSession, user: CurrentUser
) -> ConversationOut:
    return messaging_service.set_muted(db, user, conversation_id, False)


@router.get("/{conversation_id}/messages", response_model=list[MessageOut])
def read_messages(
    conversation_id: uuid.UUID,
    db: DbSession,
    user: CurrentUser,
    after: Optional[datetime] = Query(
        default=None,
        description="Only messages created or changed (unsent / seen) after this timestamp",
    ),
) -> list[MessageOut]:
    return messaging_service.list_messages(db, user, conversation_id, after=after)


@router.post(
    "/{conversation_id}/messages",
    response_model=MessageOut,
    status_code=status.HTTP_201_CREATED,
    dependencies=[Depends(message_limiter)],
)
def post_message(
    conversation_id: uuid.UUID, payload: MessageCreateRequest, db: DbSession, user: CurrentUser
) -> MessageOut:
    return messaging_service.send_message(db, user, conversation_id, payload.text)


@router.post(
    "/{conversation_id}/messages/attachments",
    response_model=MessageOut,
    status_code=status.HTTP_201_CREATED,
    dependencies=[Depends(message_limiter)],
)
def post_message_attachment(
    conversation_id: uuid.UUID,
    db: DbSession,
    user: CurrentUser,
    storage: Storage,
    file: UploadFile = File(...),
    kind: Literal["image", "audio"] = Query(...),
) -> MessageOut:
    return messaging_service.send_attachment(db, user, conversation_id, file, kind, storage)


@router.get(
    "/{conversation_id}/messages/{message_id}/media", dependencies=[Depends(message_limiter)]
)
def read_message_attachment(
    conversation_id: uuid.UUID,
    message_id: uuid.UUID,
    db: DbSession,
    user: CurrentUser,
    storage: Storage,
) -> Response:
    key, content_type = messaging_service.message_attachment(db, user, conversation_id, message_id)
    try:
        content = storage.download(key)
    except (FileNotFoundError, ValueError):
        raise NotFoundError("Attachment not found")
    return Response(
        content, media_type=content_type, headers={"Cache-Control": "private, no-store"}
    )


@router.delete(
    "/{conversation_id}/messages/{message_id}",
    response_model=Optional[MessageOut],
    dependencies=[Depends(message_delete_limiter)],
)
def delete_message(
    conversation_id: uuid.UUID,
    message_id: uuid.UUID,
    db: DbSession,
    user: CurrentUser,
    storage: Storage,
    scope: Literal["me", "everyone"] = Query(default="me"),
):
    """scope=me hides the message from the caller's view (204); scope=everyone unsends it
    (sender only) and returns the tombstone."""
    result = messaging_service.delete_message(db, user, conversation_id, message_id, scope, storage)
    if result is None:
        return Response(status_code=status.HTTP_204_NO_CONTENT)
    return result


@router.post("/{conversation_id}/read", response_model=UnreadCountOut)
def mark_conversation_read(
    conversation_id: uuid.UUID, db: DbSession, user: CurrentUser
) -> UnreadCountOut:
    messaging_service.mark_read(db, user, conversation_id)
    return UnreadCountOut(unread=messaging_service.unread_total(db, user.id))
