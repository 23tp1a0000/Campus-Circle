"""Chat, notifications and reports — against a real PostgreSQL database."""

import io
import uuid
import wave

import pytest

from src.models.listing import Listing, ListingStatus
from src.models.notification import Notification

# Re-exported on purpose: pytest collects these fixtures through this module, so
# the names must stay importable here even though this file doesn't use them all
# directly (see the per-file ignore for F401/F811 in server/ruff.toml).
from tests.api.test_marketplace_api import (
    API,
    _login,
    buyer_token,
    campus,
    categories,
    create,
    outsider,
    seller_token,
)
from tests.conftest import auth_header, make_image_bytes


@pytest.fixture
def listing(client, seller_token, categories):
    return create(client, seller_token, categories).json()


def test_saved_item_notifications_are_hidden_from_list_and_unread_badge(
    client, db, campus, seller_token
):
    seller, buyer = campus
    db.add(
        Notification(
            recipient_id=seller.id,
            actor_id=buyer.id,
            type="listing_favorited",
            message="Buyer One saved a listing",
        )
    )
    db.commit()

    page = client.get(f"{API}/notifications", headers=auth_header(seller_token)).json()
    badge = client.get(
        f"{API}/notifications/unread-count", headers=auth_header(seller_token)
    ).json()
    dashboard = client.get(f"{API}/dashboard", headers=auth_header(seller_token)).json()
    assert page["items"] == [] and page["total"] == 0 and page["unread"] == 0
    assert badge == {"unread": 0} and dashboard["unread_notifications"] == 0


def open_chat(client, token, listing_id):
    return client.post(
        f"{API}/conversations", json={"listing_id": listing_id}, headers=auth_header(token)
    )


def test_chat_endpoints_require_login(client):
    cid = uuid.uuid4()
    assert client.get(f"{API}/conversations").status_code == 401
    assert client.post(f"{API}/conversations", json={"listing_id": str(cid)}).status_code == 401
    assert client.get(f"{API}/conversations/{cid}/messages").status_code == 401
    assert (
        client.post(f"{API}/conversations/{cid}/messages", json={"text": "hi"}).status_code == 401
    )


def test_start_conversation_is_idempotent_and_rejects_own_listing(
    client, seller_token, buyer_token, listing
):
    first = open_chat(client, buyer_token, listing["id"])
    second = open_chat(client, buyer_token, listing["id"])
    assert first.status_code == 200 and first.json()["id"] == second.json()["id"]
    assert first.json()["other_user"]["full_name"] == "Seller One"
    assert first.json()["listing"]["title"] == "Engineering Mathematics"
    own = open_chat(client, seller_token, listing["id"])
    assert own.status_code == 422 and own.json()["detail"]["code"] == "own_listing"
    detail = client.get(f"{API}/listings/{listing['id']}", headers=auth_header(buyer_token)).json()
    assert detail["conversation_id"] == first.json()["id"]


def test_direct_conversations_are_scoped_to_the_buyers_campus(
    client, buyer_token, campus, outsider
):
    same_campus_student, _ = campus
    same_campus = client.post(
        f"{API}/conversations",
        json={"user_id": str(same_campus_student.id)},
        headers=auth_header(buyer_token),
    )
    assert same_campus.status_code == 200, same_campus.text
    assert same_campus.json()["other_user"]["id"] == str(same_campus_student.id)

    cross_campus = client.post(
        f"{API}/conversations",
        json={"user_id": str(outsider.id)},
        headers=auth_header(buyer_token),
    )
    assert cross_campus.status_code == 404
    assert cross_campus.json()["detail"] == "Student not found"


def test_cannot_open_chat_for_hidden_or_sold_listings(
    client, db, seller_token, buyer_token, listing, outsider
):
    outsider_token = _login(client, "+919100000013")
    assert open_chat(client, outsider_token, listing["id"]).status_code == 404
    client.patch(
        f"{API}/listings/{listing['id']}",
        json={"status": "SOLD"},
        headers=auth_header(seller_token),
    )
    sold = open_chat(client, buyer_token, listing["id"])
    assert sold.status_code == 409 and sold.json()["detail"]["code"] == "listing_unavailable"


