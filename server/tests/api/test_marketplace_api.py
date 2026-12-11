"""Listings, search, images, public profiles — against a real PostgreSQL database."""

import io
import uuid

import pytest
from PIL import Image

from src.models.category import Category
from src.models.college import College
from src.models.listing import Listing, ListingStatus
from tests.conftest import STRONG_PASSWORD, auth_header, make_image_bytes

API = "/api/v1"


def _login(client, phone):
    resp = client.post(f"{API}/auth/login", json={"phone": phone, "password": STRONG_PASSWORD})
    assert resp.status_code == 200, resp.text
    token = resp.cookies.get("cc_access_token")
    client.cookies.delete("cc_access_token")
    return token


@pytest.fixture
def categories(db):
    rows = [Category(name="Books Test"), Category(name="Electronics Test")]
    db.add_all(rows)
    db.commit()
    return rows


@pytest.fixture
def campus(db, college, make_user):
    seller = make_user("+919100000011", "seller_one", college_id=college.id, full_name="Seller One")
    buyer = make_user("+919100000012", "buyer_one", college_id=college.id, full_name="Buyer One")
    return seller, buyer


@pytest.fixture
def outsider(db, make_user):
    other = College(name="Faraway Institute", short_name="FI", is_active=True)
    db.add(other)
    db.commit()
    return make_user("+919100000013", "outsider_one", college_id=other.id, full_name="Out Sider")


@pytest.fixture
def seller_token(client, campus):
    return _login(client, "+919100000011")


@pytest.fixture
def buyer_token(client, campus):
    return _login(client, "+919100000012")


def create(client, token, categories, *, images=1, **overrides):
    data = {
        "title": "Engineering Mathematics",
        "price": "450",
        "category_id": str(categories[0].id),
        "condition": "LIKE_NEW",
        "description": "Barely used, no highlights.",
        "location": "Library",
        "negotiable": "true",
    }
    data.update({k: str(v) for k, v in overrides.items()})
    files = [("images", (f"p{i}.png", make_image_bytes("PNG"), "image/png")) for i in range(images)]
    return client.post(
        f"{API}/listings", data=data, files=files or None, headers=auth_header(token)
    )


def test_every_marketplace_endpoint_requires_login(client):
    some_id = uuid.uuid4()
    for method, path in [
        ("get", "/listings"),
        ("get", "/listings/mine"),
        ("post", "/listings"),
        ("get", f"/listings/{some_id}"),
        ("get", f"/listings/{some_id}/related"),
        ("patch", f"/listings/{some_id}"),
        ("delete", f"/listings/{some_id}"),
        ("get", f"/users/{some_id}"),
    ]:
        assert getattr(client, method)(f"{API}{path}").status_code == 401, path


def test_create_listing_with_images_and_serve_them(client, seller_token, categories, storage):
    resp = create(client, seller_token, categories, images=2)
    assert resp.status_code == 201, resp.text
    body = resp.json()
    assert (
        body["title"] == "Engineering Mathematics"
        and body["status"] == "ACTIVE"
        and body["is_owner"] is True
    )
    assert [m["is_primary"] for m in body["media"]] == [True, False]
    assert body["seller"]["full_name"] == "Seller One"
    image = client.get(body["media"][0]["url"])
    assert image.status_code == 200 and image.headers["content-type"] == "image/jpeg"
    assert Image.open(io.BytesIO(image.content)).format == "JPEG"


def test_media_route_only_serves_generated_names(client):
    assert client.get(f"{API}/listings/media/{uuid.uuid4()}/evil.php").status_code == 404
    assert client.get(f"{API}/listings/media/{uuid.uuid4()}/{'a' * 32}.jpg").status_code == 404


def test_related_listings_rank_similar_items_and_respect_campus(
    client, seller_token, buyer_token, categories, outsider
):
    target = create(client, seller_token, categories, images=0).json()
    relevant = create(
        client,
        seller_token,
        categories,
        images=0,
        title="Engineering Mathematics Textbook",
        price="500",
        category_id=categories[0].id,
        condition="LIKE_NEW",
    ).json()
    unrelated = create(
        client,
        seller_token,
        categories,
        images=0,
        title="Engineering Mathematics Textbook",
        price="450",
        category_id=categories[1].id,
        condition="POOR",
    ).json()

    response = client.get(
        f"{API}/listings/{target['id']}/related", headers=auth_header(buyer_token)
    )
    assert response.status_code == 200, response.text
    ranked_ids = [item["id"] for item in response.json()]
    assert target["id"] not in ranked_ids
    assert ranked_ids.index(relevant["id"]) < ranked_ids.index(unrelated["id"])

    outsider_token = _login(client, "+919100000013")
    assert (
        client.get(
            f"{API}/listings/{target['id']}/related", headers=auth_header(outsider_token)
        ).status_code
        == 404
    )


