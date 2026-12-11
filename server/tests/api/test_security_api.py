import logging

import pytest
from sqlalchemy import select

from src.core.config import Settings, settings
from src.models.audit_log import AuditLog
from src.models.otp_verification import OTPVerification
from src.models.user import User
from tests.conftest import (
    OTHER_PHONE,
    OTHER_PHONE_E164,
    STRONG_PASSWORD,
    TEST_PHONE,
    TEST_PHONE_E164,
    auth_header,
)

PROTECTED = [
    ("get", "/api/v1/users/me"),
    ("post", "/api/v1/auth/logout"),
    ("get", "/api/v1/admin/verification/users/00000000-0000-0000-0000-000000000000/college-id"),
    (
        "get",
        "/api/v1/admin/verification/users/00000000-0000-0000-0000-000000000000/college-id/back",
    ),
]


def test_cors_allows_localhost_alias_only_outside_production():
    development = Settings(APP_ENV="development", CORS_ORIGINS="http://localhost:5173")
    production = Settings(APP_ENV="production", CORS_ORIGINS="http://localhost:5173")

    assert development.cors_origins_list == ["http://localhost:5173", "http://127.0.0.1:5173"]
    assert production.cors_origins_list == ["http://localhost:5173"]


@pytest.mark.parametrize("method,path", PROTECTED)
def test_registration_token_cannot_access_protected_apis(flow, method, path):
    token = flow.registration_token()
    assert getattr(flow.client, method)(path, headers=auth_header(token)).status_code == 401


@pytest.mark.parametrize("method,path", PROTECTED)
def test_reset_token_cannot_access_protected_apis(registered, method, path):
    registered.client.post("/api/v1/auth/password-reset/send-otp", json={"phone": TEST_PHONE})
    reset = registered.client.post(
        "/api/v1/auth/password-reset/verify-otp",
        json={"phone": TEST_PHONE, "otp_code": registered.outbox.last_code(TEST_PHONE_E164)},
    ).json()["reset_token"]
    assert getattr(registered.client, method)(path, headers=auth_header(reset)).status_code == 401


def test_access_token_cannot_finish_registration_or_reset(registered, png_bytes):
    access = registered.access_token()
    assert registered.upload_id(access, png_bytes).status_code == 401
    assert registered.register(access).status_code == 401
    assert (
        registered.client.post(
            "/api/v1/auth/password-reset/complete",
            headers=auth_header(access),
            json={"password": "Z1!zzzzzz", "confirm_password": "Z1!zzzzzz"},
        ).status_code
        == 401
    )


def test_hall_ticket_and_evidence_never_appear_in_public_responses(registered, db):
    """The hall ticket number is sensitive identity evidence: it may only ever
    be returned to the account owner on their own /users/me response (the
    reference profile UI shows it to the signed-in student), and must never
    leak through any endpoint that is public or scoped to other users."""
    token = registered.access_token()
    me_response = registered.client.get("/api/v1/users/me", headers=auth_header(token))
    public_responses = [
        registered.client.get("/api/v1/colleges"),
        registered.client.get("/api/v1/categories"),
    ]
    user = db.execute(select(User)).scalar_one()

    assert me_response.json()["hall_ticket_number"] == "21A91A0501"
    for response in public_responses:
        assert "21A91A0501" not in response.text
        assert user.college_id_card_storage_key not in response.text
        assert "hall_ticket" not in response.text


def test_other_users_cannot_download_a_college_id(registered, db, make_user, storage):
    victim = db.execute(select(User)).scalar_one()
    make_user(OTHER_PHONE_E164, "plain_user")
    urls = [
        f"/api/v1/admin/verification/users/{victim.id}/college-id",
        f"/api/v1/admin/verification/users/{victim.id}/college-id/back",
    ]
    assert all(registered.client.get(url).status_code == 401 for url in urls)
    other_token = registered.access_token(OTHER_PHONE, STRONG_PASSWORD)
    assert all(
        registered.client.get(url, headers=auth_header(other_token)).status_code == 403
        for url in urls
    )
    # The owner has no download route either: evidence is never returned to normal users.
    owner_token = registered.access_token()
    assert all(
        registered.client.get(url, headers=auth_header(owner_token)).status_code == 403
        for url in urls
    )


def test_admin_can_view_id_through_authenticated_endpoint_and_it_is_audited(
    registered, db, make_user
):
    victim = db.execute(select(User)).scalar_one()
    admin = make_user(OTHER_PHONE_E164, "review_admin", is_admin=True)
    token = registered.access_token(OTHER_PHONE, STRONG_PASSWORD)
    response = registered.client.get(
        f"/api/v1/admin/verification/users/{victim.id}/college-id", headers=auth_header(token)
    )
    assert response.status_code == 200
    assert (
        response.headers["content-type"] == "image/jpeg"
        and response.headers["cache-control"] == "no-store"
    )
    assert response.content[:3] == b"\xff\xd8\xff"
    viewed = [e for e in db.execute(select(AuditLog)).scalars() if e.action == "COLLEGE_ID_VIEWED"]
    assert viewed and viewed[0].user_id == admin.id and viewed[0].entity_id == victim.id


