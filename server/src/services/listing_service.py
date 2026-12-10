"""
Marketplace business logic.

Campus scoping (same rule as the dashboard): a student whose profile has a
college only sees listings from sellers of the same college. A listing that is
not visible to the caller is reported as 404 — never 403 — so the API does not
reveal that a hidden listing exists. Owners can always see their own listings
(any status except REMOVED, a soft delete that is gone for everybody).
"""

import re
import uuid
from collections import Counter
from datetime import datetime, timezone
from typing import Any, Optional

from fastapi import UploadFile
from sqlalchemy import ColumnElement, Select, and_, func, or_, select, update
from sqlalchemy.orm import Session, selectinload

from src.core.config import settings
from src.core.exceptions import ForbiddenError, NotFoundError, ValidationAppError
from src.core.logging import get_logger
from src.models.category import Category
from src.models.conversation import Conversation
from src.models.conversation_participant import ConversationParticipant
from src.models.favorite import Favorite
from src.models.listing import Listing, ListingCondition, ListingStatus
from src.models.listing_media import ListingMedia
from src.models.message import Message
from src.models.review import Review
from src.models.user import User
from src.models.user_activity import UserActivity
from src.schemas.listing import (
    ListingCardOut,
    ListingCreateData,
    ListingDetailOut,
    ListingMediaOut,
    ListingPageOut,
    ListingSellerDetailOut,
    ListingTrustOut,
    ListingUpdateRequest,
    MyListingInsightOut,
    MyListingsOverviewOut,
    PublicProfileOut,
)
from src.services.listing_image_validation import validate_listing_image
from src.services.storage.base import StorageService

logger = get_logger("listings")

MAX_IMAGES_PER_LISTING = 6
DEFAULT_PAGE_SIZE = 12
MAX_PAGE_SIZE = 48
PUBLIC_PROFILE_LISTINGS = 24
_MEDIA_FILENAME = re.compile(r"^[0-9a-f]{32}\.jpg$")

# Each entry is a tuple of ORDER BY expressions; explicit typing keeps mypy happy
# about splatting it into Select.order_by().
SORTS: dict[str, tuple[ColumnElement[Any], ...]] = {
    "newest": (Listing.created_at.desc(), Listing.id.desc()),
    "oldest": (Listing.created_at.asc(), Listing.id.asc()),
    "price_asc": (Listing.price.asc(), Listing.created_at.desc()),
    "price_desc": (Listing.price.desc(), Listing.created_at.desc()),
}
PUBLIC_STATUSES = (ListingStatus.ACTIVE, ListingStatus.RESERVED, ListingStatus.SOLD)
OWNER_SETTABLE_STATUSES = (ListingStatus.ACTIVE, ListingStatus.RESERVED, ListingStatus.SOLD)


def media_public_path(listing_id: uuid.UUID, filename: str) -> str:
    return f"{settings.API_V1_PREFIX}/listings/media/{listing_id}/{filename}"


def media_storage_key(listing_id: uuid.UUID, filename: str) -> str:
    return f"listings/{listing_id}/{filename}"


def is_valid_media_filename(filename: str) -> bool:
    return bool(_MEDIA_FILENAME.match(filename))


def _escape_like(value: str) -> str:
    return value.replace("\\", "\\\\").replace("%", r"\%").replace("_", r"\_")


def _same_campus(stmt: Select, viewer: User) -> Select:
    if viewer.college_id is None:
        return stmt
    return stmt.join(User, Listing.seller_id == User.id).where(User.college_id == viewer.college_id)


def _with_card_loads(stmt: Select) -> Select:
    return stmt.options(
        selectinload(Listing.media), selectinload(Listing.seller), selectinload(Listing.category)
    )


def _favorited_ids(db: Session, viewer: User, listings: list[Listing]) -> set[uuid.UUID]:
    if not listings:
        return set()
    return set(
        db.execute(
            select(Favorite.listing_id).where(
                Favorite.user_id == viewer.id,
                Favorite.listing_id.in_([item.id for item in listings]),
            )
        )
        .scalars()
        .all()
    )


def _cards(db: Session, viewer: User, listings: list[Listing]) -> list[ListingCardOut]:
    favorited = _favorited_ids(db, viewer, listings)
    return [ListingCardOut.from_listing(listing, favorited) for listing in listings]


