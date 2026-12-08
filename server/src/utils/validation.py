"""Input normalisation/validation shared by request schemas.

The frontend mirrors these rules for instant feedback, but this module is the
authority — nothing the browser claims is trusted.
"""

import re

PHONE_ERROR = "Please enter a valid mobile number."
PASSWORD_ERROR = "Password does not meet the required security rules."
PASSWORD_MISMATCH_ERROR = "Passwords do not match."
NAME_ERROR = "Please enter your full name."
HALL_TICKET_ERROR = "Please enter a valid hall ticket number."

_INDIAN_MOBILE = re.compile(r"^[6-9]\d{9}$")
_HALL_TICKET = re.compile(r"^[A-Z0-9][A-Z0-9/\-]{3,19}$")

PASSWORD_MIN_LENGTH = 8
PASSWORD_MAX_LENGTH = 128


def normalize_indian_phone(raw: str) -> str:
    """Return the canonical `+91XXXXXXXXXX` form or raise ValueError."""
    if not isinstance(raw, str):
        raise ValueError(PHONE_ERROR)
    digits = re.sub(r"[\s\-()]", "", raw)
    if digits.startswith("+91"):
        digits = digits[3:]
    elif digits.startswith("0091"):
        digits = digits[4:]
    elif digits.startswith("91") and len(digits) == 12:
        digits = digits[2:]
    elif digits.startswith("0") and len(digits) == 11:
        digits = digits[1:]
    if not (digits.isascii() and digits.isdigit() and _INDIAN_MOBILE.match(digits)):
        raise ValueError(PHONE_ERROR)
    return f"+91{digits}"


def mask_phone(phone: str) -> str:
    """`+919876543210` -> `+91******3210` (for audit logs)."""
    return f"{phone[:3]}{'*' * max(0, len(phone) - 7)}{phone[-4:]}" if len(phone) > 7 else "***"


def password_problems(password: str) -> list[str]:
    problems = []
    if len(password) < PASSWORD_MIN_LENGTH or len(password) > PASSWORD_MAX_LENGTH:
        problems.append("length")
    if not re.search(r"[A-Z]", password):
        problems.append("uppercase")
    if not re.search(r"[a-z]", password):
        problems.append("lowercase")
    if not re.search(r"\d", password):
        problems.append("number")
    if not re.search(r"[^A-Za-z0-9]", password):
        problems.append("special")
    return problems


def validate_password_strength(password: str) -> str:
    if password_problems(password):
        raise ValueError(PASSWORD_ERROR)
    return password


def normalize_full_name(raw: str) -> str:
    name = re.sub(r"\s+", " ", (raw or "").strip())
    letters = sum(1 for c in name if c.isalpha())
    allowed = all(c.isalpha() or c in " .'-" for c in name)
    if not (2 <= len(name) <= 100) or letters < 2 or not allowed:
        raise ValueError(NAME_ERROR)
    return name


def normalize_hall_ticket(raw: str) -> str:
    value = (raw or "").strip().upper()
    if not _HALL_TICKET.match(value):
        raise ValueError(HALL_TICKET_ERROR)
    return value