def test_message_round_trip_unread_counts_and_read_receipts(
    client, seller_token, buyer_token, listing
):
    cid = open_chat(client, buyer_token, listing["id"]).json()["id"]
    sent = client.post(
        f"{API}/conversations/{cid}/messages",
        json={"text": "  Is this still available?  "},
        headers=auth_header(buyer_token),
    )
    assert (
        sent.status_code == 201
        and sent.json()["text"] == "Is this still available?"
        and sent.json()["is_mine"]
    )
    convs = client.get(f"{API}/conversations", headers=auth_header(seller_token)).json()
    assert len(convs) == 1 and convs[0]["unread_count"] == 1
    assert convs[0]["last_message"]["text"] == "Is this still available?"
    assert client.get(
        f"{API}/conversations/unread-count", headers=auth_header(seller_token)
    ).json() == {"unread": 1}
    assert (
        client.get(f"{API}/dashboard", headers=auth_header(seller_token)).json()["unread_messages"]
        == 1
    )
    assert (
        client.get(f"{API}/conversations", headers=auth_header(buyer_token)).json()[0][
            "unread_count"
        ]
        == 0
    )
    msgs = client.get(
        f"{API}/conversations/{cid}/messages", headers=auth_header(seller_token)
    ).json()
    assert [m["text"] for m in msgs] == ["Is this still available?"] and msgs[0]["is_mine"] is False
    assert client.post(
        f"{API}/conversations/{cid}/read", headers=auth_header(seller_token)
    ).json() == {"unread": 0}
    reply = client.post(
        f"{API}/conversations/{cid}/messages",
        json={"text": "Yes!"},
        headers=auth_header(seller_token),
    )
    after = client.get(
        f"{API}/conversations/{cid}/messages",
        params={"after": sent.json()["created_at"]},
        headers=auth_header(buyer_token),
    ).json()
    # `after` returns what changed: the reply, plus the first message whose "seen" state flipped.
    assert reply.json()["id"] in [m["id"] for m in after]
    assert next(m for m in after if m["id"] == sent.json()["id"])["is_seen"] is True
    newest = max(m["updated_at"] for m in after)
    assert (
        client.get(
            f"{API}/conversations/{cid}/messages",
            params={"after": newest},
            headers=auth_header(buyer_token),
        ).json()
        == []
    )


def test_message_validation(client, buyer_token, listing):
    cid = open_chat(client, buyer_token, listing["id"]).json()["id"]
    h = auth_header(buyer_token)
    assert (
        client.post(f"{API}/conversations/{cid}/messages", json={"text": ""}, headers=h).status_code
        == 422
    )
    assert (
        client.post(
            f"{API}/conversations/{cid}/messages", json={"text": "   "}, headers=h
        ).status_code
        == 422
    )
    assert (
        client.post(
            f"{API}/conversations/{cid}/messages", json={"text": "x" * 2001}, headers=h
        ).status_code
        == 422
    )


def test_chat_image_attachment_is_private_and_removable(
    client, buyer_token, seller_token, chat, outsider
):
    photo = client.post(
        f"{API}/conversations/{chat}/messages/attachments",
        params={"kind": "image"},
        files={"file": ("chat-photo.png", make_image_bytes(), "image/png")},
        headers=auth_header(buyer_token),
    )
    assert photo.status_code == 201, photo.text
    body = photo.json()
    assert body["message_type"] == "IMAGE" and body["text"] is None and body["media_url"]
    assert convs(client, seller_token)[0]["last_message"]["text"] == "📷 Photo"
    media_path = f"{API}{body['media_url']}"
    assert client.get(media_path, headers=auth_header(seller_token)).status_code == 200
    outsider_token = _login(client, "+919100000013")
    assert client.get(media_path, headers=auth_header(outsider_token)).status_code == 404
    assert client.get(media_path).status_code == 401
    assert (
        client.delete(
            f"{API}/conversations/{chat}/messages/{body['id']}",
            params={"scope": "everyone"},
            headers=auth_header(buyer_token),
        ).status_code
        == 200
    )
    assert client.get(media_path, headers=auth_header(seller_token)).status_code == 404


def test_voice_note_attachment_round_trip(client, buyer_token, seller_token, chat):
    audio = io.BytesIO()
    with wave.open(audio, "wb") as wav:
        wav.setnchannels(1)
        wav.setsampwidth(2)
        wav.setframerate(8000)
        wav.writeframes(b"\x00\x00" * 80)
    sent = client.post(
        f"{API}/conversations/{chat}/messages/attachments",
        params={"kind": "audio"},
        files={"file": ("voice-note.wav", audio.getvalue(), "audio/wav")},
        headers=auth_header(buyer_token),
    )
    assert sent.status_code == 201, sent.text
    body = sent.json()
    assert body["message_type"] == "AUDIO" and body["text"] is None and body["media_url"]
    assert convs(client, seller_token)[0]["last_message"]["text"] == "🎤 Voice note"
    response = client.get(f"{API}{body['media_url']}", headers=auth_header(seller_token))
    assert response.status_code == 200 and response.headers["content-type"].startswith("audio/wav")


def test_chat_attachment_validation_and_participant_only_upload(
    client, buyer_token, chat, outsider
):
    invalid_audio = client.post(
        f"{API}/conversations/{chat}/messages/attachments",
        params={"kind": "audio"},
        files={"file": ("voice-note.wav", b"not audio", "audio/wav")},
        headers=auth_header(buyer_token),
    )
    assert invalid_audio.status_code == 422
    assert (
        client.post(
            f"{API}/conversations/{chat}/messages/attachments",
            params={"kind": "image"},
            files={"file": ("chat-photo.png", make_image_bytes(), "image/png")},
        ).status_code
        == 401
    )
    outsider_token = _login(client, "+919100000013")
    assert (
        client.post(
            f"{API}/conversations/{chat}/messages/attachments",
            params={"kind": "image"},
            files={"file": ("chat-photo.png", make_image_bytes(), "image/png")},
            headers=auth_header(outsider_token),
        ).status_code
        == 404
    )


