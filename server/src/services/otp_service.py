"""
Database-backed OTP lifecycle shared by registration and password reset.

- 6 digits from `secrets.randbelow` (CSPRNG)
- only an HMAC of the code is stored (see core.security.keyed_digest)
- expiry, attempt cap, resend cooldown, hourly send cap
- a new OTP invalidates every earlier unused OTP for the same phone + purpose
- one-time use: `verified_at` on success, `consumed_at` once the flow completes
"""

import secrets
from dataclasses import dataclass
from datetime import datetime, timedelta, timezone

from sqlalchemy import func, select, update
from sqlalchemy.orm import Session

from src.core.config import settings
from src.core.exceptions import RateLimitedError, ServiceUnavailableError, ValidationAppError
from src.core.logging import get_logger
from src.core.security import constant_time_equals, keyed_digest
from src.models.otp_verification import OTPVerification
from src.services.otp_provider import OTPDeliveryError, get_otp_provider

logger = get_logger("otp.service")

OTP_INVALID_MESSAGE = "The OTP you entered is incorrect. Please try again."
OTP_EXPIRED_MESSAGE = "This OTP has expired. Please request a new one."
OTP_LOCKED_MESSAGE = "Too many incorrect attempts. Please request a new OTP."
OTP_UNIFORM_MESSAGE = "The OTP is incorrect or has expired. Please try again or request a new one."
SMS_UNAVAILABLE_MESSAGE = "We couldn't send the OTP right now. Please try again in a moment."


@dataclass
class SendResult:
    sent: bool
    resend_after_seconds: int


def _now() -> datetime:
    return datetime.now(timezone.utc)


def _hash_code(phone: str, purpose: str, code: str) -> str:
    return keyed_digest("otp", purpose, phone, code)


def _generate_code() -> str:
    return f"{secrets.randbelow(1_000_000):06d}"


def send_otp(db: Session, phone: str, purpose: str, *, silent_throttle: bool = False) -> SendResult:
    """Create and deliver a new OTP.

    With `silent_throttle` a throttled request is skipped and reported as not
    sent instead of raising — the password-reset flow uses this so its response
    looks identical for every phone number.
    """
    now = _now()
    cooldown = settings.OTP_RESEND_COOLDOWN_SECONDS

    latest = db.execute(
        select(OTPVerification)
        .where(OTPVerification.phone == phone, OTPVerification.purpose == purpose)
        .order_by(OTPVerification.created_at.desc())
        .limit(1)
    ).scalar_one_or_none()

    if latest is not None:
        elapsed = (now - latest.last_sent_at).total_seconds()
        if elapsed < cooldown:
            remaining = int(cooldown - elapsed) + 1
            if silent_throttle:
                return SendResult(sent=False, resend_after_seconds=remaining)
            raise RateLimitedError(
                f"Please wait {remaining} seconds before requesting another OTP.",
                code="otp_cooldown",
                retry_after=remaining,
            )

    sends_last_hour = db.execute(
        select(func.count())
        .select_from(OTPVerification)
        .where(
            OTPVerification.phone == phone,
            OTPVerification.purpose == purpose,
            OTPVerification.created_at > now - timedelta(hours=1),
        )
    ).scalar_one()
    if sends_last_hour >= settings.OTP_MAX_SENDS_PER_HOUR:
        if silent_throttle:
            return SendResult(sent=False, resend_after_seconds=cooldown)
        raise RateLimitedError(
            "Too many OTP requests. Please try again later.",
            code="otp_hourly_limit",
            retry_after=3600,
        )

    db.execute(
        update(OTPVerification)
        .where(
            OTPVerification.phone == phone,
            OTPVerification.purpose == purpose,
            OTPVerification.consumed_at.is_(None),
            OTPVerification.invalidated_at.is_(None),
        )
        .values(invalidated_at=now)
    )

    code = _generate_code()
    db.add(
        OTPVerification(
            phone=phone,
            purpose=purpose,
            code_hash=_hash_code(phone, purpose, code),
            expires_at=now + timedelta(seconds=settings.OTP_EXPIRY_SECONDS),
            max_attempts=settings.OTP_MAX_ATTEMPTS,
            last_sent_at=now,
        )
    )
    db.flush()

    try:
        get_otp_provider().send(phone, code)
    except OTPDeliveryError as exc:
        db.rollback()  # the new OTP (and the invalidation of older ones) is discarded
        logger.error("OTP delivery failed: %s", exc)
        raise ServiceUnavailableError(SMS_UNAVAILABLE_MESSAGE, code="sms_unavailable") from exc

    db.commit()
    return SendResult(sent=True, resend_after_seconds=cooldown)


def verify_otp(
    db: Session, phone: str, purpose: str, code: str, *, uniform_errors: bool = False
) -> OTPVerification:
    """Validate `code`; on success mark the OTP verified and return it.

    `uniform_errors` collapses every failure into one message/status so the
    password-reset flow cannot be used to learn whether an account exists.
    """
    now = _now()

    def fail(message: str, error_code: str, *, limited: bool = False):
        if uniform_errors:
            return ValidationAppError(OTP_UNIFORM_MESSAGE, code="otp_invalid")
        if limited:
            return RateLimitedError(message, code=error_code)
        return ValidationAppError(message, code=error_code)

    otp = db.execute(
        select(OTPVerification)
        .where(
            OTPVerification.phone == phone,
            OTPVerification.purpose == purpose,
            OTPVerification.consumed_at.is_(None),
            OTPVerification.invalidated_at.is_(None),
            OTPVerification.verified_at.is_(None),
        )
        .order_by(OTPVerification.created_at.desc())
        .limit(1)
        .with_for_update()
    ).scalar_one_or_none()

    if otp is None:
        raise fail(OTP_INVALID_MESSAGE, "otp_invalid")
    if otp.attempt_count >= otp.max_attempts:
        db.rollback()
        raise fail(OTP_LOCKED_MESSAGE, "otp_locked", limited=True)
    if now > otp.expires_at:
        db.rollback()
        raise fail(OTP_EXPIRED_MESSAGE, "otp_expired")

    if not constant_time_equals(_hash_code(phone, purpose, code), otp.code_hash):
        otp.attempt_count += 1
        db.commit()
        raise fail(OTP_INVALID_MESSAGE, "otp_invalid")

    otp.verified_at = now
    db.commit()
    return otp
