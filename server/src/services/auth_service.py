"""
Business logic for registration, login, logout and password reset.
Routes stay thin; every security-relevant decision lives here.
"""

import secrets
import uuid
from datetime import datetime, timedelta, timezone

from fastapi import Request
from sqlalchemy import delete, func, select, update
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from src.core.config import settings
from src.core.database import SessionLocal
from src.core.dependencies import (
    PASSWORD_RESET_PURPOSE,
    REGISTRATION_PURPOSE,
    AuthContext,
    PasswordResetContext,
)
from src.core.exceptions import (
    ConflictError,
    InternalAppError,
    RateLimitedError,
    UnauthorizedError,
    ValidationAppError,
)
from src.core.logging import get_logger
from src.core.security import (
    create_access_token,
    create_purpose_token,
    fingerprint,
    hash_password,
    keyed_digest,
    verify_password,
)
from src.models.college import College
from src.models.login_attempt import LoginAttempt
from src.models.login_session import LoginSession
from src.models.otp_verification import (
    OTP_PURPOSE_PASSWORD_RESET,
    OTP_PURPOSE_REGISTRATION,
    OTPVerification,
)
from src.models.registration_session import RegistrationSession
from src.models.user import User
from src.schemas.auth import RegisterRequest
from src.services import otp_service
from src.services.audit_service import log_event
from src.services.image_validation import ValidatedImage
from src.services.storage.base import StorageService
from src.utils.network import get_client_ip, get_user_agent
from src.utils.validation import mask_phone

logger = get_logger("auth")

INVALID_CREDENTIALS_MESSAGE = "Incorrect mobile number or password."
ACCOUNT_EXISTS_MESSAGE = "An account already exists for this mobile number. Please log in."
INVALID_COLLEGE_MESSAGE = "Please select a valid college."
ID_REQUIRED_MESSAGE = "Please upload your college ID to continue."
REGISTRATION_FAILED_MESSAGE = (
    "We couldn't create your account. Please upload your college ID again and retry."
)

# Verified against when the phone is unknown so response time does not reveal
# whether an account exists.
_TIMING_EQUALISER_HASH = hash_password(secrets.token_urlsafe(16))


def _now() -> datetime:
    return datetime.now(timezone.utc)


# --------------------------------------------------------------------------- #
# Registration
# --------------------------------------------------------------------------- #
def start_registration_otp(db: Session, phone: str, request: Request) -> otp_service.SendResult:
    result = otp_service.send_otp(db, phone, OTP_PURPOSE_REGISTRATION)
    log_event(
        db,
        "REGISTRATION_STARTED",
        request=request,
        description=f"OTP requested for {mask_phone(phone)}",
    )
    db.commit()
    return result


def _discard_incomplete_sessions(db: Session, storage: StorageService, phone: str) -> None:
    stale = (
        db.execute(
            select(RegistrationSession).where(
                RegistrationSession.phone == phone, RegistrationSession.completed_at.is_(None)
            )
        )
        .scalars()
        .all()
    )
    for old in stale:
        if old.id_card_storage_key:
            storage.delete(storage_key=old.id_card_storage_key)
        db.delete(old)


def verify_registration_otp(
    db: Session, phone: str, code: str, storage: StorageService, request: Request
) -> tuple[str, int]:
    otp = otp_service.verify_otp(db, phone, OTP_PURPOSE_REGISTRATION, code)

    if db.execute(select(User.id).where(User.phone == phone)).first() is not None:
        # Safe to disclose: the caller just proved they control this number.
        otp.consumed_at = _now()
        db.commit()
        raise ConflictError(ACCOUNT_EXISTS_MESSAGE, code="account_exists")

    _discard_incomplete_sessions(db, storage, phone)
    session = RegistrationSession(
        phone=phone,
        otp_verification_id=otp.id,
        expires_at=_now() + timedelta(minutes=settings.REGISTRATION_TOKEN_EXPIRE_MINUTES),
    )
    db.add(session)
    db.flush()
    log_event(
        db,
        "REGISTRATION_OTP_VERIFIED",
        request=request,
        entity_type="registration_session",
        entity_id=session.id,
        description=f"Phone {mask_phone(phone)} verified",
    )
    db.commit()

    token = create_purpose_token(
        str(session.id),
        REGISTRATION_PURPOSE,
        settings.REGISTRATION_TOKEN_EXPIRE_MINUTES,
        {"phone": phone},
    )
    return token, settings.REGISTRATION_TOKEN_EXPIRE_MINUTES * 60


def store_registration_id_card(
    db: Session,
    session: RegistrationSession,
    image: ValidatedImage,
    storage: StorageService,
    request: Request,
) -> int:
    new_key = f"verification/{session.id}/{uuid.uuid4().hex}{image.extension}"
    old_key = session.id_card_storage_key
    storage.upload(file_bytes=image.content, storage_key=new_key, content_type=image.content_type)
    try:
        session.id_card_storage_key = new_key
        session.id_card_size_bytes = len(image.content)
        log_event(
            db,
            "COLLEGE_ID_UPLOADED",
            request=request,
            entity_type="registration_session",
            entity_id=session.id,
        )
        db.commit()
    except Exception:
        db.rollback()
        storage.delete(storage_key=new_key)
        raise
    if old_key:
        storage.delete(storage_key=old_key)
    return len(image.content)


