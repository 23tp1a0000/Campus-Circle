import uuid
from datetime import datetime, timedelta, timezone

import pytest
from sqlalchemy import func, select

from src.core.config import settings
from src.core.security import keyed_digest, verify_password
from src.models.audit_log import AuditLog
from src.models.college import College
from src.models.otp_verification import OTPVerification
from src.models.registration_session import RegistrationSession
from src.models.user import User
from tests.conftest import (
    OTHER_PHONE,
    OTHER_PHONE_E164,
    STRONG_PASSWORD,
    TEST_PHONE,
    TEST_PHONE_E164,
    auth_header,
    make_image_bytes,
)

API = "/api/v1/auth"


def _user_count(db) -> int:
    return db.execute(select(func.count()).select_from(User)).scalar_one()


# ------------------------------ send / verify OTP ------------------------------ #
def test_valid_phone_sends_otp_without_revealing_it(client, outbox, db):
    response = client.post(f"{API}/send-otp", json={"phone": TEST_PHONE})
    assert response.status_code == 200
    body = response.json()
    assert set(body) == {"message", "resend_after_seconds", "expires_in_seconds"}
    code = outbox.last_code(TEST_PHONE_E164)
    assert len(code) == 6 and code.isdigit()
    assert code not in response.text
    assert db.execute(select(func.count()).select_from(OTPVerification)).scalar_one() == 1


@pytest.mark.parametrize(
    "phone", ["12345", "5876543210", "98765abcde", "", "+1 202 555 0100", "98765432101"]
)
def test_invalid_phone_rejected(client, outbox, phone):
    assert client.post(f"{API}/send-otp", json={"phone": phone}).status_code == 422
    assert outbox.sent == []


@pytest.mark.parametrize("variant", ["+919876543210", "919876543210", "09876543210", "98765 43210"])
def test_phone_formats_are_normalised(client, outbox, variant):
    assert client.post(f"{API}/send-otp", json={"phone": variant}).status_code == 200
    assert outbox.sent[-1][0] == TEST_PHONE_E164


def test_otp_is_stored_hashed_only(client, outbox, db):
    client.post(f"{API}/send-otp", json={"phone": TEST_PHONE})
    code = outbox.last_code(TEST_PHONE_E164)
    row = db.execute(select(OTPVerification)).scalar_one()
    assert row.code_hash != code and code not in row.code_hash
    assert row.code_hash == keyed_digest("otp", "registration", TEST_PHONE_E164, code)
    assert row.expires_at > datetime.now(timezone.utc)


def test_valid_otp_verifies_and_returns_registration_token_only(client, outbox, db):
    client.post(f"{API}/send-otp", json={"phone": TEST_PHONE})
    response = client.post(
        f"{API}/verify-otp",
        json={"phone": TEST_PHONE, "otp_code": outbox.last_code(TEST_PHONE_E164)},
    )
    assert response.status_code == 200
    body = response.json()
    assert set(body) == {"registration_token", "token_type", "expires_in"}
    assert _user_count(db) == 0  # verification alone never creates an account
    assert db.execute(select(OTPVerification)).scalar_one().verified_at is not None
    assert db.execute(select(func.count()).select_from(RegistrationSession)).scalar_one() == 1


def test_wrong_otp_rejected(client, outbox):
    client.post(f"{API}/send-otp", json={"phone": TEST_PHONE})
    real = outbox.last_code(TEST_PHONE_E164)
    wrong = "000000" if real != "000000" else "111111"
    response = client.post(f"{API}/verify-otp", json={"phone": TEST_PHONE, "otp_code": wrong})
    assert response.status_code == 422
    assert response.json()["detail"]["code"] == "otp_invalid"
    assert "incorrect" in response.json()["detail"]["message"]


def test_verify_without_sending_is_rejected(client):
    response = client.post(f"{API}/verify-otp", json={"phone": TEST_PHONE, "otp_code": "123456"})
    assert response.status_code == 422


