import uuid
from datetime import datetime
from typing import Optional

from pydantic import BaseModel, ConfigDict, Field, field_validator

from src.models.listing import ListingCondition, ListingStatus


class ListingSellerBrief(BaseModel):
    """Minimal seller identity shown on a listing card — never contact details."""

    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    full_name: str
    profile_image_url: Optional[str] = None
    is_verified: bool


class ListingSummaryOut(BaseModel):
    """Compact listing representation used on cards (dashboard, saved items).
    Deliberately excludes description/view internals — this is a summary, not
    the full listing-details payload."""

    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    title: str
    price: float
    condition: ListingCondition
    primary_image_url: Optional[str] = None
    seller: ListingSellerBrief
    created_at: datetime
    is_favorited: bool = False
    status: Optional[str] = None

    @classmethod
    def from_listing(
        cls, listing, favorited_listing_ids: Optional[set] = None
    ) -> "ListingSummaryOut":
        """Build the summary from an ORM Listing. Expects `media` and `seller`
        to already be loaded (selectinload) — this does not issue queries.
        `favorited_listing_ids`, when given, marks whether *this* viewer has
        already favorited the listing (never another user's favorite state)."""
        primary = next(
            (m for m in listing.media if m.is_primary), listing.media[0] if listing.media else None
        )
        return cls(
            id=listing.id,
            title=listing.title,
            price=float(listing.price),
            condition=listing.condition,
            primary_image_url=primary.media_url if primary else None,
            seller=ListingSellerBrief.model_validate(listing.seller),
            created_at=listing.created_at,
            is_favorited=bool(favorited_listing_ids and listing.id in favorited_listing_ids),
            status=listing.status.value if listing.status is not None else None,
        )


# --------------------------------------------------------------------------- #
# Marketplace schemas
# --------------------------------------------------------------------------- #
TITLE_MIN, TITLE_MAX = 3, 120
DESCRIPTION_MAX = 2000
LOCATION_MAX = 200
PRICE_MAX = 1_000_000


class ListingMediaOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    url: str
    is_primary: bool
    display_order: int


class ListingCardOut(ListingSummaryOut):
    """Card used by the marketplace, search, My Listings and seller pages."""

    category_id: uuid.UUID
    category_name: Optional[str] = None
    location: Optional[str] = None
    negotiable: bool = False

    @classmethod
    def from_listing(cls, listing, favorited_listing_ids: Optional[set] = None) -> "ListingCardOut":
        base = ListingSummaryOut.from_listing(listing, favorited_listing_ids)
        return cls(
            **base.model_dump(),
            category_id=listing.category_id,
            category_name=listing.category.name if listing.category else None,
            location=listing.location,
            negotiable=bool(listing.negotiable),
        )


class ListingPageOut(BaseModel):
    items: list[ListingCardOut]
    total: int
    page: int
    page_size: int
    has_more: bool


class ListingSellerDetailOut(ListingSellerBrief):
    college_name: Optional[str] = None
    member_since: Optional[datetime] = None
    active_listings: int = 0


class ListingTrustOut(BaseModel):
    """Facts a buyer actually cares about, computed from the database rather than
    invented marketing copy."""

    seller_rating: Optional[float] = None  # mean rating, None when never reviewed
    seller_reviews: int = 0
    seller_sales: int = 0  # items this seller has marked SOLD
    seller_response_minutes: Optional[int] = None  # median first reply time
    price_vs_average: Optional[int] = None  # % vs other ACTIVE items in category
    is_verified_community: bool = False


class ListingDetailOut(BaseModel):
    id: uuid.UUID
    title: str
    description: Optional[str] = None
    price: float
    negotiable: bool
    condition: ListingCondition
    status: str
    location: Optional[str] = None
    category_id: uuid.UUID
    category_name: Optional[str] = None
    media: list[ListingMediaOut]
    seller: ListingSellerDetailOut
    views_count: int
    favorites_count: int
    is_owner: bool
    is_favorited: bool
    conversation_id: Optional[uuid.UUID] = None
    trust: ListingTrustOut = ListingTrustOut()
    created_at: datetime
    updated_at: datetime


class ListingCreateData(BaseModel):
    """Validated form fields for creating a listing (the images arrive as files)."""

    title: str = Field(min_length=TITLE_MIN, max_length=TITLE_MAX)
    description: Optional[str] = Field(default=None, max_length=DESCRIPTION_MAX)
    price: float = Field(ge=0, le=PRICE_MAX)
    category_id: uuid.UUID
    condition: ListingCondition
    negotiable: bool = False
    location: Optional[str] = Field(default=None, max_length=LOCATION_MAX)

    @field_validator("title")
    @classmethod
    def _title(cls, value: str) -> str:
        value = " ".join(value.split())
        if len(value) < TITLE_MIN:
            raise ValueError(f"Title must be at least {TITLE_MIN} characters.")
        return value

    @field_validator("description", "location")
    @classmethod
    def _blank_to_none(cls, value: Optional[str]) -> Optional[str]:
        if value is None:
            return None
        value = value.strip()
        return value or None


class ListingUpdateRequest(BaseModel):
    """Owner-editable fields. Anything else is rejected with a 422."""

    model_config = ConfigDict(extra="forbid")

    title: Optional[str] = Field(default=None, min_length=TITLE_MIN, max_length=TITLE_MAX)
    description: Optional[str] = Field(default=None, max_length=DESCRIPTION_MAX)
    price: Optional[float] = Field(default=None, ge=0, le=PRICE_MAX)
    category_id: Optional[uuid.UUID] = None
    condition: Optional[ListingCondition] = None
    negotiable: Optional[bool] = None
    location: Optional[str] = Field(default=None, max_length=LOCATION_MAX)
    status: Optional[ListingStatus] = None

    @field_validator("title")
    @classmethod
    def _title(cls, value: Optional[str]) -> Optional[str]:
        if value is None:
            return None
        value = " ".join(value.split())
        if len(value) < TITLE_MIN:
            raise ValueError(f"Title must be at least {TITLE_MIN} characters.")
        return value

    @field_validator("description", "location")
    @classmethod
    def _blank_to_none(cls, value: Optional[str]) -> Optional[str]:
        if value is None:
            return None
        return value.strip() or None


class PublicProfileOut(BaseModel):
    """What other students may see about a seller — never phone, email or ID data."""

    id: uuid.UUID
    full_name: str
    profile_image_url: Optional[str] = None
    college_name: Optional[str] = None
    department_name: Optional[str] = None
    year_of_study: Optional[int] = None
    bio: Optional[str] = None
    is_verified: bool
    member_since: Optional[datetime] = None
    active_listings: int = 0
    sold_listings: int = 0
    ratings_count: int = 0
    rating_average: Optional[float] = None
    listings: list[ListingCardOut] = Field(default_factory=list)
    past_listings: list[ListingCardOut] = Field(default_factory=list)


class MyListingInsightOut(BaseModel):
    """Owner-only counters for one listing, shown in "My listings"."""

    listing_id: uuid.UUID
    views: int = 0
    saves: int = 0
    conversations: int = 0
    days_listed: int = 0


class MyListingsOverviewOut(BaseModel):
    """Header numbers for the seller workspace."""

    total: int = 0
    active: int = 0
    reserved: int = 0
    sold: int = 0
    active_value: float = 0
    total_value: float = 0
    total_views: int = 0
    total_saves: int = 0
    insights: list[MyListingInsightOut] = []