def test_non_participants_cannot_read_write_or_mark_read(
    client, db, buyer_token, listing, make_user, college
):
    make_user("+919100000014", "snoop_one", college_id=college.id)
    snoop = _login(client, "+919100000014")
    cid = open_chat(client, buyer_token, listing["id"]).json()["id"]
    client.post(
        f"{API}/conversations/{cid}/messages",
        json={"text": "private"},
        headers=auth_header(buyer_token),
    )
    for method, path, kwargs in [
        ("get", f"/conversations/{cid}", {}),
        ("get", f"/conversations/{cid}/messages", {}),
        ("post", f"/conversations/{cid}/messages", {"json": {"text": "hi"}}),
        ("post", f"/conversations/{cid}/read", {}),
    ]:
        assert (
            getattr(client, method)(
                f"{API}{path}", headers=auth_header(snoop), **kwargs
            ).status_code
            == 404
        ), path
    assert client.get(f"{API}/conversations", headers=auth_header(snoop)).json() == []


def test_new_message_notification_is_collapsed_per_conversation(
    client, seller_token, buyer_token, listing
):
    cid = open_chat(client, buyer_token, listing["id"]).json()["id"]
    for text in ("one", "two", "three"):
        client.post(
            f"{API}/conversations/{cid}/messages",
            json={"text": text},
            headers=auth_header(buyer_token),
        )
    page = client.get(f"{API}/notifications", headers=auth_header(seller_token)).json()
    assert page["total"] == 1 and page["unread"] == 1
    note = page["items"][0]
    assert note["type"] == "new_message" and note["message"].endswith("three")
    assert note["conversation_id"] == cid and note["actor"]["full_name"] == "Buyer One"
    assert client.get(f"{API}/notifications", headers=auth_header(buyer_token)).json()["total"] == 0


def test_mark_notifications_read_and_ownership(client, seller_token, buyer_token, listing):
    cid = open_chat(client, buyer_token, listing["id"]).json()["id"]
    client.post(
        f"{API}/conversations/{cid}/messages", json={"text": "hi"}, headers=auth_header(buyer_token)
    )
    note = client.get(f"{API}/notifications", headers=auth_header(seller_token)).json()["items"][0]
    assert (
        client.post(
            f"{API}/notifications/{note['id']}/read", headers=auth_header(buyer_token)
        ).status_code
        == 404
    )
    assert client.get(
        f"{API}/notifications/unread-count", headers=auth_header(seller_token)
    ).json() == {"unread": 1}
    assert (
        client.get(f"{API}/dashboard", headers=auth_header(seller_token)).json()[
            "unread_notifications"
        ]
        == 1
    )
    assert client.post(
        f"{API}/notifications/{note['id']}/read", headers=auth_header(seller_token)
    ).json() == {"unread": 0}
    assert (
        client.get(
            f"{API}/notifications", params={"unread_only": True}, headers=auth_header(seller_token)
        ).json()["items"]
        == []
    )
    client.post(
        f"{API}/conversations/{cid}/messages",
        json={"text": "again"},
        headers=auth_header(buyer_token),
    )
    assert client.post(
        f"{API}/notifications/read-all", headers=auth_header(seller_token)
    ).json() == {"unread": 0}


def test_delete_one_and_all_notifications(client, db, seller_token, buyer_token, campus, chat):
    seller, _ = campus
    say(client, buyer_token, chat, "new message")
    # Use a visible type: "listing_favorited" notices are intentionally hidden
    # from the notification list (they only drive the wishlist UI), so they
    # cannot be used to exercise deletion of visible notifications.
    db.add(
        Notification(
            recipient_id=seller.id, type="report_update", message="Your report was reviewed"
        )
    )
    db.commit()
    page = client.get(f"{API}/notifications", headers=auth_header(seller_token)).json()
    assert page["total"] == 2 and page["unread"] == 2
    target = page["items"][0]
    assert (
        client.delete(
            f"{API}/notifications/{target['id']}", headers=auth_header(buyer_token)
        ).status_code
        == 404
    )
    assert (
        client.delete(
            f"{API}/notifications/{target['id']}", headers=auth_header(seller_token)
        ).status_code
        == 204
    )
    current = client.get(f"{API}/notifications", headers=auth_header(seller_token)).json()
    assert current["total"] == 1 and current["unread"] == 1
    assert (
        client.delete(f"{API}/notifications", headers=auth_header(seller_token)).status_code == 204
    )
    cleared = client.get(f"{API}/notifications", headers=auth_header(seller_token)).json()
    assert cleared["total"] == 0 and cleared["unread"] == 0 and cleared["items"] == []
    assert client.get(f"{API}/notifications", headers=auth_header(buyer_token)).json()["total"] == 0


def test_notification_preferences_are_respected(client, seller_token, buyer_token, listing):
    client.patch(
        f"{API}/users/me/preferences",
        json={"message_notifications": False, "social_notifications": False},
        headers=auth_header(seller_token),
    )
    cid = open_chat(client, buyer_token, listing["id"]).json()["id"]
    client.post(
        f"{API}/conversations/{cid}/messages",
        json={"text": "hello"},
        headers=auth_header(buyer_token),
    )
    client.post(f"{API}/favorites/{listing['id']}", headers=auth_header(buyer_token))
    assert (
        client.get(f"{API}/notifications", headers=auth_header(seller_token)).json()["total"] == 0
    )
    assert (
        client.get(f"{API}/conversations", headers=auth_header(seller_token)).json()[0][
            "unread_count"
        ]
        == 1
    )