def test_otp_expires(client, outbox, db):
    client.post(f"{API}/send-otp", json={"phone": TEST_PHONE})
    row = db.execute(select(OTPVerification)).scalar_one()
    row.expires_at = datetime.now(timezone.utc) - timedelta(seconds=1)
    db.commit()
    response = client.post(
        f"{API}/verify-otp",
        json={"phone": TEST_PHONE, "otp_code": outbox.last_code(TEST_PHONE_E164)},
    )
    assert response.status_code == 422
    assert response.json()["detail"]["code"] == "otp_expired"


def test_otp_cannot_be_reused(client, outbox):
    client.post(f"{API}/send-otp", json={"phone": TEST_PHONE})
    payload = {"phone": TEST_PHONE, "otp_code": outbox.last_code(TEST_PHONE_E164)}
    assert client.post(f"{API}/verify-otp", json=payload).status_code == 200
    assert client.post(f"{API}/verify-otp", json=payload).status_code == 422


def test_otp_attempt_limit_locks_out_even_the_right_code(client, outbox):
    client.post(f"{API}/send-otp", json={"phone": TEST_PHONE})
    real = outbox.last_code(TEST_PHONE_E164)
    wrong = "000000" if real != "000000" else "111111"
    for _ in range(settings.OTP_MAX_ATTEMPTS):
        assert (
            client.post(
                f"{API}/verify-otp", json={"phone": TEST_PHONE, "otp_code": wrong}
            ).status_code
            == 422
        )
    response = client.post(f"{API}/verify-otp", json={"phone": TEST_PHONE, "otp_code": real})
    assert response.status_code == 429
    assert response.json()["detail"]["code"] == "otp_locked"


def test_resend_invalidates_previous_otp(client, outbox, db):
    client.post(f"{API}/send-otp", json={"phone": TEST_PHONE})
    first = outbox.last_code(TEST_PHONE_E164)
    client.post(f"{API}/send-otp", json={"phone": TEST_PHONE})
    second = outbox.last_code(TEST_PHONE_E164)
    rows = db.execute(select(OTPVerification).order_by(OTPVerification.created_at)).scalars().all()
    assert rows[0].invalidated_at is not None and rows[1].invalidated_at is None
    if first != second:
        assert (
            client.post(
                f"{API}/verify-otp", json={"phone": TEST_PHONE, "otp_code": first}
            ).status_code
            == 422
        )
    assert (
        client.post(f"{API}/verify-otp", json={"phone": TEST_PHONE, "otp_code": second}).status_code
        == 200
    )


def test_resend_cooldown_enforced(client, outbox, monkeypatch):
    monkeypatch.setattr(settings, "OTP_RESEND_COOLDOWN_SECONDS", 30)
    assert client.post(f"{API}/send-otp", json={"phone": TEST_PHONE}).status_code == 200
    response = client.post(f"{API}/send-otp", json={"phone": TEST_PHONE})
    assert response.status_code == 429
    assert response.json()["detail"]["code"] == "otp_cooldown"
    assert int(response.headers["Retry-After"]) > 0
    assert len(outbox.sent) == 1


def test_hourly_send_cap(client, outbox, monkeypatch):
    monkeypatch.setattr(settings, "OTP_MAX_SENDS_PER_HOUR", 2)
    assert client.post(f"{API}/send-otp", json={"phone": TEST_PHONE}).status_code == 200
    assert client.post(f"{API}/send-otp", json={"phone": TEST_PHONE}).status_code == 200
    response = client.post(f"{API}/send-otp", json={"phone": TEST_PHONE})
    assert response.status_code == 429 and response.json()["detail"]["code"] == "otp_hourly_limit"


def test_per_ip_rate_limit_on_send_otp(client, outbox, monkeypatch):
    monkeypatch.setattr(settings, "RATE_LIMIT_ENABLED", True)
    statuses = [
        client.post(f"{API}/send-otp", json={"phone": TEST_PHONE}).status_code for _ in range(12)
    ]
    assert statuses[:10] == [200] * 10 and statuses[10] == 429


