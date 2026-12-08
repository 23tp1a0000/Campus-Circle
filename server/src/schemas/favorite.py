import uuid

from pydantic import BaseModel


class FavoriteActionOut(BaseModel):
    """Result of a favorite/unfavorite mutation — the new state, for the
    frontend to reconcile the heart control without re-fetching the list."""

    listing_id: uuid.UUID
    favorited: bool
