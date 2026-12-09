"""Seed a full demo campus: accounts, catalogue, conversations and activity.

DEVELOPMENT / TEST ONLY — refuses to run when ``APP_ENV=production``. Demo
accounts share a known password, so this must never touch real data.

    python -m src.seed.demo_seed              # idempotent: safe to re-run
    python -m src.seed.demo_seed --reset      # delete the demo users (and all
                                              # their rows) before re-creating
    python -m src.seed.demo_seed --clean      # ALSO hide test-run leftovers
                                              # ("Live Test Calculator" etc.)
                                              # so the demo catalogue is what
                                              # a reviewer sees first

Every row is keyed by a stable slug/username, so a second run updates rather
than duplicates. Bundled photos in ``demo_media/`` are copied into object
storage only when the listing has no media yet, which keeps re-runs cheap.
"""

from __future__ import annotations

import argparse
import logging
import os
import uuid
from datetime import datetime, timedelta, timezone

from sqlalchemy import select
from sqlalchemy.orm import Session

from src.core.config import settings
from src.core.database import SessionLocal
from src.core.logging import configure_logging, get_logger
from src.core.security import hash_password
from src.models.category import Category
from src.models.college import College
from src.models.conversation import Conversation
from src.models.conversation_participant import ConversationParticipant
from src.models.department import Department
from src.models.favorite import Favorite
from src.models.listing import Listing, ListingCondition, ListingStatus
from src.models.listing_media import ListingMedia
from src.models.message import Message, MessageType
from src.models.notification import Notification
from src.models.notification_preference import NotificationPreference
from src.models.user import User
from src.seed import demo_catalog as catalog
from src.seed.demo_catalog import UserSpec
from src.services.listing_service import media_public_path, media_storage_key
from src.services.storage.local_storage import LocalStorageService

configure_logging()
logger = get_logger(__name__)

DEMO_MEDIA_DIR = os.path.join(os.path.dirname(os.path.abspath(__file__)), "demo_media")
# The demo accounts all believe they are already verified students, so the
# verification banner does not follow the tour everywhere.
DEMO_VERIFICATION_STATUS = "VERIFIED"


def _now() -> datetime:
    return datetime.now(timezone.utc)


def _resolve_college(db: Session) -> College:
    """Reuse the first college on the instance so demo listings are visible to
    whoever is signed in; create the dev college when the DB is empty."""
    college = db.execute(select(College).order_by(College.created_at.asc())).scalars().first()
    if college is not None:
        return college
    college = College(
        name="Example Engineering College",
        short_name="EEC",
        city="Hyderabad",
        state="Telangana",
        country="India",
    )
    db.add(college)
    db.flush()
    logger.info("Created college: %s", college.name)
    return college


def _resolve_department(db: Session, college: College, name: str) -> Department | None:
    department = db.execute(
        select(Department).where(Department.college_id == college.id, Department.name == name)
    ).scalar_one_or_none()
    if department is None:
        department = Department(college_id=college.id, name=name)
        db.add(department)
        db.flush()
    return department


def _category_ids(db: Session) -> dict[str, uuid.UUID]:
    return {c.name: c.id for c in db.execute(select(Category)).scalars().all()}


def _upsert_user(db: Session, spec: UserSpec, college: College) -> User:
    department = _resolve_department(db, college, spec["department"])
    user = db.execute(select(User).where(User.username == spec["username"])).scalar_one_or_none()
    if user is None:
        user = User(
            username=spec["username"],
            phone=spec["phone"],
            password_hash=hash_password(catalog.DEMO_PASSWORD),
        )
        db.add(user)
        logger.info("Created demo user: %s", spec["username"])

    user.full_name = spec["full_name"]
    user.email = spec["email"]
    user.college_id = college.id
    user.department_id = department.id if department else None
    user.year_of_study = spec["year_of_study"]
    user.bio = spec["bio"]
    user.is_verified = spec["is_verified"]
    user.is_active = True
    user.verification_status = DEMO_VERIFICATION_STATUS
    if user.password_hash is None:
        user.password_hash = hash_password(catalog.DEMO_PASSWORD)
    db.flush()

    # Every demo account opts into both notification channels so the seeded
    # unread badge is not silently filtered out.
    preference = db.execute(
        select(NotificationPreference).where(NotificationPreference.user_id == user.id)
    ).scalar_one_or_none()
    if preference is None:
        db.add(NotificationPreference(user_id=user.id))
    else:
        preference.message_notifications = True
        preference.social_notifications = True
    return user


