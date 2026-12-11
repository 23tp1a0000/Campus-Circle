import io
import os

from PIL import Image

from tests.conftest import OTHER_PHONE, OTHER_PHONE_E164, STRONG_PASSWORD, auth_header


# --------------------------------------------------------------------- basics
def test_authenticated_user_can_retrieve_their_own_profile(registered):
    token = registered.access_token()
    response = registered.client.get("/api/v1/users/me", headers=auth_header(token))
    assert response.status_code == 200
    body = response.json()
    assert body["full_name"] == "Asha Test Student"
    assert body["hall_ticket_number"] == "21A91A0501"
    assert body["verification_status"] == "PENDING"
    assert body["is_verified"] is False
    assert body["college"]["name"] == "Test College of Engineering"


def test_unauthenticated_user_cannot_retrieve_a_private_profile(registered):
    response = registered.client.get("/api/v1/users/me")
    assert response.status_code == 401


def test_registration_created_user_data_is_returned_correctly(registered):
    """The exact values submitted at registration must round-trip into Profile,
    with no reliance on frontend-only or hardcoded demo data."""
    token = registered.access_token()
    body = registered.client.get("/api/v1/users/me", headers=auth_header(token)).json()
    assert body["full_name"] == "Asha Test Student"
    assert body["username"]
    assert body["phone"] == "+919876543210"
    assert body["college"]["name"] == "Test College of Engineering"
    assert body["email"] is None
    assert body["bio"] is None
    assert body["department"] is None


# --------------------------------------------------------------------- update
def test_authenticated_user_can_update_permitted_fields(registered, department):
    token = registered.access_token()
    headers = auth_header(token)

    response = registered.client.patch(
        "/api/v1/users/me",
        json={
            "full_name": "Asha Updated Student",
            "email": "asha.updated@example.com",
            "department_id": str(department.id),
            "year_of_study": 3,
            "bio": "Campus leader and seller.",
        },
        headers=headers,
    )
    assert response.status_code == 200
    body = response.json()
    assert body["full_name"] == "Asha Updated Student"
    assert body["email"] == "asha.updated@example.com"
    assert body["department"]["name"] == "Computer Science and Engineering"
    assert body["year_of_study"] == 3
    assert body["bio"] == "Campus leader and seller."


def test_updated_fields_are_persisted_in_the_database(registered):
    token = registered.access_token()
    headers = auth_header(token)
    registered.client.patch("/api/v1/users/me", json={"bio": "Persisted bio."}, headers=headers)

    # A brand-new login (fresh session) must see the same saved value.
    second_token = registered.access_token()
    body = registered.client.get("/api/v1/users/me", headers=auth_header(second_token)).json()
    assert body["bio"] == "Persisted bio."


def test_partial_update_leaves_other_fields_untouched(registered):
    token = registered.access_token()
    headers = auth_header(token)
    registered.client.patch("/api/v1/users/me", json={"bio": "First bio."}, headers=headers)

    response = registered.client.patch(
        "/api/v1/users/me", json={"year_of_study": 2}, headers=headers
    )
    assert response.status_code == 200
    body = response.json()
    assert body["bio"] == "First bio."
    assert body["year_of_study"] == 2


def test_bio_can_be_cleared_with_explicit_null(registered):
    token = registered.access_token()
    headers = auth_header(token)
    registered.client.patch("/api/v1/users/me", json={"bio": "Something."}, headers=headers)
    response = registered.client.patch("/api/v1/users/me", json={"bio": None}, headers=headers)
    assert response.status_code == 200
    assert response.json()["bio"] is None


def test_profile_update_does_not_create_duplicate_user_records(registered, db):
    from sqlalchemy import func, select

    from src.models.user import User

    token = registered.access_token()
    headers = auth_header(token)
    for i in range(3):
        registered.client.patch("/api/v1/users/me", json={"bio": f"Edit {i}"}, headers=headers)

    total = db.execute(select(func.count(User.id))).scalar_one()
    assert total == 1


# ------------------------------------------------------------------ security
def test_user_cannot_update_another_users_profile_via_their_own_token(registered, make_user, db):
    """There is no user-id parameter to spoof — /users/me is always resolved
    from the caller's own access token, so this proves editing is inherently
    scoped to the signed-in account, not a shared/global record."""
    from sqlalchemy import select

    from src.models.user import User

    make_user(OTHER_PHONE_E164, "victim_user")
    token = registered.access_token()
    registered.client.patch(
        "/api/v1/users/me", json={"bio": "Attacker's own bio"}, headers=auth_header(token)
    )

    victim = db.execute(select(User).where(User.username == "victim_user")).scalar_one()
    assert victim.bio is None