def get_visible_listing(db: Session, viewer: User, listing_id: uuid.UUID) -> Listing:
    """A listing the viewer may open, or NotFoundError."""
    listing = db.execute(
        select(Listing)
        .where(Listing.id == listing_id)
        .options(
            selectinload(Listing.media),
            selectinload(Listing.seller).selectinload(User.college),
            selectinload(Listing.category),
        )
    ).scalar_one_or_none()
    if listing is None or listing.status == ListingStatus.REMOVED:
        raise NotFoundError("Listing not found")
    if listing.seller_id == viewer.id:
        return listing
    if listing.status not in PUBLIC_STATUSES:
        raise NotFoundError("Listing not found")
    if viewer.college_id is not None and listing.seller.college_id != viewer.college_id:
        raise NotFoundError("Listing not found")
    return listing


def get_owned_listing(db: Session, owner: User, listing_id: uuid.UUID) -> Listing:
    listing = db.execute(
        select(Listing)
        .where(Listing.id == listing_id)
        .options(
            selectinload(Listing.media),
            selectinload(Listing.category),
            selectinload(Listing.seller).selectinload(User.college),
        )
    ).scalar_one_or_none()
    if listing is None or listing.status == ListingStatus.REMOVED:
        raise NotFoundError("Listing not found")
    if listing.seller_id != owner.id:
        get_visible_listing(db, owner, listing_id)  # hidden -> 404, visible-but-not-yours -> 403
        raise ForbiddenError("You can only change your own listings.")
    return listing


def search_marketplace(
    db: Session,
    viewer: User,
    *,
    q: Optional[str] = None,
    category_id: Optional[uuid.UUID] = None,
    condition: Optional[ListingCondition] = None,
    min_price: Optional[float] = None,
    max_price: Optional[float] = None,
    sort: str = "newest",
    page: int = 1,
    page_size: int = DEFAULT_PAGE_SIZE,
) -> ListingPageOut:
    page = max(1, page)
    page_size = max(1, min(page_size, MAX_PAGE_SIZE))
    filters = [Listing.status == ListingStatus.ACTIVE]
    term = (q or "").strip()
    if term:
        pattern = f"%{_escape_like(term[:100])}%"
        filters.append(
            or_(
                Listing.title.ilike(pattern, escape="\\"),
                Listing.description.ilike(pattern, escape="\\"),
            )
        )
    if category_id is not None:
        filters.append(Listing.category_id == category_id)
    if condition is not None:
        filters.append(Listing.condition == condition)
    if min_price is not None:
        filters.append(Listing.price >= min_price)
    if max_price is not None:
        filters.append(Listing.price <= max_price)

    base = _same_campus(select(Listing).where(and_(*filters)), viewer)
    total = db.execute(
        select(func.count()).select_from(base.order_by(None).subquery())
    ).scalar_one()
    order = SORTS.get(sort, SORTS["newest"])
    rows = (
        db.execute(
            _with_card_loads(base).order_by(*order).offset((page - 1) * page_size).limit(page_size)
        )
        .scalars()
        .all()
    )
    return ListingPageOut(
        items=_cards(db, viewer, list(rows)),
        total=total,
        page=page,
        page_size=page_size,
        has_more=page * page_size < total,
    )


def related_listings(
    db: Session, viewer: User, listing: Listing, *, limit: int = 8
) -> list[ListingCardOut]:
    """Rank active campus listings by similarity, value, popularity, and saved-item taste."""
    candidates_query = _same_campus(
        select(Listing).where(
            Listing.status == ListingStatus.ACTIVE,
            Listing.id != listing.id,
        ),
        viewer,
    )
    candidates = (
        db.execute(
            _with_card_loads(candidates_query)
            .order_by(Listing.views_count.desc(), Listing.created_at.desc(), Listing.id.desc())
            .limit(500)
        )
        .scalars()
        .all()
    )
    if not candidates:
        return []

    saved_categories = Counter(
        db.execute(
            select(Listing.category_id)
            .join(Favorite, Favorite.listing_id == Listing.id)
            .where(
                Favorite.user_id == viewer.id,
                Listing.status == ListingStatus.ACTIVE,
            )
        )
        .scalars()
        .all()
    )
    words = re.compile(r"[a-z0-9]{3,}")
    ignored = {"and", "for", "the", "with", "new", "used"}

    def title_words(value: str) -> set[str]:
        return {word for word in words.findall(value.lower()) if word not in ignored}

    target_words = title_words(listing.title)
    target_price = float(listing.price)

    def score(candidate: Listing) -> tuple[float, datetime]:
        candidate_words = title_words(candidate.title)
        shared = len(target_words & candidate_words)
        union = len(target_words | candidate_words)
        title_similarity = shared / union if union else 0.0
        price_similarity = (
            1.0
            if target_price == 0 and float(candidate.price) == 0
            else (
                max(0.0, 1.0 - abs(float(candidate.price) - target_price) / max(target_price, 1.0))
            )
        )
        popularity = min(candidate.views_count, 100) / 100
        rank = (
            (5.0 if candidate.category_id == listing.category_id else 0.0)
            + title_similarity * 3.0
            + price_similarity * 2.0
            + (1.0 if candidate.condition == listing.condition else 0.0)
            + popularity
            + min(saved_categories[candidate.category_id], 3) * 0.4
        )
        return rank, candidate.created_at

    ranked = sorted(candidates, key=score, reverse=True)[:limit]
    return _cards(db, viewer, ranked)


