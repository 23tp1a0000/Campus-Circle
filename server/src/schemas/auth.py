import uuid
from typing import Optional

from pydantic import BaseModel, ConfigDict, Field, field_validator, model_validator

from src.utils.validation import (
    PASSWORD_MISMATCH_ERROR,
    normalize_full_name,
    normalize_hall_ticket,
    normalize_indian_phone,
    validate_password_strength,
)


class _Strict(BaseModel):
    """Unknown fields (e.g. is_verified, user_id) are rejected, never ignored."""

    model_config = ConfigDict(extra="forbid")


class PhoneRequest(_Strict):
    phone: str = Field(..., max_length=20)

    @field_validator("phone")
    @classmethod
    def _normalize_phone(cls, value: str) -> str:
        return normalize_indian_phone(value)


class SendOTPRequest(PhoneRequest):
    pass


class VerifyOTPRequest(PhoneRequest):
    otp_code: str = Field(..., pattern=r"^\d{6}$")


class SendOTPResponse(BaseModel):
    message: str
    resend_after_seconds: int
    expires_in_seconds: int


class RegistrationTokenResponse(BaseModel):
    registration_token: str
    token_type: str = "registration"
    expires_in: int


class RegistrationSessionOut(BaseModel):
    phone: str
    id_card_uploaded: bool
    id_card_size_bytes: Optional[int] = None
    expires_in: int


class IdCardUploadResponse(BaseModel):
    uploaded: bool = True
    size_bytes: int


class RegisterRequest(_Strict):
    full_name: str
    hall_ticket_number: str
    college_id: uuid.UUID
    password: str = Field(..., max_length=128)
    confirm_password: str = Field(..., max_length=128)

    @field_validator("full_name")
    @classmethod
    def _full_name(cls, value: str) -> str:
        return normalize_full_name(value)

    @field_validator("hall_ticket_number")
    @classmethod
    def _hall_ticket(cls, value: str) -> str:
        return normalize_hall_ticket(value)

    @field_validator("password")
    @classmethod
    def _password(cls, value: str) -> str:
        return validate_password_strength(value)

    @model_validator(mode="after")
    def _passwords_match(self):
        if self.password != self.confirm_password:
            raise ValueError(PASSWORD_MISMATCH_ERROR)
        return self


class RegisterResponse(BaseModel):
    message: str
    verification_status: str


class LoginRequest(_Strict):
    phone: str = Field(..., max_length=20)
    password: str = Field(..., min_length=1, max_length=128)

    @field_validator("phone")
    @classmethod
    def _normalize_phone(cls, value: str) -> str:
        return normalize_indian_phone(value)


class LoginResponse(BaseModel):
    """Non-sensitive login metadata; the access token is delivered only by cookie."""

    message: str = "Login successful."
    expires_in: int


class PasswordResetTokenResponse(BaseModel):
    reset_token: str
    token_type: str = "password_reset"
    expires_in: int


class PasswordResetCompleteRequest(_Strict):
    password: str = Field(..., max_length=128)
    confirm_password: str = Field(..., max_length=128)

    @field_validator("password")
    @classmethod
    def _password(cls, value: str) -> str:
        return validate_password_strength(value)

    @model_validator(mode="after")
    def _passwords_match(self):
        if self.password != self.confirm_password:
            raise ValueError(PASSWORD_MISMATCH_ERROR)
        return self


class MessageResponse(BaseModel):
    message: str
