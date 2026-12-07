# Database

PostgreSQL database `campus_circle`. Alembic is the authoritative migration
mechanism; `Base.metadata.create_all()` is never used against a real database.

## Setup

```bash
createdb campus_circle
cd server
alembic upgrade head
python -m src.seed.seed_runner
```

## Tables (21)

| Table | Purpose |
|---|---|
| users | Registered students; single canonical identity for OTP + future email/password auth |
| colleges | Multi-college support |
| departments | Belongs to a college |
| categories | Marketplace categories (seeded) |
| listings | Core marketplace item; status machine DRAFT→ACTIVE→RESERVED→SOLD, or →EXPIRED/REMOVED |
| listing_media | Multiple images per listing; DB stores metadata, files live in storage backend |
| favorites | User saves a listing (unique per user+listing) |
| comments | Listing comments with optional replies (`parent_comment_id`), soft delete |
| user_follows | Social follow graph (no self-follow) |
| conversations | Optionally tied to a listing |
| conversation_participants | Membership + read state |
| messages | TEXT / SYSTEM / OFFER types |
| offers | Price negotiation; buyer≠seller, amount≥0 |
| notifications | Recipient/actor/type; type is a free string so new types don't need a migration |
| notification_preferences | One row per user |
| reports | Listing/user reports with reason + status |
| user_blocks | No self-block |
| audit_logs | Security-relevant actions; never stores secrets |
| login_sessions | Stores token *hash*, not raw tokens |
| user_activities | Activity feed; JSONB `activity_metadata` for flexible extras only |
| reviews | Future post-sale reputation — DB-ready, not wired into the MVP app |

## ER diagram

```mermaid
erDiagram
    COLLEGES ||--o{ DEPARTMENTS : has
    COLLEGES ||--o{ USERS : contains
    DEPARTMENTS ||--o{ USERS : contains
    USERS ||--o{ LISTINGS : creates
    CATEGORIES ||--o{ LISTINGS : categorizes
    LISTINGS ||--o{ LISTING_MEDIA : contains
    USERS ||--o{ FAVORITES : creates
    LISTINGS ||--o{ FAVORITES : receives
    USERS ||--o{ COMMENTS : writes
    LISTINGS ||--o{ COMMENTS : receives
    USERS ||--o{ USER_FOLLOWS : follows
    LISTINGS ||--o{ CONVERSATIONS : discussed_in
    CONVERSATIONS ||--o{ CONVERSATION_PARTICIPANTS : has
    CONVERSATIONS ||--o{ MESSAGES : contains
    LISTINGS ||--o{ OFFERS : receives
    USERS ||--o{ NOTIFICATIONS : receives
    USERS ||--o{ REPORTS : files
    USERS ||--o{ USER_BLOCKS : blocks
    USERS ||--o{ AUDIT_LOGS : generates
    USERS ||--o{ LOGIN_SESSIONS : has
    USERS ||--o{ USER_ACTIVITIES : performs
```

## Constraints verified against a live PostgreSQL 16 instance

- 41 foreign keys
- Check constraints: non-negative price/views/offer amount, no self-follow,
  no self-block, buyer≠seller on offers, review rating 1–5
- Unique constraints: `(college_id, name)` on departments, `(user_id, listing_id)`
  on favorites, `(follower_id, following_id)` on follows, `(blocker_id,
  blocked_id)` on blocks, one `notification_preferences` row per user, one
  `conversation_participants` row per (conversation, user)
- `alembic upgrade head`, `alembic downgrade -1`, and re-`upgrade head` all
  verified to run cleanly, including PostgreSQL ENUM type cleanup on downgrade

## Seed data (idempotent — verified by running twice)

2 example colleges, 6 departments each (12 total), 15 categories.
