"""
Shared FastAPI dependencies: current-user resolution and authorization guards.
The backend is authoritative for authorization — the frontend's claims
(e.g. a submitted seller_id) are never trusted on their own.

Three kinds of bearer token exist and none is accepted where another is
expected: access tokens (protected APIs), registration tokens (finish sign-up)
and password-reset tokens (set a new password).
"""

import uuid
from dataclasses import dataclass
from datetime import datetime, timedelta, timezone
from typing import Annotated, Optional

from fastapi import Depends, Header, Request
from sqlalchemy.orm import Session

from src.core.config import settings
from src.core.database import get_db
from src.core.exceptions import ForbiddenError, UnauthorizedError
from src.core.security import (
    constant_time_equals,
    decode_access_token,
    decode_purpose_token,
    fingerprint,
)
from src.models.login_session import LoginSession
from src.models.otp_verification import OTP_PURPOSE_PASSWORD_RESET, OTPVerification
from src.models.registration_session import RegistrationSession
from src.models.user import User

DbSession = Annotated[Session, Depends(get_db)]

REGISTRATION_PURPOSE = "registration"
PASSWORD_RESET_PURPOSE = "password_reset"
_LAST_USED_REFRESH = timedelta(minutes=1)


def _bearer_token(authorization: Optional[str]) -> str:
    if not authorization or not authorization.lower().startswith("bearer "):
        raise UnauthorizedError("Missing or malformed Authorization header")
    return authorization.split(" ", 1)[1].strip()


def _as_uuid(value: object) -> Optional[uuid.UUID]:
    try:
        return uuid.UUID(str(value))
    except (ValueError, AttributeError, TypeError):
        return None


@dataclass
class AuthContext:
    user: User
    session: LoginSession


def get_auth_context(
    request: Request,
    db: DbSession,
    authorization: Annotated[str | None, Header()] = None,
) -> AuthContext:
    # Bearer authentication remains supported for API clients and the existing
    # purpose-limited onboarding/reset flows. Browser sessions use only the
    # HttpOnly access cookie; JavaScript never needs access to the JWT.
    token = (
        _bearer_token(authorization)
        if authorization
        else request.cookies.get(settings.AUTH_COOKIE_NAME, "")
    )
    if not token:
        raise UnauthorizedError("Authentication required")
    payload = decode_access_token(token)
    if not payload:
        raise UnauthorizedError("Invalid or expired token")

    user_id, session_id, jti = (
        _as_uuid(payload.get("sub")),
        _as_uuid(payload.get("sid")),
        payload.get("jti"),
    )
    if user_id is None or session_id is None or not isinstance(jti, str):
        raise UnauthorizedError("Invalid or expired token")

    now = datetime.now(timezone.utc)
    session = db.get(LoginSession, session_id)
    if (
        session is None
        or session.user_id != user_id
        or session.revoked_at is not None
        or session.expires_at <= now
        or not constant_time_equals(session.token_hash, fingerprint(jti))
    ):
        raise UnauthorizedError("Session is no longer valid")

    user = db.get(User, user_id)
    if user is None or not user.is_active:
        raise UnauthorizedError("Account is inactive or does not exist")

    if session.last_used_at is None or now - session.last_used_at > _LAST_USED_REFRESH:
        session.last_used_at = now
        db.commit()
    return AuthContext(user=user, session=session)


AuthCtx = Annotated[AuthContext, Depends(get_auth_context)]


def get_current_user(ctx: AuthCtx) -> User:
    return ctx.user


CurrentUser = Annotated[User, Depends(get_current_user)]


def require_admin(user: CurrentUser) -> User:
    if not user.is_admin:
        raise ForbiddenError("Administrator privileges required")
    return user


AdminUser = Annotated[User, Depends(require_admin)]


def get_registration_session(
    db: DbSession,
    authorization: Annotated[str | None, Header()] = None,
) -> RegistrationSession:
    invalid = UnauthorizedError(
        "Your registration session has expired. Please start again.",
        code="registration_session_invalid",
    )
    payload = decode_purpose_token(_bearer_token(authorization), REGISTRATION_PURPOSE)
    session_id = _as_uuid(payload.get("sub")) if payload else None
    if session_id is None:
        raise invalid
    session = db.get(RegistrationSession, session_id)
    if (
        session is None
        or session.completed_at is not None
        or session.expires_at <= datetime.now(timezone.utc)
        or session.phone != payload.get("phone")  # type: ignore[union-attr]  # payload is not None when session_id was parsed
    ):
        raise invalid
    return session


RegistrationSessionDep = Annotated[RegistrationSession, Depends(get_registration_session)]


@dataclass
class PasswordResetContext:
    user: User
    otp: OTPVerification


def get_password_reset_context(
    db: DbSession,
    authorization: Annotated[str | None, Header()] = None,
) -> PasswordResetContext:
    invalid = UnauthorizedError(
        "This password reset link has expired. Please start again.",
        code="reset_session_invalid",
    )
    payload = decode_purpose_token(_bearer_token(authorization), PASSWORD_RESET_PURPOSE)
    if not payload:
        raise invalid
    user_id, otp_id = _as_uuid(payload.get("sub")), _as_uuid(payload.get("oid"))
    if user_id is None or otp_id is None:
        raise invalid
    otp = db.get(OTPVerification, otp_id)
    user = db.get(User, user_id)
    if (
        otp is None
        or user is None
        or not user.is_active
        or otp.purpose != OTP_PURPOSE_PASSWORD_RESET
        or otp.phone != user.phone
        or otp.verified_at is None
        or otp.consumed_at is not None
        or otp.invalidated_at is not None
    ):
        raise invalid
    return PasswordResetContext(user=user, otp=otp)


PasswordResetCtx = Annotated[PasswordResetContext, Depends(get_password_reset_context)]
