# API (plan vs. implemented)

Base path: `/api/v1`. Documents only routes that actually exist in code —
see `server/src/routes/`.

## Implemented

| Method | Path | Auth | Notes |
|---|---|---|---|
| GET | /health | none | App + DB connectivity check |
| POST | /auth/send-otp | none | Registration OTP; DB-backed, rate-limited |
| POST | /auth/verify-otp | none | Returns a registration token (not an access token) |
| GET | /auth/register/session | registration token | Current registration progress |
| POST | /auth/register/id-card | registration token | Upload college-ID photo (multipart) |
| DELETE | /auth/register/id-card | registration token | Remove the uploaded photo |
| POST | /auth/register | registration token | Creates the account (full_name, hall_ticket_number, college_id, password, confirm_password) |
| GET | /auth/csrf | none | Browser bootstrap: returns a short-lived CSRF value and sets its HttpOnly cookie |
| POST | /auth/login | none | phone + password -> non-sensitive metadata; access JWT is set in an HttpOnly cookie, not returned in JSON |
| POST | /auth/logout | cookie + CSRF header (or explicit bearer client) | Revokes the current session and expires auth cookies |
| POST | /auth/password-reset/send-otp | none | Always returns a generic message |
| POST | /auth/password-reset/verify-otp | none | Returns a reset token |
| POST | /auth/password-reset/complete | reset token | Sets new password, revokes all sessions |
| GET | /users/me | access token | Current user's own profile (no sensitive fields) |
| GET | /users/me/export | access token | Download account profile, notification preferences, block IDs and report history as private JSON; excludes credentials and private ID images |
| POST | /users/me/college-email/send-otp | access token | Create a short-lived OTP for a `.edu` / `.edu.in` address (development code is logged when SMTP is unset; configure SMTP_* variables for delivery, production fails closed without SMTP) |
| POST | /users/me/college-email/verify-otp | access token | Verify a one-time college-email code and link the verified address |
| GET | /users/me/preferences | access token | Read notification preferences (defaults returned if not yet saved) |
| PATCH | /users/me/preferences | access token | Persist notification preferences |
| GET | /users/me/blocks | access token | List students blocked by the caller |
| DELETE | /users/{user_id}/block | access token | Unblock a student |
| POST | /safety/reports | access token | Submit a private JSON safety report for moderation review |
| POST | /safety/incidents | access token | Submit a structured safety incident (multipart; optional sanitized screenshot evidence) |
| GET | /admin/reports/{report_id}/evidence | admin access token | View a private safety screenshot; access is audit-logged and never publicly served |
| PUT | /users/me/college-id | access token | Submit front and back ID photos; status becomes PENDING for admin review |
| GET | /users/me/college-id | access token | Streams the caller's private front ID image |
| GET | /users/me/college-id/back | access token | Streams the caller's private back ID image |
| GET | /admin/verification/users/{id}/college-id | admin access token | Streams the private ID image; audit-logged |
| GET | /admin/verification/users/{id}/college-id/back | admin access token | Streams the private back ID image; admin-only and audit-logged |
| GET | /colleges | none | Active colleges, from PostgreSQL |
| GET | /categories | none | Active categories |

## Planned (later phases, per docs/development-phases.md)

`/listings/{id}/favorite`, `/comments`, `/follows`, and `/offers` remain planned.
Do not treat these as implemented until the corresponding router exists under
`server/src/routes/`.

## Marketplace, messaging, notifications, reports (implemented)

All require a bearer token. Campus scoping: users with a college only see listings and student profiles from the same college; hidden resources return 404. Direct student-to-student chats enforce the same campus rule. Users without a college retain the existing unscoped behavior.

- `GET /listings` (q, category_id, condition, min_price, max_price, sort, page, page_size) · `GET /listings/mine?status=` · `GET /listings/{id}/related` (ranked active campus items, scored by category/title similarity, condition, price, popularity, and the viewer's saved categories)
- `POST /listings` (multipart: title, price, category_id, condition, description, negotiable, location, images[<=6]) · `GET/PATCH/DELETE /listings/{id}` (DELETE = soft remove)
- `POST /listings/{id}/images` · `DELETE /listings/{id}/images/{media_id}` · `PUT /listings/{id}/images/{media_id}/primary` · `GET /listings/media/{listing_id}/{file}` (public image)
- `GET /users/{id}` public profile
- `GET/POST /conversations` · `GET /conversations/unread-count` · `GET /conversations/{id}` · `GET/POST /conversations/{id}/messages` · `POST /conversations/{id}/messages/attachments?kind=image|audio` (multipart `file`) · `GET /conversations/{id}/messages/{message_id}/media` (participant-only) · `DELETE /conversations/{id}/messages/{message_id}?scope=me|everyone` · `POST /conversations/{id}/read`
- `GET /notifications` · `GET /notifications/unread-count` · `POST /notifications/read-all` · `POST /notifications/{id}/read` · `DELETE /notifications/{id}` · `DELETE /notifications` (delete all for caller; saved-item activity is not shown as a notification)
- `POST /reports` · `GET /reports/mine` · `GET /admin/reports` · `PATCH /admin/reports/{id}` (admin)
