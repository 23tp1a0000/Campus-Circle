from fastapi import APIRouter

from src.core.dependencies import CurrentUser, DbSession
from src.schemas.dashboard import DashboardOut
from src.services.dashboard_service import get_dashboard

router = APIRouter(prefix="/dashboard", tags=["dashboard"])


@router.get("", response_model=DashboardOut)
def read_dashboard(db: DbSession, user: CurrentUser) -> DashboardOut:
    """The authenticated user's dashboard: profile, campus-scoped listings,
    favorites, activity and notification/message counts. Every field is
    computed from this user's own data — nothing here is shared across users
    and no `user_id`/`college_id` is ever accepted from the client."""
    return get_dashboard(db, user)