def _attach_photo(db: Session, listing: Listing, slug: str) -> None:
    """Copy the bundled photo into storage and attach it as the primary image."""
    source = os.path.join(DEMO_MEDIA_DIR, f"{slug}.jpg")
    if not os.path.isfile(source):
        logger.warning("Missing demo photo for %s", slug)
        return
    filename = f"{uuid.uuid4().hex}.jpg"
    key = media_storage_key(listing.id, filename)
    storage = LocalStorageService()
    with open(source, "rb") as handle:
        storage.upload(file_bytes=handle.read(), storage_key=key, content_type="image/jpeg")
    db.add(
        ListingMedia(
            listing_id=listing.id,
            media_url=media_public_path(listing.id, filename),
            storage_key=key,
            media_type="image/jpeg",
            file_name=f"{slug}.jpg",
            file_size=os.path.getsize(source),
            display_order=0,
            is_primary=True,
        )
    )


def _upsert_listings(
    db: Session, seller: User, categories: dict[str, uuid.UUID]
) -> dict[str, Listing]:
    by_slug: dict[str, Listing] = {}
    now = _now()
    for spec in catalog.DEMO_LISTINGS:
        category_id = categories.get(spec["category"])
        if category_id is None:
            logger.warning("Unknown category %s — skipping %s", spec["category"], spec["slug"])
            continue

        listing = db.execute(
            select(Listing).where(Listing.seller_id == seller.id, Listing.title == spec["title"])
        ).scalar_one_or_none()
        created = now - timedelta(days=spec["age_days"], hours=spec["age_days"] % 7)
        if listing is None:
            listing = Listing(
                seller_id=seller.id,
                category_id=category_id,
                title=spec["title"],
                created_at=created,
                updated_at=created,
            )
            db.add(listing)
            logger.info("Created listing: %s", spec["title"])

        listing.category_id = category_id
        listing.description = spec["description"]
        listing.price = spec["price"]
        listing.negotiable = spec["negotiable"]
        listing.condition = ListingCondition(spec["condition"])
        listing.status = ListingStatus(spec["status"])
        listing.location = spec["location"]
        listing.views_count = spec["views"]
        # Only stamp the age on first insert; a re-run must not rewrite it.
        if listing.created_at is None or listing.status == ListingStatus.REMOVED:
            listing.created_at = created
        listing.expires_at = created + timedelta(days=60)
        db.flush()

        # Only upload when this listing has no image yet — keeps re-runs cheap
        # and never rewrites a photo the user replaced by hand.
        has_media = db.execute(
            select(ListingMedia.id).where(ListingMedia.listing_id == listing.id).limit(1)
        ).scalar_one_or_none()
        if has_media is None:
            _attach_photo(db, listing, spec["photo"])

        by_slug[spec["slug"]] = listing
    db.flush()
    return by_slug


