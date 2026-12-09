import uuid
from datetime import datetime
from typing import Optional

from pydantic import BaseModel, Field, field_validator

MESSAGE_MAX = 2000


class PersonBrief(BaseModel):
    id: uuid.UUID
    full_name: str
    username: Optional[str] = None
    profile_image_url: Optional[str] = None
    is_verified: bool = False


class ConversationListingBrief(BaseModel):
    id: uuid.UUID
    title: str
    price: float
    status: str
    primary_image_url: Optional[str] = None


class LastMessageOut(BaseModel):
    text: Optional[str] = None  # None when the sender unsent it
    sender_id: uuid.UUID
    created_at: datetime
    is_deleted: bool = False


class ConversationOut(BaseModel):
    id: uuid.UUID
    listing: Optional[ConversationListingBrief] = None
    other_user: PersonBrief
    last_message: Optional[LastMessageOut] = None
    unread_count: int = 0
    updated_at: datetime
    is_muted: bool = False
    is_blocked_by_me: bool = False
    blocked_me: bool = False


class ConversationCreateRequest(BaseModel):
    listing_id: Optional[uuid.UUID] = None
    user_id: Optional[uuid.UUID] = None


class MessageOut(BaseModel):
    id: uuid.UUID
    conversation_id: uuid.UUID
    sender_id: uuid.UUID
    text: Optional[str] = None  # None for an unsent message — the old text is never returned
    message_type: str
    media_url: Optional[str] = None
    is_mine: bool
    created_at: datetime
    updated_at: Optional[datetime] = None
    is_deleted: bool = False
    is_seen: bool = False  # the other participant has read it


class MessageCreateRequest(BaseModel):
    text: str = Field(min_length=1, max_length=MESSAGE_MAX)

    @field_validator("text")
    @classmethod
    def _strip(cls, value: str) -> str:
        value = value.strip()
        if not value:
            raise ValueError("Please type a message.")
        return value


class UnreadCountOut(BaseModel):
    unread: int


class BlockOut(BaseModel):
    user_id: uuid.UUID
    blocked: bool


class BlockedUserOut(PersonBrief):
    blocked_at: datetime


class SharedMediaItem(BaseModel):
    id: uuid.UUID
    message_type: str
    media_url: str
    created_at: datetime
    sender_id: uuid.UUID


class ConversationInfoOut(BaseModel):
    """Everything the chat's info panel shows, for one conversation."""

    id: uuid.UUID
    other_user: PersonBrief
    college_name: Optional[str] = None
    member_since: Optional[datetime] = None
    active_listings: int = 0
    listings_sold: int = 0
    message_count: int = 0
    first_message_at: Optional[datetime] = None
    last_message_at: Optional[datetime] = None
    my_messages: int = 0
    their_messages: int = 0
    shared_media: list[SharedMediaItem] = []
    shared_media_total: int = 0
    is_muted: bool = False
    is_blocked_by_me: bool = False
    blocked_me: bool = False
