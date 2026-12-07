# Security

- **Passwords**: Argon2 (`argon2-cffi`), never logged, never returned by any API.
- **OTPs**: 6 digits from `secrets.randbelow` (CSPRNG), stored only as an
  HMAC-SHA256 digest with expiry/attempt-count/resend-cooldown/hourly-cap;
  never returned in a response or written to logs/audit rows.
- **Tokens**: JWT (`python-jose`) signed with `SECRET_KEY`. Three distinct
  purposes (access / registration / password-reset) that cannot be swapped —
  see `docs/authentication.md`. `login_sessions.token_hash` stores a hash of
  the token identifier, never the raw JWT, so a DB read can't yield a usable
  session.
- **Account enumeration**: login and password-reset responses are identical
  (status, body, and — for login — timing) whether or not the phone is
  registered.
- **Login throttling**: failed attempts are tracked by an HMAC of the phone
  (not the phone itself) and lock out after N failures for M minutes,
  independent of whether an account exists for that number.
- **Uploads**: content-type, extension and the actual file signature/decoded
  image are all checked; the image is re-encoded (dropping EXIF/embedded
  data) before storage under a server-generated key — the client filename is
  never used as a path. `LocalStorageService` also rejects any key that would
  resolve outside its base directory.
- **Private evidence**: college-ID images are never given a public URL. They
  are stored under a private key and only readable through
  `GET /admin/verification/users/{id}/college-id`, which requires an admin
  access token and is audit-logged (`COLLEGE_ID_VIEWED`).
- **Ownership checks**: a client-supplied ID (e.g. `seller_id`) is never
  trusted alone — resolved from the authenticated session server-side.
- **CORS**: restricted via `CORS_ORIGINS` — never `*` with credentials in
  production.
- **Startup guard**: the app refuses to start with `APP_ENV=production` and a
  default/short `SECRET_KEY` (`Settings.validate_runtime`).
- **No secrets committed**: `.env` is git-ignored; `.env.example` has
  placeholders only.
- **Logging/audit**: `audit_logs` and application logs never record
  passwords, OTPs, raw tokens or secrets — validation-error responses also
  never echo back a submitted password/OTP.
