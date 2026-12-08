# Project status

| Phase | Status |
|---|---|
| Phase 0 — Foundation | **Complete** — DB, migrations, seed, FastAPI, React scaffold |
| Phase 1 — Authentication | **Complete** — landing page, registration (mobile → OTP → student details → college-ID upload → password), login/logout with revocable sessions, OTP-based password reset. See `docs/authentication.md`. |
| Phase 2 — Marketplace | Planned |
| Phase 3 — Interaction | Planned |
| Phase 4 — Extended Features | Planned |
| Phase 5 — Moderation | Planned |
| Phase 6 — Testing | 242 backend tests passing against real PostgreSQL (registration, login, password reset, security/token-isolation, validation, marketplace, messaging, notifications, reports). Backend lint, formatting and type checks are clean and enforced in CI. |
| Phase 7 — Deployment | Planned |

## What's real vs. what's still a placeholder

- Real: OTP generation/verification (DB-backed, hashed, rate-limited), college
  list (from PostgreSQL, empty until colleges are imported), registration
  transaction, password hashing, JWT session issuance/revocation, password
  reset, private college-ID storage.
- Requires configuration before production traffic: an actual SMS gateway.
  `OTP_PROVIDER=development` (the default) never sends a real SMS — see
  `docs/authentication.md` → "SMS delivery". Set `OTP_PROVIDER=twilio` and the
  `TWILIO_*` variables to enable real delivery.
- No real colleges are seeded by default. `python -m src.seed.seed_runner`
  only loads categories/departments reference data. Import real institutions
  with `python -m src.seed.import_colleges colleges.csv`. The two example
  colleges used during development live in `src/seed/dev_seed_data.py` and are
  only loaded with `--dev-colleges`, which refuses to run when
  `APP_ENV=production`.

Update this file as implementation progresses.

## Update: marketplace, chat, notifications, reports + UI redesign
Backend (242 tests passing) and the redesigned React client (public landing/auth theme scoped under `.pub`; dark animated authenticated shell) are implemented. Browser E2E: `tests/e2e/full-flow.e2e.mjs`.
