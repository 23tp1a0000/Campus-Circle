import uuid
from datetime import datetime
from typing import Optional

from sqlalchemy import DateTime, ForeignKey, Index, Integer, String
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import Mapped, mapped_column

from src.core.database import Base
from src.models.mixins import UUIDPrimaryKeyMixin, TimestampMixin


# Server-side registration transaction: created once a phone number's OTP is
# verified, holds the private college-ID evidence until the account is created.
class RegistrationSession(Base, UUIDPrimaryKeyMixin, TimestampMixin):
    __tablename__ = "registration_sessions"

    phone: Mapped[str] = mapped_column(String(20), nullable=False, index=True)
    otp_verification_id: Mapped[Optional[uuid.UUID]] = mapped_column(
        UUID(as_uuid=True), ForeignKey("otp_verifications.id", ondelete="SET NULL"), nullable=True
    )
    id_card_storage_key: Mapped[Optional[str]] = mapped_column(String(500), nullable=True)
    id_card_size_bytes: Mapped[Optional[int]] = mapped_column(Integer, nullable=True)
    expires_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    completed_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)

    __table_args__ = (Index("ix_registration_sessions_phone_expires", "phone", "expires_at"),)