@pytest.mark.parametrize(
    "overrides",
    [
        {"title": "ab"},
        {"price": "-5"},
        {"price": "99999999"},
        {"condition": "BROKEN"},
        {"title": "   "},
    ],
)
def test_create_listing_validation(client, seller_token, categories, overrides):
    assert create(client, seller_token, categories, **overrides).status_code == 422


def test_create_listing_rejects_unknown_category(client, seller_token, categories):
    resp = create(client, seller_token, categories, category_id=uuid.uuid4())
    assert resp.status_code == 422 and resp.json()["detail"]["code"] == "invalid_category"


def test_create_listing_rejects_non_image_disguised_as_png(client, seller_token, categories):
    resp = client.post(
        f"{API}/listings",
        data={
            "title": "Fake photo",
            "price": "10",
            "category_id": str(categories[0].id),
            "condition": "GOOD",
        },
        files=[("images", ("evil.png", b"<script>alert(1)</script>", "image/png"))],
        headers=auth_header(seller_token),
    )
    assert resp.status_code == 422
    assert client.get(f"{API}/listings/mine", headers=auth_header(seller_token)).json() == []


def test_create_listing_rejects_more_than_six_images(client, seller_token, categories):
    assert create(client, seller_token, categories, images=7).status_code == 422


def test_create_listing_without_images_is_allowed(client, seller_token, categories):
    resp = create(client, seller_token, categories, images=0)
    assert resp.status_code == 201 and resp.json()["media"] == []


def test_marketplace_is_scoped_to_the_viewers_campus(
    client, db, seller_token, buyer_token, categories, outsider
):
    mine = create(client, seller_token, categories, title="Campus Calculator").json()
    theirs = Listing(
        seller_id=outsider.id,
        category_id=categories[0].id,
        title="Far Away Item",
        price=10,
        condition="GOOD",
        status=ListingStatus.ACTIVE,
    )
    db.add(theirs)
    db.commit()
    items = client.get(f"{API}/listings", headers=auth_header(buyer_token)).json()["items"]
    assert [i["id"] for i in items] == [mine["id"]]
    assert (
        client.get(f"{API}/listings/{theirs.id}", headers=auth_header(buyer_token)).status_code
        == 404
    )


def test_search_filters_sort_and_pagination(client, seller_token, buyer_token, categories):
    create(
        client,
        seller_token,
        categories,
        title="Scientific Calculator",
        price=600,
        category_id=categories[1].id,
    )
    create(client, seller_token, categories, title="Drafter Set", price=250, condition="GOOD")
    create(client, seller_token, categories, title="Physics Notes", price=100, condition="NEW")
    h = auth_header(buyer_token)
    assert client.get(f"{API}/listings", params={"q": "calc"}, headers=h).json()["total"] == 1
    assert (
        client.get(
            f"{API}/listings", params={"category_id": str(categories[1].id)}, headers=h
        ).json()["total"]
        == 1
    )
    assert (
        client.get(f"{API}/listings", params={"condition": "NEW"}, headers=h).json()["total"] == 1
    )
    assert (
        client.get(
            f"{API}/listings", params={"min_price": 200, "max_price": 300}, headers=h
        ).json()["total"]
        == 1
    )
    asc = client.get(f"{API}/listings", params={"sort": "price_asc"}, headers=h).json()["items"]
    assert [i["price"] for i in asc] == [100, 250, 600]
    page = client.get(
        f"{API}/listings", params={"sort": "price_asc", "page_size": 2}, headers=h
    ).json()
    assert len(page["items"]) == 2 and page["has_more"] is True and page["total"] == 3
    last = client.get(
        f"{API}/listings", params={"sort": "price_asc", "page_size": 2, "page": 2}, headers=h
    ).json()
    assert len(last["items"]) == 1 and last["has_more"] is False
    assert client.get(f"{API}/listings", params={"sort": "bogus"}, headers=h).status_code == 422


