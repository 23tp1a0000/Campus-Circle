import pytest

from src.utils.validation import (
    mask_phone,
    normalize_full_name,
    normalize_hall_ticket,
    normalize_indian_phone,
    password_problems,
)


@pytest.mark.parametrize(
    "raw,expected",
    [
        ("9876543210", "+919876543210"),
        ("+91 98765-43210", "+919876543210"),
        ("919876543210", "+919876543210"),
        ("0091 9876543210", "+919876543210"),
        ("09876543210", "+919876543210"),
    ],
)
def test_phone_normalisation(raw, expected):
    assert normalize_indian_phone(raw) == expected


@pytest.mark.parametrize(
    "raw",
    [
        "",
        "1234567890",
        "98765",
        "98765432100",
        "+1 9876543210",
        "９８７６５４３２１０",
        "abcdefghij",
    ],
)
def test_phone_rejections(raw):
    with pytest.raises(ValueError):
        normalize_indian_phone(raw)


def test_password_problems_reports_each_missing_rule():
    assert password_problems("Str0ng!Passw0rd") == []
    assert set(password_problems("abc")) == {"length", "uppercase", "number", "special"}


def test_name_and_hall_ticket_normalisation():
    assert normalize_full_name("  asha   k.  ") == "asha k."
    assert normalize_hall_ticket(" 21a91a0501 ") == "21A91A0501"
    with pytest.raises(ValueError):
        normalize_full_name("12345")


def test_mask_phone_hides_the_middle_digits():
    assert mask_phone("+919876543210") == "+91******3210"
