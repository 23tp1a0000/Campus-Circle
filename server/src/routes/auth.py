"""
Authentication routes: registration (mobile -> OTP -> ID upload -> account),
login/logout and password reset. Business rules live in src/services.
"""

import secrets
from datetime import datetime, timezone
from typing import Annotated

from fastapi import APIRouter, BackgroundTasks, Depends, File, Request, Response, UploadFile, status

from src.core.config import settings
from src.core.dependencies import AuthCtx, DbSession, PasswordResetCtx, RegistrationSessionDep
from src.core.rate_limit import (
    login_limiter,
    register_limiter,
    reset_complete_limiter,
    reset_send_limiter,
    reset_verify_limiter,
    send_otp_limiter,
    verify_otp_limiter,
)
from src.middleware.csrf import CSRF_COOKIE
from src.schemas.auth import (
    IdCardUploadResponse,
    LoginRequest,
    LoginResponse,
    MessageResponse,
    PasswordResetCompleteRequest,
    PasswordResetTokenResponse,
    PhoneRequest,
    RegisterRequest,
    RegisterResponse,
    RegistrationSessionOut,
    RegistrationTokenResponse,
    SendOTPRequest,
    SendOTPResponse,
    VerifyOTPRequest,
)
from src.services import auth_service
from src.services.image_validation import validate_college_id_image
from src.services.storage.base import StorageService
from src.services.storage.factory import get_storage_service

router = APIRouter(prefix="/auth", tags=["auth"])

Storage = Annotated[StorageService, Depends(get_storage_service)]

PASSWORD_RESET_GENERIC_MESSAGE = (
    "If an account is associated with this number, a verification code has been sent."
)


# ------------------------------ registration ------------------------------ #
@router.post("/send-otp", response_model=SendOTPResponse, dependencies=[Depends(send_otp_limiter)])
def send_registration_otp(
    payload: SendOTPRequest, db: DbSession, request: Request
) -> SendOTPResponse:
    result = auth_service.start_registration_otp(db, payload.phone, request)
    return SendOTPResponse(
        message="Verification code sent.",
        resend_after_seconds=result.resend_after_seconds,
        expires_in_seconds=settings.OTP_EXPIRY_SECONDS,
    )


@router.post(
    "/verify-otp",
    response_model=RegistrationTokenResponse,
    dependencies=[Depends(verify_otp_limiter)],
)
def verify_registration_otp(
    payload: VerifyOTPRequest, db: DbSession, storage: Storage, request: Request
) -> RegistrationTokenResponse:
    token, expires_in = auth_service.verify_registration_otp(
        db, payload.phone, payload.otp_code, storage, request
    )
    return RegistrationTokenResponse(registration_token=token, expires_in=expires_in)


@router.get("/register/session", response_model=RegistrationSessionOut)
def get_registration_session_state(session: RegistrationSessionDep) -> RegistrationSessionOut:
    remaining = int((session.expires_at - datetime.now(timezone.utc)).total_seconds())
    return RegistrationSessionOut(
        phone=session.phone,
        id_card_uploaded=session.id_card_storage_key is not None,
        id_card_size_bytes=session.id_card_size_bytes,
        expires_in=max(0, remaining),
    )


@router.post(
    "/register/id-card",
    response_model=IdCardUploadResponse,
    dependencies=[Depends(register_limiter)],
)
def upload_college_id(
    session: RegistrationSessionDep,
    db: DbSession,
    storage: Storage,
    request: Request,
    file: UploadFile = File(...),
) -> IdCardUploadResponse:
    image = validate_college_id_image(file)
    size = auth_service.store_registration_id_card(db, session, image, storage, request)
    return IdCardUploadResponse(size_bytes=size)


@router.delete("/register/id-card", status_code=status.HTTP_204_NO_CONTENT)
def remove_college_id(session: RegistrationSessionDep, db: DbSession, storage: Storage) -> Response:
    auth_service.remove_registration_id_card(db, session, storage)
    return Response(status_code=status.HTTP_204_NO_CONTENT)


