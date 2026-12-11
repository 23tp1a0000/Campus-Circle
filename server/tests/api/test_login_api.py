from datetime import datetime, timedelta, timezone

from sqlalchemy import select, text

from src.core.config import settings
from src.core.security import decode_access_token, fingerprint
from src.models.audit_log import AuditLog
from src.models.login_session import LoginSession
from src.models.user import User
from tests.conftest import (
    OTHER_PHONE,
    OTHER_PHONE_E164,
    STRONG_PASSWORD,
    TEST_PHONE,
    auth_header,
)

API = "/api/v1/auth"
GENERIC = "Incorrect mobile number or password."


def test_valid_login_issues_jwt_and_session(registered, db):
    response = registered.login()
    assert response.status_code == 200
    body = response.json()
    assert set(body) == {"message", "expires_in"}
    assert "access_token" not in body
    assert body["expires_in"] == settings.ACCESS_TOKEN_EXPIRE_MINUTES * 60
    token = response.cookies.get("cc_access_token")
    assert token
    cookie = response.headers["set-cookie"].lower()
    assert "httponly" in cookie and "samesite=lax" in cookie and "path=/api/v1" in cookie

    user = db.execute(select(User)).scalar_one()
    claims = decode_access_token(token)
    assert claims is not None
    assert claims["sub"] == str(user.id) and claims["type"] == "access" and "exp" in claims

    session = db.execute(select(LoginSession)).scalar_one()
    assert str(session.id) == claims["sid"] and session.user_id == user.id
    assert session.revoked_at is None and session.expires_at > datetime.now(timezone.utc)
    assert session.token_hash == fingerprint(claims["jti"])
    db.refresh(user)
    assert user.last_login_at is not None


def test_cookie_session_requires_csrf_and_can_logout(registered):
    login = registered.login()
    token = login.cookies.get("cc_access_token")
    assert token and "access_token" not in login.json()
    registered.client.cookies.set("cc_access_token", token, path=settings.API_V1_PREFIX)

    # The HttpOnly cookie restores authentication, but state changes require the
    # independently-issued double-submit token.
    assert registered.client.get("/api/v1/users/me").status_code == 200
    denied = registered.client.post("/api/v1/auth/logout")
    assert denied.status_code == 403
    assert denied.json()["detail"]["code"] == "csrf_invalid"

    csrf = registered.client.get("/api/v1/auth/csrf")
    assert csrf.status_code == 200
    token = csrf.json()["csrf_token"]
    assert (
        registered.client.post("/api/v1/auth/logout", headers={"X-CSRF-Token": token}).status_code
        == 204
    )
    assert registered.client.get("/api/v1/users/me").status_code == 401


def test_production_login_cookie_is_secure(registered, monkeypatch):
    monkeypatch.setattr(settings, "APP_ENV", "production")
    response = registered.login()
    assert response.status_code == 200
    assert "secure" in response.headers["set-cookie"].lower()


def test_raw_token_is_never_stored_in_the_database(registered, db):
    token = registered.access_token()
    claims = decode_access_token(token)
    assert claims is not None
    row = db.execute(text("SELECT token_hash, device_info, ip_address FROM login_sessions")).one()
    joined = " ".join(str(v) for v in row)
    assert token not in joined and claims["jti"] not in joined


def test_login_response_and_profile_never_expose_secrets(registered):
    login = registered.login()
    assert "password" not in login.text and "$argon2" not in login.text
    me = registered.client.get(
        "/api/v1/users/me", headers=auth_header(login.cookies.get("cc_access_token"))
    )
    assert me.status_code == 200
    # The hall ticket number is a deliberate exception: /users/me is the
    # account owner's own profile response (see test_user_profile_api.py),
    # so it is shown there. Everything else stays out.
    for forbidden in (
        "password_hash",
        "college_id_card_storage_key",
        "college_id_card_url",
        "verification/",
    ):
        assert forbidden not in me.text
    body = me.json()
    assert body["full_name"] == "Asha Test Student" and body["verification_status"] == "PENDING"
    assert body["college"]["name"] == registered.college.name and body["username"].startswith(
        "student_"
    )
    assert body["hall_ticket_number"] == "21A91A0501"


