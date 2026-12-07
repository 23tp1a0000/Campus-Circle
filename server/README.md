# CampusCircle — Backend (FastAPI + SQLAlchemy + Alembic + PostgreSQL)

## Setup

```bash
python -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt          # add requirements-dev.txt for tests/linting
cp .env.example .env                     # edit DATABASE_URL / SECRET_KEY etc.

createdb campus_circle                   # or: psql -c "CREATE DATABASE campus_circle;"
alembic upgrade head
python -m src.seed.seed_runner

uvicorn src.main:app --reload
```

Health check: `GET http://127.0.0.1:8000/api/v1/health`

## Structure

- `src/core` — config, DB session, security, exceptions, logging, dependencies
- `src/models` — SQLAlchemy models (21 tables, see /docs/database.md)
- `src/schemas` — Pydantic request/response schemas
- `src/services` — business logic, OTP, storage abstraction
- `src/routes` — FastAPI routers (mounted under `/api/v1`)
- `alembic/` — migrations (authoritative schema source of truth)
- `src/seed/` — idempotent seed data (colleges, departments, categories)

## Commands

```bash
alembic revision --autogenerate -m "message"
alembic upgrade head
alembic downgrade -1
python -m src.seed.seed_runner
pytest
```
