import uuid
from datetime import datetime
from typing import Optional

from email_validator import EmailNotValidError, validate_email
from pydantic import BaseModel, ConfigDict, Field, field_validator, model_validator

from src.schemas.college import CollegeOut
from src.utils.validation import normalize_full_name

EMAIL_ERROR = "Please enter a valid email address."
BIO_MAX_LENGTH = 500


class DepartmentBrief(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: uuid.UUID
    name: str


class UserMeOut(BaseModel):
    """The signed-in user's own profile. Never includes password_hash, the full
    hall ticket number or the private college-ID storage key."""

    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    full_name: str
    username: str
    phone: str
    email: Optional[str] = None
    college_email_verified: bool = False
    profile_image_url: Optional[str] = None
    college: Optional[CollegeOut] = None
    department: Optional[DepartmentBrief] = None
    year_of_study: Optional[int] = None
    bio: Optional[str] = None
    verification_status: str
    is_verified: bool
    is_admin: bool
    # Shown only here, on the owner's own /users/me response — never on any
    # other user's public profile, listing, or search result.
    hall_ticket_number: Optional[str] = None
    created_at: Optional[datetime] = None


class UserProfileUpdateRequest(BaseModel):
    """Explicit allow-list of editable fields. Anything else (role, verification
    status, phone, college, hall ticket, image URL, user id ...) is rejected with
    a 422 instead of being silently ignored. A field sent as null is cleared,
    except full_name which is required."""

    model_config = ConfigDict(extra="forbid")

    full_name: Optional[str] = None
    email: Optional[str] = None
    department_id: Optional[uuid.UUID] = None
    year_of_study: Optional[int] = Field(default=None, ge=1, le=8)
    bio: Optional[str] = Field(default=None, max_length=BIO_MAX_LENGTH)

    @field_validator("full_name")
    @classmethod
    def _full_name(cls, value: Optional[str]) -> Optional[str]:
        return None if value is None else normalize_full_name(value)

    @field_validator("email")
    @classmethod
    def _email(cls, value: Optional[str]) -> Optional[str]:
        if value is None:
            return None
        value = value.strip()
        if not value:
            return None
        if len(value) > 255:
            raise ValueError(EMAIL_ERROR)
        try:
            return validate_email(value, check_deliverability=False).normalized.lower()
        except EmailNotValidError:
            raise ValueError(EMAIL_ERROR)

    @field_validator("bio")
    @classmethod
    def _bio(cls, value: Optional[str]) -> Optional[str]:
        return (value.strip() or None) if value is not None else None

    @model_validator(mode="after")
    def _full_name_not_null(self):
        if "full_name" in self.model_fields_set and self.full_name is None:
            raise ValueError("Please enter your full name.")
        return self


class ProfileListingPreview(BaseModel):
    id: uuid.UUID
    title: str
    price: float
    status: str
    primary_image_url: Optional[str] = None
    created_at: datetime


class ProfileSummaryOut(BaseModel):
    """Real counts for the signed-in user only — nothing is estimated or faked."""

    total_listings: int = 0
    active_listings: int = 0
    sold_listings: int = 0
    saved_items: int = 0
    ratings_count: int = 0
    rating_average: Optional[float] = None
    latest_listings: list[ProfileListingPreview] = []


class CollegeEmailOtpSendRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    email: str = Field(min_length=6, max_length=255)

    @field_validator("email")
    @classmethod
    def _college_email(cls, value: str) -> str:
        try:
            normalized = validate_email(
                value.strip(), check_deliverability=False
            ).normalized.lower()
        except EmailNotValidError:
            raise ValueError(EMAIL_ERROR)
        domain = normalized.rsplit("@", 1)[-1]
        if not (domain.endswith(".edu") or domain.endswith(".edu.in")):
            raise ValueError("Use a college email ending in .edu or .edu.in.")
        return normalized


class CollegeEmailOtpVerifyRequest(CollegeEmailOtpSendRequest):
    code: str = Field(pattern=r"^[0-9]{6}$")


class NotificationPreferencesOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    email_notifications: bool = True
    message_notifications: bool = True
    offer_notifications: bool = True
    social_notifications: bool = True
    marketing_notifications: bool = False


class NotificationPreferencesUpdateRequest(BaseModel):
    email_notifications: Optional[bool] = None
    message_notifications: Optional[bool] = None
    offer_notifications: Optional[bool] = None
    social_notifications: Optional[bool] = None
    marketing_notifications: Optional[bool] = None
