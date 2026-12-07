# Architecture

```
                 ┌───────────────────────┐
                 │     React Client      │
                 └───────────┬───────────┘
                             │ HTTP/JSON
                             ↓
                 ┌───────────────────────┐
                 │      FastAPI API      │  /api/v1
                 └───────────┬───────────┘
                             ↓
                 ┌───────────────────────┐
                 │ Services / Business   │
                 │ Logic / Validation    │
                 └───────────┬───────────┘
                             ↓
                 ┌───────────────────────┐
                 │    SQLAlchemy ORM     │
                 └───────────┬───────────┘
                             ↓
                 ┌───────────────────────┐
                 │      PostgreSQL       │
                 └───────────────────────┘
                             +
                             ↓
                 ┌───────────────────────┐
                 │    Storage Service    │
                 │ Local (dev) / S3(prod)│
                 └───────────────────────┘
```

Layers: `routes` (HTTP boundary, Pydantic schemas in/out) → `services` (business
rules, transactions) → `repositories` (query encapsulation, added as each
domain is implemented) → `models` (SQLAlchemy ORM, source of truth for schema
via Alembic). The frontend never decides authorization — the backend re-checks
ownership on every mutating request.
