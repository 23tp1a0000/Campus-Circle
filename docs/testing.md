# Testing

Backend tests run against a **real PostgreSQL** database whose name must end
in `_test` (the fixture refuses to run otherwise, to make sure a test run can
never touch a real database). The schema is (re)built from the Alembic
migrations before the session, and every table is truncated between tests.

```bash
createdb campus_circle_test
cd server
TEST_DATABASE_URL=postgresql+psycopg2://campus_circle:campus_circle@localhost:5432/campus_circle_test \
  pytest
# 127 passed
```

Coverage: OTP generation/hashing/expiry/attempts/resend-cooldown/hourly-cap,
registration-token isolation, college-ID upload validation (type/size/content,
private storage, path-safety), the full registration transaction (atomicity,
duplicate-phone handling, server-controlled fields, cleanup on failure),
login (success, generic invalid-credentials error, throttling, session
issuance/revocation), password reset (uniform responses, OTP reuse
prevention, session revocation on completion), and cross-cutting security
checks (token-type isolation, no secrets in responses/logs/audit, CORS,
security headers, production safety guards).

All test data (phone numbers, colleges, images) is synthetic and defined in
`tests/conftest.py` / the test files themselves.
