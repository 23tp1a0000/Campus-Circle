from fastapi import APIRouter
from sqlalchemy import text

from src.core.database import SessionLocal
from src.schemas.common import HealthResponse

router = APIRouter(tags=["health"])


@router.get("/health", response_model=HealthResponse)
def health_check() -> HealthResponse:
    db_status = "ok"
    db = SessionLocal()
    try:
        db.execute(text("SELECT 1"))
    except Exception:
        db_status = "unreachable"
    finally:
        db.close()
    return HealthResponse(status="ok", database=db_status)