def report(client, token, **body):
    return client.post(f"{API}/reports", json=body, headers=auth_header(token))


def test_report_a_listing_and_prevent_duplicates(
    client, seller_token, buyer_token, listing, campus
):
    seller, _ = campus
    resp = report(
        client,
        buyer_token,
        listing_id=listing["id"],
        reason="SCAM",
        description="  Asked me to pay first ",
    )
    assert resp.status_code == 201
    body = resp.json()
    assert (
        body["status"] == "PENDING"
        and body["reason"] == "SCAM"
        and body["description"] == "Asked me to pay first"
    )
    assert body["listing_title"] == "Engineering Mathematics" and body["reported_user_id"] == str(
        seller.id
    )
    again = report(client, buyer_token, listing_id=listing["id"], reason="SPAM")
    assert again.status_code == 409 and again.json()["detail"]["code"] == "already_reported"
    assert [
        r["id"] for r in client.get(f"{API}/reports/mine", headers=auth_header(buyer_token)).json()
    ] == [body["id"]]
    assert client.get(f"{API}/reports/mine", headers=auth_header(seller_token)).json() == []


def test_settings_safety_report_creates_moderation_queue_item(client, buyer_token):
    headers = auth_header(buyer_token)
    created = client.post(
        f"{API}/safety/reports",
        json={"category": "HARASSMENT", "description": "A student sent threatening messages."},
        headers=headers,
    )
    assert created.status_code == 201, created.text
    report = created.json()
    assert report["reason"] == "HARASSMENT"
    assert report["status"] == "PENDING"
    assert report["safety_category"] == "HARASSMENT"
    mine = client.get(f"{API}/reports/mine", headers=headers).json()
    assert len(mine) == 1 and mine[0]["id"] == report["id"]


def test_safety_report_accepts_category_without_optional_description(client, buyer_token):
    response = client.post(
        f"{API}/safety/reports",
        json={"category": "BUG"},
        headers=auth_header(buyer_token),
    )
    assert response.status_code == 201, response.text
    assert response.json()["description"] is None
    assert response.json()["safety_category"] == "BUG"


def test_safety_incident_accepts_private_screenshot_and_exposes_only_admin_download(
    client, buyer_token, make_user, college
):
    created = client.post(
        f"{API}/safety/incidents",
        data={
            "category": "NO_SHOW_UNSAFE_MEETUP",
            "description": "The seller threatened me at the meetup spot.",
            "target_reference": "@seller_student",
        },
        files={"evidence": ("chat.png", make_image_bytes(), "image/png")},
        headers=auth_header(buyer_token),
    )
    assert created.status_code == 201, created.text
    body = created.json()
    assert body["safety_category"] == "NO_SHOW_UNSAFE_MEETUP"
    assert body["target_reference"] == "@seller_student"
    assert body["has_evidence"] is True
    assert body["status"] == "PENDING"

    # Report evidence is private; even the reporter cannot use the moderator route.
    private_path = f"{API}/admin/reports/{body['id']}/evidence"
    assert client.get(private_path, headers=auth_header(buyer_token)).status_code == 403
    make_user(
        "+919100000019",
        "admin_safety",
        college_id=college.id,
        is_admin=True,
        full_name="Admin Safety",
    )
    admin_token = _login(client, "+919100000019")
    evidence = client.get(private_path, headers=auth_header(admin_token))
    assert evidence.status_code == 200
    assert evidence.headers["content-type"] == "image/jpeg"
    assert evidence.headers["cache-control"] == "no-store"
    assert evidence.content.startswith(b"\xff\xd8")


def test_safety_incident_rejects_invalid_screenshot(client, buyer_token):
    response = client.post(
        f"{API}/safety/incidents",
        data={"category": "SCAM_FAKE_LISTING", "description": "This is a fake listing."},
        files={"evidence": ("fake.png", b"not an image", "image/png")},
        headers=auth_header(buyer_token),
    )
    assert response.status_code == 422


def test_settings_bug_report_category_remains_compatible(client, buyer_token):
    response = client.post(
        f"{API}/safety/reports",
        json={"category": "OTHER", "description": "The report form has a bug."},
        headers=auth_header(buyer_token),
    )
    assert response.status_code == 201, response.text
    assert response.json()["reason"] == "OTHER"
    assert response.json()["safety_category"] == "OTHER"


def test_settings_safety_report_validates_category_and_requires_auth(client, buyer_token):
    assert (
        client.post(
            f"{API}/safety/reports",
            json={"category": "INVALID", "description": "Detailed issue"},
            headers=auth_header(buyer_token),
        ).status_code
        == 422
    )
    assert (
        client.post(
            f"{API}/safety/reports",
            json={"category": "SCAM", "description": "short"},
            headers=auth_header(buyer_token),
        ).status_code
        == 422
    )
    assert (
        client.post(
            f"{API}/safety/reports",
            json={"category": "SCAM", "description": "A scam happened."},
        ).status_code
        == 401
    )


