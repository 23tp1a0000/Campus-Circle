# Authentication

Single canonical `users` table — mobile+OTP registration, login and any future
auth method all map to the same account, never separate user records.

## Registration flow

1. **`POST /auth/send-otp`** — phone -> 6-digit OTP, generated with
   `secrets.randbelow` and stored in `otp_verifications` as an HMAC-SHA256
   digest (never plaintext, never returned to the browser, never logged
   outside the development provider).
2. **`POST /auth/verify-otp`** — on success, returns a short-lived
   **registration token** (`type=purpose`, `purpose=registration`), and creates
   a `registration_sessions` row. This token authorizes *only* the remaining
   registration endpoints — it is rejected by every protected API
   (`/users/me`, `/auth/logout`, `/admin/*`), which only accept `type=access`.
3. **`POST /auth/register/id-card`** (Bearer: registration token) — uploads the
   college-ID photo. The file is decoded with Pillow, format/size/dimensions
   validated, re-encoded as a fresh JPEG (stripping EXIF/GPS and any embedded
   payload), and stored under a server-generated key
   (`verification/{session_id}/{random}.jpg`) — never the client filename.
4. **`POST /auth/register`** (Bearer: registration token) — validates full
   name, hall ticket number, `college_id` (must reference an active college)
   and password, then creates the `users` row in one transaction: user insert,
   marking the registration session complete, and an audit log entry all
   commit together or none do. If the DB insert fails after the ID was
   uploaded, the uploaded object is deleted — no orphaned files, no partial
   accounts. `verification_status` starts as `PENDING`; uploading an ID is
   evidence submitted, not verification granted.

The frontend never sets `is_verified`, `verification_status`, `user_id`,
`password_hash` or `created_at` — the request schema rejects unknown fields
(`extra="forbid"`), so the backend alone controls these values.

## Login

`POST /auth/login` checks the phone+password with Argon2
(`src/core/security.py`), and on success creates a `login_sessions` row (only
`token_hash = SHA-256(jti)` is stored — never the raw JWT) and returns an
access token (`type=access`, `sub=user_id`, `sid=session_id`, `jti=...`).
A wrong password and an unregistered phone return the identical
`401 {"code": "invalid_credentials", ...}` response, in constant time either
way, so a phone number's registration status can't be enumerated. Failed
attempts are tracked in `login_attempts` (keyed by an HMAC of the phone, not
the phone itself) and lock out after `LOGIN_MAX_FAILED_ATTEMPTS` for
`LOGIN_LOCKOUT_MINUTES` — applied identically whether or not the number has an
account.

`POST /auth/logout` revokes the specific `login_sessions` row server-side
(`revoked_at`), so the token stops working immediately, not just on the client.

## Password reset

`POST /auth/password-reset/send-otp` always returns the same generic message
regardless of whether the phone is registered; the OTP is only actually sent
(as a background task, after the response) if an active account exists.
`POST /auth/password-reset/verify-otp` also gives identical
status/body for a wrong OTP and an unknown phone, and returns a **reset token**
(`purpose=password_reset`) scoped to that one user + OTP.
`POST /auth/password-reset/complete` sets the new Argon2 hash and revokes every
existing `login_sessions` row for that user, so a stolen session can't survive
a reset.

## Token types

| Token | Claims | Accepted by |
|---|---|---|
| Access | `sub`=user id, `sid`=session id, `jti` | Protected APIs (`/users/me`, `/auth/logout`, `/admin/*`) |
| Registration | `sub`=registration session id, `phone` | `/auth/register/*` only |
| Password reset | `sub`=user id, `oid`=otp id, `phone` | `/auth/password-reset/complete` only |

Each carries a `type` claim (`access` vs `purpose`) so a purpose token can never
be replayed where an access token is expected, and vice versa — see
`src/core/dependencies.py`.

## SMS delivery

`OTP_PROVIDER=development` (default outside production) logs the code to the
API server's console only — nothing is sent, and it refuses to run at all when
`APP_ENV=production`. `OTP_PROVIDER=twilio` sends real SMS via Twilio's REST
API using `TWILIO_*` environment variables; if they're missing or Twilio
rejects the request, the API returns `503 {"code": "sms_unavailable"}` rather
than pretending the SMS was sent.
