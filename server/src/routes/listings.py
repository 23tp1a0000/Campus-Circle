import uuid
from typing import Annotated, Optional

from fastapi import APIRouter, Depends, File, Form, Query, Response, UploadFile, status
from pydantic import ValidationError

from src.core.dependencies import CurrentUser, DbSession
from src.core.exceptions import NotFoundError, ValidationAppError
from src.core.rate_limit import listing_media_limiter, listing_write_limiter
from src.models.listing import ListingCondition, ListingStatus
from src.schemas.listing import (
    ListingCardOut,
    ListingCreateData,
    ListingDetailOut,
    ListingPageOut,
    ListingUpdateRequest,
    MyListingsOverviewOut,
)
from src.services import listing_service
from src.services.storage.base import StorageService
from src.services.storage.factory import get_storage_service

router = APIRouter(prefix="/listings", tags=["listings"])

Storage = Annotated[StorageService, Depends(get_storage_service)]


def _first_validation_message(error: ValidationError) -> str:
    first = error.errors()[0]
    field = ".".join(str(p) for p in first.get("loc", ()))
    message = str(first.get("msg", "Invalid value")).removeprefix("Value error, ")
    return f"{field.replace('_', ' ').capitalize()}: {message}" if field else message


@router.get("", response_model=ListingPageOut)
def browse_marketplace(
    db: DbSession,
    user: CurrentUser,
    q: Optional[str] = Query(default=None, max_length=100),
    category_id: Optional[uuid.UUID] = None,
    condition: Optional[ListingCondition] = None,
    min_price: Optional[float] = Query(default=None, ge=0),
    max_price: Optional[float] = Query(default=None, ge=0),
    sort: str = Query(default="newest", pattern="^(newest|oldest|price_asc|price_desc)$"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(
        default=listing_service.DEFAULT_PAGE_SIZE, ge=1, le=listing_service.MAX_PAGE_SIZE
    ),
) -> ListingPageOut:
    """Active listings from the caller's own campus."""
    return listing_service.search_marketplace(
        db,
        user,
        q=q,
        category_id=category_id,
        condition=condition,
        min_price=min_price,
        max_price=max_price,
        sort=sort,
        page=page,
        page_size=page_size,
    )


@router.get("/mine", response_model=list[ListingCardOut])
def read_my_listings(
    db: DbSession,
    user: CurrentUser,
    status_filter: Optional[ListingStatus] = Query(default=None, alias="status"),
) -> list[ListingCardOut]:
    return listing_service.my_listings(db, user, status_filter)


@router.get("/mine/overview", response_model=MyListingsOverviewOut)
def read_my_listings_overview(db: DbSession, user: CurrentUser) -> MyListingsOverviewOut:
    return listing_service.my_listings_overview(db, user)


@router.post(
    "",
    response_model=ListingDetailOut,
    status_code=status.HTTP_201_CREATED,
    dependencies=[Depends(listing_write_limiter)],
)
def create_listing(
    db: DbSession,
    user: CurrentUser,
    storage: Storage,
    title: str = Form(...),
    price: float = Form(...),
    category_id: uuid.UUID = Form(...),
    condition: ListingCondition = Form(...),
    description: Optional[str] = Form(default=None),
    negotiable: bool = Form(default=False),
    location: Optional[str] = Form(default=None),
    images: list[UploadFile] = File(default_factory=list),
) -> ListingDetailOut:
    try:
        data = ListingCreateData(
            title=title,
            description=description,
            price=price,
            category_id=category_id,
            condition=condition,
            negotiable=negotiable,
            location=location,
        )
    except ValidationError as error:
        raise ValidationAppError(_first_validation_message(error), code="invalid_listing")
    uploads = [f for f in images if f.filename]
    listing = listing_service.create_listing(db, user, data, uploads, storage)
    return listing_service.listing_detail(db, user, listing, count_view=False)


@router.get(
    "/media/{listing_id}/{filename}",
    include_in_schema=False,
    dependencies=[Depends(listing_media_limiter)],
)
def serve_listing_media(listing_id: uuid.UUID, filename: str, storage: Storage) -> Response:
    """Listing photos are public by design (<img> tags cannot send a bearer token).
    Only files under listings/<id>/<generated>.jpg are reachable."""
    if not listing_service.is_valid_media_filename(filename):
        raise NotFoundError("Image not found")
    try:
        content = storage.download(
            storage_key=listing_service.media_storage_key(listing_id, filename)
        )
    except (FileNotFoundError, ValueError):
        raise NotFoundError("Image not found")
    return Response(
        content=content,
        media_type="image/jpeg",
        headers={"Cache-Control": "public, max-age=31536000, immutable"},
    )


@router.get("/{listing_id}/related", response_model=list[ListingCardOut])
def read_related_listings(
    listing_id: uuid.UUID, db: DbSession, user: CurrentUser
) -> list[ListingCardOut]:
    listing = listing_service.get_visible_listing(db, user, listing_id)
    return listing_service.related_listings(db, user, listing)


@router.get("/{listing_id}", response_model=ListingDetailOut)
def read_listing(listing_id: uuid.UUID, db: DbSession, user: CurrentUser) -> ListingDetailOut:
    listing = listing_service.get_visible_listing(db, user, listing_id)
    return listing_service.listing_detail(db, user, listing, count_view=True)


@router.patch(
    "/{listing_id}", response_model=ListingDetailOut, dependencies=[Depends(listing_write_limiter)]
)
def update_listing(
    listing_id: uuid.UUID, payload: ListingUpdateRequest, db: DbSession, user: CurrentUser
) -> ListingDetailOut:
    listing = listing_service.get_owned_listing(db, user, listing_id)
    updated = listing_service.update_listing(db, user, listing, payload)
    return listing_service.listing_detail(db, user, updated, count_view=False)


@router.delete("/{listing_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_listing(listing_id: uuid.UUID, db: DbSession, user: CurrentUser) -> Response:
    listing = listing_service.get_owned_listing(db, user, listing_id)
    listing_service.soft_delete_listing(db, user, listing)
    return Response(status_code=status.HTTP_204_NO_CONTENT)


@router.post(
    "/{listing_id}/images",
    response_model=ListingDetailOut,
    dependencies=[Depends(listing_write_limiter)],
)
def add_listing_images(
    listing_id: uuid.UUID,
    db: DbSession,
    user: CurrentUser,
    storage: Storage,
    images: list[UploadFile] = File(...),
) -> ListingDetailOut:
    listing = listing_service.get_owned_listing(db, user, listing_id)
    updated = listing_service.add_images(
        db, user, listing, [f for f in images if f.filename], storage
    )
    return listing_service.listing_detail(db, user, updated, count_view=False)


@router.delete("/{listing_id}/images/{media_id}", response_model=ListingDetailOut)
def delete_listing_image(
    listing_id: uuid.UUID, media_id: uuid.UUID, db: DbSession, user: CurrentUser, storage: Storage
) -> ListingDetailOut:
    listing = listing_service.get_owned_listing(db, user, listing_id)
    updated = listing_service.remove_image(db, user, listing, media_id, storage)
    return listing_service.listing_detail(db, user, updated, count_view=False)


@router.put("/{listing_id}/images/{media_id}/primary", response_model=ListingDetailOut)
def make_primary_image(
    listing_id: uuid.UUID, media_id: uuid.UUID, db: DbSession, user: CurrentUser
) -> ListingDetailOut:
    listing = listing_service.get_owned_listing(db, user, listing_id)
    updated = listing_service.set_primary_image(db, user, listing, media_id)
    return listing_service.listing_detail(db, user, updated, count_view=False)
