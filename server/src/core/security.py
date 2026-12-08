"""
Password hashing, token utilities and secret-derived digests.

- Argon2 is used for password hashing (never store plaintext passwords).
- Access tokens carry `type=access`; registration / password-reset tokens carry
  `type=purpose` plus a `purpose` claim. Protected APIs only accept access
  tokens, so a purpose token can never be replayed as a login token.
"""

import hashlib
import hmac
from datetime import datetime, timedelta, timezone
from typing import Any, Optional

from argon2 import PasswordHasher
from argon2.exceptions import InvalidHashError, VerificationError
from jose import JWTError, jwt

from src.core.config import settings

_hasher = PasswordHasher()

ACCESS_TOKEN_TYPE = "access"
PURPOSE_TOKEN_TYPE = "purpose"


def hash_password(plain_password: str) -> str:
    return _hasher.hash(plain_password)


def verify_password(plain_password: str, password_hash: str) -> bool:
    try:
        return _hasher.verify(password_hash, plain_password)
    except (VerificationError, InvalidHashError):
        return False


def fingerprint(value: str) -> str:
    """SHA-256 hex digest — used for token identifiers stored in the database."""
    return hashlib.sha256(value.encode("utf-8")).hexdigest()


def keyed_digest(*parts: str) -> str:
    """HMAC-SHA256 keyed with SECRET_KEY.

    Used for OTP codes (a 6-digit space is trivially brute-forced from a plain
    hash) and for throttling identifiers so raw phone numbers are not kept.
    """
    message = ":".join(parts).encode("utf-8")
    return hmac.new(settings.SECRET_KEY.encode("utf-8"), message, hashlib.sha256).hexdigest()


def constant_time_equals(a: str, b: str) -> bool:
    return hmac.compare_digest(a.encode("utf-8"), b.encode("utf-8"))


def _encode(claims: dict[str, Any]) -> str:
    return jwt.encode(claims, settings.SECRET_KEY, algorithm=settings.JWT_ALGORITHM)


def _decode(token: str) -> Optional[dict[str, Any]]:
    try:
        return jwt.decode(token, settings.SECRET_KEY, algorithms=[settings.JWT_ALGORITHM])
    except JWTError:
        return None


def create_access_token(subject: str, extra_claims: Optional[dict[str, Any]] = None) -> str:
    expire = datetime.now(timezone.utc) + timedelta(minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES)
    claims: dict[str, Any] = {"sub": subject, "exp": expire, "type": ACCESS_TOKEN_TYPE}
    if extra_claims:
        claims.update(extra_claims)
    return _encode(claims)


def decode_access_token(token: str) -> Optional[dict[str, Any]]:
    payload = _decode(token)
    if not payload or payload.get("type") != ACCESS_TOKEN_TYPE or "sub" not in payload:
        return None
    return payload


def create_purpose_token(
    subject: str, purpose: str, expires_minutes: int, extra_claims: Optional[dict[str, Any]] = None
) -> str:
    expire = datetime.now(timezone.utc) + timedelta(minutes=expires_minutes)
    claims: dict[str, Any] = {
        "sub": subject,
        "exp": expire,
        "type": PURPOSE_TOKEN_TYPE,
        "purpose": purpose,
    }
    if extra_claims:
        claims.update(extra_claims)
    return _encode(claims)


def decode_purpose_token(token: str, purpose: str) -> Optional[dict[str, Any]]:
    payload = _decode(token)
    if (
        not payload
        or payload.get("type") != PURPOSE_TOKEN_TYPE
        or payload.get("purpose") != purpose
        or "sub" not in payload
    ):
        return None
    return payload