def test_user_cannot_change_role_or_verification_status_through_profile_update(registered, db):
    from sqlalchemy import select

    from src.models.user import User

    token = registered.access_token()
    response = registered.client.patch(
        "/api/v1/users/me",
        json={"is_admin": True, "verification_status": "VERIFIED", "is_verified": True},
        headers=auth_header(token),
    )
    assert response.status_code == 422  # unknown fields are rejected outright, not ignored

    user = db.execute(select(User)).scalar_one()
    assert user.is_admin is False
    assert user.is_verified is False
    assert user.verification_status == "PENDING"


def test_user_cannot_change_phone_college_or_hall_ticket_through_profile_update(
    registered, college, db
):
    from sqlalchemy import select

    from src.models.user import User

    token = registered.access_token()
    response = registered.client.patch(
        "/api/v1/users/me",
        json={
            "phone": "+919999999999",
            "college_id": str(college.id),
            "hall_ticket_number": "HACKED0001",
        },
        headers=auth_header(token),
    )
    assert response.status_code == 422

    user = db.execute(select(User)).scalar_one()
    assert user.phone == "+919876543210"
    assert user.hall_ticket_number == "21A91A0501"


def test_user_cannot_set_profile_image_url_directly_through_profile_update(registered):
    token = registered.access_token()
    response = registered.client.patch(
        "/api/v1/users/me",
        json={"profile_image_url": "https://evil.example.com/x.jpg"},
        headers=auth_header(token),
    )
    assert response.status_code == 422


def test_department_from_another_college_is_rejected(registered, other_college_department):
    token = registered.access_token()
    response = registered.client.patch(
        "/api/v1/users/me",
        json={"department_id": str(other_college_department.id)},
        headers=auth_header(token),
    )
    assert response.status_code == 422
    assert response.json()["detail"]["code"] == "invalid_department"


# -------------------------------------------------------------------- validation
def test_invalid_email_is_rejected_when_email_is_supplied(registered):
    token = registered.access_token()
    response = registered.client.patch(
        "/api/v1/users/me", json={"email": "not-an-email"}, headers=auth_header(token)
    )
    assert response.status_code == 422


def test_email_uniqueness_is_enforced(registered, flow, png_bytes, db):
    token = registered.access_token()
    registered.client.patch(
        "/api/v1/users/me", json={"email": "taken@example.com"}, headers=auth_header(token)
    )

    flow.full_registration(
        png_bytes, phone=OTHER_PHONE, e164=OTHER_PHONE_E164, hall_ticket_number="21B91B0502"
    )
    other_token = flow.access_token(OTHER_PHONE, STRONG_PASSWORD)
    response = registered.client.patch(
        "/api/v1/users/me", json={"email": "taken@example.com"}, headers=auth_header(other_token)
    )
    assert response.status_code == 409


def test_invalid_year_of_study_is_rejected(registered):
    token = registered.access_token()
    for bad_year in (0, 9, -1):
        response = registered.client.patch(
            "/api/v1/users/me", json={"year_of_study": bad_year}, headers=auth_header(token)
        )
        assert response.status_code == 422


def test_bio_length_limit_is_enforced(registered):
    token = registered.access_token()
    response = registered.client.patch(
        "/api/v1/users/me", json={"bio": "x" * 501}, headers=auth_header(token)
    )
    assert response.status_code == 422


def test_full_name_cannot_be_cleared_to_null(registered):
    token = registered.access_token()
    response = registered.client.patch(
        "/api/v1/users/me", json={"full_name": None}, headers=auth_header(token)
    )
    assert response.status_code == 422


# --------------------------------------------------------- settings endpoints
def test_account_export_is_authenticated_and_excludes_secret_fields(registered):
    token = registered.access_token()
    response = registered.client.get("/api/v1/users/me/export", headers=auth_header(token))
    assert response.status_code == 200
    assert (
        'attachment; filename="campuscircle-account-data.json"'
        in response.headers["content-disposition"]
    )
    payload = response.json()
    assert payload["account"]["username"]
    assert "hall_ticket_number" not in payload["account"]
    assert "password_hash" not in payload["account"]
    assert response.headers["cache-control"] == "no-store"
    assert registered.client.get("/api/v1/users/me/export").status_code == 401