# ------------------------------ registration token ------------------------------ #
def test_registration_requires_a_valid_registration_token(flow, png_bytes, registered):
    body = {
        "full_name": "A B",
        "hall_ticket_number": "21A91A0501",
        "college_id": str(flow.college.id),
        "password": STRONG_PASSWORD,
        "confirm_password": STRONG_PASSWORD,
    }
    for headers in ({}, auth_header("garbage"), auth_header(registered.access_token())):
        assert flow.client.post(f"{API}/register", json=body, headers=headers).status_code == 401
    assert flow.upload_id("garbage", png_bytes).status_code == 401


def test_registration_token_is_single_use(flow, png_bytes):
    token = flow.full_registration(png_bytes)
    assert flow.register(token).status_code == 401


def test_registration_session_state_endpoint(flow, png_bytes):
    token = flow.registration_token()
    state = flow.client.get(f"{API}/register/session", headers=auth_header(token)).json()
    assert state["phone"] == TEST_PHONE_E164 and state["id_card_uploaded"] is False
    flow.upload_id(token, png_bytes)
    state = flow.client.get(f"{API}/register/session", headers=auth_header(token)).json()
    assert state["id_card_uploaded"] is True and state["id_card_size_bytes"] > 0


# ------------------------------ college ID upload ------------------------------ #
def test_id_upload_is_private_reencoded_and_keyed_server_side(flow, png_bytes, storage, db):
    token = flow.registration_token()
    response = flow.upload_id(token, png_bytes, filename="../../etc/passwd.png")
    assert response.status_code == 200
    session = db.execute(select(RegistrationSession)).scalar_one()
    key = session.id_card_storage_key
    assert key.startswith(f"verification/{session.id}/") and key.endswith(".jpg")
    assert "passwd" not in key and ".." not in key
    stored = storage.download(storage_key=key)
    assert stored[:3] == b"\xff\xd8\xff"  # re-encoded JPEG, not the original PNG
    # No public route serves it.
    assert flow.client.get(f"/static/{key}").status_code == 404


@pytest.mark.parametrize(
    "filename,content_type",
    [
        ("id.gif", "image/gif"),
        ("id.pdf", "application/pdf"),
        ("id.png", "text/plain"),
        ("id", "image/png"),
    ],
)
def test_id_upload_rejects_wrong_type(flow, png_bytes, filename, content_type):
    token = flow.registration_token()
    response = flow.upload_id(token, png_bytes, filename=filename, content_type=content_type)
    assert response.status_code == 422
    assert (
        response.json()["detail"]["message"] == "Please upload a PNG, JPG or JPEG image up to 5 MB."
    )


def test_id_upload_rejects_non_image_bytes_with_image_name(flow):
    token = flow.registration_token()
    assert flow.upload_id(token, b"<script>alert(1)</script>" * 50).status_code == 422
    assert flow.upload_id(token, b"\x89PNG\r\n\x1a\n" + b"not really a png" * 40).status_code == 422


def test_id_upload_rejects_oversize_and_tiny_images(flow, monkeypatch):
    token = flow.registration_token()
    monkeypatch.setattr(settings, "ID_CARD_MAX_SIZE_MB", 1)
    assert (
        flow.upload_id(
            token, b"\xff\xd8\xff" + b"0" * (1024 * 1024 + 10), "id.jpg", "image/jpeg"
        ).status_code
        == 422
    )
    assert flow.upload_id(token, make_image_bytes("PNG", size=(40, 40))).status_code == 422


def test_id_upload_accepts_jpeg_and_png_with_alpha(flow, jpeg_bytes):
    token = flow.registration_token()
    assert flow.upload_id(token, jpeg_bytes, "photo.jpeg", "image/jpeg").status_code == 200
    assert flow.upload_id(token, make_image_bytes("PNG", mode="RGBA")).status_code == 200


