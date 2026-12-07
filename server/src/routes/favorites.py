import uuid

from fastapi import APIRouter, status
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import selectinload

from src.core.dependencies import CurrentUser, DbSession
from src.core.exceptions import NotFoundError
from src.models.favorite import Favorite
from src.models.listing import Listing, ListingStatus
from src.models.user_activity import UserActivity
from src.schemas.favorite import FavoriteActionOut
from src.schemas.listing import ListingSummaryOut

router = APIRouter(prefix="/favorites", tags=["favorites"])


@router.get("", response_model=list[ListingSummaryOut])
def list_favorites(db: DbSession, user: CurrentUser) -> list[ListingSummaryOut]:
    """The current user's own saved items — never another user's."""
    stmt = (
        select(Listing)
        .join(Favorite, Favorite.listing_id == Listing.id)
        .where(Favorite.user_id == user.id, Listing.status != ListingStatus.REMOVED)
        .options(selectinload(Listing.media), selectinload(Listing.seller))
        .order_by(Favorite.created_at.desc())
    )
    listings = db.execute(stmt).scalars().all()
    favorited_ids = {listing.id for listing in listings}
    return [ListingSummaryOut.from_listing(listing, favorited_ids) for listing in listings]


@router.post("/{listing_id}", response_model=FavoriteActionOut, status_code=status.HTTP_200_OK)
def add_favorite(listing_id: uuid.UUID, db: DbSession, user: CurrentUser) -> FavoriteActionOut:
    listing = db.execute(
        select(Listing).where(Listing.id == listing_id, Listing.status == ListingStatus.ACTIVE)
    ).scalar_one_or_none()
    if listing is None:
        raise NotFoundError("Listing not found")

    existing = db.execute(
        select(Favorite).where(Favorite.user_id == user.id, Favorite.listing_id == listing_id)
    ).scalar_one_or_none()
    if existing is not None:
        return FavoriteActionOut(listing_id=listing_id, favorited=True)

    db.add(Favorite(user_id=user.id, listing_id=listing_id))
    db.add(UserActivity(user_id=user.id, activity_type="listing_favorited", listing_id=listing_id))
    try:
        db.commit()
    except IntegrityError:
        # Concurrent request already created it — treat as success, not an error.
        db.rollback()
    return FavoriteActionOut(listing_id=listing_id, favorited=True)


@router.delete("/{listing_id}", response_model=FavoriteActionOut)
def remove_favorite(listing_id: uuid.UUID, db: DbSession, user: CurrentUser) -> FavoriteActionOut:
    existing = db.execute(
        select(Favorite).where(Favorite.user_id == user.id, Favorite.listing_id == listing_id)
    ).scalar_one_or_none()
    if existing is not None:
        db.delete(existing)
        db.commit()
    return FavoriteActionOut(listing_id=listing_id, favorited=False)
