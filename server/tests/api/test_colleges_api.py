from fastapi.testclient import TestClient

from src.main import app
from src.models.college import College


def test_list_colleges_returns_200():
    client = TestClient(app)
    response = client.get("/api/v1/colleges")
    assert response.status_code == 200
    assert isinstance(response.json(), list)


def test_empty_database_returns_no_colleges(client):
    assert client.get("/api/v1/colleges").json() == []


def test_only_active_colleges_with_public_fields(client, db):
    db.add_all(
        [
            College(
                name="Active Test College", short_name="ATC", city="A", state="B", country="India"
            ),
            College(name="Inactive Test College", is_active=False),
        ]
    )
    db.commit()
    rows = client.get("/api/v1/colleges").json()
    assert [r["name"] for r in rows] == ["Active Test College"]
    assert set(rows[0]) == {"id", "name", "short_name", "city", "state", "country", "logo_url"}
