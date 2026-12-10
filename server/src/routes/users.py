import uuid
from datetime import datetime, timezone
from typing import Annotated

from fastapi import APIRouter, Depends, File, Request, Response, UploadFile
from fastapi.encoders import jsonable_encoder
from fastapi.responses import JSONResponse
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError

from src.core.dependencies import CurrentUser, DbSession
from src.core.exceptions import NotFoundError
from src.core.rate_limit import (
    avatar_media_limiter,
    chat_manage_limiter,
    college_id_upload_limiter,
    profile_photo_limiter,
)
from src.models.notification_preference import NotificationPreference
from src.models.report import Report
from src.models.user_block import UserBlock
from src.schemas.listing import PublicProfileOut
from src.schemas.messaging import BlockedUserOut, BlockOut
from src.schemas.user import (
    CollegeEmailOtpSendRequest,
    CollegeEmailOtpVerifyRequest,
    DepartmentBrief,
    NotificationPreferencesOut,
    NotificationPreferencesUpdateRequest,
    ProfileSummaryOut,
    UserMeOut,
    UserProfileUpdateRequest,
)
from src.services import college_email_service, listing_service, messaging_service, profile_service
from src.services.audit_service import log_event
from src.services.image_validation import validate_college_id_image
from src.services.profile_image_validation import validate_profile_image
from src.services.storage.base import StorageService
from src.services.storage.factory import get_storage_service

router = APIRouter(prefix="/users", tags=["users"])

Storage = Annotated[StorageService, Depends(get_storage_service)]


def get_or_create_notification_preferences(db: DbSession, user_id) -> NotificationPreference:
    preference = db.execute(
        select(NotificationPreference).where(NotificationPreference.user_id == user_id)
    ).scalar_one_or_none()
    if preference is not None:
        return preference

    preference = NotificationPreference(user_id=user_id)
    db.add(preference)
    try:
        db.flush()
    except IntegrityError:
        db.rollback()
        return db.execute(
            select(NotificationPreference).where(NotificationPreference.user_id == user_id)
        ).scalar_one()
    return preference


# ------------------------------------------------------------------- profile
@router.get("/me", response_model=UserMeOut)
def read_current_user(user: CurrentUser) -> UserMeOut:
    return profile_service.to_profile_out(user)


@router.patch("/me", response_model=UserMeOut)
def update_current_user(
    user: CurrentUser, payload: UserProfileUpdateRequest, db: DbSession
) -> UserMeOut:
    updated = profile_service.update_profile(db, user, payload)
    return profile_service.to_profile_out(updated)


@router.get("/me/departments", response_model=list[DepartmentBrief])
def read_college_departments(user: CurrentUser, db: DbSession) -> list[DepartmentBrief]:
    """Departments of the signed-in user's own college (used by the profile form)."""
    return [
        DepartmentBrief.model_validate(row)
        for row in profile_service.list_college_departments(db, user)
    ]


@router.get("/me/summary", response_model=ProfileSummaryOut)
def read_profile_summary(user: CurrentUser, db: DbSession) -> ProfileSummaryOut:
    return profile_service.get_profile_summary(db, user)


# --------------------------------------------------------------- profile photo
@router.post("/me/photo", response_model=UserMeOut, dependencies=[Depends(profile_photo_limiter)])
def upload_profile_photo(
    user: CurrentUser, db: DbSession, storage: Storage, file: UploadFile = File(...)
) -> UserMeOut:
    image = validate_profile_image(file)
    updated = profile_service.set_profile_photo(db, user, image, storage)
    return profile_service.to_profile_out(updated)


@router.delete("/me/photo", response_model=UserMeOut, dependencies=[Depends(profile_photo_limiter)])
def delete_profile_photo(user: CurrentUser, db: DbSession, storage: Storage) -> UserMeOut:
    updated = profile_service.remove_profile_photo(db, user, storage)
    return profile_service.to_profile_out(updated)


def _read_my_college_id(
    user: CurrentUser, db: DbSession, storage: Storage, request: Request, side: str
) -> Response:
    """The signed-in student's own submitted college-ID evidence. This is never
    a public URL — only the owner's own authenticated request can reach it, the
    same private object an admin reviews at /admin/verification. It is not
    cached by the browser or any intermediary."""
    storage_key = (
        user.college_id_card_back_storage_key
        if side == "back"
        else user.college_id_card_storage_key
    )
    if not storage_key:
        raise NotFoundError("No college ID on file for this account")
    try:
        content = storage.download(storage_key=storage_key)
    except FileNotFoundError:
        raise NotFoundError("No college ID on file for this account")
    log_event(
        db,
        "COLLEGE_ID_VIEWED",
        request=request,
        user_id=user.id,
        entity_type="user",
        entity_id=user.id,
        description="Owner viewed their own submitted ID",
    )
    db.commit()
    return Response(
        content=content,
        media_type="image/jpeg",
        headers={
            "Cache-Control": "no-store",
            "Content-Disposition": 'inline; filename="college-id.jpg"',
        },
    )


