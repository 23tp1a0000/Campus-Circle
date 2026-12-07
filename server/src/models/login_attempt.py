from typing import Optional

from sqlalchemy import Index, String
from sqlalchemy.orm import Mapped, mapped_column

from src.core.database import Base
from src.models.mixins import UUIDPrimaryKeyMixin, TimestampMixin


# One row per FAILED login. `subject_hash` is a keyed hash of the phone number,
# recorded whether or not an account exists, so lockouts behave identically for
# every number and cannot be used to discover which numbers are registered.
class LoginAttempt(Base, UUIDPrimaryKeyMixin, TimestampMixin):
    __tablename__ = "login_attempts"

    subject_hash: Mapped[str] = mapped_column(String(64), nullable=False)
    ip_address: Mapped[Optional[str]] = mapped_column(String(64), nullable=True)

    __table_args__ = (Index("ix_login_attempts_subject_created", "subject_hash", "created_at"),)
