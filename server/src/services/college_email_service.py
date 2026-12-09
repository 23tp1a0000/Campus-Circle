"""Purpose-bound college-email verification for account settings.

Configured SMTP delivers codes. When SMTP is absent, development writes the
code to the API log and production fails closed. Codes are hashed, expire, are
rate limited, and are one-use.
"""

import secrets
import smtplib
import ssl
from datetime import datetime, timedelta, timezone
from email.message import EmailMessage

from sqlalchemy import func, select, update
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from src.core.config import settings
from src.core.exceptions import (
    ConflictError,
    RateLimitedError,
    ServiceUnavailableError,
    ValidationAppError,
)
from src.core.logging import get_logger
from src.core.security import constant_time_equals, keyed_digest
from src.models.otp_verification import OTPVerification
from src.models.user import User

logger = get_logger("college-email")
PURPOSE = "college_email"
OTP_INVALID = "The code is invalid or expired. Please request a new one."


def _deliver_email(email: str, code: str) -> bool:
    """Return True when SMTP delivered the code; False means local dev logging."""
    if not settings.SMTP_HOST or not settings.SMTP_FROM_EMAIL:
        if settings.is_production:
            raise ServiceUnavailableError("College email delivery is not configured yet.")
        return False

    message = EmailMessage()
    message["Subject"] = "Your CampusCircle college email verification code"
    message["From"] = settings.SMTP_FROM_EMAIL
    message["To"] = email
    message.set_content(
        f"Your CampusCircle verification code is {code}. It expires in "
        f"{max(1, settings.OTP_EXPIRY_SECONDS // 60)} minutes. Do not share this code."
    )
    try:
        if settings.SMTP_USE_SSL:
            with smtplib.SMTP_SSL(
                settings.SMTP_HOST,
                settings.SMTP_PORT,
                context=ssl.create_default_context(),
                timeout=10,
            ) as client:
                if settings.SMTP_USERNAME:
                    client.login(settings.SMTP_USERNAME, settings.SMTP_PASSWORD)
                client.send_message(message)
        else:
            with smtplib.SMTP(settings.SMTP_HOST, settings.SMTP_PORT, timeout=10) as client:
                if settings.SMTP_USE_TLS:
                    client.starttls(context=ssl.create_default_context())
                if settings.SMTP_USERNAME:
                    client.login(settings.SMTP_USERNAME, settings.SMTP_PASSWORD)
                client.send_message(message)
    except (OSError, smtplib.SMTPException) as exc:
        logger.error("College email OTP delivery failed (%s).", type(exc).__name__)
        raise ServiceUnavailableError(
            "We couldn't send the verification email. Please try again."
        ) from exc
    return True


def send_college_email_otp(db: Session, user: User, email: str) -> dict:
    owner = db.execute(select(User.id).where(User.email == email, User.id != user.id)).first()
    if owner:
        raise ConflictError("That email is already linked to another account.", code="email_in_use")
    now = datetime.now(timezone.utc)
    latest = db.execute(
        select(OTPVerification)
        .where(OTPVerification.phone == email, OTPVerification.purpose == PURPOSE)
        .order_by(OTPVerification.created_at.desc())
        .limit(1)
    ).scalar_one_or_none()
    if (
        latest
        and (now - latest.last_sent_at).total_seconds() < settings.OTP_RESEND_COOLDOWN_SECONDS
    ):
        remaining = (
            int(settings.OTP_RESEND_COOLDOWN_SECONDS - (now - latest.last_sent_at).total_seconds())
            + 1
        )
        raise RateLimitedError(
            f"Please wait {remaining} seconds before requesting another code.",
            code="otp_cooldown",
            retry_after=remaining,
        )
    sent_count = db.execute(
        select(func.count())
        .select_from(OTPVerification)
        .where(
            OTPVerification.phone == email,
            OTPVerification.purpose == PURPOSE,
            OTPVerification.created_at > now - timedelta(hours=1),
        )
    ).scalar_one()
    if sent_count >= settings.OTP_MAX_SENDS_PER_HOUR:
        raise RateLimitedError(
            "Too many verification attempts. Try again later.",
            code="otp_hourly_limit",
            retry_after=3600,
        )
    db.execute(
        update(OTPVerification)
        .where(
            OTPVerification.phone == email,
            OTPVerification.purpose == PURPOSE,
            OTPVerification.consumed_at.is_(None),
            OTPVerification.invalidated_at.is_(None),
        )
        .values(invalidated_at=now)
    )
    code = f"{secrets.randbelow(1_000_000):06d}"
    db.add(
        OTPVerification(
            phone=email,
            purpose=PURPOSE,
            code_hash=keyed_digest("otp", PURPOSE, email, code),
            expires_at=now + timedelta(seconds=settings.OTP_EXPIRY_SECONDS),
            max_attempts=settings.OTP_MAX_ATTEMPTS,
            last_sent_at=now,
        )
    )
    try:
        delivered = _deliver_email(email, code)
        db.commit()
    except Exception:
        db.rollback()
        raise
    if not delivered:
        logger.warning(
            "[LOCAL DEVELOPMENT ONLY] College email OTP for %s is %s", _mask_email(email), code
        )
        return {
            "message": "Verification code generated. Check the API server console in local development."
        }
    return {"message": "Verification code sent."}


def verify_college_email_otp(db: Session, user: User, email: str, code: str) -> User:
    now = datetime.now(timezone.utc)
    verification = db.execute(
        select(OTPVerification)
        .where(
            OTPVerification.phone == email,
            OTPVerification.purpose == PURPOSE,
            OTPVerification.consumed_at.is_(None),
            OTPVerification.invalidated_at.is_(None),
        )
        .order_by(OTPVerification.created_at.desc())
        .limit(1)
    ).scalar_one_or_none()
    if (
        verification is None
        or verification.expires_at <= now
        or verification.attempt_count >= verification.max_attempts
    ):
        raise ValidationAppError(OTP_INVALID, code="invalid_otp")
    expected = keyed_digest("otp", PURPOSE, email, code)
    if not constant_time_equals(verification.code_hash, expected):
        verification.attempt_count += 1
        db.commit()
        raise ValidationAppError(OTP_INVALID, code="invalid_otp")
    owner = db.execute(select(User.id).where(User.email == email, User.id != user.id)).first()
    if owner:
        raise ConflictError("That email is already linked to another account.", code="email_in_use")
    verification.consumed_at = now
    user.email = email
    user.college_email_verified = True
    try:
        db.commit()
    except IntegrityError as exc:
        db.rollback()
        raise ConflictError(
            "That email is already linked to another account.", code="email_in_use"
        ) from exc
    db.refresh(user)
    return user


def _mask_email(email: str) -> str:
    local, _, domain = email.partition("@")
    return f"{local[:1]}***@{domain}"
