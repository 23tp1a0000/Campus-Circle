from sqlalchemy import func, select

from src.core.security import verify_password
from src.models.audit_log import AuditLog
from src.models.login_session import LoginSession
from src.models.otp_verification import OTPVerification
from src.models.user import User
from tests.conftest import (
    NEW_PASSWORD,
    OTHER_PHONE,
    OTHER_PHONE_E164,
    STRONG_PASSWORD,
    TEST_PHONE,
    TEST_PHONE_E164,
    auth_header,
)

API = "/api/v1/auth/password-reset"
GENERIC = "If an account is associated with this number, a verification code has been sent."


def _reset_token(flow) -> str:
    assert flow.client.post(f"{API}/send-otp", json={"phone": TEST_PHONE}).status_code == 200
    response = flow.client.post(
        f"{API}/verify-otp",
        json={"phone": TEST_PHONE, "otp_code": flow.outbox.last_code(TEST_PHONE_E164)},
    )
    assert response.status_code == 200, response.text
    return response.json()["reset_token"]


def _complete(flow, token, password=NEW_PASSWORD, confirm=None):
    return flow.client.post(
        f"{API}/complete",
        headers=auth_header(token),
        json={"password": password, "confirm_password": confirm or password},
    )


def test_reset_otp_is_generated_for_existing_account(registered, db):
    response = registered.client.post(f"{API}/send-otp", json={"phone": TEST_PHONE})
    assert response.status_code == 200 and response.json() == {"message": GENERIC}
    code = registered.outbox.last_code(TEST_PHONE_E164)
    row = db.execute(
        select(OTPVerification).where(OTPVerification.purpose == "password_reset")
    ).scalar_one()
    assert code not in response.text and row.code_hash != code


def test_reset_send_is_indistinguishable_for_unknown_numbers(registered, db):
    known = registered.client.post(f"{API}/send-otp", json={"phone": TEST_PHONE})
    unknown = registered.client.post(f"{API}/send-otp", json={"phone": OTHER_PHONE})
    assert known.status_code == unknown.status_code == 200 and known.json() == unknown.json()
    sent_phones = [p for p, _ in registered.outbox.sent]
    assert OTHER_PHONE_E164 not in sent_phones  # nothing ever sent to the unknown number
    assert (
        db.execute(
            select(func.count())
            .select_from(OTPVerification)
            .where(OTPVerification.phone == OTHER_PHONE_E164)
        ).scalar_one()
        == 0
    )


def test_reset_verify_wrong_and_unknown_numbers_look_identical(registered):
    registered.client.post(f"{API}/send-otp", json={"phone": TEST_PHONE})
    real = registered.outbox.last_code(TEST_PHONE_E164)
    wrong = "000000" if real != "000000" else "111111"
    bad = registered.client.post(f"{API}/verify-otp", json={"phone": TEST_PHONE, "otp_code": wrong})
    unknown = registered.client.post(
        f"{API}/verify-otp", json={"phone": OTHER_PHONE, "otp_code": wrong}
    )
    assert bad.status_code == unknown.status_code == 422 and bad.json() == unknown.json()


def test_reset_otp_locks_after_max_attempts_without_revealing_it(registered):
    registered.client.post(f"{API}/send-otp", json={"phone": TEST_PHONE})
    real = registered.outbox.last_code(TEST_PHONE_E164)
    wrong = "000000" if real != "000000" else "111111"
    for _ in range(6):
        assert (
            registered.client.post(
                f"{API}/verify-otp", json={"phone": TEST_PHONE, "otp_code": wrong}
            ).status_code
            == 422
        )
    still = registered.client.post(
        f"{API}/verify-otp", json={"phone": TEST_PHONE, "otp_code": real}
    )
    assert still.status_code == 422  # locked, but reported like any other failure


def test_full_reset_updates_hash_and_old_password_stops_working(registered, db):
    token = _reset_token(registered)
    response = _complete(registered, token)
    assert response.status_code == 200
    user = db.execute(select(User)).scalar_one()
    db.refresh(user)
    assert user.password_hash.startswith("$argon2") and NEW_PASSWORD not in user.password_hash
    assert verify_password(NEW_PASSWORD, user.password_hash)
    assert registered.login(password=STRONG_PASSWORD).status_code == 401
    assert registered.login(password=NEW_PASSWORD).status_code == 200
    assert "PASSWORD_RESET_COMPLETED" in [e.action for e in db.execute(select(AuditLog)).scalars()]


def test_reset_revokes_existing_sessions(registered, db):
    old_access = registered.access_token()
    assert (
        registered.client.get("/api/v1/users/me", headers=auth_header(old_access)).status_code
        == 200
    )
    _complete(registered, _reset_token(registered))
    assert (
        registered.client.get("/api/v1/users/me", headers=auth_header(old_access)).status_code
        == 401
    )
    assert all(s.revoked_at is not None for s in db.execute(select(LoginSession)).scalars())


def test_reset_token_is_single_use(registered):
    token = _reset_token(registered)
    assert _complete(registered, token).status_code == 200
    assert _complete(registered, token, password="Third#Passw0rd").status_code == 401


def test_new_password_must_meet_rules_and_match(registered):
    token = _reset_token(registered)
    assert _complete(registered, token, password="weakpass").status_code == 422
    assert _complete(registered, token, confirm=NEW_PASSWORD + "x").status_code == 422
    assert (
        _complete(registered, token).status_code == 200
    )  # token still valid after validation errors


def test_new_otp_invalidates_an_unused_reset_token(registered):
    token = _reset_token(registered)
    registered.client.post(f"{API}/send-otp", json={"phone": TEST_PHONE})
    assert _complete(registered, token).status_code == 401


def test_reset_completion_rejects_wrong_token_kinds(registered, db):
    registration = registered.registration_token(OTHER_PHONE, OTHER_PHONE_E164)
    for token in ("garbage", registration, registered.access_token()):
        assert _complete(registered, token).status_code == 401
