import uuid
from typing import Optional

from fastapi import APIRouter, Depends, Query, Request, status

from src.core.dependencies import AdminUser, CurrentUser, DbSession
from src.core.rate_limit import report_limiter
from src.models.report import Report, ReportReason, ReportStatus
from src.schemas.report import (
    AdminReportOut,
    AdminReportPageOut,
    AdminReportUpdateRequest,
    ReportCreateRequest,
    ReportOut,
    SafetyReportCreateRequest,
)
from src.services import report_service

router = APIRouter(tags=["reports"])


@router.post(
    "/safety/reports",
    response_model=ReportOut,
    status_code=status.HTTP_201_CREATED,
    dependencies=[Depends(report_limiter)],
)
def create_safety_report(
    payload: SafetyReportCreateRequest, db: DbSession, user: CurrentUser
) -> ReportOut:
    reason = {
        "SCAM": ReportReason.SCAM,
        "HARASSMENT": ReportReason.HARASSMENT,
        "PROHIBITED_ITEM": ReportReason.PROHIBITED_ITEM,
        "BUG": ReportReason.OTHER,
    }[payload.category]
    report = Report(
        reported_by=user.id,
        reason=reason,
        description=f"Safety category: {payload.category}\n{payload.description}",
        status=ReportStatus.PENDING,
    )
    db.add(report)
    db.commit()
    db.refresh(report)
    return ReportOut(
        id=report.id,
        reason=report.reason,
        description=report.description,
        status=report.status,
        created_at=report.created_at,
    )


@router.post(
    "/reports",
    response_model=ReportOut,
    status_code=status.HTTP_201_CREATED,
    dependencies=[Depends(report_limiter)],
)
def create_report(payload: ReportCreateRequest, db: DbSession, user: CurrentUser) -> ReportOut:
    return report_service.create_report(db, user, payload)


@router.get("/reports/mine", response_model=list[ReportOut])
def my_reports(db: DbSession, user: CurrentUser) -> list[ReportOut]:
    return report_service.my_reports(db, user)


@router.get("/admin/reports", response_model=AdminReportPageOut)
def admin_reports(
    db: DbSession,
    admin: AdminUser,
    status_filter: Optional[ReportStatus] = Query(default=None, alias="status"),
    limit: int = Query(default=30, ge=1, le=100),
    offset: int = Query(default=0, ge=0),
) -> AdminReportPageOut:
    return report_service.admin_list(db, status_filter, limit, offset)


@router.patch("/admin/reports/{report_id}", response_model=AdminReportOut)
def admin_update_report(
    report_id: uuid.UUID,
    payload: AdminReportUpdateRequest,
    db: DbSession,
    admin: AdminUser,
    request: Request,
) -> AdminReportOut:
    return report_service.admin_update(db, admin, report_id, payload, request)
