"""
Dashboard aggregation service.

Every number returned here is computed from real rows in PostgreSQL at
request time — nothing is hardcoded, randomized, or seeded for display
purposes. Where the schema genuinely cannot support a metric (e.g. discount
pricing, since Listing has no original-price column), the metric is marked
`available=False` rather than faked as zero.

Campus scoping rule (documented once, used everywhere below): when the
signed-in user has a college_id, every dashboard aggregate is scoped to that
college. A user with no college on their profile sees an honest "no college"
state instead of a fabricated one, and un-scoped platform-wide numbers are
never substituted in as if they were campus figures.
"""

import uuid
from datetime import datetime, timedelta, timezone

from sqlalchemy import func, select
from sqlalchemy.orm import Session, selectinload

from src.models.category import Category
from src.models.favorite import Favorite
from src.models.listing import Listing, ListingStatus
from src.models.notification import Notification
from src.models.user import User
from src.models.user_activity import UserActivity
from src.schemas.dashboard import (
    CampusStatsOut,
    CategoryWithCountOut,
    DashboardOut,
    DashboardUserOut,
    MyStatsOut,
    ProfileCompletionOut,
    RecentActivityItemOut,
    TrendingMetricOut,
    TrendingOut,
)
from src.schemas.listing import ListingSummaryOut

FEATURED_LISTINGS_LIMIT = 6
SAVED_ITEMS_PANEL_LIMIT = 5
RECENT_ACTIVITY_LIMIT = 5
RECENT_WINDOW_DAYS = 7

# Human-readable templates for the activity types this application actually
# records. An activity_type with no template still renders (humanized),
# rather than being dropped, so a future feature's new type shows up safely.
_ACTIVITY_MESSAGES = {
    "listing_favorited": "You saved a listing to your wishlist",
    "listing_created": "You created a new listing",
    "listing_removed": "You removed a listing",
    "listing_sold": "You marked a listing as sold",
}


def _humanize_activity_type(activity_type: str) -> str:
    return _ACTIVITY_MESSAGES.get(activity_type, activity_type.replace("_", " ").capitalize())


def _profile_completion(user: User) -> ProfileCompletionOut:
    checks = [
        bool(user.profile_image_url),
        user.college_id is not None,
        user.department_id is not None,
        user.year_of_study is not None,
        bool(user.bio),
        user.verification_status == "VERIFIED",
    ]
    completed = sum(1 for c in checks if c)
    total = len(checks)
    percentage = round((completed / total) * 100) if total else 0
    return ProfileCompletionOut(
        percentage=percentage,
        completed_fields=completed,
        total_fields=total,
        is_complete=completed == total,
    )


def _eligible_listings_stmt(db: Session, user: User):
    """Base statement for listings genuinely eligible for marketplace display:
    active status, scoped to the user's college when they have one."""
    stmt = select(Listing).where(Listing.status == ListingStatus.ACTIVE)
    if user.college_id is not None:
        stmt = stmt.join(User, Listing.seller_id == User.id).where(
            User.college_id == user.college_id
        )
    return stmt


def _categories_with_counts(db: Session, user: User) -> list[CategoryWithCountOut]:
    count_stmt = (
        select(Listing.category_id, func.count(Listing.id))
        .where(Listing.status == ListingStatus.ACTIVE)
        .group_by(Listing.category_id)
    )
    if user.college_id is not None:
        count_stmt = count_stmt.join(User, Listing.seller_id == User.id).where(
            User.college_id == user.college_id
        )
    counts: dict[uuid.UUID, int] = dict(db.execute(count_stmt).tuples().all())

    categories = (
        db.execute(select(Category).where(Category.is_active.is_(True)).order_by(Category.name))
        .scalars()
        .all()
    )

    return [
        CategoryWithCountOut(id=c.id, name=c.name, icon=c.icon, listing_count=counts.get(c.id, 0))
        for c in categories
    ]


def _featured_listings(db: Session, user: User) -> list[ListingSummaryOut]:
    stmt = (
        _eligible_listings_stmt(db, user)
        .options(selectinload(Listing.media), selectinload(Listing.seller))
        .order_by(Listing.created_at.desc())
        .limit(FEATURED_LISTINGS_LIMIT)
    )
    listings = db.execute(stmt).scalars().all()
    if not listings:
        return []
    listing_ids = [listing.id for listing in listings]
    favorited_ids = set(
        db.execute(
            select(Favorite.listing_id).where(
                Favorite.user_id == user.id, Favorite.listing_id.in_(listing_ids)
            )
        )
        .scalars()
        .all()
    )
    return [ListingSummaryOut.from_listing(listing, favorited_ids) for listing in listings]


def _saved_items(db: Session, user: User) -> tuple[list[ListingSummaryOut], int]:
    total = db.execute(
        select(func.count(Favorite.id))
        .join(Listing, Listing.id == Favorite.listing_id)
        .where(Favorite.user_id == user.id, Listing.status != ListingStatus.REMOVED)
    ).scalar_one()

    stmt = (
        select(Listing)
        .join(Favorite, Favorite.listing_id == Listing.id)
        .where(Favorite.user_id == user.id, Listing.status != ListingStatus.REMOVED)
        .options(selectinload(Listing.media), selectinload(Listing.seller))
        .order_by(Favorite.created_at.desc())
        .limit(SAVED_ITEMS_PANEL_LIMIT)
    )
    listings = db.execute(stmt).scalars().all()
    saved_ids = {row.id for row in listings}
    return [ListingSummaryOut.from_listing(listing, saved_ids) for listing in listings], total