def test_report_validation(client, seller_token, buyer_token, listing, campus, outsider):
    seller, buyer = campus
    assert report(client, buyer_token, reason="SCAM").status_code == 422
    assert report(client, buyer_token, listing_id=listing["id"], reason="NOPE").status_code == 422
    assert (
        report(
            client, buyer_token, listing_id=listing["id"], reason="OTHER", description="x" * 1001
        ).status_code
        == 422
    )
    assert report(client, seller_token, listing_id=listing["id"], reason="SPAM").status_code == 422
    assert (
        report(client, buyer_token, reported_user_id=str(buyer.id), reason="HARASSMENT").status_code
        == 422
    )
    assert (
        report(
            client,
            buyer_token,
            reported_user_id=str(seller.id),
            reason="HARASSMENT",
            description="x" * 501,
        ).status_code
        == 422
    )
    assert (
        report(client, buyer_token, listing_id=str(uuid.uuid4()), reason="SPAM").status_code == 404
    )
    assert (
        report(
            client, buyer_token, reported_user_id=str(seller.id), reason="HARASSMENT"
        ).status_code
        == 201
    )
    outsider_token = _login(client, "+919100000013")
    assert (
        report(client, outsider_token, listing_id=listing["id"], reason="SPAM").status_code == 404
    )


def test_duplicate_student_reports_are_rejected_while_the_first_is_open(
    client, buyer_token, campus
):
    seller, _ = campus
    first = report(
        client,
        buyer_token,
        reported_user_id=str(seller.id),
        reason="HARASSMENT",
        description="Threatening messages from the seller.",
    )
    assert first.status_code == 201, first.text
    assert first.json()["reported_user_id"] == str(seller.id)
    mine = client.get(f"{API}/reports/mine", headers=auth_header(buyer_token)).json()
    assert len(mine) == 1 and mine[0]["id"] == first.json()["id"]
    repeated = report(
        client,
        buyer_token,
        reported_user_id=str(seller.id),
        reason="SCAM",
        description="A second report while the first is being reviewed.",
    )
    assert repeated.status_code == 409
    assert repeated.json()["detail"]["code"] == "already_reported"


def test_admin_moderation_requires_admin_and_can_remove_the_listing(
    client, db, seller_token, buyer_token, listing, make_user, college
):
    filed = report(client, buyer_token, listing_id=listing["id"], reason="PROHIBITED_ITEM").json()
    for token in (buyer_token, seller_token):
        assert client.get(f"{API}/admin/reports", headers=auth_header(token)).status_code == 403
        assert (
            client.patch(
                f"{API}/admin/reports/{filed['id']}",
                json={"status": "RESOLVED"},
                headers=auth_header(token),
            ).status_code
            == 403
        )
    make_user(
        "+919100000019", "admin_one", college_id=college.id, is_admin=True, full_name="Admin One"
    )
    admin = _login(client, "+919100000019")
    queue = client.get(
        f"{API}/admin/reports", params={"status": "PENDING"}, headers=auth_header(admin)
    ).json()
    assert queue["total"] == 1 and queue["items"][0]["reporter_name"] == "Buyer One"
    done = client.patch(
        f"{API}/admin/reports/{filed['id']}",
        json={"status": "RESOLVED", "remove_listing": True},
        headers=auth_header(admin),
    )
    assert (
        done.status_code == 200
        and done.json()["status"] == "RESOLVED"
        and done.json()["listing_status"] == "REMOVED"
    )
    assert (
        client.get(f"{API}/listings/{listing['id']}", headers=auth_header(buyer_token)).status_code
        == 404
    )
    notes = client.get(f"{API}/notifications", headers=auth_header(buyer_token)).json()["items"]
    assert any(n["type"] == "report_update" for n in notes)
    assert db.get(Listing, uuid.UUID(listing["id"])).status == ListingStatus.REMOVED


# --------------------------------------------------------- messaging management
def say(client, token, cid, text):
    resp = client.post(
        f"{API}/conversations/{cid}/messages", json={"text": text}, headers=auth_header(token)
    )
    assert resp.status_code == 201, resp.text
    return resp.json()


def msgs(client, token, cid, **params):
    resp = client.get(
        f"{API}/conversations/{cid}/messages", params=params, headers=auth_header(token)
    )
    assert resp.status_code == 200, resp.text
    return resp.json()


def convs(client, token):
    return client.get(f"{API}/conversations", headers=auth_header(token)).json()


def unread_badge(client, token):
    return client.get(f"{API}/conversations/unread-count", headers=auth_header(token)).json()[
        "unread"
    ]


@pytest.fixture
def chat(client, seller_token, buyer_token, listing):
    return open_chat(client, buyer_token, listing["id"]).json()["id"]


