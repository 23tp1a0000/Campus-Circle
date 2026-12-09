"""
Profile business logic for the signed-in user.

Every function receives the authenticated User resolved server-side from the
access token. No user id from the client is ever used to decide whose profile
is read or written.
"""

import re
import uuid
from typing import Optional

from sqlalchemy import func, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session, selectinload

from src.core.config import settings
from src.core.exceptions import ConflictError, InternalAppError, ValidationAppError
from src.core.logging import get_logger
from src.models.department import Department
from src.models.favorite import Favorite
from src.models.listing import Listing, ListingStatus
from src.models.review import Review
from src.models.user import User
from src.schemas.user import (
    ProfileListingPreview,
    ProfileSummaryOut,
    UserMeOut,
    UserProfileUpdateRequest,
)
from src.services.profile_image_validation import ValidatedImage
from src.services.storage.base import StorageService

logger = get_logger("profile")

LATEST_LISTINGS_LIMIT = 3
_AVATAR_FILENAME = re.compile(r"^[0-9a-f]{32}\.jpg$")


# --------------------------------------------------------------------- output
def to_profile_out(user: User) -> UserMeOut:
    """The hall ticket number is included as-is here: /users/me is resolved
    solely from the caller's own access token (src/core/dependencies.py), so
    this response is only ever returned to the account owner, never to any
    other user, listing, or search result."""
    out = UserMeOut.model_validate(user)
    out.hall_ticket_number = user.hall_ticket_number
    return out


# --------------------------------------------------------------------- update
def list_college_departments(db: Session, user: User) -> list[Department]:
    if user.college_id is None:
        return []
    stmt = (
        select(Department)
        .where(Department.college_id == user.college_id, Department.is_active.is_(True))
        .order_by(Department.name)
    )
    return list(db.execute(stmt).scalars().all())


def update_profile(db: Session, user: User, payload: UserProfileUpdateRequest) -> User:
    changes = payload.model_dump(exclude_unset=True)

    if "department_id" in changes and changes["department_id"] is not None:
        department = db.get(Department, changes["department_id"])
        if (
            department is None
            or not department.is_active
            or user.college_id is None
            or department.college_id != user.college_id
        ):
            raise ValidationAppError(
                "Please choose a department from your college's list.", code="invalid_department"
            )

    email = changes.get("email")
    if "email" in changes and email:
        taken = db.execute(
            select(User.id).where(func.lower(User.email) == email, User.id != user.id)
        ).first()
        if taken is not None:
            raise ConflictError(
                "This email is already used by another account.", code="email_taken"
            )

    email_changed = "email" in changes and changes["email"] != user.email
    for field, value in changes.items():
        setattr(user, field, value)
    if email_changed:
        # Profile edits may save an address, but only the OTP flow can verify it.
        user.college_email_verified = False

    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise ConflictError("This email is already used by another account.", code="email_taken")
    db.refresh(user)
    return user


# ---------------------------------------------------------------------- photo
def avatar_public_path(user_id: uuid.UUID, filename: str) -> str:
    return f"{settings.API_V1_PREFIX}/users/avatars/{user_id}/{filename}"


def avatar_storage_key(user_id: uuid.UUID, filename: str) -> str:
    return f"avatars/{user_id}/{filename}"


def is_valid_avatar_filename(filename: str) -> bool:
    return bool(_AVATAR_FILENAME.match(filename))


def _current_avatar_key(user: User) -> Optional[str]:
    """Storage key behind the user's saved photo URL — only if it is one of ours."""
    url = user.profile_image_url or ""
    prefix = f"{settings.API_V1_PREFIX}/users/avatars/{user.id}/"
    if not url.startswith(prefix):
        return None
    filename = url[len(prefix) :]
    return avatar_storage_key(user.id, filename) if is_valid_avatar_filename(filename) else None


def _delete_quietly(storage: StorageService, key: Optional[str]) -> None:
    if not key:
        return
    try:
        storage.delete(storage_key=key)
    except Exception:  # cleanup is best-effort; never fail the request over it
        logger.warning("Could not delete stored profile photo %s", key)


def set_profile_photo(
    db: Session, user: User, image: ValidatedImage, storage: StorageService
) -> User:
    filename = f"{uuid.uuid4().hex}{image.extension}"  # server-generated, never client-supplied
    new_key = avatar_storage_key(user.id, filename)
    old_key = _current_avatar_key(user)

    try:
        storage.upload(
            file_bytes=image.content, storage_key=new_key, content_type=image.content_type
        )
    except Exception:
        logger.exception("Profile photo upload to storage failed")
        raise InternalAppError(
            "We couldn't save your photo. Please try again.", code="upload_failed"
        )

    user.profile_image_url = avatar_public_path(user.id, filename)
    try:
        db.commit()
    except Exception:
        db.rollback()
        _delete_quietly(storage, new_key)
        logger.exception("Profile photo DB update failed")
        raise InternalAppError(
            "We couldn't save your photo. Please try again.", code="upload_failed"
        )

    db.refresh(user)
    _delete_quietly(storage, old_key)
    return user


def remove_profile_photo(db: Session, user: User, storage: StorageService) -> User:
    old_key = _current_avatar_key(user)
    user.profile_image_url = None
    db.commit()
    db.refresh(user)
    _delete_quietly(storage, old_key)
    return user


# -------------------------------------------------------------------- summary
def get_profile_summary(db: Session, user: User) -> ProfileSummaryOut:
    counted = Listing.seller_id == user.id, Listing.status != ListingStatus.REMOVED
    total = db.execute(select(func.count(Listing.id)).where(*counted)).scalar_one()
    active = db.execute(
        select(func.count(Listing.id)).where(
            Listing.seller_id == user.id, Listing.status == ListingStatus.ACTIVE
        )
    ).scalar_one()
    sold = db.execute(
        select(func.count(Listing.id)).where(
            Listing.seller_id == user.id, Listing.status == ListingStatus.SOLD
        )
    ).scalar_one()
    saved = db.execute(
        select(func.count(Favorite.id))
        .join(Listing, Listing.id == Favorite.listing_id)
        .where(Favorite.user_id == user.id, Listing.status != ListingStatus.REMOVED)
    ).scalar_one()
    ratings_count, rating_avg = db.execute(
        select(func.count(Review.id), func.avg(Review.rating)).where(
            Review.reviewed_user_id == user.id
        )
    ).one()

    latest = (
        db.execute(
            select(Listing)
            .where(*counted)
            .options(selectinload(Listing.media))
            .order_by(Listing.created_at.desc())
            .limit(LATEST_LISTINGS_LIMIT)
        )
        .scalars()
        .all()
    )

    previews = []
    for listing in latest:
        primary = next(
            (m for m in listing.media if m.is_primary), listing.media[0] if listing.media else None
        )
        previews.append(
            ProfileListingPreview(
                id=listing.id,
                title=listing.title,
                price=float(listing.price),
                status=listing.status.value,
                primary_image_url=primary.media_url if primary else None,
                created_at=listing.created_at,
            )
        )

    return ProfileSummaryOut(
        total_listings=total,
        active_listings=active,
        sold_listings=sold,
        saved_items=saved,
        ratings_count=ratings_count or 0,
        rating_average=round(float(rating_avg), 1) if rating_avg is not None else None,
        latest_listings=previews,
    )
