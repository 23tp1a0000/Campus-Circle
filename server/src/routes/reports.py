import uuid
from typing import Annotated, Optional

from fastapi import APIRouter, Depends, File, Form, Query, Request, Response, UploadFile, status
from fastapi.exceptions import RequestValidationError
from pydantic import ValidationError

from src.core.dependencies import AdminUser, CurrentUser, DbSession
from src.core.exceptions import NotFoundError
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
from src.services.audit_service import log_event
from src.services.safety_evidence import validate_safety_evidence
from src.services.storage.base import StorageService
from src.services.storage.factory import get_storage_service

router = APIRouter(tags=["reports"])
Storage = Annotated[StorageService, Depends(get_storage_service)]


def _reason_for_safety_category(category: str) -> ReportReason:
    return {
        "SCAM": ReportReason.SCAM,
        "SCAM_FAKE_LISTING": ReportReason.FAKE_LISTING,
        "FAKE_LISTING": ReportReason.FAKE_LISTING,
        "HARASSMENT": ReportReason.HARASSMENT,
        "PROHIBITED_ITEM": ReportReason.PROHIBITED_ITEM,
        "BUG": ReportReason.OTHER,
        "OTHER": ReportReason.OTHER,
        "NO_SHOW_UNSAFE_MEETUP": ReportReason.OTHER,
    }[category]


@router.post(
    "/safety/reports",
    response_model=ReportOut,
    status_code=status.HTTP_201_CREATED,
    dependencies=[Depends(report_limiter)],
)
def create_safety_report(
    payload: SafetyReportCreateRequest, db: DbSession, user: CurrentUser
) -> ReportOut:
    report = Report(
        reported_by=user.id,
        reason=_reason_for_safety_category(payload.category),
        description=payload.description,
        safety_category=payload.category,
        target_reference=payload.target_reference,
        status=ReportStatus.PENDING,
    )
    db.add(report)
    db.commit()
    db.refresh(report)
    return ReportOut(
        id=report.id,
        reason=report.reason,
        description=report.description,
        safety_category=report.safety_category,
        target_reference=report.target_reference,
        status=report.status,
        created_at=report.created_at,
    )


@router.post(
    "/safety/incidents",
    response_model=ReportOut,
    status_code=status.HTTP_201_CREATED,
    dependencies=[Depends(report_limiter)],
)
def create_safety_incident(
    db: DbSession,
    user: CurrentUser,
    storage: Storage,
    category: Annotated[
        str,
        Form(
            pattern="^(SCAM|SCAM_FAKE_LISTING|FAKE_LISTING|HARASSMENT|PROHIBITED_ITEM|BUG|OTHER|NO_SHOW_UNSAFE_MEETUP)$"
        ),
    ],
    description: Annotated[str | None, Form(max_length=1000)] = None,
    target_reference: Annotated[str | None, Form(max_length=300)] = None,
    evidence: UploadFile | None = File(default=None),
) -> ReportOut:
    try:
        payload = SafetyReportCreateRequest(
            category=category,
            description=description.strip() if description is not None else None,
            target_reference=target_reference,
        )
    except ValidationError as exc:
        raise RequestValidationError(exc.errors()) from exc

    incident_id = uuid.uuid4()
    evidence_key = None
    report = Report(
        id=incident_id,
        reported_by=user.id,
        reason=_reason_for_safety_category(payload.category),
        description=payload.description,
        safety_category=payload.category,
        target_reference=payload.target_reference,
        status=ReportStatus.PENDING,
    )
    try:
        if evidence is not None and evidence.filename:
            image = validate_safety_evidence(evidence)
            evidence_key = f"safety-reports/{incident_id.hex}/evidence.jpg"
            storage.upload(image.content, evidence_key, image.content_type)
            report.evidence_storage_key = evidence_key
        db.add(report)
        db.commit()
        db.refresh(report)
    except Exception:
        db.rollback()
        if evidence_key:
            storage.delete(evidence_key)
        raise
    return ReportOut(
        id=report.id,
        reason=report.reason,
        description=report.description,
        safety_category=report.safety_category,
        target_reference=report.target_reference,
        has_evidence=bool(report.evidence_storage_key),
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


@router.get("/admin/reports/{report_id}/evidence")
def download_report_evidence(
    report_id: uuid.UUID,
    db: DbSession,
    admin: AdminUser,
    storage: Storage,
    request: Request,
) -> Response:
    report = db.get(Report, report_id)
    if report is None or not report.evidence_storage_key:
        raise NotFoundError("No safety evidence is attached to this report")
    try:
        content = storage.download(report.evidence_storage_key)
    except FileNotFoundError as exc:
        raise NotFoundError("Safety evidence was not found") from exc
    log_event(
        db,
        "SAFETY_EVIDENCE_VIEWED",
        request=request,
        user_id=admin.id,
        entity_type="report",
        entity_id=report.id,
        description="Admin viewed a private safety-report screenshot",
    )
    db.commit()
    return Response(
        content=content,
        media_type="image/jpeg",
        headers={
            "Cache-Control": "no-store",
            "Content-Disposition": 'inline; filename="safety-evidence.jpg"',
            "X-Content-Type-Options": "nosniff",
        },
    )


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
