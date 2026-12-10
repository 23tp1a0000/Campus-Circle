"""Validate and sanitize optional screenshot evidence on safety reports."""

import io
from dataclasses import dataclass

from fastapi import UploadFile
from PIL import Image, ImageOps, UnidentifiedImageError

from src.core.exceptions import ValidationAppError

MAX_EVIDENCE_BYTES = 5 * 1024 * 1024
MAX_EVIDENCE_PIXELS = 40_000_000


@dataclass
class ValidatedEvidence:
    content: bytes
    filename: str = "evidence.jpg"
    content_type: str = "image/jpeg"


def validate_safety_evidence(upload: UploadFile) -> ValidatedEvidence:
    if (upload.content_type or "").lower() not in {"image/jpeg", "image/png", "image/webp"}:
        raise ValidationAppError("Upload a PNG, JPG, or WebP screenshot up to 5 MB.")
    raw = upload.file.read(MAX_EVIDENCE_BYTES + 1)
    if not raw or len(raw) > MAX_EVIDENCE_BYTES:
        raise ValidationAppError("Upload a PNG, JPG, or WebP screenshot up to 5 MB.")
    try:
        with Image.open(io.BytesIO(raw)) as probe:
            if probe.format not in {"JPEG", "PNG", "WEBP"}:
                raise ValidationAppError("Upload a valid PNG, JPG, or WebP screenshot.")
            if probe.width * probe.height > MAX_EVIDENCE_PIXELS:
                raise ValidationAppError("This image is too large to process.")
            probe.verify()
        with Image.open(io.BytesIO(raw)) as image:
            image.load()
            oriented = ImageOps.exif_transpose(image)
            if oriented is None:
                raise ValidationAppError("Upload a valid PNG, JPG, or WebP screenshot.")
            image = oriented.convert("RGB")
            image.thumbnail((3200, 3200))
            output = io.BytesIO()
            image.save(output, format="JPEG", quality=86, optimize=True)
    except ValidationAppError:
        raise
    except (UnidentifiedImageError, Image.DecompressionBombError, OSError, ValueError, SyntaxError):
        raise ValidationAppError("Upload a valid PNG, JPG, or WebP screenshot.")
    return ValidatedEvidence(content=output.getvalue())
