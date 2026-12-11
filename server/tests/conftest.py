"""
Shared pytest fixtures.

Tests run against a real PostgreSQL *test* database whose name must end in
`_test` (the schema is dropped and rebuilt with Alembic migrations). Set it with
TEST_DATABASE_URL, or DATABASE_URL, e.g.

    TEST_DATABASE_URL=postgresql+psycopg2://campus_circle:campus_circle@localhost:5432/campus_circle_test pytest

Everything below (users, phones, OTPs, passwords, colleges) is synthetic test
data and exists only in this package.
"""

import io
import os
from collections.abc import Generator
from pathlib import Path

# Must happen before any `src` import so the engine/settings pick these up.
if os.environ.get("TEST_DATABASE_URL"):
    os.environ["DATABASE_URL"] = os.environ["TEST_DATABASE_URL"]
os.environ.update(
    {
        "APP_ENV": "test",
        "SECRET_KEY": "test-only-secret-key-0123456789-abcdefghijklmnop",
        "RATE_LIMIT_ENABLED": "false",
        "OTP_RESEND_COOLDOWN_SECONDS": "0",
        "OTP_MAX_SENDS_PER_HOUR": "1000",
        "OTP_PROVIDER": "development",
    }
)

import pytest
from alembic import command
from alembic.config import Config
from fastapi.testclient import TestClient
from PIL import Image
from sqlalchemy import text
from sqlalchemy.orm import Session

from src.core.database import SessionLocal, engine
from src.core.rate_limit import reset_all_limiters
from src.core.security import hash_password
from src.main import app
from src.models import Base
from src.models.college import College
from src.models.department import Department
from src.models.user import User
from src.services.storage.factory import get_storage_service
from src.services.storage.local_storage import LocalStorageService

SERVER_ROOT = Path(__file__).resolve().parent.parent

TEST_PHONE = "9876543210"
TEST_PHONE_E164 = "+919876543210"
OTHER_PHONE = "9123456780"
OTHER_PHONE_E164 = "+919123456780"
STRONG_PASSWORD = "Str0ng!Passw0rd"
NEW_PASSWORD = "An0ther#Secret9"


def _alembic_config() -> Config:
    cfg = Config(str(SERVER_ROOT / "alembic.ini"))
    cfg.set_main_option("script_location", str(SERVER_ROOT / "alembic"))
    return cfg


def _reset_schema() -> None:
    with engine.begin() as conn:
        conn.execute(text("DROP SCHEMA public CASCADE"))
        conn.execute(text("CREATE SCHEMA public"))


@pytest.fixture(scope="session", autouse=True)
def _database():
    name = engine.url.database or ""
    if not name.endswith("_test"):
        pytest.exit(
            f"Refusing to run tests against database '{name}': its name must end with '_test'. "
            "Set TEST_DATABASE_URL to a disposable test database.",
            returncode=2,
        )
    _reset_schema()
    command.upgrade(_alembic_config(), "head")  # the migrations are the schema
    yield
    _reset_schema()


@pytest.fixture(autouse=True)
def _clean_tables():
    tables = ", ".join(f'"{t.name}"' for t in Base.metadata.sorted_tables)
    with engine.begin() as conn:
        conn.execute(text(f"TRUNCATE TABLE {tables} RESTART IDENTITY CASCADE"))
    reset_all_limiters()
    yield


@pytest.fixture
def db() -> Generator[Session, None, None]:
    session = SessionLocal()
    try:
        yield session
    finally:
        session.rollback()
        session.close()


@pytest.fixture
def storage(tmp_path) -> LocalStorageService:
    return LocalStorageService(str(tmp_path / "storage"))


@pytest.fixture
def client(storage):
    app.dependency_overrides[get_storage_service] = lambda: storage
    with TestClient(app) as test_client:
        yield test_client
    app.dependency_overrides.clear()


class OTPOutbox:
    """Stands in for the SMS gateway: records what would have been sent."""

    def __init__(self):
        self.sent: list[tuple[str, str]] = []

    def send(self, phone: str, code: str) -> None:
        self.sent.append((phone, code))

    def last_code(self, phone: str) -> str:
        return [c for p, c in self.sent if p == phone][-1]


@pytest.fixture
def outbox(monkeypatch) -> OTPOutbox:
    box = OTPOutbox()
    monkeypatch.setattr("src.services.otp_service.get_otp_provider", lambda: box)
    return box