def test_unsend_is_sender_only_and_never_leaks_text(client, seller_token, buyer_token, chat):
    secret = say(client, buyer_token, chat, "my secret number is 12345")
    other = auth_header(seller_token)
    # the recipient cannot unsend someone else's message
    assert (
        client.delete(
            f"{API}/conversations/{chat}/messages/{secret['id']}",
            params={"scope": "everyone"},
            headers=other,
        ).status_code
        == 403
    )
    assert unread_badge(client, seller_token) == 1
    done = client.delete(
        f"{API}/conversations/{chat}/messages/{secret['id']}",
        params={"scope": "everyone"},
        headers=auth_header(buyer_token),
    )
    assert done.status_code == 200
    assert done.json()["is_deleted"] is True and done.json()["text"] is None
    for token in (buyer_token, seller_token):
        listed = msgs(client, token, chat)
        assert len(listed) == 1 and listed[0]["is_deleted"] and listed[0]["text"] is None
        assert "12345" not in str(listed) and "12345" not in str(convs(client, token))
    last = convs(client, seller_token)[0]["last_message"]
    assert last["is_deleted"] is True and last["text"] is None
    # unread counts and notifications no longer include the unsent message
    assert (
        convs(client, seller_token)[0]["unread_count"] == 0
        and unread_badge(client, seller_token) == 0
    )
    assert "12345" not in str(client.get(f"{API}/notifications", headers=other).json())
    # idempotent
    assert (
        client.delete(
            f"{API}/conversations/{chat}/messages/{secret['id']}",
            params={"scope": "everyone"},
            headers=auth_header(buyer_token),
        ).status_code
        == 200
    )


def test_polling_sees_an_unsend(client, seller_token, buyer_token, chat):
    first = say(client, buyer_token, chat, "oops")
    cursor = max(first["created_at"], first["updated_at"])
    assert msgs(client, seller_token, chat, after=cursor) == []
    client.delete(
        f"{API}/conversations/{chat}/messages/{first['id']}",
        params={"scope": "everyone"},
        headers=auth_header(buyer_token),
    )
    changed = msgs(client, seller_token, chat, after=cursor)
    assert (
        [m["id"] for m in changed] == [first["id"]]
        and changed[0]["is_deleted"]
        and changed[0]["text"] is None
    )


def test_unsend_restores_notification_to_previous_message(client, seller_token, buyer_token, chat):
    say(client, buyer_token, chat, "first message")
    second = say(client, buyer_token, chat, "second message")
    client.delete(
        f"{API}/conversations/{chat}/messages/{second['id']}",
        params={"scope": "everyone"},
        headers=auth_header(buyer_token),
    )
    page = client.get(f"{API}/notifications", headers=auth_header(seller_token)).json()
    assert page["total"] == 1 and page["items"][0]["message"].endswith("first message")


def test_delete_for_me_hides_only_for_me(client, seller_token, buyer_token, chat):
    mine = say(client, buyer_token, chat, "keep for seller")
    say(client, buyer_token, chat, "visible to both")
    assert (
        client.delete(
            f"{API}/conversations/{chat}/messages/{mine['id']}",
            params={"scope": "me"},
            headers=auth_header(buyer_token),
        ).status_code
        == 204
    )
    assert [m["text"] for m in msgs(client, buyer_token, chat)] == ["visible to both"]
    assert [m["text"] for m in msgs(client, seller_token, chat)] == [
        "keep for seller",
        "visible to both",
    ]
    # the recipient may delete a message they received for themselves too, and it stops counting as unread
    assert unread_badge(client, seller_token) == 2
    assert (
        client.delete(
            f"{API}/conversations/{chat}/messages/{mine['id']}",
            params={"scope": "me"},
            headers=auth_header(seller_token),
        ).status_code
        == 204
    )
    assert unread_badge(client, seller_token) == 1
    # repeating is harmless; unknown scope / message are rejected
    assert (
        client.delete(
            f"{API}/conversations/{chat}/messages/{mine['id']}",
            params={"scope": "me"},
            headers=auth_header(seller_token),
        ).status_code
        == 404
    )
    assert (
        client.delete(
            f"{API}/conversations/{chat}/messages/{uuid.uuid4()}", headers=auth_header(buyer_token)
        ).status_code
        == 404
    )
    assert (
        client.delete(
            f"{API}/conversations/{chat}/messages/{mine['id']}",
            params={"scope": "nope"},
            headers=auth_header(buyer_token),
        ).status_code
        == 422
    )


def test_delete_chat_for_me_then_resurrect_on_new_message(client, seller_token, buyer_token, chat):
    say(client, buyer_token, chat, "old one")
    say(client, seller_token, chat, "old two")
    assert (
        client.delete(f"{API}/conversations/{chat}", headers=auth_header(buyer_token)).status_code
        == 204
    )
    assert convs(client, buyer_token) == []
    assert (
        client.get(f"{API}/conversations/{chat}", headers=auth_header(buyer_token)).status_code
        == 404
    )
    assert (
        client.get(
            f"{API}/conversations/{chat}/messages", headers=auth_header(buyer_token)
        ).status_code
        == 404
    )
    assert (
        client.delete(f"{API}/conversations/{chat}", headers=auth_header(buyer_token)).status_code
        == 204
    )  # idempotent
    # the seller's copy is untouched
    assert [m["text"] for m in msgs(client, seller_token, chat)] == ["old one", "old two"]
    assert len(convs(client, seller_token)) == 1
    # a new message from the seller brings the chat back — with only the new message
    say(client, seller_token, chat, "are you still there?")
    back = convs(client, buyer_token)
    assert len(back) == 1 and back[0]["id"] == chat and back[0]["unread_count"] == 1
    assert [m["text"] for m in msgs(client, buyer_token, chat)] == ["are you still there?"]