@router.get("/me/college-id")
def read_my_college_id(
    user: CurrentUser, db: DbSession, storage: Storage, request: Request
) -> Response:
    return _read_my_college_id(user, db, storage, request, "front")


@router.get("/me/college-id/back")
def read_my_college_id_back(
    user: CurrentUser, db: DbSession, storage: Storage, request: Request
) -> Response:
    return _read_my_college_id(user, db, storage, request, "back")


@router.put(
    "/me/college-id",
    response_model=UserMeOut,
    dependencies=[Depends(college_id_upload_limiter)],
)
def submit_my_college_id(
    user: CurrentUser,
    db: DbSession,
    storage: Storage,
    request: Request,
    front_file: UploadFile = File(...),
    back_file: UploadFile = File(...),
) -> UserMeOut:
    front_image = validate_college_id_image(front_file)
    back_image = validate_college_id_image(back_file)
    front_key = f"verification/{user.id}/{uuid.uuid4().hex}_front.jpg"
    back_key = f"verification/{user.id}/{uuid.uuid4().hex}_back.jpg"
    old_keys: tuple[str | None, ...] = (
        user.college_id_card_storage_key,
        user.college_id_card_back_storage_key,
    )
    uploaded_keys = []

    try:
        storage.upload(
            file_bytes=front_image.content,
            storage_key=front_key,
            content_type=front_image.content_type,
        )
        uploaded_keys.append(front_key)
        storage.upload(
            file_bytes=back_image.content,
            storage_key=back_key,
            content_type=back_image.content_type,
        )
        uploaded_keys.append(back_key)
        user.college_id_card_storage_key = front_key
        user.college_id_card_back_storage_key = back_key
        user.verification_status = "PENDING"
        user.is_verified = False
        log_event(
            db,
            "COLLEGE_ID_RESUBMITTED",
            request=request,
            user_id=user.id,
            entity_type="user",
            entity_id=user.id,
            description="Student submitted front and back of college ID for review",
        )
        db.commit()
        db.refresh(user)
    except Exception:
        db.rollback()
        for storage_key in uploaded_keys:
            storage.delete(storage_key=storage_key)
        raise

    for old_key in old_keys:
        if old_key:
            storage.delete(storage_key=old_key)
    return profile_service.to_profile_out(user)


@router.get(
    "/avatars/{user_id}/{filename}",
    include_in_schema=False,
    dependencies=[Depends(avatar_media_limiter)],
)
def serve_avatar(user_id: uuid.UUID, filename: str, storage: Storage) -> Response:
    """Profile photos are public by design (they appear next to listings and in
    the app header, where an <img> tag cannot send a bearer token). Only files
    under avatars/<user>/<generated-name>.jpg are reachable — never the private
    college-ID evidence, which lives under a different key and is admin-only."""
    if not profile_service.is_valid_avatar_filename(filename):
        raise NotFoundError("Image not found")
    try:
        content = storage.download(
            storage_key=profile_service.avatar_storage_key(user_id, filename)
        )
    except (FileNotFoundError, ValueError):
        raise NotFoundError("Image not found")
    return Response(
        content=content,
        media_type="image/jpeg",
        headers={"Cache-Control": "public, max-age=31536000, immutable"},
    )


# --------------------------------------------------------------- preferences
@router.get("/me/preferences", response_model=NotificationPreferencesOut)
def read_notification_preferences(user: CurrentUser, db: DbSession) -> NotificationPreferencesOut:
    # Read-only: do not create a row on a GET. The PATCH handler materialises the
    # preference on first update via get_or_create_notification_preferences.
    preference = db.execute(
        select(NotificationPreference).where(NotificationPreference.user_id == user.id)
    ).scalar_one_or_none()
    if preference is None:
        # Return the documented defaults without persisting anything.
        return NotificationPreferencesOut()
    return NotificationPreferencesOut.model_validate(preference)