def my_listings(
    db: Session, owner: User, status: Optional[ListingStatus] = None
) -> list[ListingCardOut]:
    stmt = select(Listing).where(
        Listing.seller_id == owner.id, Listing.status != ListingStatus.REMOVED
    )
    if status is not None:
        stmt = stmt.where(Listing.status == status)
    rows = db.execute(_with_card_loads(stmt).order_by(Listing.created_at.desc())).scalars().all()
    return _cards(db, owner, list(rows))


def _median(values: list[float]) -> float | None:
    if not values:
        return None
    ordered = sorted(values)
    mid = len(ordered) // 2
    if len(ordered) % 2:
        return float(ordered[mid])
    return (ordered[mid - 1] + ordered[mid]) / 2


def _listing_trust(db: Session, listing: Listing) -> ListingTrustOut:
    """Buyer-facing trust signals, all computed from real rows.

    Deliberately no invented ratings or "response rate" percentages: when there
    is no history the field stays None and the UI omits the tile rather than
    showing a flattering zero.
    """
    seller_id = listing.seller_id

    rating_avg, rating_count = db.execute(
        select(func.avg(Review.rating), func.count(Review.id)).where(
            Review.reviewed_user_id == seller_id
        )
    ).one()
    sales = db.execute(
        select(func.count(Listing.id)).where(
            Listing.seller_id == seller_id, Listing.status == ListingStatus.SOLD
        )
    ).scalar_one()

    # Median time from a buyer's opening message to the seller's first reply,
    # per conversation. Cheap enough at campus scale and honest by construction.
    buyer_turns = db.execute(
        select(Message.conversation_id, Message.sender_id, Message.created_at)
        .join(Conversation, Conversation.id == Message.conversation_id)
        .where(Message.sender_id != seller_id)
        .order_by(Message.conversation_id, Message.created_at)
    ).all()
    replied = db.execute(
        select(Message.conversation_id, Message.created_at).where(Message.sender_id == seller_id)
    ).all()
    first_reply: dict[uuid.UUID, datetime] = {}
    for conv_id, created in replied:
        if conv_id not in first_reply or created < first_reply[conv_id]:
            first_reply[conv_id] = created
    first_ping: dict[uuid.UUID, datetime] = {}
    for conv_id, _sender, created in buyer_turns:
        if conv_id not in first_ping or created < first_ping[conv_id]:
            first_ping[conv_id] = created
    gaps = [
        (first_reply[cid] - first_ping[cid]).total_seconds() / 60
        for cid in first_reply
        if cid in first_ping and first_reply[cid] > first_ping[cid]
    ]
    median_reply = _median(gaps)

    # How this price sits against other live items in the same category.
    peers = db.execute(
        select(func.avg(Listing.price)).where(
            Listing.category_id == listing.category_id,
            Listing.status == ListingStatus.ACTIVE,
            Listing.id != listing.id,
        )
    ).scalar_one()
    price_vs_average = None
    if peers is not None and float(peers) > 0:
        price_vs_average = round(((float(listing.price) - float(peers)) / float(peers)) * 100)

    return ListingTrustOut(
        seller_rating=round(float(rating_avg), 1) if rating_avg is not None else None,
        seller_reviews=int(rating_count or 0),
        seller_sales=int(sales),
        seller_response_minutes=int(median_reply) if median_reply is not None else None,
        price_vs_average=price_vs_average,
        is_verified_community=bool(
            listing.seller.college and listing.seller.college_id is not None
        ),
    )