def test_delete_chat_then_start_conversation_reuses_it(
    client, seller_token, buyer_token, listing, chat
):
    say(client, seller_token, chat, "history")
    client.delete(f"{API}/conversations/{chat}", headers=auth_header(buyer_token))
    detail = client.get(f"{API}/listings/{listing['id']}", headers=auth_header(buyer_token)).json()
    assert detail["conversation_id"] is None
    again = open_chat(client, buyer_token, listing["id"])
    assert again.status_code == 200 and again.json()["id"] == chat  # no duplicate
    assert len(convs(client, buyer_token)) == 1
    assert msgs(client, buyer_token, chat) == []  # earlier history stays cleared
    say(client, buyer_token, chat, "fresh start")
    assert [m["text"] for m in msgs(client, buyer_token, chat)] == ["fresh start"]


def test_delete_chat_clears_unread_for_me_only(client, seller_token, buyer_token, chat):
    say(client, buyer_token, chat, "ping")
    assert unread_badge(client, seller_token) == 1
    client.delete(f"{API}/conversations/{chat}", headers=auth_header(seller_token))
    assert unread_badge(client, seller_token) == 0
    assert client.get(
        f"{API}/notifications/unread-count", headers=auth_header(seller_token)
    ).json() == {"unread": 0}
    assert (
        client.get(f"{API}/dashboard", headers=auth_header(seller_token)).json()["unread_messages"]
        == 0
    )


def test_mute_stops_notifications_and_badge_but_not_list_dot(
    client, seller_token, buyer_token, chat
):
    muted = client.post(f"{API}/conversations/{chat}/mute", headers=auth_header(seller_token))
    assert muted.status_code == 200 and muted.json()["is_muted"] is True
    say(client, buyer_token, chat, "hello?")
    assert (
        client.get(f"{API}/notifications", headers=auth_header(seller_token)).json()["total"] == 0
    )
    assert unread_badge(client, seller_token) == 0
    assert (
        convs(client, seller_token)[0]["unread_count"] == 1
        and convs(client, seller_token)[0]["is_muted"]
    )
    assert (
        client.get(f"{API}/dashboard", headers=auth_header(seller_token)).json()["unread_messages"]
        == 0
    )
    # muting is personal
    assert convs(client, buyer_token)[0]["is_muted"] is False
    unmuted = client.delete(f"{API}/conversations/{chat}/mute", headers=auth_header(seller_token))
    assert unmuted.json()["is_muted"] is False and unread_badge(client, seller_token) == 1
    say(client, buyer_token, chat, "again")
    assert (
        client.get(f"{API}/notifications", headers=auth_header(seller_token)).json()["total"] == 1
    )


def test_block_and_unblock_stop_sending(client, campus, seller_token, buyer_token, chat):
    seller, buyer = campus
    blocked = client.post(f"{API}/users/{seller.id}/block", headers=auth_header(buyer_token))
    assert blocked.status_code == 200 and blocked.json() == {
        "user_id": str(seller.id),
        "blocked": True,
    }
    assert (
        client.post(f"{API}/users/{seller.id}/block", headers=auth_header(buyer_token)).status_code
        == 200
    )  # idempotent
    assert [
        b["id"]
        for b in client.get(f"{API}/users/me/blocks", headers=auth_header(buyer_token)).json()
    ] == [str(seller.id)]
    mine = convs(client, buyer_token)[0]
    theirs = convs(client, seller_token)[0]
    assert mine["is_blocked_by_me"] is True and mine["blocked_me"] is False
    assert theirs["blocked_me"] is True and theirs["is_blocked_by_me"] is False
    for token in (buyer_token, seller_token):
        denied = client.post(
            f"{API}/conversations/{chat}/messages", json={"text": "hi"}, headers=auth_header(token)
        )
        assert denied.status_code == 403 and denied.json()["detail"]["code"] == "blocked"
    assert (
        client.delete(f"{API}/users/{seller.id}/block", headers=auth_header(buyer_token)).json()[
            "blocked"
        ]
        is False
    )
    assert (
        client.delete(
            f"{API}/users/{seller.id}/block", headers=auth_header(buyer_token)
        ).status_code
        == 200
    )
    assert client.get(f"{API}/users/me/blocks", headers=auth_header(buyer_token)).json() == []
    assert convs(client, buyer_token)[0]["is_blocked_by_me"] is False
    say(client, buyer_token, chat, "friends again")


def test_block_validation(client, campus, buyer_token):
    seller, buyer = campus
    own = client.post(f"{API}/users/{buyer.id}/block", headers=auth_header(buyer_token))
    assert own.status_code == 422 and own.json()["detail"]["code"] == "self_block"
    assert (
        client.post(
            f"{API}/users/{uuid.uuid4()}/block", headers=auth_header(buyer_token)
        ).status_code
        == 404
    )
    assert client.post(f"{API}/users/{seller.id}/block").status_code == 401


