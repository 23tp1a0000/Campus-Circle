"""Validate chat image and voice-note uploads before they enter private storage."""
from dataclasses import dataclass
import os

from fastapi import UploadFile

from src.core.exceptions import ValidationAppError
from src.services.listing_image_validation import validate_listing_image

MAX_AUDIO_BYTES = 12 * 1024 * 1024
_AUDIO_TYPES = {
    "audio/webm": ("webm", lambda raw: raw.startswith(b"\x1a\x45\xdf\xa3")),
    "audio/ogg": ("ogg", lambda raw: raw.startswith(b"OggS")),
    "audio/mp4": ("m4a", lambda raw: len(raw) >= 12 and raw[4:8] == b"ftyp"),
    "audio/wav": ("wav", lambda raw: raw.startswith(b"RIFF") and raw[8:12] == b"WAVE"),
    "audio/x-wav": ("wav", lambda raw: raw.startswith(b"RIFF") and raw[8:12] == b"WAVE"),
    "audio/mpeg": ("mp3", lambda raw: raw.startswith(b"ID3") or (len(raw) > 1 and raw[0] == 0xFF and raw[1] & 0xE0 == 0xE0)),
}


@dataclass(frozen=True)
class ValidatedAttachment:
    content: bytes
    content_type: str
    extension: str


def validate_chat_image(upload: UploadFile) -> ValidatedAttachment:
    image = validate_listing_image(upload)
    return ValidatedAttachment(content=image.content, content_type=image.content_type, extension="jpg")


def validate_voice_note(upload: UploadFile) -> ValidatedAttachment:
    content_type = (upload.content_type or "").split(";", 1)[0].strip().lower()
    audio_format = _AUDIO_TYPES.get(content_type)
    extension = os.path.splitext(upload.filename or "")[1].lower().lstrip(".")
    expected_extension, signature_matches = audio_format or (None, None)
    accepted_extensions = {expected_extension, "mp4" if expected_extension == "m4a" else expected_extension}
    if audio_format is None or extension not in accepted_extensions:
        raise ValidationAppError("Please record or upload a supported voice note.", code="invalid_audio_type")

    chunks = []
    total = 0
    while True:
        chunk = upload.file.read(64 * 1024)
        if not chunk:
            break
        total += len(chunk)
        if total > MAX_AUDIO_BYTES:
            raise ValidationAppError("Voice notes must be 12 MB or smaller.", code="audio_too_large")
        chunks.append(chunk)
    raw = b"".join(chunks)
    if not raw or not signature_matches(raw):
        raise ValidationAppError("We couldn't read this voice note. Please record it again.", code="invalid_audio")
    return ValidatedAttachment(content=raw, content_type=content_type, extension=expected_extension)