def test_wrong_password_and_unknown_phone_give_identical_generic_error(registered):
    wrong = registered.login(password="Wr0ng!Password")
    unknown = registered.login(phone=OTHER_PHONE, password=STRONG_PASSWORD)
    for response in (wrong, unknown):
        assert response.status_code == 401
        assert response.json() == wrong.json()
        assert response.json()["detail"]["message"] == GENERIC


def test_inactive_user_cannot_log_in_and_gets_generic_error(registered, db):
    user = db.execute(select(User)).scalar_one()
    user.is_active = False
    db.commit()
    response = registered.login()
    assert response.status_code == 401 and response.json()["detail"]["message"] == GENERIC


def test_user_without_password_cannot_log_in(client, make_user):
    make_user(OTHER_PHONE_E164, "legacy_user", password="Ignored#1aB")
    from src.core.database import SessionLocal

    with SessionLocal() as s:
        s.execute(text("UPDATE users SET password_hash = NULL"))
        s.commit()
    assert (
        client.post(
            f"{API}/login", json={"phone": OTHER_PHONE, "password": "Ignored#1aB"}
        ).status_code
        == 401
    )


def test_invalid_phone_format_is_a_validation_error(client):
    assert client.post(f"{API}/login", json={"phone": "12", "password": "x"}).status_code == 422


def test_failed_logins_are_throttled_uniformly(registered, monkeypatch):
    for _ in range(settings.LOGIN_MAX_FAILED_ATTEMPTS):
        assert registered.login(password="Wr0ng!Password").status_code == 401
    locked = registered.login()  # even the right password is refused while locked
    assert locked.status_code == 429 and locked.json()["detail"]["code"] == "login_throttled"
    assert int(locked.headers["Retry-After"]) > 0
    # A number with no account is throttled in exactly the same way (no enumeration).
    for _ in range(settings.LOGIN_MAX_FAILED_ATTEMPTS):
        assert registered.login(phone=OTHER_PHONE, password="Nope#1234a").status_code == 401
    assert registered.login(phone=OTHER_PHONE, password="Nope#1234a").status_code == 429


def test_successful_login_clears_failure_counter(registered):
    for _ in range(settings.LOGIN_MAX_FAILED_ATTEMPTS - 1):
        registered.login(password="Wr0ng!Password")
    assert registered.login().status_code == 200
    for _ in range(settings.LOGIN_MAX_FAILED_ATTEMPTS - 1):
        assert registered.login(password="Wr0ng!Password").status_code == 401
    assert registered.login().status_code == 200


def test_login_audit_events_never_contain_credentials(registered, db):
    registered.login(password="Wr0ng!Password")
    registered.login()
    events = db.execute(select(AuditLog)).scalars().all()
    actions = [e.action for e in events]
    assert "LOGIN_FAILED" in actions and "LOGIN_SUCCESS" in actions
    dump = " ".join(str(e.description) for e in events)
    assert "Wr0ng" not in dump and STRONG_PASSWORD not in dump and TEST_PHONE not in dump


def test_logout_revokes_session_server_side(registered, db):
    token = registered.access_token()
    headers = auth_header(token)
    assert registered.client.get("/api/v1/users/me", headers=headers).status_code == 200
    assert registered.client.post(f"{API}/logout", headers=headers).status_code == 204
    assert registered.client.get("/api/v1/users/me", headers=headers).status_code == 401
    assert db.execute(select(LoginSession)).scalar_one().revoked_at is not None
    assert "LOGOUT" in [e.action for e in db.execute(select(AuditLog)).scalars()]


def test_expired_or_tampered_sessions_are_rejected(registered, db):
    token = registered.access_token()
    session = db.execute(select(LoginSession)).scalar_one()
    session.expires_at = datetime.now(timezone.utc) - timedelta(seconds=1)
    db.commit()
    assert registered.client.get("/api/v1/users/me", headers=auth_header(token)).status_code == 401
    assert (
        registered.client.get("/api/v1/users/me", headers=auth_header(token + "x")).status_code
        == 401
    )
    assert registered.client.get("/api/v1/users/me").status_code == 401


def test_each_login_creates_its_own_session(registered, db):
    a, b = registered.access_token(), registered.access_token()
    assert a != b
    assert len(db.execute(select(LoginSession)).scalars().all()) == 2
    registered.client.post(f"{API}/logout", headers=auth_header(a))
    assert registered.client.get("/api/v1/users/me", headers=auth_header(b)).status_code == 200
