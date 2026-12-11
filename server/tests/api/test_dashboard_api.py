import pytest

from src.core.security import hash_password
from src.models.category import Category
from src.models.favorite import Favorite
from src.models.listing import Listing, ListingCondition, ListingStatus
from src.models.user import User

STRONG_PASSWORD = "Str0ng!Passw0rd"


def auth_header(token: str) -> dict[str, str]:
    return {"Authorization": f"Bearer {token}"}


@pytest.fixture
def buyer(make_user):
    return make_user("+919000000001", "buyer_dash", password=STRONG_PASSWORD)


@pytest.fixture
def buyer_token(buyer, client):
    resp = client.post(
        "/api/v1/auth/login", json={"phone": "+919000000001", "password": STRONG_PASSWORD}
    )
    assert resp.status_code == 200, resp.text
    token = resp.cookies.get("cc_access_token")
    client.cookies.delete("cc_access_token")
    return token


def test_dashboard_requires_authentication(client):
    assert client.get("/api/v1/dashboard").status_code == 401


def test_dashboard_empty_state_has_no_fake_data(client, buyer_token):
    body = client.get("/api/v1/dashboard", headers=auth_header(buyer_token)).json()
    assert body["featured_listings"] == []
    assert body["saved_items"] == []
    assert body["recent_activity"] == []
    assert body["campus_stats"]["has_college"] is False
    assert body["unread_notifications"] == 0
    assert body["unread_messages"] == 0
    assert body["trending"]["best_deals"]["available"] is False


def test_dashboard_scopes_stats_to_users_own_college(client, db, college):
    seller = User(
        full_name="Seller One",
        username="seller_dash",
        phone="+919000000002",
        password_hash=hash_password(STRONG_PASSWORD),
        college_id=college.id,
    )
    buyer = User(
        full_name="Buyer One",
        username="buyer_dash2",
        phone="+919000000003",
        password_hash=hash_password(STRONG_PASSWORD),
        college_id=college.id,
    )
    category = Category(name="Electronics Dash Test")
    db.add_all([seller, buyer, category])
    db.commit()

    listing = Listing(
        seller_id=seller.id,
        category_id=category.id,
        title="Used Calculator",
        price=500,
        condition=ListingCondition.GOOD,
        status=ListingStatus.ACTIVE,
    )
    db.add(listing)
    db.commit()

    resp = client.post(
        "/api/v1/auth/login", json={"phone": "+919000000003", "password": STRONG_PASSWORD}
    )
    token = resp.cookies.get("cc_access_token")
    client.cookies.delete("cc_access_token")

    body = client.get("/api/v1/dashboard", headers=auth_header(token)).json()
    assert body["campus_stats"]["has_college"] is True
    assert body["campus_stats"]["active_listings"] == 1
    assert len(body["featured_listings"]) == 1
    assert body["featured_listings"][0]["title"] == "Used Calculator"
    cat_row = next(c for c in body["categories"] if c["name"] == "Electronics Dash Test")
    assert cat_row["listing_count"] == 1


def test_dashboard_never_shows_another_users_saved_items(client, db, buyer_token, college):
    other = User(
        full_name="Other Student",
        username="other_dash",
        phone="+919000000004",
        password_hash=hash_password(STRONG_PASSWORD),
    )
    seller = User(
        full_name="Seller Two",
        username="seller_dash2",
        phone="+919000000005",
        password_hash=hash_password(STRONG_PASSWORD),
    )
    category = Category(name="Books Dash Test")
    db.add_all([other, seller, category])
    db.commit()

    listing = Listing(
        seller_id=seller.id,
        category_id=category.id,
        title="Textbook",
        price=300,
        condition=ListingCondition.GOOD,
        status=ListingStatus.ACTIVE,
    )
    db.add(listing)
    db.commit()

    db.add(Favorite(user_id=other.id, listing_id=listing.id))
    db.commit()

    body = client.get("/api/v1/dashboard", headers=auth_header(buyer_token)).json()
    assert body["saved_items"] == []
    assert body["saved_items_total"] == 0


def test_dashboard_shows_own_saved_items_as_favorited(client, db, buyer, buyer_token):
    seller = User(
        full_name="Seller Three",
        username="seller_dash3",
        phone="+919000000006",
        password_hash=hash_password(STRONG_PASSWORD),
    )
    category = Category(name="Lab Dash Test")
    db.add_all([seller, category])
    db.commit()

    listing = Listing(
        seller_id=seller.id,
        category_id=category.id,
        title="Beaker Set",
        price=150,
        condition=ListingCondition.NEW,
        status=ListingStatus.ACTIVE,
    )
    db.add(listing)
    db.commit()
    db.add(Favorite(user_id=buyer.id, listing_id=listing.id))
    db.commit()

    # This exercises the actual saved_items-non-empty code path in the
    # dashboard aggregation — the one place a keyword-argument mismatch
    # slipped past every other test in this file.
    body = client.get("/api/v1/dashboard", headers=auth_header(buyer_token)).json()
    assert body["saved_items_total"] == 1
    assert body["saved_items"][0]["title"] == "Beaker Set"
    assert body["saved_items"][0]["is_favorited"] is True


def test_my_stats_counts_only_your_own_listings(client, buyer, buyer_token, make_user, db):
    """my_stats powers the hero + stat cards; it must never leak campus-wide
    numbers, and it must distinguish ACTIVE from SOLD."""
    other = make_user("+919000000002", "other_dash", password=STRONG_PASSWORD)
    category = Category(name="My Stats Test")
    db.add(category)
    db.commit()

    def _listing(seller: User, title: str, status: ListingStatus) -> Listing:
        row = Listing(
            seller_id=seller.id,
            category_id=category.id,
            title=title,
            price=100,
            condition=ListingCondition.GOOD,
            status=status,
        )
        db.add(row)
        return row

    _listing(buyer, "Mine active", ListingStatus.ACTIVE)
    _listing(buyer, "Mine sold", ListingStatus.SOLD)
    _listing(other, "Theirs active", ListingStatus.ACTIVE)
    db.commit()

    body = client.get("/api/v1/dashboard", headers=auth_header(buyer_token)).json()
    assert body["my_stats"] == {"active_listings": 1, "sold_listings": 1}
    # buyer has no college, so the campus block stays at zero while my_stats
    # still reports the two listings this user owns.
    assert body["campus_stats"]["has_college"] is False
    assert body["campus_stats"]["active_listings"] == 0
    assert body["my_stats"]["active_listings"] == 1
    assert body["my_stats"]["sold_listings"] == 1