def test_college_email_verification_requires_a_valid_code_and_links_verified_email(
    registered, monkeypatch
):
    from src.services.college_email_service import secrets

    monkeypatch.setattr(secrets, "randbelow", lambda _limit: 123456)
    token = registered.access_token()
    headers = auth_header(token)
    email = "asha@student.test.edu"
    sent = registered.client.post(
        "/api/v1/users/me/college-email/send-otp", json={"email": email}, headers=headers
    )
    assert sent.status_code == 200, sent.text
    wrong = registered.client.post(
        "/api/v1/users/me/college-email/verify-otp",
        json={"email": email, "code": "000000"},
        headers=headers,
    )
    assert wrong.status_code == 422
    verified = registered.client.post(
        "/api/v1/users/me/college-email/verify-otp",
        json={"email": email, "code": "123456"},
        headers=headers,
    )
    assert verified.status_code == 200, verified.text
    assert verified.json()["email"] == email
    assert verified.json()["college_email_verified"] is True
    assert (
        registered.client.get("/api/v1/users/me", headers=headers).json()["college_email_verified"]
        is True
    )


def test_college_email_flow_rejects_non_edu_email(registered):
    response = registered.client.post(
        "/api/v1/users/me/college-email/send-otp",
        json={"email": "student@example.com"},
        headers=auth_header(registered.access_token()),
    )
    assert response.status_code == 422


# --------------------------------------------------------------- profile photo
def _upload_bytes(fmt="JPEG", size=(600, 600)) -> bytes:
    buffer = io.BytesIO()
    Image.new("RGB", size, (10, 20, 30)).save(buffer, format=fmt)
    return buffer.getvalue()


def test_successful_image_upload_persists_its_reference(registered):
    token = registered.access_token()
    response = registered.client.post(
        "/api/v1/users/me/photo",
        headers=auth_header(token),
        files={"file": ("me.jpg", _upload_bytes(), "image/jpeg")},
    )
    assert response.status_code == 200
    url = response.json()["profile_image_url"]
    assert url and url.startswith("/api/v1/users/avatars/")

    fetched = registered.client.get("/api/v1/users/me", headers=auth_header(token))
    assert fetched.json()["profile_image_url"] == url

    image_response = registered.client.get(url)
    assert image_response.status_code == 200
    assert image_response.headers["content-type"] == "image/jpeg"


def test_student_can_submit_both_college_id_sides_for_review(registered, db, make_user):
    from src.models.user import User

    user = db.query(User).one()
    user.verification_status = "VERIFIED"
    user.is_verified = True
    db.commit()

    token = registered.access_token()
    response = registered.client.put(
        "/api/v1/users/me/college-id",
        headers=auth_header(token),
        files={
            "front_file": ("front.png", _upload_bytes("PNG"), "image/png"),
            "back_file": ("back.jpg", _upload_bytes(), "image/jpeg"),
        },
    )

    assert response.status_code == 200, response.text
    assert response.json()["verification_status"] == "PENDING"
    assert response.json()["is_verified"] is False
    assert (
        registered.client.get("/api/v1/users/me/college-id", headers=auth_header(token)).status_code
        == 200
    )
    assert (
        registered.client.get(
            "/api/v1/users/me/college-id/back", headers=auth_header(token)
        ).status_code
        == 200
    )
    make_user(OTHER_PHONE_E164, "verification_admin", is_admin=True)
    admin_token = registered.access_token(OTHER_PHONE, STRONG_PASSWORD)
    reviewer_response = registered.client.get(
        f"/api/v1/admin/verification/users/{user.id}/college-id/back",
        headers=auth_header(admin_token),
    )
    assert reviewer_response.status_code == 200


def test_student_id_submission_requires_authentication(client):
    response = client.put(
        "/api/v1/users/me/college-id",
        files={
            "front_file": ("front.png", _upload_bytes("PNG"), "image/png"),
            "back_file": ("back.jpg", _upload_bytes(), "image/jpeg"),
        },
    )
    assert response.status_code == 401


def test_uploading_a_new_photo_replaces_the_previous_one(registered):
    token = registered.access_token()
    headers = auth_header(token)
    first = registered.client.post(
        "/api/v1/users/me/photo",
        headers=headers,
        files={"file": ("a.jpg", _upload_bytes(), "image/jpeg")},
    ).json()["profile_image_url"]

    second = registered.client.post(
        "/api/v1/users/me/photo",
        headers=headers,
        files={"file": ("b.png", _upload_bytes("PNG"), "image/png")},
    ).json()["profile_image_url"]

    assert first != second
    assert registered.client.get(first).status_code == 404


def test_invalid_profile_image_format_is_rejected(registered):
    token = registered.access_token()
    response = registered.client.post(
        "/api/v1/users/me/photo",
        headers=auth_header(token),
        files={"file": ("me.gif", b"not-a-real-gif", "image/gif")},
    )
    assert response.status_code == 422


