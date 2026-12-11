# Testing and verification status

## Safe backend test requirements

Backend API and migration tests require a **disposable PostgreSQL database** whose database name ends in `_test`. The session fixture refuses any other database name before it resets schema, and runs the Alembic migration chain to build the test schema. Never point the suite at development or production data.

```bash
cd server
python -m venv .venv
. .venv/bin/activate
pip install -r requirements-dev.txt
# Start the repository's PostgreSQL service using docker compose, or provision a
# separate disposable PostgreSQL instance.
TEST_DATABASE_URL=postgresql+psycopg2://campus_circle:campus_circle@localhost:5432/campus_circle_test \
  pytest -q
```

## Latest repository verification (2026-12-11)

| Check | Actual result |
|---|---|
| Backend test collection | 258 tests collected with `pytest --collect-only -q`; collection succeeds. |
| Backend test execution | **Blocked, not passed.** `pytest -q` stopped safely before running tests because the configured default database was `campus_circle`, not a disposable `_test` database. This workspace has no Docker CLI, PostgreSQL server/client binaries, or provisioned test database. |
| Backend Python compilation | Passed: `.venv/bin/python -m compileall -q src tests`. |
| Backend Ruff | Passed: `.venv/bin/ruff check src tests`. |
| Backend Black check | Passed: `.venv/bin/black --check src tests`. |
| Cookie/CSRF middleware smoke | 3 direct ASGI checks passed: cookie-authenticated unsafe request without CSRF token rejected, untrusted Origin rejected, and CSRF endpoint returns a matching HttpOnly cookie/body token. Database-backed login/logout was not covered by this smoke. |
| Frontend lint | Passed: `npm run lint`. |
| Frontend production build | Passed: `npm run build` (Vite emitted a non-fatal large-chunk warning). |
| Frontend unit tests | 36 passed across 5 files: `npm test -- --reporter=dot`. |
| E2E syntax | Both E2E scripts pass `node --check`. E2E workflows were not run because the browser/server/test-database setup is not provisioned. |
| Alembic migration execution | Online upgrade/downgrade not run: no PostgreSQL service/database is available. Offline PostgreSQL SQL generation succeeded for `alembic upgrade head --sql` (571 lines) and `alembic downgrade head:base --sql` (249 lines); this does not prove execution against an existing database. |
| CI workflow | Not run from this checkout. |
| Production dependency audit | `npm audit --omit=dev` reports 2 remaining React Router advisories (1 moderate, 1 high); patched non-breaking dependencies were updated with `npm audit fix`. Full React Router 7 migration was not taken because it is a breaking major and needs compatibility work. |

The failing environment gate is intentional and must not be bypassed. Start a
PostgreSQL test service (for example, `docker compose up -d postgres`, then create
`campus_circle_test` with the local development credentials) and set
`TEST_DATABASE_URL` to run the complete backend suite. Verify migrations both
from an empty database and from a representative populated snapshot before
production deployment.

## Existing coverage

The backend suite covers registration/OTP/session lifecycle, private college-ID
uploads, password reset, authorization, marketplace listings/search/favorites,
conversation messaging and attachments, notifications, moderation reports,
security headers, and storage. The frontend suite includes utility and CSP
checks. These coverage areas do not mean every product workflow has complete
integration or browser E2E verification; consult `docs/project-status.md` for
known implementation gaps.