def test_replacing_id_deletes_the_previous_object(flow, png_bytes, storage, db):
    token = flow.registration_token()
    flow.upload_id(token, png_bytes)
    first = db.execute(select(RegistrationSession)).scalar_one().id_card_storage_key
    flow.upload_id(token, png_bytes)
    db.expire_all()
    second = db.execute(select(RegistrationSession)).scalar_one().id_card_storage_key
    assert first != second
    with pytest.raises(FileNotFoundError):
        storage.download(storage_key=first)
    assert storage.download(storage_key=second)


def test_removing_id_deletes_object_and_clears_state(flow, png_bytes, storage, db):
    token = flow.registration_token()
    flow.upload_id(token, png_bytes)
    key = db.execute(select(RegistrationSession)).scalar_one().id_card_storage_key
    assert (
        flow.client.delete(f"{API}/register/id-card", headers=auth_header(token)).status_code == 204
    )
    with pytest.raises(FileNotFoundError):
        storage.download(storage_key=key)
    state = flow.client.get(f"{API}/register/session", headers=auth_header(token)).json()
    assert state["id_card_uploaded"] is False


# ------------------------------ final registration ------------------------------ #
def test_full_registration_creates_pending_user_with_argon2_hash(flow, png_bytes, db):
    flow.full_registration(png_bytes)
    user = db.execute(select(User)).scalar_one()
    assert user.phone == TEST_PHONE_E164
    assert user.full_name == "Asha Test Student"
    assert user.hall_ticket_number == "21A91A0501"  # normalised to upper case
    assert user.college_id == flow.college.id
    assert user.password_hash.startswith("$argon2") and STRONG_PASSWORD not in user.password_hash
    assert verify_password(STRONG_PASSWORD, user.password_hash)
    assert user.verification_status == "PENDING" and user.is_verified is False
    assert user.college_id_card_storage_key and user.college_id_card_url is None


def test_username_is_random_and_not_derived_from_phone(flow, png_bytes, db):
    flow.full_registration(png_bytes)
    username = db.execute(select(User.username)).scalar_one()
    assert username.startswith("student_")
    assert TEST_PHONE[-6:] not in username and TEST_PHONE[-4:] not in username


def test_registration_response_and_audit_contain_no_secrets(flow, png_bytes, db):
    token = flow.registration_token()
    flow.upload_id(token, png_bytes)
    response = flow.register(token)
    assert response.status_code == 201
    assert set(response.json()) == {"message", "verification_status"}
    for needle in (STRONG_PASSWORD, "21A91A0501", "$argon2"):
        assert needle not in response.text
    events = db.execute(select(AuditLog)).scalars().all()
    actions = {e.action for e in events}
    assert {
        "REGISTRATION_STARTED",
        "REGISTRATION_OTP_VERIFIED",
        "COLLEGE_ID_UPLOADED",
        "REGISTRATION_COMPLETED",
    } <= actions
    dump = " ".join(f"{e.description} {e.entity_type}" for e in events)
    assert STRONG_PASSWORD not in dump and TEST_PHONE not in dump  # phone appears masked only


def test_registration_requires_uploaded_id(flow):
    token = flow.registration_token()
    response = flow.register(token)
    assert response.status_code == 422 and response.json()["detail"]["code"] == "id_card_required"


def test_valid_college_accepted_and_invalid_rejected(flow, png_bytes, db):
    token = flow.registration_token()
    flow.upload_id(token, png_bytes)
    inactive = College(name="Closed Test College", is_active=False)
    db.add(inactive)
    db.commit()
    for bad in (str(uuid.uuid4()), str(inactive.id)):
        response = flow.register(token, college_id=bad)
        assert (
            response.status_code == 422 and response.json()["detail"]["code"] == "invalid_college"
        )
        assert response.json()["detail"]["message"] == "Please select a valid college."
    assert _user_count(db) == 0
    assert flow.register(token).status_code == 201  # the session survived the failures