def listing_detail(
    db: Session, viewer: User, listing: Listing, *, count_view: bool
) -> ListingDetailOut:
    is_owner = listing.seller_id == viewer.id
    if count_view and not is_owner:
        # Keep updated_at as-is: "selling fast" relies on it for SOLD rows.
        db.execute(
            update(Listing)
            .where(Listing.id == listing.id)
            .values(views_count=Listing.views_count + 1, updated_at=Listing.updated_at)
        )
        db.commit()
        db.refresh(listing)

    favorites_count = db.execute(
        select(func.count(Favorite.id)).where(Favorite.listing_id == listing.id)
    ).scalar_one()
    is_favorited = (
        db.execute(
            select(Favorite.id).where(
                Favorite.listing_id == listing.id, Favorite.user_id == viewer.id
            )
        ).first()
        is not None
    )
    seller_active = db.execute(
        select(func.count(Listing.id)).where(
            Listing.seller_id == listing.seller_id, Listing.status == ListingStatus.ACTIVE
        )
    ).scalar_one()

    conversation_id = None
    if not is_owner:
        mine = select(ConversationParticipant.conversation_id).where(
            ConversationParticipant.user_id == viewer.id,
            ConversationParticipant.hidden_at.is_(None),
        )
        conversation_id = (
            db.execute(
                select(Conversation.id).where(
                    Conversation.listing_id == listing.id, Conversation.id.in_(mine)
                )
            )
            .scalars()
            .first()
        )

    seller = listing.seller
    return ListingDetailOut(
        id=listing.id,
        title=listing.title,
        description=listing.description,
        price=float(listing.price),
        negotiable=bool(listing.negotiable),
        condition=listing.condition,
        status=listing.status.value,
        location=listing.location,
        category_id=listing.category_id,
        category_name=listing.category.name if listing.category else None,
        media=[
            ListingMediaOut(
                id=m.id, url=m.media_url, is_primary=m.is_primary, display_order=m.display_order
            )
            for m in listing.media
        ],
        seller=ListingSellerDetailOut(
            id=seller.id,
            full_name=seller.full_name,
            profile_image_url=seller.profile_image_url,
            is_verified=seller.is_verified,
            college_name=seller.college.name if seller.college else None,
            member_since=seller.created_at,
            active_listings=seller_active,
        ),
        views_count=listing.views_count,
        favorites_count=favorites_count,
        is_owner=is_owner,
        is_favorited=is_favorited,
        conversation_id=conversation_id,
        trust=_listing_trust(db, listing),
        created_at=listing.created_at,
        updated_at=listing.updated_at,
    )


def _require_active_category(db: Session, category_id: uuid.UUID) -> Category:
    category = db.get(Category, category_id)
    if category is None or not category.is_active:
        raise ValidationAppError("Please choose a category from the list.", code="invalid_category")
    return category


def _delete_quietly(storage: StorageService, key: str) -> None:
    try:
        storage.delete(storage_key=key)
    except Exception:  # cleanup is best-effort; never fail the request over it
        logger.warning("Could not delete stored listing image %s", key)


def _store_images(
    db: Session,
    storage: StorageService,
    listing: Listing,
    uploads: list[UploadFile],
    *,
    first_is_primary: bool,
) -> list[str]:
    """Validate, upload and attach images; returns written storage keys so the caller
    can delete them if the surrounding DB transaction fails."""
    validated = [validate_listing_image(upload) for upload in uploads]  # all-or-nothing validation
    keys: list[str] = []
    start = len(listing.media)
    try:
        for offset, image in enumerate(validated):
            filename = f"{uuid.uuid4().hex}.jpg"  # server-generated, never client-supplied
            key = media_storage_key(listing.id, filename)
            storage.upload(
                file_bytes=image.content, storage_key=key, content_type=image.content_type
            )
            keys.append(key)
            db.add(
                ListingMedia(
                    listing_id=listing.id,
                    media_url=media_public_path(listing.id, filename),
                    storage_key=key,
                    media_type=image.content_type,
                    file_name=filename,
                    file_size=len(image.content),
                    display_order=start + offset,
                    is_primary=first_is_primary and offset == 0,
                )
            )
    except Exception:
        for key in keys:
            _delete_quietly(storage, key)
        raise
    return keys


