import uuid

from fastapi import APIRouter, Query, Response, status
from sqlalchemy import delete, func, select, update
from sqlalchemy.orm import selectinload

from src.core.dependencies import CurrentUser, DbSession
from src.core.exceptions import NotFoundError
from src.models.listing import Listing
from src.models.notification import Notification
from src.models.user import User
from src.schemas.messaging import PersonBrief, UnreadCountOut
from src.schemas.notification import (
    NotificationOut,
    NotificationPageOut,
    NotificationProductBrief,
)

router = APIRouter(prefix="/notifications", tags=["notifications"])
HIDDEN_NOTIFICATION_TYPES = ("listing_favorited",)


def _unread(db, user_id) -> int:
    return db.execute(
        select(func.count(Notification.id)).where(
            Notification.recipient_id == user_id,
            Notification.is_read.is_(False),
            Notification.type.not_in(HIDDEN_NOTIFICATION_TYPES),
        )
    ).scalar_one()


def _primary_image(listing: Listing) -> str | None:
    for media in sorted(listing.media, key=lambda m: (not m.is_primary, m.display_order or 0)):
        if media.storage_key:
            return f"/api/v1/listings/media/{listing.id}/{media.storage_key.rsplit('/', 1)[-1]}"
    return None


def _to_out(
    notification: Notification, actors: dict, listings: dict | None = None
) -> NotificationOut:
    actor = actors.get(notification.actor_id)
    listing = (listings or {}).get(notification.listing_id)
    return NotificationOut(
        id=notification.id,
        type=notification.type,
        message=notification.message,
        is_read=notification.is_read,
        created_at=notification.updated_at or notification.created_at,
        listing_id=notification.listing_id,
        conversation_id=notification.conversation_id,
        offer_id=getattr(notification, "offer_id", None),
        updated_at=notification.updated_at,
        actor=(
            PersonBrief(
                id=actor.id,
                full_name=actor.full_name,
                profile_image_url=actor.profile_image_url,
                is_verified=actor.is_verified,
            )
            if actor
            else None
        ),
        listing=(
            NotificationProductBrief(
                id=listing.id,
                title=listing.title,
                price=float(listing.price),
                status=(
                    listing.status.value
                    if hasattr(listing.status, "value")
                    else str(listing.status)
                ),
                primary_image_url=_primary_image(listing),
            )
            if listing
            else None
        ),
    )


@router.get("", response_model=NotificationPageOut)
def list_notifications(
    db: DbSession,
    user: CurrentUser,
    unread_only: bool = False,
    type: list[str] = Query(default_factory=list),
    limit: int = Query(default=30, ge=1, le=100),
    offset: int = Query(default=0, ge=0),
) -> NotificationPageOut:
    stmt = select(Notification).where(
        Notification.recipient_id == user.id,
        Notification.type.not_in(HIDDEN_NOTIFICATION_TYPES),
    )
    if unread_only:
        stmt = stmt.where(Notification.is_read.is_(False))
    if type:
        stmt = stmt.where(Notification.type.in_(type))
    total = db.execute(select(func.count()).select_from(stmt.subquery())).scalar_one()
    rows = (
        db.execute(
            stmt.order_by(Notification.updated_at.desc(), Notification.id.desc())
            .offset(offset)
            .limit(limit)
        )
        .scalars()
        .all()
    )
    actor_ids = {n.actor_id for n in rows if n.actor_id}
    actors = (
        {u.id: u for u in db.execute(select(User).where(User.id.in_(actor_ids))).scalars().all()}
        if actor_ids
        else {}
    )
    listing_ids = {n.listing_id for n in rows if n.listing_id}
    listings = (
        {
            lst.id: lst
            for lst in db.execute(
                select(Listing)
                .where(Listing.id.in_(listing_ids))
                .options(selectinload(Listing.media))
            )
            .scalars()
            .all()
        }
        if listing_ids
        else {}
    )

    # Unread counts per type, so the tabs can badge themselves without
    # re-deriving from the current page (which is paginated).
    per_type = db.execute(
        select(Notification.type, func.count(Notification.id))
        .where(
            Notification.recipient_id == user.id,
            Notification.is_read.is_(False),
            Notification.type.not_in(HIDDEN_NOTIFICATION_TYPES),
        )
        .group_by(Notification.type)
    ).all()
    counts_by_type = {row[0]: row[1] for row in per_type}

    return NotificationPageOut(
        items=[_to_out(n, actors, listings) for n in rows],
        total=total,
        unread=_unread(db, user.id),
        counts_by_type=counts_by_type,
    )


@router.get("/unread-count", response_model=UnreadCountOut)
def unread_notification_count(db: DbSession, user: CurrentUser) -> UnreadCountOut:
    return UnreadCountOut(unread=_unread(db, user.id))


@router.post("/read-all", response_model=UnreadCountOut)
def mark_all_read(db: DbSession, user: CurrentUser) -> UnreadCountOut:
    db.execute(
        update(Notification)
        .where(Notification.recipient_id == user.id, Notification.is_read.is_(False))
        .values(is_read=True)
    )
    db.commit()
    return UnreadCountOut(unread=0)


@router.delete("", status_code=status.HTTP_204_NO_CONTENT)
def delete_all_notifications(db: DbSession, user: CurrentUser) -> Response:
    db.execute(delete(Notification).where(Notification.recipient_id == user.id))
    db.commit()
    return Response(status_code=status.HTTP_204_NO_CONTENT)


@router.delete("/{notification_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_notification(notification_id: uuid.UUID, db: DbSession, user: CurrentUser) -> Response:
    result = db.execute(
        delete(Notification).where(
            Notification.id == notification_id, Notification.recipient_id == user.id
        )
    )
    if result.rowcount == 0:
        raise NotFoundError("Notification not found")
    db.commit()
    return Response(status_code=status.HTTP_204_NO_CONTENT)


@router.post("/{notification_id}/read", response_model=UnreadCountOut)
def mark_one_read(notification_id: uuid.UUID, db: DbSession, user: CurrentUser) -> UnreadCountOut:
    notification = db.execute(
        select(Notification).where(
            Notification.id == notification_id, Notification.recipient_id == user.id
        )
    ).scalar_one_or_none()
    if notification is None:
        raise NotFoundError("Notification not found")
    if not notification.is_read:
        notification.is_read = True
        db.commit()
    return UnreadCountOut(unread=_unread(db, user.id))
