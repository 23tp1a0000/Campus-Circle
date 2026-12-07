# CampusCircle

**Students have it. Students need it. We connect them.**

A campus-focused student-to-student marketplace web application.
React frontend, FastAPI backend, PostgreSQL database.

## Architecture

```
React Frontend → FastAPI API → Service/Business Layer → SQLAlchemy ORM → PostgreSQL
Uploaded media: FastAPI → StorageService → Local Storage (dev) / AWS S3 (prod)
```

## Repository layout

```
CampusCircle/
├── client/     React + Vite frontend
├── server/     FastAPI backend, SQLAlchemy models, Alembic migrations
├── docs/       Architecture, database, API, security, phase docs
├── scripts/    Setup/utility scripts
├── tests/      Cross-cutting/e2e tests
└── docker-compose.yml   Local PostgreSQL only
```

## Prerequisites

- Python 3.11+
- Node.js 20+
- PostgreSQL 16 (or `docker compose up -d postgres`)

## Setup

```bash
git clone <repo-url> && cd CampusCircle

# 1. Database
createdb campus_circle
# or: docker compose up -d postgres

# 2. Backend
cd server
python -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env          # edit DATABASE_URL / SECRET_KEY
alembic upgrade head
python -m src.seed.seed_runner
uvicorn src.main:app --reload

# 3. Frontend (new terminal)
cd client
npm install
cp .env.example .env          # edit VITE_API_BASE_URL if needed
npm run dev
```

Open http://localhost:5173. Backend health check: http://localhost:8000/api/v1/health

## Testing

```bash
cd server
createdb campus_circle_test
DATABASE_URL=postgresql+psycopg2://campus_circle:campus_circle@localhost:5432/campus_circle_test pytest
```

## Documentation

See `/docs` — architecture, database schema & ER diagram, API reference plan,
authentication design, storage, security notes, testing strategy, deployment,
development phases, and current project status.

## Development phases

Phase 0 (this foundation) → Authentication & verification → Marketplace →
Interaction (favorites/chat/reports) → Extended features (offers/notifications) →
Admin/moderation → Testing & security → Deployment.
See `docs/development-phases.md` and `docs/project-status.md`.

## Scope notes

- No online payments yet — transactions are arranged student-to-student
  (contact → chat → negotiate → meet → seller marks sold).
- No Redis/MongoDB/Elasticsearch — PostgreSQL is the single source of truth.
- Database tables exist for planned features (comments, follows, offers,
  notifications, reviews) ahead of their full application implementation —
  see `docs/project-status.md` for what's actually wired up vs. planned.