@pytest.mark.parametrize(
    "password",
    [
        "Sh0rt!A",
        "alllowercase1!",
        "ALLUPPERCASE1!",
        "NoNumbers!!",
        "NoSpecial123",
        "x" * 129,
    ],
)
def test_password_rules_enforced_on_backend(flow, png_bytes, db, password):
    token = flow.registration_token()
    flow.upload_id(token, png_bytes)
    response = flow.register(token, password=password, confirm_password=password)
    assert response.status_code == 422
    assert password not in response.text  # validation errors never echo the input
    assert _user_count(db) == 0


def test_password_mismatch_rejected(flow, png_bytes):
    token = flow.registration_token()
    flow.upload_id(token, png_bytes)
    response = flow.register(token, confirm_password=STRONG_PASSWORD + "x")
    assert response.status_code == 422 and "Passwords do not match." in response.text


@pytest.mark.parametrize(
    "field,value",
    [
        ("full_name", "1"),
        ("full_name", "<b>x</b>"),
        ("hall_ticket_number", "  "),
        ("hall_ticket_number", "ab"),
        ("hall_ticket_number", "bad ticket!"),
    ],
)
def test_student_details_validated(flow, png_bytes, field, value):
    token = flow.registration_token()
    flow.upload_id(token, png_bytes)
    assert flow.register(token, **{field: value}).status_code == 422


@pytest.mark.parametrize(
    "extra",
    [
        {"is_verified": True},
        {"verification_status": "VERIFIED"},
        {"user_id": str(uuid.uuid4())},
        {"password_hash": "x"},
        {"created_at": "2020-01-01T00:00:00Z"},
        {"phone": "+919000000000"},
    ],
)
def test_client_cannot_supply_server_controlled_fields(flow, png_bytes, db, extra):
    token = flow.registration_token()
    flow.upload_id(token, png_bytes)
    assert flow.register(token, **extra).status_code == 422
    assert _user_count(db) == 0


def test_duplicate_phone_is_rejected_after_otp_proof(flow, png_bytes, db):
    flow.full_registration(png_bytes)
    flow.client.post(f"{API}/send-otp", json={"phone": TEST_PHONE})
    response = flow.client.post(
        f"{API}/verify-otp",
        json={"phone": TEST_PHONE, "otp_code": flow.outbox.last_code(TEST_PHONE_E164)},
    )
    assert response.status_code == 409
    assert response.json()["detail"]["code"] == "account_exists"
    assert _user_count(db) == 1


def test_duplicate_phone_race_at_final_step_leaves_one_user(
    flow, png_bytes, db, make_user, storage
):
    token = flow.registration_token(OTHER_PHONE, OTHER_PHONE_E164)
    flow.upload_id(token, png_bytes)
    key = db.execute(select(RegistrationSession)).scalar_one().id_card_storage_key
    make_user(OTHER_PHONE_E164, "someone_else")  # account appears after OTP but before submit
    response = flow.register(token)
    assert response.status_code == 409
    assert _user_count(db) == 1
    with pytest.raises(FileNotFoundError):
        storage.download(storage_key=key)  # orphaned evidence removed


def test_registration_transaction_is_atomic_and_cleans_up_upload(
    flow, png_bytes, db, storage, monkeypatch
):
    token = flow.registration_token()
    flow.upload_id(token, png_bytes)
    key = db.execute(select(RegistrationSession)).scalar_one().id_card_storage_key

    def boom(*_args, **_kwargs):
        raise RuntimeError("simulated failure inside the registration transaction")

    monkeypatch.setattr("src.services.auth_service.log_event", boom)

    response = flow.register(token)
    assert response.status_code == 500
    assert response.json()["detail"]["code"] == "registration_failed"
    db.expire_all()
    assert _user_count(db) == 0
    with pytest.raises(FileNotFoundError):
        storage.download(storage_key=key)
    session = db.execute(select(RegistrationSession)).scalar_one()
    assert session.id_card_storage_key is None and session.completed_at is None
