"""Validate chat image and voice-note uploads before they enter private storage."""

import os
from dataclasses import dataclass
from typing import Callable

from fastapi import UploadFile

from src.core.exceptions import ValidationAppError
from src.services.listing_image_validation import validate_listing_image

MAX_AUDIO_BYTES = 12 * 1024 * 1024
# content-type -> (canonical extension, magic-byte check)
_AUDIO_TYPES: dict[str, tuple[str, Callable[[bytes], bool]]] = {
    "audio/webm": ("webm", lambda raw: raw.startswith(b"\x1a\x45\xdf\xa3")),
    "audio/ogg": ("ogg", lambda raw: raw.startswith(b"OggS")),
    "audio/mp4": ("m4a", lambda raw: len(raw) >= 12 and raw[4:8] == b"ftyp"),
    "audio/wav": ("wav", lambda raw: raw.startswith(b"RIFF") and raw[8:12] == b"WAVE"),
    "audio/x-wav": ("wav", lambda raw: raw.startswith(b"RIFF") and raw[8:12] == b"WAVE"),
    "audio/mpeg": (
        "mp3",
        lambda raw: raw.startswith(b"ID3")
        or (len(raw) > 1 and raw[0] == 0xFF and raw[1] & 0xE0 == 0xE0),
    ),
}
# Extensions accepted for a given canonical extension. Devices report the same
# container under different file extensions (e.g. Safari's .mp4 for an m4a blob),
# so both spellings are allowed.
_ACCEPTED_EXTENSIONS = {"m4a": {"m4a", "mp4"}}


@dataclass(frozen=True)
class ValidatedAttachment:
    content: bytes
    content_type: str
    extension: str


def validate_chat_image(upload: UploadFile) -> ValidatedAttachment:
    image = validate_listing_image(upload)
    return ValidatedAttachment(
        content=image.content, content_type=image.content_type, extension="jpg"
    )


def validate_voice_note(upload: UploadFile) -> ValidatedAttachment:
    content_type = (upload.content_type or "").split(";", 1)[0].strip().lower()
    extension = os.path.splitext(upload.filename or "")[1].lower().lstrip(".")
    audio_format = _AUDIO_TYPES.get(content_type)
    if audio_format is None:
        raise ValidationAppError(
            "Please record or upload a supported voice note.", code="invalid_audio_type"
        )

    expected_extension, signature_matches = audio_format
    if extension not in _ACCEPTED_EXTENSIONS.get(expected_extension, {expected_extension}):
        raise ValidationAppError(
            "Please record or upload a supported voice note.", code="invalid_audio_type"
        )

    chunks: list[bytes] = []
    total = 0
    while True:
        chunk = upload.file.read(64 * 1024)
        if not chunk:
            break
        total += len(chunk)
        if total > MAX_AUDIO_BYTES:
            raise ValidationAppError(
                "Voice notes must be 12 MB or smaller.", code="audio_too_large"
            )
        chunks.append(chunk)
    raw = b"".join(chunks)
    if not raw or not signature_matches(raw):
        raise ValidationAppError(
            "We couldn't read this voice note. Please record it again.", code="invalid_audio"
        )
    return ValidatedAttachment(content=raw, content_type=content_type, extension=expected_extension)
