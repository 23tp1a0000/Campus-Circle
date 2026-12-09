import uuid
from datetime import datetime
from typing import Optional

from pydantic import BaseModel

from src.schemas.messaging import PersonBrief


class NotificationProductBrief(BaseModel):
    """The listing a notification is about, so a row can show a real thumbnail."""

    id: uuid.UUID
    title: str
    price: float
    status: str
    primary_image_url: Optional[str] = None


class NotificationOut(BaseModel):
    id: uuid.UUID
    type: str
    message: Optional[str] = None
    is_read: bool
    created_at: datetime
    updated_at: Optional[datetime] = None
    listing_id: Optional[uuid.UUID] = None
    conversation_id: Optional[uuid.UUID] = None
    offer_id: Optional[uuid.UUID] = None
    actor: Optional[PersonBrief] = None
    listing: Optional[NotificationProductBrief] = None


class NotificationCountsOut(BaseModel):
    """Unread totals per type, for the filter tabs and their badges."""

    new_message: int = 0
    listing_favorited: int = 0
    report_update: int = 0
    other: int = 0


class NotificationPageOut(BaseModel):
    items: list[NotificationOut]
    total: int
    unread: int
    counts: NotificationCountsOut = NotificationCountsOut()
    counts_by_type: dict[str, int] = {}