def create_listing(
    db: Session,
    seller: User,
    data: ListingCreateData,
    uploads: list[UploadFile],
    storage: StorageService,
) -> Listing:
    _require_active_category(db, data.category_id)
    if len(uploads) > MAX_IMAGES_PER_LISTING:
        raise ValidationAppError(
            f"You can add up to {MAX_IMAGES_PER_LISTING} photos per listing.",
            code="too_many_images",
        )
    # Validate every image before touching the database so a bad file leaves nothing behind.
    for upload in uploads:
        validate_listing_image(upload)
        upload.file.seek(0)

    listing = Listing(
        seller_id=seller.id,
        category_id=data.category_id,
        title=data.title,
        description=data.description,
        price=data.price,
        negotiable=data.negotiable,
        condition=data.condition,
        location=data.location,
        status=ListingStatus.ACTIVE,
    )
    db.add(listing)
    db.flush()  # assigns the id used in storage keys
    db.refresh(listing, attribute_names=["media"])

    keys: list[str] = []
    try:
        keys = _store_images(db, storage, listing, uploads, first_is_primary=True)
        db.add(
            UserActivity(user_id=seller.id, activity_type="listing_created", listing_id=listing.id)
        )
        db.commit()
    except Exception:
        db.rollback()
        for key in keys:
            _delete_quietly(storage, key)
        raise
    return get_owned_listing(db, seller, listing.id)


def update_listing(
    db: Session, owner: User, listing: Listing, payload: ListingUpdateRequest
) -> Listing:
    changes = payload.model_dump(exclude_unset=True)
    if not changes:
        return listing

    for required in ("title", "price", "condition", "category_id", "negotiable"):
        if required in changes and changes[required] is None:
            raise ValidationAppError(
                f"{required.replace('_', ' ').capitalize()} cannot be empty.", code="required_field"
            )
    if "category_id" in changes:
        _require_active_category(db, changes["category_id"])

    new_status = changes.pop("status", None)
    if "status" in payload.model_fields_set and new_status is None:
        raise ValidationAppError("Choose Active, Reserved or Sold.", code="invalid_status")
    if new_status is not None:
        if new_status not in OWNER_SETTABLE_STATUSES:
            raise ValidationAppError("Choose Active, Reserved or Sold.", code="invalid_status")
        if new_status != listing.status:
            if new_status == ListingStatus.SOLD:
                db.add(
                    UserActivity(
                        user_id=owner.id, activity_type="listing_sold", listing_id=listing.id
                    )
                )
            listing.status = new_status

    for field, value in changes.items():
        setattr(listing, field, value)
    db.commit()
    return get_owned_listing(db, owner, listing.id)


def soft_delete_listing(db: Session, owner: User, listing: Listing) -> None:
    listing.status = ListingStatus.REMOVED
    db.add(UserActivity(user_id=owner.id, activity_type="listing_removed", listing_id=listing.id))
    db.commit()


def add_images(
    db: Session, owner: User, listing: Listing, uploads: list[UploadFile], storage: StorageService
) -> Listing:
    if not uploads:
        raise ValidationAppError("Choose at least one photo to upload.", code="no_files")
    if len(listing.media) + len(uploads) > MAX_IMAGES_PER_LISTING:
        raise ValidationAppError(
            f"A listing can have up to {MAX_IMAGES_PER_LISTING} photos.", code="too_many_images"
        )
    keys: list[str] = []
    try:
        keys = _store_images(db, storage, listing, uploads, first_is_primary=not listing.media)
        db.commit()
    except Exception:
        db.rollback()
        for key in keys:
            _delete_quietly(storage, key)
        raise
    return get_owned_listing(db, owner, listing.id)


def remove_image(
    db: Session, owner: User, listing: Listing, media_id: uuid.UUID, storage: StorageService
) -> Listing:
    media = next((m for m in listing.media if m.id == media_id), None)
    if media is None:
        raise NotFoundError("Photo not found")
    was_primary = media.is_primary
    key = media.storage_key
    db.delete(media)
    db.flush()
    remaining = [m for m in listing.media if m.id != media_id]
    if was_primary and remaining:
        remaining[0].is_primary = True
    for index, item in enumerate(remaining):
        item.display_order = index
    db.commit()
    _delete_quietly(storage, key)
    return get_owned_listing(db, owner, listing.id)


def set_primary_image(db: Session, owner: User, listing: Listing, media_id: uuid.UUID) -> Listing:
    if not any(m.id == media_id for m in listing.media):
        raise NotFoundError("Photo not found")
    for media in listing.media:
        media.is_primary = media.id == media_id
    db.commit()
    return get_owned_listing(db, owner, listing.id)


