"""User reports about listings / students, and the admin moderation actions."""

import uuid
from datetime import datetime, timezone
from typing import Optional

from sqlalchemy import func, select
from sqlalchemy.orm import Session

from src.core.exceptions import ConflictError, NotFoundError, ValidationAppError
from src.models.listing import Listing, ListingStatus
from src.models.report import Report, ReportStatus
from src.models.user import User
from src.schemas.report import (
    AdminReportOut,
    AdminReportPageOut,
    AdminReportUpdateRequest,
    ReportCreateRequest,
    ReportOut,
)
from src.services import listing_service
from src.services.audit_service import log_event
from src.services.notification_service import notify

OPEN_STATUSES = (ReportStatus.PENDING, ReportStatus.UNDER_REVIEW)


def _user_name(db: Session, user_id: Optional[uuid.UUID]) -> Optional[str]:
    if user_id is None:
        return None
    user = db.get(User, user_id)
    return user.full_name if user else None


def _to_out(db: Session, report: Report) -> ReportOut:
    listing = db.get(Listing, report.listing_id) if report.listing_id else None
    return ReportOut(
        id=report.id,
        reason=report.reason,
        description=report.description,
        status=report.status,
        listing_id=report.listing_id,
        listing_title=listing.title if listing else None,
        reported_user_id=report.reported_user_id,
        reported_user_name=_user_name(db, report.reported_user_id),
        safety_category=report.safety_category,
        target_reference=report.target_reference,
        has_evidence=bool(report.evidence_storage_key),
        created_at=report.created_at,
    )


def create_report(db: Session, reporter: User, payload: ReportCreateRequest) -> ReportOut:
    if payload.listing_id is None and payload.reported_user_id is None:
        raise ValidationAppError("Choose a listing or a student to report.", code="no_target")

    reported_user_id = payload.reported_user_id
    if payload.listing_id is None and len(payload.description or "") > 500:
        raise ValidationAppError(
            "Student report details must be 500 characters or fewer.", code="description_too_long"
        )
    if payload.listing_id is not None:
        listing = listing_service.get_visible_listing(db, reporter, payload.listing_id)
        if listing.seller_id == reporter.id:
            raise ValidationAppError("You can't report your own listing.", code="own_listing")
        reported_user_id = listing.seller_id
        duplicate = db.execute(
            select(Report.id).where(
                Report.reported_by == reporter.id,
                Report.listing_id == listing.id,
                Report.status.in_(OPEN_STATUSES),
            )
        ).first()
        if duplicate is not None:
            raise ConflictError(
                "You've already reported this listing. Our team is reviewing it.",
                code="already_reported",
            )
    else:
        target = db.get(User, reported_user_id)
        if target is None or not target.is_active:
            raise NotFoundError("Student not found")
        if target.id == reporter.id:
            raise ValidationAppError("You can't report yourself.", code="self_report")
        duplicate = db.execute(
            select(Report.id).where(
                Report.reported_by == reporter.id,
                Report.reported_user_id == target.id,
                Report.listing_id.is_(None),
                Report.status.in_(OPEN_STATUSES),
            )
        ).first()
        if duplicate is not None:
            raise ConflictError(
                "You've already reported this student. Our team is reviewing it.",
                code="already_reported",
            )

    report = Report(
        reported_by=reporter.id,
        reported_user_id=reported_user_id,
        listing_id=payload.listing_id,
        reason=payload.reason,
        description=payload.description,
        status=ReportStatus.PENDING,
    )
    db.add(report)
    db.commit()
    db.refresh(report)
    return _to_out(db, report)


def my_reports(db: Session, reporter: User) -> list[ReportOut]:
    rows = (
        db.execute(
            select(Report)
            .where(Report.reported_by == reporter.id)
            .order_by(Report.created_at.desc())
            .limit(50)
        )
        .scalars()
        .all()
    )
    return [_to_out(db, r) for r in rows]


def _to_admin_out(db: Session, report: Report) -> AdminReportOut:
    base = _to_out(db, report)
    listing = db.get(Listing, report.listing_id) if report.listing_id else None
    return AdminReportOut(
        **base.model_dump(),
        reporter_id=report.reported_by,
        reporter_name=_user_name(db, report.reported_by),
        listing_status=listing.status.value if listing else None,
        reviewed_at=report.reviewed_at,
    )


def admin_list(
    db: Session, status: Optional[ReportStatus], limit: int, offset: int
) -> AdminReportPageOut:
    stmt = select(Report)
    if status is not None:
        stmt = stmt.where(Report.status == status)
    total = db.execute(select(func.count()).select_from(stmt.subquery())).scalar_one()
    rows = (
        db.execute(stmt.order_by(Report.created_at.desc()).offset(offset).limit(limit))
        .scalars()
        .all()
    )
    return AdminReportPageOut(items=[_to_admin_out(db, r) for r in rows], total=total)


def admin_update(
    db: Session, admin: User, report_id: uuid.UUID, payload: AdminReportUpdateRequest, request
) -> AdminReportOut:
    report = db.get(Report, report_id)
    if report is None:
        raise NotFoundError("Report not found")

    report.status = payload.status
    report.reviewed_by = admin.id
    report.reviewed_at = datetime.now(timezone.utc)

    if payload.remove_listing:
        if report.listing_id is None:
            raise ValidationAppError("This report is not about a listing.", code="no_listing")
        listing = db.get(Listing, report.listing_id)
        if listing is not None and listing.status != ListingStatus.REMOVED:
            listing.status = ListingStatus.REMOVED
            log_event(
                db,
                "LISTING_REMOVED_BY_ADMIN",
                request=request,
                user_id=admin.id,
                entity_type="listing",
                entity_id=listing.id,
                description=f"Removed after report {report.id}",
            )

    log_event(
        db,
        "REPORT_REVIEWED",
        request=request,
        user_id=admin.id,
        entity_type="report",
        entity_id=report.id,
        description=f"Status set to {payload.status.value}",
    )
    notify(
        db,
        recipient_id=report.reported_by,
        notification_type="report_update",
        message=f"Your report was updated: {payload.status.value.replace('_', ' ').lower()}.",
        listing_id=report.listing_id,
    )
    db.commit()
    db.refresh(report)
    return _to_admin_out(db, report)