def test_search_treats_percent_and_underscore_literally(
    client, seller_token, buyer_token, categories
):
    create(client, seller_token, categories, title="Plain Item")
    create(client, seller_token, categories, title="50% off notes")
    h = auth_header(buyer_token)
    assert client.get(f"{API}/listings", params={"q": "%"}, headers=h).json()["total"] == 1
    assert client.get(f"{API}/listings", params={"q": "_"}, headers=h).json()["total"] == 0


def test_detail_counts_views_for_buyers_but_not_the_owner(
    client, seller_token, buyer_token, categories
):
    listing = create(client, seller_token, categories).json()
    url = f"{API}/listings/{listing['id']}"
    client.get(url, headers=auth_header(buyer_token))
    second = client.get(url, headers=auth_header(buyer_token)).json()
    assert second["views_count"] == 2 and second["is_owner"] is False
    owner_view = client.get(url, headers=auth_header(seller_token)).json()
    assert owner_view["views_count"] == 2 and owner_view["is_owner"] is True


def test_only_the_owner_can_edit_or_delete(client, seller_token, buyer_token, categories):
    listing = create(client, seller_token, categories).json()
    url = f"{API}/listings/{listing['id']}"
    assert (
        client.patch(url, json={"title": "Hijacked"}, headers=auth_header(buyer_token)).status_code
        == 403
    )
    assert client.delete(url, headers=auth_header(buyer_token)).status_code == 403
    assert (
        client.get(url, headers=auth_header(buyer_token)).json()["title"]
        == "Engineering Mathematics"
    )


def test_owner_edit_validation_and_mass_assignment(client, seller_token, categories):
    listing = create(client, seller_token, categories).json()
    url = f"{API}/listings/{listing['id']}"
    h = auth_header(seller_token)
    ok = client.patch(
        url, json={"title": "Maths Vol 2", "price": 300, "negotiable": False}, headers=h
    )
    assert (
        ok.status_code == 200 and ok.json()["title"] == "Maths Vol 2" and ok.json()["price"] == 300
    )
    assert client.patch(url, json={"seller_id": str(uuid.uuid4())}, headers=h).status_code == 422
    assert client.patch(url, json={"views_count": 99}, headers=h).status_code == 422
    assert client.patch(url, json={"price": -1}, headers=h).status_code == 422
    assert client.patch(url, json={"title": None}, headers=h).status_code == 422
    assert client.patch(url, json={"status": "REMOVED"}, headers=h).status_code == 422


def test_marking_sold_hides_from_marketplace_but_keeps_the_page(
    client, seller_token, buyer_token, categories
):
    listing = create(client, seller_token, categories).json()
    url = f"{API}/listings/{listing['id']}"
    assert (
        client.patch(url, json={"status": "SOLD"}, headers=auth_header(seller_token)).json()[
            "status"
        ]
        == "SOLD"
    )
    assert client.get(f"{API}/listings", headers=auth_header(buyer_token)).json()["total"] == 0
    assert client.get(url, headers=auth_header(buyer_token)).json()["status"] == "SOLD"
    mine = client.get(
        f"{API}/listings/mine", params={"status": "SOLD"}, headers=auth_header(seller_token)
    ).json()
    assert [m["id"] for m in mine] == [listing["id"]]
    assert (
        client.patch(url, json={"status": "ACTIVE"}, headers=auth_header(seller_token)).json()[
            "status"
        ]
        == "ACTIVE"
    )


def test_delete_is_a_soft_delete_gone_for_everyone(client, seller_token, buyer_token, categories):
    listing = create(client, seller_token, categories).json()
    url = f"{API}/listings/{listing['id']}"
    assert client.delete(url, headers=auth_header(seller_token)).status_code == 204
    for token in (seller_token, buyer_token):
        assert client.get(url, headers=auth_header(token)).status_code == 404
    assert client.get(f"{API}/listings/mine", headers=auth_header(seller_token)).json() == []
    assert client.get(f"{API}/listings", headers=auth_header(buyer_token)).json()["total"] == 0


