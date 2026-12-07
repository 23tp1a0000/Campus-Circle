import uuid
from typing import Any, Optional
from sqlalchemy import ForeignKey, String
from sqlalchemy.dialects.postgresql import JSONB, UUID
from sqlalchemy.orm import Mapped, mapped_column

from src.core.database import Base
from src.models.mixins import UUIDPrimaryKeyMixin, TimestampMixin

# JSONB reserved for flexible metadata only — core relational facts
# (listing_id, target_user_id, etc.) always get real foreign-key columns.
class UserActivity(Base, UUIDPrimaryKeyMixin, TimestampMixin):
    __tablename__ = "user_activities"

    user_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True
    )
    activity_type: Mapped[str] = mapped_column(String(50), nullable=False)
    listing_id: Mapped[Optional[uuid.UUID]] = mapped_column(
        UUID(as_uuid=True), ForeignKey("listings.id", ondelete="SET NULL"), nullable=True
    )
    target_user_id: Mapped[Optional[uuid.UUID]] = mapped_column(
        UUID(as_uuid=True), ForeignKey("users.id", ondelete="SET NULL"), nullable=True
    )
    activity_metadata: Mapped[Optional[dict[str, Any]]] = mapped_column(JSONB, nullable=True)
