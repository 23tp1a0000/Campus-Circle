"""
Import REAL colleges from a CSV file into PostgreSQL.

    python -m src.seed.import_colleges colleges.csv

CSV header (name is required, the rest optional):
    name,short_name,city,state,country

Idempotent: colleges are matched by exact name; existing rows are updated and
re-activated, new rows are created. Nothing is invented — only what the file lists.
"""

import argparse
import csv
import sys

from src.core.database import SessionLocal
from src.core.logging import configure_logging, get_logger
from src.models.college import College

configure_logging()
logger = get_logger(__name__)

FIELDS = ("short_name", "city", "state", "country")


def import_colleges(path: str) -> tuple[int, int]:
    created = updated = 0
    db = SessionLocal()
    try:
        with open(path, newline="", encoding="utf-8-sig") as handle:
            reader = csv.DictReader(handle)
            if not reader.fieldnames or "name" not in reader.fieldnames:
                raise SystemExit("CSV must have a header row containing a 'name' column.")
            for row in reader:
                name = (row.get("name") or "").strip()
                if not name:
                    continue
                values = {f: (row.get(f) or "").strip() or None for f in FIELDS}
                college = db.query(College).filter_by(name=name).first()
                if college is None:
                    db.add(College(name=name, is_active=True, **values))
                    created += 1
                else:
                    for field, value in values.items():
                        if value is not None:
                            setattr(college, field, value)
                    college.is_active = True
                    updated += 1
        db.commit()
    except Exception:
        db.rollback()
        raise
    finally:
        db.close()
    return created, updated


if __name__ == "__main__":
    parser = argparse.ArgumentParser(
        description=__doc__, formatter_class=argparse.RawTextHelpFormatter
    )
    parser.add_argument("csv_path")
    created, updated = import_colleges(parser.parse_args().csv_path)
    logger.info("Colleges imported: %d created, %d updated.", created, updated)
    sys.exit(0)