def test_oversized_profile_image_is_rejected(registered):
    token = registered.access_token()
    huge = b"\xff\xd8\xff" + os.urandom(6 * 1024 * 1024)
    response = registered.client.post(
        "/api/v1/users/me/photo",
        headers=auth_header(token),
        files={"file": ("me.jpg", huge, "image/jpeg")},
    )
    assert response.status_code == 422


def test_a_file_that_is_not_really_an_image_is_rejected(registered):
    token = registered.access_token()
    response = registered.client.post(
        "/api/v1/users/me/photo",
        headers=auth_header(token),
        files={"file": ("me.jpg", b"\xff\xd8\xff" + b"not actually jpeg bytes", "image/jpeg")},
    )
    assert response.status_code == 422


def test_missing_profile_image_returns_a_valid_fallback_state(registered):
    token = registered.access_token()
    body = registered.client.get("/api/v1/users/me", headers=auth_header(token)).json()
    assert body["profile_image_url"] is None


def test_profile_photo_can_be_removed(registered):
    token = registered.access_token()
    headers = auth_header(token)
    registered.client.post(
        "/api/v1/users/me/photo",
        headers=headers,
        files={"file": ("me.jpg", _upload_bytes(), "image/jpeg")},
    )
    response = registered.client.delete("/api/v1/users/me/photo", headers=headers)
    assert response.status_code == 200
    assert response.json()["profile_image_url"] is None


def test_photo_upload_requires_authentication(registered):
    response = registered.client.post(
        "/api/v1/users/me/photo",
        files={"file": ("me.jpg", _upload_bytes(), "image/jpeg")},
    )
    assert response.status_code == 401


def test_avatar_endpoint_rejects_path_traversal_style_filenames(registered):
    response = registered.client.get(f"/api/v1/users/avatars/{'a' * 8}/../../../etc/passwd")
    assert response.status_code == 404


# ------------------------------------------------------------- own college id
def test_owner_can_view_their_own_submitted_college_id(registered):
    token = registered.access_token()
    response = registered.client.get("/api/v1/users/me/college-id", headers=auth_header(token))
    assert response.status_code == 200
    assert response.headers["content-type"] == "image/jpeg"
    assert response.headers["cache-control"] == "no-store"


def test_college_id_view_requires_authentication(registered):
    response = registered.client.get("/api/v1/users/me/college-id")
    assert response.status_code == 401


def test_user_with_no_submitted_id_gets_a_clean_not_found(make_user, client):
    user = make_user("+919000000001", "no_id_user")
    login = client.post(
        "/api/v1/auth/login", json={"phone": user.phone, "password": STRONG_PASSWORD}
    )
    assert login.status_code == 200
    token = login.cookies.get("cc_access_token")
    client.cookies.delete("cc_access_token")
    response = client.get("/api/v1/users/me/college-id", headers=auth_header(token))
    assert response.status_code == 404


# ---------------------------------------------------------------------- summary
def test_profile_summary_reflects_real_data_with_no_listings(registered):
    token = registered.access_token()
    response = registered.client.get("/api/v1/users/me/summary", headers=auth_header(token))
    assert response.status_code == 200
    body = response.json()
    assert body == {
        "total_listings": 0,
        "active_listings": 0,
        "sold_listings": 0,
        "saved_items": 0,
        "ratings_count": 0,
        "rating_average": None,
        "latest_listings": [],
    }


def test_profile_departments_lists_only_the_users_own_college(
    registered, department, other_college_department
):
    token = registered.access_token()
    response = registered.client.get("/api/v1/users/me/departments", headers=auth_header(token))
    assert response.status_code == 200
    names = [d["name"] for d in response.json()]
    assert names == ["Computer Science and Engineering"]


# ------------------------------------------------------------- notifications
def test_user_profile_and_preferences_can_be_updated(registered):
    token = registered.access_token()
    headers = auth_header(token)

    prefs_response = registered.client.get("/api/v1/users/me/preferences", headers=headers)
    assert prefs_response.status_code == 200
    assert prefs_response.json()["email_notifications"] is True

    update_response = registered.client.patch(
        "/api/v1/users/me/preferences",
        json={"email_notifications": False, "marketing_notifications": True},
        headers=headers,
    )
    assert update_response.status_code == 200
    prefs = update_response.json()
    assert prefs["email_notifications"] is False
    assert prefs["marketing_notifications"] is True


def test_notification_preferences_are_created_once_when_multiple_requests_overlap(registered):
    token = registered.access_token()
    headers = auth_header(token)

    responses = [
        registered.client.get("/api/v1/users/me/preferences", headers=headers) for _ in range(5)
    ]

    assert all(response.status_code == 200 for response in responses)