def test_add_remove_and_reorder_images(client, seller_token, categories, storage):
    listing = create(client, seller_token, categories, images=1).json()
    base = f"{API}/listings/{listing['id']}"
    h = auth_header(seller_token)
    added = client.post(
        f"{base}/images",
        files=[("images", ("b.png", make_image_bytes("PNG"), "image/png"))],
        headers=h,
    )
    assert added.status_code == 200 and len(added.json()["media"]) == 2
    second = added.json()["media"][1]
    promoted = client.put(f"{base}/images/{second['id']}/primary", headers=h).json()
    assert [m["id"] for m in promoted["media"] if m["is_primary"]] == [second["id"]]
    removed = client.delete(f"{base}/images/{second['id']}", headers=h).json()
    assert len(removed["media"]) == 1 and removed["media"][0]["is_primary"] is True
    assert client.get(second["url"]).status_code == 404
    assert client.delete(f"{base}/images/{uuid.uuid4()}", headers=h).status_code == 404


def test_image_limit_applies_to_additions(client, seller_token, categories):
    listing = create(client, seller_token, categories, images=6).json()
    resp = client.post(
        f"{API}/listings/{listing['id']}/images",
        files=[("images", ("x.png", make_image_bytes("PNG"), "image/png"))],
        headers=auth_header(seller_token),
    )
    assert resp.status_code == 422 and resp.json()["detail"]["code"] == "too_many_images"


def test_other_students_cannot_change_images(client, seller_token, buyer_token, categories):
    listing = create(client, seller_token, categories).json()
    resp = client.post(
        f"{API}/listings/{listing['id']}/images",
        files=[("images", ("x.png", make_image_bytes("PNG"), "image/png"))],
        headers=auth_header(buyer_token),
    )
    assert resp.status_code == 403


def test_favoriting_does_not_notify_the_seller_and_removed_listings_leave_saved_items(
    client, seller_token, buyer_token, categories
):
    listing = create(client, seller_token, categories).json()
    assert (
        client.post(
            f"{API}/favorites/{listing['id']}", headers=auth_header(buyer_token)
        ).status_code
        == 200
    )
    client.post(f"{API}/favorites/{listing['id']}", headers=auth_header(buyer_token))
    notes = client.get(f"{API}/notifications", headers=auth_header(seller_token)).json()
    assert notes["total"] == 0
    detail = client.get(f"{API}/listings/{listing['id']}", headers=auth_header(buyer_token)).json()
    assert detail["is_favorited"] is True and detail["favorites_count"] == 1
    client.delete(f"{API}/listings/{listing['id']}", headers=auth_header(seller_token))
    assert client.get(f"{API}/favorites", headers=auth_header(buyer_token)).json() == []
    assert (
        client.get(f"{API}/dashboard", headers=auth_header(buyer_token)).json()["saved_items_total"]
        == 0
    )


def test_public_profile_shows_listings_but_never_private_data(
    client, seller_token, buyer_token, categories, campus
):
    seller, _ = campus
    sold = create(client, seller_token, categories).json()
    marked_sold = client.patch(
        f"{API}/listings/{sold['id']}",
        json={"status": "SOLD"},
        headers=auth_header(seller_token),
    )
    assert marked_sold.status_code == 200, marked_sold.text
    create(client, seller_token, categories)
    resp = client.get(f"{API}/users/{seller.id}", headers=auth_header(buyer_token))
    assert resp.status_code == 200
    body = resp.json()
    assert (
        body["full_name"] == "Seller One"
        and body["active_listings"] == 1
        and len(body["listings"]) == 1
        and body["sold_listings"] == 1
        and len(body["past_listings"]) == 1
        and body["past_listings"][0]["status"] == "SOLD"
    )
    for private in ("phone", "email", "hall_ticket_number", "username", "is_admin"):
        assert private not in body


def test_public_profile_is_scoped_to_campus(client, buyer_token, outsider):
    assert (
        client.get(f"{API}/users/{outsider.id}", headers=auth_header(buyer_token)).status_code
        == 404
    )
    assert (
        client.get(f"{API}/users/{uuid.uuid4()}", headers=auth_header(buyer_token)).status_code
        == 404
    )


def test_users_me_still_resolves_to_the_profile_route(client, buyer_token):
    resp = client.get(f"{API}/users/me", headers=auth_header(buyer_token))
    assert resp.status_code == 200 and resp.json()["full_name"] == "Buyer One"
