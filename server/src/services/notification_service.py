"""
In-app notifications.

`notify` respects the recipient's notification preferences and never notifies a
user about their own action. It does NOT commit — the caller commits together
with the action that caused it, so a failed action never leaves a stray notice.
"""

import uuid
from typing import Optional

from sqlalchemy import select
from sqlalchemy.orm import Session

from src.models.notification import Notification
from src.models.notification_preference import NotificationPreference

# notification type -> NotificationPreference column that gates it (None = always on)
_PREFERENCE_FOR_TYPE = {
    "new_message": "message_notifications",
    "listing_favorited": "social_notifications",
    "report_update": None,
}


def _enabled(db: Session, recipient_id: uuid.UUID, notification_type: str) -> bool:
    column = _PREFERENCE_FOR_TYPE.get(notification_type)
    if column is None:
        return True
    preference = db.execute(
        select(NotificationPreference).where(NotificationPreference.user_id == recipient_id)
    ).scalar_one_or_none()
    return True if preference is None else bool(getattr(preference, column, True))


def notify(
    db: Session,
    *,
    recipient_id: uuid.UUID,
    notification_type: str,
    message: str,
    actor_id: Optional[uuid.UUID] = None,
    listing_id: Optional[uuid.UUID] = None,
    conversation_id: Optional[uuid.UUID] = None,
    collapse_unread: bool = False,
) -> Optional[Notification]:
    if actor_id is not None and actor_id == recipient_id:
        return None
    if not _enabled(db, recipient_id, notification_type):
        return None

    if collapse_unread and conversation_id is not None:
        # One live "new message" notification per conversation instead of one per message.
        existing = (
            db.execute(
                select(Notification).where(
                    Notification.recipient_id == recipient_id,
                    Notification.type == notification_type,
                    Notification.conversation_id == conversation_id,
                    Notification.is_read.is_(False),
                )
            )
            .scalars()
            .first()
        )
        if existing is not None:
            existing.message = message
            existing.actor_id = actor_id
            db.flush()
            return existing

    notification = Notification(
        recipient_id=recipient_id,
        actor_id=actor_id,
        type=notification_type,
        message=message,
        listing_id=listing_id,
        conversation_id=conversation_id,
    )
    db.add(notification)
    db.flush()
    return notification
