from fastapi import APIRouter
from sqlalchemy import select

from src.core.dependencies import DbSession
from src.models.category import Category
from src.schemas.category import CategoryOut

router = APIRouter(prefix="/categories", tags=["categories"])


@router.get("", response_model=list[CategoryOut])
def list_categories(db: DbSession) -> list[CategoryOut]:
    categories = db.execute(select(Category).where(Category.is_active.is_(True))).scalars().all()
    return categories
