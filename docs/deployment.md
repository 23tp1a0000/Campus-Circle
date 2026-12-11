# Deployment guide

No production environment is configured by this repository. The steps below are
an operational checklist, not evidence that a cloud deployment or external
provider has been verified.

## Production prerequisites

- Use a managed PostgreSQL database with TLS, least-privilege application role,
  automated backups and point-in-time recovery where available.
- Terminate HTTPS at a trusted load balancer/reverse proxy. Restrict inbound API
  traffic to that proxy; configure trusted host and CORS allowlists at the edge.
- Store media in a private S3 bucket using an IAM role or equivalent; do not
  grant public access to college-ID or moderation evidence. Use short-lived,
  scoped download URLs/authorized API access.
- Set a random `SECRET_KEY` (at least 32 random characters) from a secret
  manager. Never use `.env.example` values as production credentials.
- Configure `APP_ENV=production`, `OTP_PROVIDER=twilio`, all required `TWILIO_*`
  values, and SMTP host/from details for college-email verification. Startup
  rejects development OTP delivery, incomplete SMS configuration, and missing
  production SMTP configuration. Real SMS/email delivery still requires an
  authorized provider account and test destination.
- Set `CORS_ORIGINS` to the exact SPA origins. Keep `AUTH_COOKIE_SAMESITE=lax`
  for same-site deployments. Set it to `none` only for cross-site SPA/API
  deployments using HTTPS; credentials and CSRF headers must be allowed by the
  reverse proxy and CORS policy.

Review every variable in `server/.env.example` and `client/.env.example`; inject
secrets at deployment time. Keep local filesystem storage for development only.

## Release sequence

1. Take and verify a database backup. Do not reset or recreate production data.
2. Deploy the backend version and run the reviewed Alembic migration as a
   controlled release step (`alembic upgrade head`). No new migration was
   introduced by the cookie-authentication change in this branch.
3. Verify `/api/v1/health` and a database-backed readiness check at the load
   balancer. The current health endpoint reports the database connectivity
   indicator; it is not a substitute for monitoring and migration verification.
4. Deploy the SPA with the matching API base URL and HTTPS origin. Confirm the
   auth cookie is Secure/HttpOnly, the CSRF bootstrap returns no-store, and
   state-changing cookie-authenticated requests reject missing or invalid CSRF
   tokens.
5. Verify login, `/users/me` session bootstrap, logout/revocation, and one
   protected action with a test account. Confirm the JWT is absent from JSON,
   browser storage and JavaScript-readable cookies.
6. Verify SMS/email only with valid provider credentials and an authorized test
   destination. A mocked or local provider test does not verify real delivery.
7. Monitor API errors, OTP provider failures, database health, backup status,
   storage access denials and rate limiting. Never log credentials, OTP values,
   or raw tokens.

## Rollback

A backend rollback must be compatible with the current database schema and
active browser sessions. The auth cookie change changes the login response
contract: browser clients must use credentials/cookie bootstrap rather than
expect a JSON access token. Deploy the matching frontend and backend together.
Do not roll back by dropping tables or resetting a production database. Restore
from a verified backup only under an approved recovery procedure.
