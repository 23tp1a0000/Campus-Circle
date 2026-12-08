import uuid

from pydantic import BaseModel, ConfigDict


class CollegeOut(BaseModel):
    """Public college fields only — nothing internal."""

    model_config = ConfigDict(from_attributes=True)
    id: uuid.UUID
    name: str
    short_name: str | None = None
    city: str | None = None
    state: str | None = None
    country: str | None = None
    logo_url: str | None = None