@pytest.fixture
def college(db) -> College:
    row = College(
        name="Test College of Engineering",
        short_name="TCE",
        city="Testville",
        state="Test State",
        country="India",
        is_active=True,
    )
    db.add(row)
    db.commit()
    db.refresh(row)
    return row


@pytest.fixture
def department(db, college) -> Department:
    row = Department(college_id=college.id, name="Computer Science and Engineering", is_active=True)
    db.add(row)
    db.commit()
    db.refresh(row)
    return row


@pytest.fixture
def other_college_department(db) -> Department:
    other_college = College(name="Other Test College", short_name="OTC", is_active=True)
    db.add(other_college)
    db.commit()
    db.refresh(other_college)
    row = Department(college_id=other_college.id, name="Mechanical Engineering", is_active=True)
    db.add(row)
    db.commit()
    db.refresh(row)
    return row


def make_image_bytes(fmt: str = "PNG", size=(640, 400), mode="RGB") -> bytes:
    buffer = io.BytesIO()
    Image.new(mode, size, (30, 90, 200) if mode == "RGB" else (30, 90, 200, 255)).save(
        buffer, format=fmt
    )
    return buffer.getvalue()


@pytest.fixture
def png_bytes() -> bytes:
    return make_image_bytes("PNG")


@pytest.fixture
def jpeg_bytes() -> bytes:
    return make_image_bytes("JPEG")


class Flow:
    """Drives the real HTTP API through registration/login for tests."""

    def __init__(self, client: TestClient, outbox: OTPOutbox, college: College):
        self.client, self.outbox, self.college = client, outbox, college

    def registration_token(self, phone=TEST_PHONE, e164=TEST_PHONE_E164) -> str:
        assert self.client.post("/api/v1/auth/send-otp", json={"phone": phone}).status_code == 200
        response = self.client.post(
            "/api/v1/auth/verify-otp",
            json={"phone": phone, "otp_code": self.outbox.last_code(e164)},
        )
        assert response.status_code == 200, response.text
        return response.json()["registration_token"]

    def upload_id(self, token: str, content: bytes, filename="id.png", content_type="image/png"):
        return self.client.post(
            "/api/v1/auth/register/id-card",
            headers={"Authorization": f"Bearer {token}"},
            files={"file": (filename, content, content_type)},
        )

    def register(self, token: str, **overrides):
        body = {
            "full_name": "Asha Test Student",
            "hall_ticket_number": "21a91a0501",
            "college_id": str(self.college.id),
            "password": STRONG_PASSWORD,
            "confirm_password": STRONG_PASSWORD,
        }
        body.update(overrides)
        return self.client.post(
            "/api/v1/auth/register", json=body, headers={"Authorization": f"Bearer {token}"}
        )

    def full_registration(self, png: bytes, phone=TEST_PHONE, e164=TEST_PHONE_E164, **overrides):
        token = self.registration_token(phone, e164)
        assert self.upload_id(token, png).status_code == 200
        response = self.register(token, **overrides)
        assert response.status_code == 201, response.text
        return token

    def login(self, phone=TEST_PHONE, password=STRONG_PASSWORD):
        response = self.client.post(
            "/api/v1/auth/login", json={"phone": phone, "password": password}
        )
        # Most backend tests deliberately authenticate via an explicit Bearer
        # header. Don't let httpx's cookie jar silently authenticate unrelated
        # requests; cookie-session tests can explicitly restore response.cookies.
        self.client.cookies.delete("cc_access_token")
        return response

    def access_token(self, phone=TEST_PHONE, password=STRONG_PASSWORD) -> str:
        response = self.login(phone, password)
        assert response.status_code == 200, response.text
        token = response.cookies.get("cc_access_token")
        assert token, "login must set the HttpOnly access cookie"
        return token


@pytest.fixture
def flow(client, outbox, college) -> Flow:
    return Flow(client, outbox, college)


@pytest.fixture
def registered(flow, png_bytes) -> Flow:
    """A completed account for TEST_PHONE with STRONG_PASSWORD."""
    flow.full_registration(png_bytes)
    return flow


def auth_header(token: str) -> dict[str, str]:
    return {"Authorization": f"Bearer {token}"}


@pytest.fixture
def make_user(db):
    def _make(phone: str, username: str, password: str = STRONG_PASSWORD, **fields) -> User:
        fields.setdefault("full_name", "Direct Test User")
        user = User(username=username, phone=phone, password_hash=hash_password(password), **fields)
        db.add(user)
        db.commit()
        db.refresh(user)
        return user

    return _make