def test_new_management_endpoints_are_participant_only(
    client, buyer_token, chat, make_user, college
):
    make_user("+919100000015", "snoop_two", college_id=college.id)
    snoop = auth_header(_login(client, "+919100000015"))
    msg = say(client, buyer_token, chat, "private")
    for method, path, kwargs in [
        ("delete", f"/conversations/{chat}", {}),
        ("post", f"/conversations/{chat}/mute", {}),
        ("delete", f"/conversations/{chat}/mute", {}),
        ("delete", f"/conversations/{chat}/messages/{msg['id']}", {"params": {"scope": "me"}}),
        (
            "delete",
            f"/conversations/{chat}/messages/{msg['id']}",
            {"params": {"scope": "everyone"}},
        ),
    ]:
        assert (
            getattr(client, method)(f"{API}{path}", headers=snoop, **kwargs).status_code == 404
        ), path
    assert len(msgs(client, buyer_token, chat)) == 1


def test_unread_counts_exclude_cleared_and_unsent(client, seller_token, buyer_token, chat):
    one = say(client, buyer_token, chat, "one")
    say(client, buyer_token, chat, "two")
    client.delete(
        f"{API}/conversations/{chat}/messages/{one['id']}",
        params={"scope": "everyone"},
        headers=auth_header(buyer_token),
    )
    assert (
        convs(client, seller_token)[0]["unread_count"] == 1
        and unread_badge(client, seller_token) == 1
    )
    client.post(f"{API}/conversations/{chat}/read", headers=auth_header(seller_token))
    mine = msgs(client, buyer_token, chat)
    assert mine[-1]["is_seen"] is True


def test_conversation_info_reports_participants_stats_and_media(
    client, seller_token, buyer_token, listing, outsider
):
    cid = open_chat(client, buyer_token, listing["id"]).json()["id"]
    client.post(
        f"{API}/conversations/{cid}/messages",
        json={"text": "Is this still available?"},
        headers=auth_header(buyer_token),
    )
    client.post(
        f"{API}/conversations/{cid}/messages",
        json={"text": "Yes, come by the library."},
        headers=auth_header(seller_token),
    )
    photo = client.post(
        f"{API}/conversations/{cid}/messages/attachments",
        params={"kind": "image"},
        files={"file": ("photo.png", make_image_bytes(), "image/png")},
        headers=auth_header(seller_token),
    )
    assert photo.status_code == 201, photo.text

    info = client.get(f"{API}/conversations/{cid}/info", headers=auth_header(buyer_token))
    assert info.status_code == 200
    body = info.json()

    # the other participant, seen from the buyer's side
    assert body["other_user"]["id"] == listing["seller"]["id"]

    # stats are counted from this caller's perspective
    assert body["message_count"] == 3
    assert body["my_messages"] == 1
    assert body["their_messages"] == 2
    assert body["first_message_at"] and body["last_message_at"]

    # the attachment is listed and points at the private media route
    assert body["shared_media_total"] == 1
    assert body["shared_media"][0]["message_type"] == "IMAGE"
    assert body["shared_media"][0]["media_url"].endswith("/media")
    assert body["is_muted"] is False and body["is_blocked_by_me"] is False

    # the seller sees the mirror image of the same stats
    seller_view = client.get(
        f"{API}/conversations/{cid}/info", headers=auth_header(seller_token)
    ).json()
    assert seller_view["my_messages"] == 2 and seller_view["their_messages"] == 1


def test_conversation_info_is_participant_only(client, buyer_token, listing, outsider):
    cid = open_chat(client, buyer_token, listing["id"]).json()["id"]
    other_token = _login(client, outsider.phone)
    assert (
        client.get(f"{API}/conversations/{cid}/info", headers=auth_header(other_token)).status_code
        == 404
    )
    assert client.get(f"{API}/conversations/{cid}/info").status_code == 401


def test_conversation_info_excludes_messages_deleted_for_me(
    client, seller_token, buyer_token, listing
):
    cid = open_chat(client, buyer_token, listing["id"]).json()["id"]
    for text in ("one", "two"):
        client.post(
            f"{API}/conversations/{cid}/messages",
            json={"text": text},
            headers=auth_header(buyer_token),
        )
    first = client.get(
        f"{API}/conversations/{cid}/messages", headers=auth_header(buyer_token)
    ).json()[0]
    assert (
        client.delete(
            f"{API}/conversations/{cid}/messages/{first['id']}",
            params={"scope": "me"},
            headers=auth_header(buyer_token),
        ).status_code
        == 204
    )
    body = client.get(f"{API}/conversations/{cid}/info", headers=auth_header(buyer_token)).json()
    # the deleted message is gone from my view but still counted for the seller
    assert body["message_count"] == 1
    seller_view = client.get(
        f"{API}/conversations/{cid}/info", headers=auth_header(seller_token)
    ).json()
    assert seller_view["message_count"] == 2
