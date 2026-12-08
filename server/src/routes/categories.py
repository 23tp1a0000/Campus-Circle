from fastapi import APIRouter
from sqlalchemy import select

from src.core.dependencies import DbSession
from src.models.category import Category
from src.schemas.category import CategoryOut

router = APIRouter(prefix="/categories", tags=["categories"])


@router.get("", response_model=list[CategoryOut])
def list_categories(db: DbSession) -> list[CategoryOut]:
    stmt = select(Category).where(Category.is_active.is_(True))
    # FastAPI serialises each ORM row through CategoryOut(from_attributes=True);
    # .scalars() returns a Sequence, not a list, so convert explicitly.
    return [CategoryOut.model_validate(row) for row in db.execute(stmt).scalars().all()]
