"""
Idempotent database seed runner.

    python -m src.seed.seed_runner                 # categories + departments reference data
    python -m src.seed.seed_runner --dev-colleges  # ALSO load fictional dev colleges (never in production)

Safe to run multiple times — uses get-or-create semantics, never duplicates.
Real colleges are imported with:  python -m src.seed.import_colleges colleges.csv
"""

import argparse

from src.core.config import settings
from src.core.database import SessionLocal
from src.core.logging import configure_logging, get_logger
from src.models.category import Category
from src.models.college import College
from src.models.department import Department
from src.seed.dev_seed_data import DEV_COLLEGES
from src.seed.seed_data import CATEGORIES, DEPARTMENTS

configure_logging()
logger = get_logger(__name__)


def seed_colleges_and_departments(db, colleges: list[dict]) -> None:
    for college_data in colleges:
        college = db.query(College).filter_by(name=college_data["name"]).first()
        if college is None:
            college = College(**college_data)
            db.add(college)
            db.flush()
            logger.info("Created college: %s", college.name)
        for dept_name in DEPARTMENTS:
            exists = db.query(Department).filter_by(college_id=college.id, name=dept_name).first()
            if exists is None:
                db.add(Department(college_id=college.id, name=dept_name))
                logger.info("Created department: %s / %s", college.name, dept_name)


def seed_categories(db) -> None:
    for name in CATEGORIES:
        exists = db.query(Category).filter_by(name=name).first()
        if exists is None:
            db.add(Category(name=name))
            logger.info("Created category: %s", name)


def run(include_dev_colleges: bool = False) -> None:
    if include_dev_colleges and settings.is_production:
        raise SystemExit("Refusing to load development colleges when APP_ENV=production.")
    db = SessionLocal()
    try:
        seed_categories(db)
        if include_dev_colleges:
            seed_colleges_and_departments(db, DEV_COLLEGES)
        db.commit()
        logger.info("Seed completed successfully.")
    except Exception:
        db.rollback()
        logger.exception("Seed failed — rolled back.")
        raise
    finally:
        db.close()


if __name__ == "__main__":
    parser = argparse.ArgumentParser(
        description=__doc__, formatter_class=argparse.RawTextHelpFormatter
    )
    parser.add_argument(
        "--dev-colleges",
        action="store_true",
        help="also load fictional development colleges (refused in production)",
    )
    run(include_dev_colleges=parser.parse_args().dev_colleges)