def test_otp_never_appears_in_responses_logs_or_audit(client, outbox, db, caplog):
    caplog.set_level(logging.DEBUG)
    responses = [client.post("/api/v1/auth/send-otp", json={"phone": TEST_PHONE})]
    code = outbox.last_code(TEST_PHONE_E164)
    responses.append(
        client.post("/api/v1/auth/verify-otp", json={"phone": TEST_PHONE, "otp_code": code})
    )
    for response in responses:
        assert code not in response.text
    assert code not in caplog.text
    assert all(code not in str(e.description) for e in db.execute(select(AuditLog)).scalars())


def test_validation_errors_do_not_echo_submitted_secrets(client):
    secret = "hunter2-not-a-real-password"
    response = client.post("/api/v1/auth/login", json={"phone": "bad", "password": secret})
    assert response.status_code == 422 and secret not in response.text


def test_development_provider_is_refused_in_production(client, monkeypatch, db):
    monkeypatch.setattr(settings, "APP_ENV", "production")
    monkeypatch.setattr(settings, "OTP_PROVIDER", "development")
    response = client.post("/api/v1/auth/send-otp", json={"phone": TEST_PHONE})
    assert response.status_code == 503 and response.json()["detail"]["code"] == "sms_unavailable"
    assert (
        db.execute(select(OTPVerification)).first() is None
    )  # nothing left behind, nothing "sent"


def test_unconfigured_sms_provider_reports_unavailable_instead_of_faking_delivery(
    client, monkeypatch, db
):
    monkeypatch.setattr(settings, "OTP_PROVIDER", "twilio")
    for name in (
        "TWILIO_ACCOUNT_SID",
        "TWILIO_AUTH_TOKEN",
        "TWILIO_FROM_NUMBER",
        "TWILIO_MESSAGING_SERVICE_SID",
    ):
        monkeypatch.setattr(settings, name, "")
    response = client.post("/api/v1/auth/send-otp", json={"phone": TEST_PHONE})
    assert response.status_code == 503 and response.json()["detail"]["code"] == "sms_unavailable"
    assert db.execute(select(OTPVerification)).first() is None


def test_development_provider_prints_code_only_outside_production(caplog, monkeypatch):
    from src.services.otp_provider import DevelopmentOTPProvider, OTPDeliveryError

    caplog.set_level(logging.WARNING)
    DevelopmentOTPProvider().send(TEST_PHONE_E164, "424242")
    assert "424242" in caplog.text and "DEV ONLY" in caplog.text
    monkeypatch.setattr(settings, "APP_ENV", "production")
    with pytest.raises(OTPDeliveryError):
        DevelopmentOTPProvider().send(TEST_PHONE_E164, "424242")


def test_production_rejects_a_weak_secret_key():
    with pytest.raises(RuntimeError):
        Settings(APP_ENV="production", SECRET_KEY="CHANGE_ME").validate_runtime()
    with pytest.raises(RuntimeError):
        Settings(APP_ENV="production", SECRET_KEY="short").validate_runtime()
    Settings(
        APP_ENV="production",
        SECRET_KEY="x" * 40,
        OTP_PROVIDER="twilio",
        TWILIO_ACCOUNT_SID="AC-test",
        TWILIO_AUTH_TOKEN="test-token",
        TWILIO_FROM_NUMBER="+15005550006",
        SMTP_HOST="smtp.example.test",
        SMTP_FROM_EMAIL="noreply@example.test",
    ).validate_runtime()


def test_default_seed_never_creates_fictional_colleges(db, monkeypatch):
    from src.models.college import College
    from src.seed import seed_runner

    seed_runner.run()
    assert db.execute(select(College)).first() is None
    monkeypatch.setattr(settings, "APP_ENV", "production")
    with pytest.raises(SystemExit):
        seed_runner.run(include_dev_colleges=True)


def test_college_csv_import_loads_only_what_the_file_lists(db, tmp_path):
    from src.models.college import College
    from src.seed.import_colleges import import_colleges

    path = tmp_path / "colleges.csv"
    path.write_text(
        "name,short_name,city,state,country\nImported Test College,ITC,Pune,Maharashtra,India\n"
    )
    assert import_colleges(str(path)) == (1, 0)
    assert import_colleges(str(path)) == (0, 1)  # idempotent
    assert [c.name for c in db.execute(select(College)).scalars()] == ["Imported Test College"]


def test_security_headers_present_and_auth_responses_not_cacheable(client):
    response = client.post("/api/v1/auth/login", json={"phone": TEST_PHONE, "password": "x"})
    assert response.headers["x-content-type-options"] == "nosniff"
    assert response.headers["x-frame-options"] == "DENY"
    assert response.headers["cache-control"] == "no-store"
    assert "x-request-id" in response.headers
    # getUserMedia is used by the sell form; the capability must be declared
    # for this origin only, with every other powerful feature denied.
    policy = response.headers["permissions-policy"]
    assert "camera=(self)" in policy
    assert "microphone=()" in policy
    assert "geolocation=()" in policy
    assert client.get("/api/v1/colleges").headers.get("cache-control") != "no-store"


def test_cors_is_limited_to_configured_origins(client):
    ok = client.options(
        "/api/v1/auth/login",
        headers={"Origin": settings.cors_origins_list[0], "Access-Control-Request-Method": "POST"},
    )
    bad = client.options(
        "/api/v1/auth/login",
        headers={"Origin": "https://evil.example", "Access-Control-Request-Method": "POST"},
    )
    assert ok.headers.get("access-control-allow-origin") == settings.cors_origins_list[0]
    assert bad.headers.get("access-control-allow-origin") is None