def remove_registration_id_card(
    db: Session, session: RegistrationSession, storage: StorageService
) -> None:
    key = session.id_card_storage_key
    session.id_card_storage_key = None
    session.id_card_size_bytes = None
    db.commit()
    if key:
        storage.delete(storage_key=key)


def _generate_username(db: Session) -> str:
    for _ in range(10):
        candidate = f"student_{secrets.token_hex(5)}"
        if db.execute(select(User.id).where(User.username == candidate)).first() is None:
            return candidate
    raise InternalAppError("Could not allocate a username. Please try again.")


def _abandon_registration(db: Session, storage: StorageService, session_id: uuid.UUID) -> None:
    """Delete the stored ID image and drop the session (used on terminal failures)."""
    session = db.get(RegistrationSession, session_id)
    if session is None:
        return
    if session.id_card_storage_key:
        storage.delete(storage_key=session.id_card_storage_key)
    db.delete(session)
    db.commit()


def complete_registration(
    db: Session,
    session: RegistrationSession,
    payload: RegisterRequest,
    storage: StorageService,
    request: Request,
) -> User:
    session_id = session.id
    # Serialise concurrent submissions of the same registration.
    locked = db.execute(
        select(RegistrationSession).where(RegistrationSession.id == session_id).with_for_update()
    ).scalar_one()
    if locked.completed_at is not None:
        raise UnauthorizedError(
            "Your registration session has expired. Please start again.",
            code="registration_session_invalid",
        )
    if not locked.id_card_storage_key:
        raise ValidationAppError(ID_REQUIRED_MESSAGE, code="id_card_required")

    college = db.get(College, payload.college_id)
    if college is None or not college.is_active:
        raise ValidationAppError(INVALID_COLLEGE_MESSAGE, code="invalid_college")

    phone, id_key = locked.phone, locked.id_card_storage_key
    if db.execute(select(User.id).where(User.phone == phone)).first() is not None:
        _abandon_registration(db, storage, session_id)
        raise ConflictError(ACCOUNT_EXISTS_MESSAGE, code="account_exists")

    now = _now()
    user = User(
        full_name=payload.full_name,
        username=_generate_username(db),
        phone=phone,
        college_id=college.id,
        hall_ticket_number=payload.hall_ticket_number,
        college_id_card_storage_key=id_key,
        password_hash=hash_password(payload.password),
        # Uploading evidence is not verification: an admin review must approve it.
        verification_status="PENDING",
        is_verified=False,
    )
    try:
        db.add(user)
        db.flush()
        locked.completed_at = now
        if locked.otp_verification_id:
            otp = db.get(OTPVerification, locked.otp_verification_id)
            if otp is not None:
                otp.consumed_at = now
        log_event(
            db,
            "REGISTRATION_COMPLETED",
            request=request,
            user_id=user.id,
            entity_type="user",
            entity_id=user.id,
            description="Account created; verification pending",
        )
        db.commit()
    except IntegrityError:
        db.rollback()
        if db.execute(select(User.id).where(User.phone == phone)).first() is not None:
            _abandon_registration(db, storage, session_id)
            raise ConflictError(ACCOUNT_EXISTS_MESSAGE, code="account_exists")
        _cleanup_after_failed_registration(db, storage, session_id, id_key)
        raise InternalAppError(REGISTRATION_FAILED_MESSAGE, code="registration_failed")
    except Exception:
        db.rollback()
        logger.exception("Registration transaction failed and was rolled back.")
        _cleanup_after_failed_registration(db, storage, session_id, id_key)
        raise InternalAppError(REGISTRATION_FAILED_MESSAGE, code="registration_failed")
    return user


def _cleanup_after_failed_registration(
    db: Session, storage: StorageService, session_id: uuid.UUID, id_key: str
) -> None:
    """No partial accounts: remove the uploaded object and forget its key."""
    storage.delete(storage_key=id_key)
    db.execute(
        update(RegistrationSession)
        .where(RegistrationSession.id == session_id)
        .values(id_card_storage_key=None, id_card_size_bytes=None)
    )
    db.commit()


# --------------------------------------------------------------------------- #
# Login / logout
# --------------------------------------------------------------------------- #
def _login_subject(phone: str) -> str:
    return keyed_digest("login", phone)


