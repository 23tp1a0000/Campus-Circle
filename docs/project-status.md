# Project status (reviewed 2026-12-11)

This status distinguishes code presence from verified end-to-end workflows. The
repository has a substantive React/FastAPI/PostgreSQL product, but it is not yet
verified as production-ready. Database-backed tests and E2E workflows remain
unexecuted in the current environment.

| Feature area | Status | Evidence / gap |
|---|---|---|
| Registration, login, session revocation, reset | Partially implemented | Existing JWT/session/OTP flows; browser access moved to HttpOnly cookie + CSRF in this change. Database integration suite could not run here. |
| OTP delivery | Partially implemented | Development and Twilio SMS providers exist; production development-provider fallback is rejected at startup and Twilio configuration is validated. No real provider credentials/destination were supplied, so live delivery is unverified. |
| Student verification | Partially implemented | Private ID upload, student submission, admin endpoints and audit support exist; complete moderation workflow was not exercised here. |
| Sale marketplace | Partially implemented | Listing creation/browse/search/detail/edit/delete, media, favorites, campus scoping are present. End-to-end verification is blocked by absent PostgreSQL/browser stack. |
| Rental and exchange marketplace | Pending | No transaction type or rental/exchange business fields/workflows were found in the existing Listing/API/UI model. |
| Offers and negotiations | Pending | An Offer ORM model exists, but no registered Offer API router or complete offer-management UI/workflow was found. |
| Messaging and blocking | Partially implemented | Conversation, message, attachments, read-state and block behavior exist. The E2E test's unconditional block assertion was replaced with a timed behavioral assertion; browser run remains pending. |
| Notifications | Partially implemented | Notification APIs/UI and preferences exist; not browser-verified in this environment. |
| Favorites and listing management | Partially implemented | Existing APIs and screens; not browser-verified in this environment. |
| Reviews, comments, follows | Pending / not established | Models exist, but corresponding user-facing end-to-end workflows were not found in the registered route inventory. |
| Reporting and moderation | Partially implemented | Existing reporting/admin functionality and private evidence paths; full review/action workflow was not verified here. |
| UI and accessibility | Partially implemented | Existing responsive React UI builds and lints; full WCAG/responsive review was not performed. |

## Current verification snapshot

- Frontend lint: passed.
- Frontend build: passed; Vite reports a non-fatal chunk over 500 kB.
- Frontend unit tests: 36 passed (5 files).
- Backend lint, formatting and Python compilation: passed.
- Backend pytest collection: 258 tests collected.
- Backend test execution and Alembic execution: blocked because no disposable
  PostgreSQL `_test` database is available; the suite safely refuses to run on
  the default `campus_circle` database. Docker/PostgreSQL binaries are absent.
- CSRF middleware smoke checks: 3 passed without database-backed login.
- Browser E2E and CI: not run.

See `docs/testing.md` for exact commands and environment limitations and
`docs/authentication.md` for the current cookie/CSRF behavior.