@router.patch("/me/preferences", response_model=NotificationPreferencesOut)
def update_notification_preferences(
    user: CurrentUser, payload: NotificationPreferencesUpdateRequest, db: DbSession
) -> NotificationPreferencesOut:
    preference = get_or_create_notification_preferences(db, user.id)
    for field, value in payload.model_dump(exclude_none=True).items():
        setattr(preference, field, value)
    db.commit()
    db.refresh(preference)
    return NotificationPreferencesOut.model_validate(preference)


# -------------------------------------------------------------- email linking
@router.post("/me/college-email/send-otp")
def send_college_email_code(
    payload: CollegeEmailOtpSendRequest, user: CurrentUser, db: DbSession
) -> dict:
    return college_email_service.send_college_email_otp(db, user, payload.email)


@router.post("/me/college-email/verify-otp", response_model=UserMeOut)
def verify_college_email_code(
    payload: CollegeEmailOtpVerifyRequest, user: CurrentUser, db: DbSession
) -> UserMeOut:
    updated = college_email_service.verify_college_email_otp(db, user, payload.email, payload.code)
    return profile_service.to_profile_out(updated)


@router.get("/me/export")
def export_current_user_data(user: CurrentUser, db: DbSession) -> JSONResponse:
    """Download a privacy-conscious JSON export of the caller's account data."""
    preferences = db.execute(
        select(NotificationPreference).where(NotificationPreference.user_id == user.id)
    ).scalar_one_or_none()
    blocks = (
        db.execute(
            select(UserBlock)
            .where(UserBlock.blocker_id == user.id)
            .order_by(UserBlock.created_at.desc())
        )
        .scalars()
        .all()
    )
    reports = (
        db.execute(
            select(Report).where(Report.reported_by == user.id).order_by(Report.created_at.desc())
        )
        .scalars()
        .all()
    )
    payload = {
        "exported_at": datetime.now(timezone.utc),
        "account": {
            "id": user.id,
            "full_name": user.full_name,
            "username": user.username,
            "email": user.email,
            "college_email_verified": user.college_email_verified,
            "phone": user.phone,
            "verification_status": user.verification_status,
            "is_verified": user.is_verified,
            "created_at": user.created_at,
        },
        "notification_preferences": (
            {
                "email_notifications": preferences.email_notifications,
                "message_notifications": preferences.message_notifications,
                "offer_notifications": preferences.offer_notifications,
                "social_notifications": preferences.social_notifications,
                "marketing_notifications": preferences.marketing_notifications,
            }
            if preferences
            else NotificationPreferencesOut().model_dump()
        ),
        "blocked_user_ids": [block.blocked_id for block in blocks],
        "reports": [
            {
                "id": report.id,
                "reason": report.reason.value,
                "description": report.description,
                "safety_category": report.safety_category,
                "target_reference": report.target_reference,
                "status": report.status.value,
                "created_at": report.created_at,
            }
            for report in reports
        ],
        "note": "Private college ID images, password hashes, session tokens, and hall ticket numbers are excluded.",
    }
    return JSONResponse(
        content=jsonable_encoder(payload),
        headers={
            "Content-Disposition": 'attachment; filename="campuscircle-account-data.json"',
            "Cache-Control": "no-store",
        },
    )


# -------------------------------------------------------------------- blocks
@router.get("/me/blocks", response_model=list[BlockedUserOut])
def read_my_blocks(user: CurrentUser, db: DbSession) -> list[BlockedUserOut]:
    return messaging_service.list_blocks(db, user)


@router.post(
    "/{user_id}/block", response_model=BlockOut, dependencies=[Depends(chat_manage_limiter)]
)
def block_student(user_id: uuid.UUID, user: CurrentUser, db: DbSession) -> BlockOut:
    messaging_service.block_user(db, user, user_id)
    return BlockOut(user_id=user_id, blocked=True)


@router.delete(
    "/{user_id}/block", response_model=BlockOut, dependencies=[Depends(chat_manage_limiter)]
)
def unblock_student(user_id: uuid.UUID, user: CurrentUser, db: DbSession) -> BlockOut:
    messaging_service.unblock_user(db, user, user_id)
    return BlockOut(user_id=user_id, blocked=False)


# ---------------------------------------------------------- public student page
@router.get("/{user_id}", response_model=PublicProfileOut)
def read_public_profile(user_id: uuid.UUID, user: CurrentUser, db: DbSession) -> PublicProfileOut:
    """What another student on the same campus may see: name, photo, college,
    verification badge and their active listings. No phone, email or ID data."""
    return listing_service.public_profile(db, user, user_id)