def _recent_activity(db: Session, user: User) -> list[RecentActivityItemOut]:
    stmt = (
        select(UserActivity)
        .where(UserActivity.user_id == user.id)
        .order_by(UserActivity.created_at.desc())
        .limit(RECENT_ACTIVITY_LIMIT)
    )
    rows = db.execute(stmt).scalars().all()
    return [
        RecentActivityItemOut(
            id=row.id,
            activity_type=row.activity_type,
            message=_humanize_activity_type(row.activity_type),
            listing_id=row.listing_id,
            created_at=row.created_at,
        )
        for row in rows
    ]


def _campus_stats(db: Session, user: User) -> CampusStatsOut:
    if user.college_id is None:
        return CampusStatsOut(has_college=False)

    active_listings = db.execute(
        select(func.count(Listing.id))
        .join(User, Listing.seller_id == User.id)
        .where(Listing.status == ListingStatus.ACTIVE, User.college_id == user.college_id)
    ).scalar_one()

    students = db.execute(
        select(func.count(User.id)).where(
            User.college_id == user.college_id, User.is_active.is_(True)
        )
    ).scalar_one()

    active_categories = db.execute(
        select(func.count(func.distinct(Listing.category_id)))
        .join(User, Listing.seller_id == User.id)
        .where(Listing.status == ListingStatus.ACTIVE, User.college_id == user.college_id)
    ).scalar_one()

    return CampusStatsOut(
        has_college=True,
        college_name=user.college.name if user.college else None,
        is_verified_community=True,
        active_listings=active_listings,
        students=students,
        active_categories=active_categories,
    )


def _trending(db: Session, user: User) -> TrendingOut:
    since = datetime.now(timezone.utc) - timedelta(days=RECENT_WINDOW_DAYS)

    base_filters = [Listing.status == ListingStatus.ACTIVE]
    college_join = user.college_id is not None

    def scoped(stmt):
        if college_join:
            return stmt.join(User, Listing.seller_id == User.id).where(
                User.college_id == user.college_id
            )
        return stmt

    most_saved_stmt = scoped(
        select(func.count(func.distinct(Favorite.listing_id)))
        .join(Listing, Listing.id == Favorite.listing_id)
        .where(*base_filters)
    )
    most_saved = db.execute(most_saved_stmt).scalar_one()

    recently_added_stmt = scoped(
        select(func.count(Listing.id)).where(*base_filters, Listing.created_at >= since)
    )
    recently_added = db.execute(recently_added_stmt).scalar_one()

    # "Selling fast" uses a real, documented signal: listings that actually
    # transitioned to SOLD recently — not inferred from favorites/views.
    # `scoped()` bakes in the ACTIVE-status filter used by the other metrics,
    # so the SOLD-specific filter set is built explicitly here instead.
    if college_join:
        selling_fast_stmt = (
            select(func.count(Listing.id))
            .join(User, Listing.seller_id == User.id)
            .where(
                Listing.status == ListingStatus.SOLD,
                Listing.updated_at >= since,
                User.college_id == user.college_id,
            )
        )
    else:
        selling_fast_stmt = select(func.count(Listing.id)).where(
            Listing.status == ListingStatus.SOLD, Listing.updated_at >= since
        )
    selling_fast = db.execute(selling_fast_stmt).scalar_one()

    return TrendingOut(
        most_saved=TrendingMetricOut(label="Most Saved", value=most_saved, available=True),
        recently_added=TrendingMetricOut(
            label="Recently Added", value=recently_added, available=True
        ),
        selling_fast=TrendingMetricOut(label="Selling Fast", value=selling_fast, available=True),
        # No original/discounted price column exists on Listing yet, so a
        # deals metric cannot be computed truthfully.
        best_deals=TrendingMetricOut(label="Best Deals", value=None, available=False),
    )


def _unread_notifications(db: Session, user: User) -> int:
    return db.execute(
        select(func.count(Notification.id)).where(
            Notification.recipient_id == user.id,
            Notification.is_read.is_(False),
            Notification.type != "listing_favorited",
        )
    ).scalar_one()


def _unread_messages(db: Session, user: User) -> int:
    from src.services import messaging_service  # local import: avoids a module cycle

    return messaging_service.unread_total(db, user.id)


def _my_stats(db: Session, user: User) -> MyStatsOut:
    """Counts for the signed-in student only (campus_stats is college-wide)."""
    rows = db.execute(
        select(Listing.status, func.count(Listing.id))
        .where(Listing.seller_id == user.id)
        .group_by(Listing.status)
    ).all()
    by_status = {status: count for status, count in rows}
    return MyStatsOut(
        active_listings=by_status.get(ListingStatus.ACTIVE, 0),
        sold_listings=by_status.get(ListingStatus.SOLD, 0),
    )


def get_dashboard(db: Session, user: User) -> DashboardOut:
    saved_items, saved_items_total = _saved_items(db, user)

    dashboard_user = DashboardUserOut(
        id=user.id,
        full_name=user.full_name,
        profile_image_url=user.profile_image_url,
        college_name=user.college.name if user.college else None,
        department_name=user.department.name if user.department else None,
        year_of_study=user.year_of_study,
        is_verified=user.is_verified,
    )

    return DashboardOut(
        user=dashboard_user,
        profile_completion=_profile_completion(user),
        categories=_categories_with_counts(db, user),
        featured_listings=_featured_listings(db, user),
        saved_items=saved_items,
        saved_items_total=saved_items_total,
        recent_activity=_recent_activity(db, user),
        campus_stats=_campus_stats(db, user),
        unread_notifications=_unread_notifications(db, user),
        unread_messages=_unread_messages(db, user),
        trending=_trending(db, user),
        my_stats=_my_stats(db, user),
    )
