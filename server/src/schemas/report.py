import uuid
from datetime import datetime
from typing import Optional

from pydantic import BaseModel, ConfigDict, Field, field_validator

from src.models.report import ReportReason, ReportStatus

REPORT_DESCRIPTION_MAX = 1000


class SafetyReportCreateRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    category: str = Field(
        pattern="^(SCAM|SCAM_FAKE_LISTING|FAKE_LISTING|HARASSMENT|PROHIBITED_ITEM|BUG|OTHER|NO_SHOW_UNSAFE_MEETUP)$"
    )
    description: Optional[str] = Field(default=None, max_length=REPORT_DESCRIPTION_MAX)
    target_reference: Optional[str] = Field(default=None, max_length=300)

    @field_validator("description")
    @classmethod
    def _safety_description(cls, value: Optional[str]) -> Optional[str]:
        if value is None:
            return None
        value = value.strip()
        if value and len(value) < 8:
            raise ValueError(
                "Please provide at least 8 characters of detail, or leave the field blank."
            )
        return value or None

    @field_validator("target_reference")
    @classmethod
    def _target_reference(cls, value: Optional[str]) -> Optional[str]:
        return value.strip() or None if value is not None else None


class ReportCreateRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    listing_id: Optional[uuid.UUID] = None
    reported_user_id: Optional[uuid.UUID] = None
    reason: ReportReason
    description: Optional[str] = Field(default=None, max_length=REPORT_DESCRIPTION_MAX)

    @field_validator("description")
    @classmethod
    def _strip(cls, value: Optional[str]) -> Optional[str]:
        return (value.strip() or None) if value is not None else None


class ReportOut(BaseModel):
    id: uuid.UUID
    reason: ReportReason
    description: Optional[str] = None
    status: ReportStatus
    listing_id: Optional[uuid.UUID] = None
    listing_title: Optional[str] = None
    reported_user_id: Optional[uuid.UUID] = None
    reported_user_name: Optional[str] = None
    safety_category: Optional[str] = None
    target_reference: Optional[str] = None
    has_evidence: bool = False
    created_at: datetime


class AdminReportOut(ReportOut):
    reporter_id: uuid.UUID
    reporter_name: Optional[str] = None
    listing_status: Optional[str] = None
    reviewed_at: Optional[datetime] = None


class AdminReportUpdateRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    status: ReportStatus
    remove_listing: bool = False


class AdminReportPageOut(BaseModel):
    items: list[AdminReportOut]
    total: int
