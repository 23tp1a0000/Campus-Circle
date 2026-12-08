from fastapi import APIRouter
from sqlalchemy import select

from src.core.dependencies import DbSession
from src.models.college import College
from src.schemas.college import CollegeOut

router = APIRouter(prefix="/colleges", tags=["colleges"])


@router.get("", response_model=list[CollegeOut])
def list_colleges(db: DbSession) -> list[CollegeOut]:
    """Active colleges from PostgreSQL. Empty when none have been loaded."""
    stmt = select(College).where(College.is_active.is_(True)).order_by(College.name)
    # FastAPI serialises each ORM row through CollegeOut(from_attributes=True);
    # .scalars() returns a Sequence, not a list, so convert explicitly.
    return [CollegeOut.model_validate(row) for row in db.execute(stmt).scalars().all()]