def _upsert_conversations(
    db: Session, users: dict[str, User], listings: dict[str, Listing]
) -> list[Conversation]:
    seller = users["seller"]
    threads: list[Conversation] = []
    now = _now()
    for spec in catalog.DEMO_CONVERSATIONS:
        listing = listings.get(spec["listing"])
        buyer = users.get(spec["buyer"])
        if listing is None or buyer is None:
            continue

        conversation = (
            db.execute(
                select(Conversation)
                .join(
                    ConversationParticipant,
                    ConversationParticipant.conversation_id == Conversation.id,
                )
                .where(
                    Conversation.listing_id == listing.id,
                    ConversationParticipant.user_id == buyer.id,
                )
            )
            .scalars()
            .first()
        )

        if conversation is None:
            conversation = Conversation(listing_id=listing.id)
            db.add(conversation)
            db.flush()
            for user, is_buyer in ((buyer, True), (seller, False)):
                db.add(
                    ConversationParticipant(
                        conversation_id=conversation.id,
                        user_id=user.id,
                        joined_at=now,
                        last_read_at=now if is_buyer else None,
                        is_muted=bool(spec.get("muted")) and is_buyer,
                    )
                )
            db.flush()

        # Messages are only written once; a re-run must not duplicate history.
        existing = db.execute(
            select(Message.id).where(Message.conversation_id == conversation.id).limit(1)
        ).scalar_one_or_none()
        if existing is None:
            for entry in spec["messages"]:
                sender = seller if entry["from"] == "seller" else buyer
                sent = now - timedelta(minutes=int(str(entry["minutes_ago"])))
                db.add(
                    Message(
                        conversation_id=conversation.id,
                        sender_id=sender.id,
                        message_text=entry["text"],
                        message_type=MessageType.TEXT,
                        # Everything the seller said is read; buyer tails stay unread
                        # so the inbox shows a realistic unread count.
                        is_read=entry["from"] == "seller",
                        created_at=sent,
                        updated_at=sent,
                    )
                )
            db.flush()
        threads.append(conversation)
    return threads


def _upsert_notifications(
    db: Session,
    users: dict[str, User],
    listings: dict[str, Listing],
    threads: list[Conversation],
) -> None:
    seller = users["seller"]
    now = _now()
    for spec in catalog.DEMO_NOTIFICATIONS:
        created = now - timedelta(minutes=spec["minutes_ago"])
        conversation_id = None
        if "conversation" in spec:
            index = spec["conversation"]
            conversation_id = threads[index].id if index < len(threads) else None

        listing_id = None
        if "listing" in spec:
            listing = listings.get(spec["listing"])
            listing_id = listing.id if listing else None

        actor_id = None
        if "actor" in spec:
            actor = users.get(spec["actor"])
            actor_id = actor.id if actor else None

        existing = db.execute(
            select(Notification).where(
                Notification.recipient_id == seller.id,
                Notification.message == spec["message"],
            )
        ).scalar_one_or_none()
        if existing is None:
            db.add(
                Notification(
                    recipient_id=seller.id,
                    actor_id=actor_id,
                    type=spec["type"],
                    message=spec["message"],
                    listing_id=listing_id,
                    conversation_id=conversation_id,
                    is_read=spec["is_read"],
                    created_at=created,
                    updated_at=created,
                )
            )
        else:
            existing.listing_id = listing_id
            existing.conversation_id = conversation_id
            existing.is_read = spec["is_read"]
            # Do not re-stamp created_at on a re-run: updated_at has an
            # onupdate hook, and touching the row at all is enough to move
            # these all to "just now", which makes the feed look synthetic.
    db.flush()


def _upsert_favorites(db: Session, users: dict[str, User], listings: dict[str, Listing]) -> None:
    for user_key, slug in catalog.DEMO_FAVORITES:
        user = users.get(user_key)
        listing = listings.get(slug)
        if user is None or listing is None:
            continue
        existing = db.execute(
            select(Favorite).where(Favorite.user_id == user.id, Favorite.listing_id == listing.id)
        ).scalar_one_or_none()
        if existing is None:
            db.add(Favorite(user_id=user.id, listing_id=listing.id))
    db.flush()


