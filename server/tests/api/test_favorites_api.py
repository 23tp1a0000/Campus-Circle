import pytest

from src.core.security import hash_password
from src.models.category import Category
from src.models.listing import Listing, ListingCondition, ListingStatus
from src.models.user import User
from src.models.user_activity import UserActivity

STRONG_PASSWORD = "Str0ng!Passw0rd"


def auth_header(token: str) -> dict[str, str]:
    return {"Authorization": f"Bearer {token}"}


@pytest.fixture
def buyer(make_user):
    return make_user("+919100000001", "buyer_fav", password=STRONG_PASSWORD)


@pytest.fixture
def buyer_token(client, buyer):
    resp = client.post(
        "/api/v1/auth/login", json={"phone": "+919100000001", "password": STRONG_PASSWORD}
    )
    assert resp.status_code == 200, resp.text
    token = resp.cookies.get("cc_access_token")
    client.cookies.delete("cc_access_token")
    return token


@pytest.fixture
def active_listing(db):
    seller = User(
        full_name="Seller Fav",
        username="seller_fav",
        phone="+919100000002",
        password_hash=hash_password(STRONG_PASSWORD),
    )
    category = Category(name="Furniture Fav Test")
    db.add_all([seller, category])
    db.commit()
    listing = Listing(
        seller_id=seller.id,
        category_id=category.id,
        title="Study Desk",
        price=1200,
        condition=ListingCondition.GOOD,
        status=ListingStatus.ACTIVE,
    )
    db.add(listing)
    db.commit()
    db.refresh(listing)
    return listing


def test_favorites_require_authentication(client, active_listing):
    assert client.post(f"/api/v1/favorites/{active_listing.id}").status_code == 401
    assert client.get("/api/v1/favorites").status_code == 401


def test_add_and_list_favorite(client, buyer_token, active_listing, db):
    resp = client.post(f"/api/v1/favorites/{active_listing.id}", headers=auth_header(buyer_token))
    assert resp.status_code == 200
    assert resp.json() == {"listing_id": str(active_listing.id), "favorited": True}

    listed = client.get("/api/v1/favorites", headers=auth_header(buyer_token)).json()
    assert len(listed) == 1
    assert listed[0]["id"] == str(active_listing.id)

    # A real activity record was created for this action, not just the row.
    assert db.query(UserActivity).filter_by(activity_type="listing_favorited").count() == 1


def test_duplicate_favorite_is_idempotent_not_an_error(client, buyer_token, active_listing):
    first = client.post(f"/api/v1/favorites/{active_listing.id}", headers=auth_header(buyer_token))
    second = client.post(f"/api/v1/favorites/{active_listing.id}", headers=auth_header(buyer_token))
    assert first.status_code == 200 and second.status_code == 200
    listed = client.get("/api/v1/favorites", headers=auth_header(buyer_token)).json()
    assert len(listed) == 1


def test_remove_favorite(client, buyer_token, active_listing):
    client.post(f"/api/v1/favorites/{active_listing.id}", headers=auth_header(buyer_token))
    resp = client.delete(f"/api/v1/favorites/{active_listing.id}", headers=auth_header(buyer_token))
    assert resp.status_code == 200
    assert resp.json()["favorited"] is False
    assert client.get("/api/v1/favorites", headers=auth_header(buyer_token)).json() == []


def test_removing_a_favorite_that_never_existed_is_not_an_error(
    client, buyer_token, active_listing
):
    resp = client.delete(f"/api/v1/favorites/{active_listing.id}", headers=auth_header(buyer_token))
    assert resp.status_code == 200
    assert resp.json()["favorited"] is False


def test_favoriting_a_nonexistent_listing_404s(client, buyer_token):
    import uuid

    resp = client.post(f"/api/v1/favorites/{uuid.uuid4()}", headers=auth_header(buyer_token))
    assert resp.status_code == 404


def test_favoriting_an_inactive_listing_404s(client, buyer_token, db, active_listing):
    active_listing.status = ListingStatus.DRAFT
    db.commit()
    resp = client.post(f"/api/v1/favorites/{active_listing.id}", headers=auth_header(buyer_token))
    assert resp.status_code == 404
