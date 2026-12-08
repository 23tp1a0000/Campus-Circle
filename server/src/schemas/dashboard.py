import uuid
from datetime import datetime
from typing import Optional

from pydantic import BaseModel, ConfigDict

from src.schemas.listing import ListingSummaryOut


class DashboardUserOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    full_name: str
    profile_image_url: Optional[str] = None
    college_name: Optional[str] = None
    department_name: Optional[str] = None
    year_of_study: Optional[int] = None
    is_verified: bool


class ProfileCompletionOut(BaseModel):
    percentage: int
    completed_fields: int
    total_fields: int
    is_complete: bool


class CategoryWithCountOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    name: str
    icon: Optional[str] = None
    listing_count: int


class CampusStatsOut(BaseModel):
    has_college: bool
    college_name: Optional[str] = None
    is_verified_community: bool = False
    active_listings: int = 0
    students: int = 0
    active_categories: int = 0


class MyStatsOut(BaseModel):
    """The signed-in student's own counters, so the dashboard does not have to
    guess them from the campus-wide numbers."""

    active_listings: int = 0
    sold_listings: int = 0


class TrendingMetricOut(BaseModel):
    """A single Trending-on-Campus tile. `available=False` means the schema
    cannot yet support this metric truthfully — the frontend must render an
    unavailable state rather than treat `value` as a real zero."""

    label: str
    value: Optional[int] = None
    available: bool = True


class TrendingOut(BaseModel):
    most_saved: TrendingMetricOut
    recently_added: TrendingMetricOut
    selling_fast: TrendingMetricOut
    best_deals: TrendingMetricOut


class RecentActivityItemOut(BaseModel):
    id: uuid.UUID
    activity_type: str
    message: str
    listing_id: Optional[uuid.UUID] = None
    created_at: datetime


class DashboardOut(BaseModel):
    user: DashboardUserOut
    profile_completion: ProfileCompletionOut
    categories: list[CategoryWithCountOut]
    featured_listings: list[ListingSummaryOut]
    saved_items: list[ListingSummaryOut]
    saved_items_total: int
    recent_activity: list[RecentActivityItemOut]
    campus_stats: CampusStatsOut
    unread_notifications: int
    unread_messages: int
    trending: TrendingOut
    my_stats: MyStatsOut = MyStatsOut()