def _clean_test_artifacts(db: Session) -> None:
    """Retire listings created by test runs.

    API/E2E tests leave real rows behind ("Live Test Calculator", "E2E
    Scientific Calculator"), and they are always newer than any seeded
    catalogue, so an otherwise perfect demo opens on a wall of placeholder
    cards. Retiring only the listing itself keeps the owning accounts and
    their history intact.
    """
    # Deliberately narrow: real demo titles contain words like "Test
    # Calculator" is not one of them, so matching exact leftovers is safe.
    patterns = ("Live Test%", "E2E %", "%Test Listing%", "%Test Item%")
    from sqlalchemy import or_

    stmt = select(Listing).where(
        or_(*[Listing.title.ilike(pattern) for pattern in patterns]),
        Listing.status != ListingStatus.REMOVED,
    )
    rows = list(db.execute(stmt).scalars().all())

    # Test runs also recreate the same title dozens of times ("Casio FX-991
    # Calculator" x15), which looks like spam on the storefront. Keep the newest
    # copy of any title that appears more than once and retire the rest.
    clusters: dict[str, list[Listing]] = {}
    for listing in db.execute(
        select(Listing)
        .where(
            Listing.status.in_((ListingStatus.ACTIVE, ListingStatus.RESERVED, ListingStatus.SOLD))
        )
        .order_by(Listing.created_at.desc())
    ).scalars():
        clusters.setdefault(listing.title, []).append(listing)
    for duplicates in clusters.values():
        if len(duplicates) > 1:
            rows.extend(duplicates[1:])

    for listing in rows:
        listing.status = ListingStatus.REMOVED
    if rows:
        logger.info("Retired %d test-run/duplicate listing(s)", len(rows))


def _reset(db: Session) -> None:
    """Remove the demo accounts. Their listings, chats and notifications cascade."""
    usernames = [catalog.DEMO_SELLER["username"]] + [b["username"] for b in catalog.DEMO_BUYERS]
    users = db.execute(select(User).where(User.username.in_(usernames))).scalars().all()
    if not users:
        return
    user_ids = [user.id for user in users]

    storage = LocalStorageService()
    keys = (
        db.execute(
            select(ListingMedia.storage_key).where(
                ListingMedia.listing_id.in_(
                    select(Listing.id).where(Listing.seller_id.in_(user_ids))
                )
            )
        )
        .scalars()
        .all()
    )
    for key in keys:
        try:
            storage.delete(storage_key=key)
        except (ValueError, FileNotFoundError):
            pass

    for user in users:
        db.delete(user)
    db.commit()
    logger.info("Removed %d demo account(s)", len(users))


def run(*, reset: bool = False, clean: bool = False) -> None:
    if settings.is_production:
        raise SystemExit("Refusing to load demo data with APP_ENV=production.")

    with SessionLocal() as db:
        if reset:
            _reset(db)
        if clean:
            _clean_test_artifacts(db)

        college = _resolve_college(db)
        seller = _upsert_user(db, catalog.DEMO_SELLER, college)
        buyers = [_upsert_user(db, spec, college) for spec in catalog.DEMO_BUYERS]
        users = {
            "seller": seller,
            **{spec["key"]: user for spec, user in zip(catalog.DEMO_BUYERS, buyers)},
        }

        listings = _upsert_listings(db, seller, _category_ids(db))
        threads = _upsert_conversations(db, users, listings)
        _upsert_notifications(db, users, listings, threads)
        _upsert_favorites(db, users, listings)
        db.commit()

        logger.info(
            "Demo campus ready — %d listings, %d conversations. Sign in as %s (%s).",
            len(listings),
            len(threads),
            catalog.DEMO_SELLER["username"],
            catalog.DEMO_SELLER["phone"],
        )


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument(
        "--reset",
        action="store_true",
        help="delete the demo accounts and their rows before re-seeding",
    )
    parser.add_argument(
        "--clean",
        action="store_true",
        help="retire listings left behind by test runs (status -> REMOVED)",
    )
    args = parser.parse_args()
    run(reset=args.reset, clean=args.clean)


if __name__ == "__main__":
    logging.basicConfig(level=logging.INFO)
    main()