def public_profile(db: Session, viewer: User, user_id: uuid.UUID) -> PublicProfileOut:
    target = db.execute(
        select(User)
        .where(User.id == user_id)
        .options(selectinload(User.college), selectinload(User.department))
    ).scalar_one_or_none()
    if (
        target is None
        or not target.is_active
        or (
            viewer.college_id is not None
            and target.college_id != viewer.college_id
            and target.id != viewer.id
        )
    ):
        raise NotFoundError("Student not found")

    counts: dict[ListingStatus, int] = dict(
        db.execute(
            select(Listing.status, func.count(Listing.id))
            .where(
                Listing.seller_id == target.id,
                Listing.status.in_((ListingStatus.ACTIVE, ListingStatus.SOLD)),
            )
            .group_by(Listing.status)
        )
        .tuples()
        .all()
    )
    ratings_count, rating_avg = db.execute(
        select(func.count(Review.id), func.avg(Review.rating)).where(
            Review.reviewed_user_id == target.id
        )
    ).one()
    active = (
        db.execute(
            _with_card_loads(
                select(Listing).where(
                    Listing.seller_id == target.id, Listing.status == ListingStatus.ACTIVE
                )
            )
            .order_by(Listing.created_at.desc())
            .limit(PUBLIC_PROFILE_LISTINGS)
        )
        .scalars()
        .all()
    )
    past = (
        db.execute(
            _with_card_loads(
                select(Listing).where(
                    Listing.seller_id == target.id, Listing.status == ListingStatus.SOLD
                )
            )
            .order_by(Listing.updated_at.desc(), Listing.created_at.desc())
            .limit(PUBLIC_PROFILE_LISTINGS)
        )
        .scalars()
        .all()
    )

    return PublicProfileOut(
        id=target.id,
        full_name=target.full_name,
        profile_image_url=target.profile_image_url,
        college_name=target.college.name if target.college else None,
        department_name=target.department.name if target.department else None,
        year_of_study=target.year_of_study,
        bio=target.bio,
        is_verified=target.is_verified,
        member_since=target.created_at,
        active_listings=counts.get(ListingStatus.ACTIVE, 0),
        sold_listings=counts.get(ListingStatus.SOLD, 0),
        ratings_count=ratings_count or 0,
        rating_average=round(float(rating_avg), 1) if rating_avg is not None else None,
        listings=_cards(db, viewer, list(active)),
        past_listings=_cards(db, viewer, list(past)),
    )


def my_listings_overview(db: Session, owner: User) -> MyListingsOverviewOut:
    """Counters for the seller workspace, in one query per fact.

    Views and saves are read from the listing rows the owner already owns;
    conversations are counted from the real conversation table so the number
    reflects actual chats started, not a guess.
    """
    rows = (
        db.execute(
            select(Listing).where(
                Listing.seller_id == owner.id, Listing.status != ListingStatus.REMOVED
            )
        )
        .scalars()
        .all()
    )

    listing_ids = [row.id for row in rows]
    favorite_counts: dict[uuid.UUID, int] = {}
    conversation_counts: dict[uuid.UUID, int] = {}
    if listing_ids:
        for listing_id, count in db.execute(
            select(Favorite.listing_id, func.count(Favorite.id))
            .where(Favorite.listing_id.in_(listing_ids))
            .group_by(Favorite.listing_id)
        ).all():
            favorite_counts[listing_id] = count
        for conversation_listing_id, count in db.execute(
            select(Conversation.listing_id, func.count(Conversation.id))
            .where(Conversation.listing_id.in_(listing_ids))
            .group_by(Conversation.listing_id)
        ).all():
            if conversation_listing_id is not None:
                conversation_counts[conversation_listing_id] = count

    now = datetime.now(timezone.utc)
    overview = MyListingsOverviewOut()
    for row in rows:
        overview.total += 1
        status = row.status
        if status == ListingStatus.ACTIVE:
            overview.active += 1
            overview.active_value += float(row.price)
        elif status == ListingStatus.RESERVED:
            overview.reserved += 1
        elif status == ListingStatus.SOLD:
            overview.sold += 1
        overview.total_value += float(row.price)
        overview.total_views += row.views_count
        overview.total_saves += favorite_counts.get(row.id, 0)
        created = row.created_at
        if created.tzinfo is None:
            created = created.replace(tzinfo=timezone.utc)
        overview.insights.append(
            MyListingInsightOut(
                listing_id=row.id,
                views=row.views_count,
                saves=favorite_counts.get(row.id, 0),
                conversations=conversation_counts.get(row.id, 0),
                days_listed=max(0, (now - created).days),
            )
        )
    return overview