def _check_login_throttle(db: Session, subject: str, now: datetime) -> None:
    window = timedelta(minutes=settings.LOGIN_LOCKOUT_MINUTES)
    db.execute(
        delete(LoginAttempt).where(
            LoginAttempt.subject_hash == subject, LoginAttempt.created_at <= now - window
        )
    )
    count, oldest = db.execute(
        select(func.count(), func.min(LoginAttempt.created_at)).where(
            LoginAttempt.subject_hash == subject
        )
    ).one()
    if count >= settings.LOGIN_MAX_FAILED_ATTEMPTS:
        retry_after = int((oldest + window - now).total_seconds()) + 1
        minutes = max(1, (retry_after + 59) // 60)
        db.commit()
        raise RateLimitedError(
            f"Too many failed login attempts. Please try again in {minutes} minute(s).",
            code="login_throttled",
            retry_after=retry_after,
        )


def login(db: Session, phone: str, password: str, request: Request) -> tuple[str, int]:
    now = _now()
    subject = _login_subject(phone)
    _check_login_throttle(db, subject, now)

    user = db.execute(select(User).where(User.phone == phone)).scalar_one_or_none()
    stored_hash = user.password_hash if user is not None and user.password_hash else None
    password_ok = verify_password(password, stored_hash or _TIMING_EQUALISER_HASH)

    if user is None or stored_hash is None or not password_ok or not user.is_active:
        db.add(LoginAttempt(subject_hash=subject, ip_address=get_client_ip(request)))
        log_event(
            db,
            "LOGIN_FAILED",
            request=request,
            user_id=user.id if user is not None else None,
            description=f"Failed login for {mask_phone(phone)}",
        )
        db.commit()
        raise UnauthorizedError(INVALID_CREDENTIALS_MESSAGE, code="invalid_credentials")

    db.execute(delete(LoginAttempt).where(LoginAttempt.subject_hash == subject))
    jti = secrets.token_urlsafe(24)
    expires = now + timedelta(minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES)
    session = LoginSession(
        user_id=user.id,
        token_hash=fingerprint(jti),
        device_info=get_user_agent(request),
        ip_address=get_client_ip(request),
        expires_at=expires,
        last_used_at=now,
    )
    db.add(session)
    db.flush()
    user.last_login_at = now
    log_event(
        db,
        "LOGIN_SUCCESS",
        request=request,
        user_id=user.id,
        entity_type="login_session",
        entity_id=session.id,
    )
    db.commit()

    token = create_access_token(str(user.id), {"sid": str(session.id), "jti": jti})
    return token, settings.ACCESS_TOKEN_EXPIRE_MINUTES * 60


def logout(db: Session, ctx: AuthContext, request: Request) -> None:
    ctx.session.revoked_at = _now()
    log_event(
        db,
        "LOGOUT",
        request=request,
        user_id=ctx.user.id,
        entity_type="login_session",
        entity_id=ctx.session.id,
    )
    db.commit()


# --------------------------------------------------------------------------- #
# Password reset
# --------------------------------------------------------------------------- #
def process_password_reset_otp_request(phone: str) -> None:
    """Runs after the HTTP response is sent (so timing never reveals whether the
    number is registered) and uses its own database session."""
    db = SessionLocal()
    try:
        user = db.execute(select(User).where(User.phone == phone)).scalar_one_or_none()
        if user is None or not user.is_active:
            return
        result = otp_service.send_otp(db, phone, OTP_PURPOSE_PASSWORD_RESET, silent_throttle=True)
        if result.sent:
            log_event(
                db,
                "PASSWORD_RESET_REQUESTED",
                user_id=user.id,
                entity_type="user",
                entity_id=user.id,
            )
            db.commit()
    except Exception as exc:  # never surface delivery/DB problems to the caller
        db.rollback()
        logger.error("Password-reset OTP request failed: %s", type(exc).__name__)
    finally:
        db.close()


def verify_password_reset_otp(
    db: Session, phone: str, code: str, request: Request
) -> tuple[str, int]:
    user = db.execute(select(User).where(User.phone == phone)).scalar_one_or_none()
    if user is None or not user.is_active:
        # Same status/message as a wrong code.
        raise ValidationAppError(otp_service.OTP_UNIFORM_MESSAGE, code="otp_invalid")
    otp = otp_service.verify_otp(db, phone, OTP_PURPOSE_PASSWORD_RESET, code, uniform_errors=True)
    log_event(
        db,
        "PASSWORD_RESET_OTP_VERIFIED",
        request=request,
        user_id=user.id,
        entity_type="user",
        entity_id=user.id,
    )
    db.commit()
    token = create_purpose_token(
        str(user.id),
        PASSWORD_RESET_PURPOSE,
        settings.PASSWORD_RESET_TOKEN_EXPIRE_MINUTES,
        {"phone": phone, "oid": str(otp.id)},
    )
    return token, settings.PASSWORD_RESET_TOKEN_EXPIRE_MINUTES * 60


def complete_password_reset(
    db: Session, ctx: PasswordResetContext, new_password: str, request: Request
) -> None:
    now = _now()
    user, otp = ctx.user, ctx.otp
    user.password_hash = hash_password(new_password)
    otp.consumed_at = now
    # A stolen/old session must not survive a password reset.
    db.execute(
        update(LoginSession)
        .where(LoginSession.user_id == user.id, LoginSession.revoked_at.is_(None))
        .values(revoked_at=now)
    )
    db.execute(delete(LoginAttempt).where(LoginAttempt.subject_hash == _login_subject(user.phone)))
    log_event(
        db,
        "PASSWORD_RESET_COMPLETED",
        request=request,
        user_id=user.id,
        entity_type="user",
        entity_id=user.id,
        description="All sessions revoked",
    )
    db.commit()
