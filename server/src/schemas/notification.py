import uuid
from datetime import datetime
from typing import Optional

from pydantic import BaseModel

from src.schemas.messaging import PersonBrief


class NotificationOut(BaseModel):
    id: uuid.UUID
    type: str
    message: Optional[str] = None
    is_read: bool
    created_at: datetime
    listing_id: Optional[uuid.UUID] = None
    conversation_id: Optional[uuid.UUID] = None
    actor: Optional[PersonBrief] = None


class NotificationPageOut(BaseModel):
    items: list[NotificationOut]
    total: int
    unread: int