@router.post(
    "/register",
    response_model=RegisterResponse,
    status_code=status.HTTP_201_CREATED,
    dependencies=[Depends(register_limiter)],
)
def register(
    payload: RegisterRequest,
    session: RegistrationSessionDep,
    db: DbSession,
    storage: Storage,
    request: Request,
) -> RegisterResponse:
    user = auth_service.complete_registration(db, session, payload, storage, request)
    return RegisterResponse(
        message="Your CampusCircle account has been created successfully.",
        verification_status=user.verification_status,
    )


# ---------------------------- login / logout ------------------------------ #
@router.get("/csrf", include_in_schema=False)
def csrf_token(response: Response) -> dict[str, int | str]:
    """Issue a session-independent double-submit token for browser clients."""
    token = secrets.token_urlsafe(32)
    response.set_cookie(
        CSRF_COOKIE,
        token,
        max_age=3600,
        httponly=True,
        secure=settings.is_production,
        samesite=settings.AUTH_COOKIE_SAMESITE.lower(),
        path="/",
    )
    response.headers["Cache-Control"] = "no-store"
    return {"csrf_token": token, "expires_in": 3600}


@router.post("/login", response_model=LoginResponse, dependencies=[Depends(login_limiter)])
def login(
    payload: LoginRequest, db: DbSession, request: Request, response: Response
) -> LoginResponse:
    token, expires_in = auth_service.login(db, payload.phone, payload.password, request)
    response.set_cookie(
        settings.AUTH_COOKIE_NAME,
        token,
        max_age=expires_in,
        httponly=True,
        secure=settings.is_production,
        samesite=settings.AUTH_COOKIE_SAMESITE.lower(),
        path=settings.API_V1_PREFIX,
    )
    response.headers["Cache-Control"] = "no-store"
    return LoginResponse(expires_in=expires_in)


@router.post("/logout", status_code=status.HTTP_204_NO_CONTENT)
def logout(ctx: AuthCtx, db: DbSession, request: Request, response: Response) -> Response:
    auth_service.logout(db, ctx, request)
    response.delete_cookie(
        settings.AUTH_COOKIE_NAME,
        path=settings.API_V1_PREFIX,
        secure=settings.is_production,
        httponly=True,
        samesite=settings.AUTH_COOKIE_SAMESITE.lower(),
    )
    response.delete_cookie(
        CSRF_COOKIE,
        path="/",
        secure=settings.is_production,
        httponly=True,
        samesite=settings.AUTH_COOKIE_SAMESITE.lower(),
    )
    response.status_code = status.HTTP_204_NO_CONTENT
    response.body = b""
    return response


# ----------------------------- password reset ----------------------------- #
@router.post(
    "/password-reset/send-otp",
    response_model=MessageResponse,
    dependencies=[Depends(reset_send_limiter)],
)
def password_reset_send_otp(payload: PhoneRequest, background: BackgroundTasks) -> MessageResponse:
    # Always the same response; the work happens after it is sent.
    background.add_task(auth_service.process_password_reset_otp_request, payload.phone)
    return MessageResponse(message=PASSWORD_RESET_GENERIC_MESSAGE)


@router.post(
    "/password-reset/verify-otp",
    response_model=PasswordResetTokenResponse,
    dependencies=[Depends(reset_verify_limiter)],
)
def password_reset_verify_otp(
    payload: VerifyOTPRequest, db: DbSession, request: Request
) -> PasswordResetTokenResponse:
    token, expires_in = auth_service.verify_password_reset_otp(
        db, payload.phone, payload.otp_code, request
    )
    return PasswordResetTokenResponse(reset_token=token, expires_in=expires_in)


@router.post(
    "/password-reset/complete",
    response_model=MessageResponse,
    dependencies=[Depends(reset_complete_limiter)],
)
def password_reset_complete(
    payload: PasswordResetCompleteRequest, ctx: PasswordResetCtx, db: DbSession, request: Request
) -> MessageResponse:
    auth_service.complete_password_reset(db, ctx, payload.password, request)
    return MessageResponse(message="Your password has been updated. Please log in.")
