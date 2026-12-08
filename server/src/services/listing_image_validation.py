"""
Validation and sanitisation of an uploaded LISTING photo.

Same approach as the profile-photo and college-ID validators: filename and
Content-Type are only hints; the bytes are checked against real JPEG / PNG /
WebP signatures, fully decoded with Pillow, EXIF-rotated, downscaled to at most
1600px on the long side (aspect ratio kept) and re-encoded as a plain JPEG.
Re-encoding drops EXIF/GPS metadata and any hidden payload. The stored name is
always server-generated.
"""

import io
import os

from fastapi import UploadFile
from PIL import Image, ImageOps, UnidentifiedImageError

from src.core.config import settings
from src.core.exceptions import ValidationAppError
from src.services.image_validation import ValidatedImage

ALLOWED_EXTENSIONS = {".jpg", ".jpeg", ".png", ".webp"}
ALLOWED_CONTENT_TYPES = {"image/jpeg", "image/png", "image/webp"}
ALLOWED_FORMATS = {"JPEG", "PNG", "WEBP"}
MIN_SIDE_PX = 100
MAX_SIDE_PX = 1600
MAX_DECODED_PIXELS = 40_000_000

_PNG_SIGNATURE = b"\x89PNG\r\n\x1a\n"
_JPEG_SIGNATURE = b"\xff\xd8\xff"

Image.MAX_IMAGE_PIXELS = MAX_DECODED_PIXELS  # decompression-bomb guard


def _invalid_type() -> ValidationAppError:
    return ValidationAppError("Please upload JPG, PNG or WebP images.", code="invalid_image_type")


def _too_large() -> ValidationAppError:
    return ValidationAppError(
        f"That image is too large. The maximum size is {settings.MAX_IMAGE_SIZE_MB} MB per photo.",
        code="image_too_large",
    )


def _unreadable() -> ValidationAppError:
    return ValidationAppError(
        "We couldn't read one of the images. Please choose a different JPG, PNG or WebP file.",
        code="invalid_image",
    )


def _is_webp(raw: bytes) -> bool:
    return len(raw) > 12 and raw[:4] == b"RIFF" and raw[8:12] == b"WEBP"


def _read_limited(upload: UploadFile, max_bytes: int) -> bytes:
    chunks, total = [], 0
    while True:
        chunk = upload.file.read(64 * 1024)
        if not chunk:
            break
        total += len(chunk)
        if total > max_bytes:
            raise _too_large()
        chunks.append(chunk)
    return b"".join(chunks)


def validate_listing_image(upload: UploadFile) -> ValidatedImage:
    extension = os.path.splitext(upload.filename or "")[1].lower()
    if extension not in ALLOWED_EXTENSIONS:
        raise _invalid_type()
    if (upload.content_type or "").lower() not in ALLOWED_CONTENT_TYPES:
        raise _invalid_type()

    raw = _read_limited(upload, settings.MAX_IMAGE_SIZE_MB * 1024 * 1024)
    if not raw:
        raise _unreadable()
    if not (raw.startswith(_PNG_SIGNATURE) or raw.startswith(_JPEG_SIGNATURE) or _is_webp(raw)):
        raise _invalid_type()

    try:
        with Image.open(io.BytesIO(raw)) as probe:
            if probe.format not in ALLOWED_FORMATS:
                raise _invalid_type()
            probe.verify()
        with Image.open(io.BytesIO(raw)) as image:
            image.load()
            image = ImageOps.exif_transpose(image)
            if min(image.size) < MIN_SIDE_PX:
                raise ValidationAppError(
                    f"That image is too small. Please use one at least {MIN_SIDE_PX}px wide and tall.",
                    code="image_too_small",
                )
            if image.mode in ("RGBA", "LA", "P"):
                rgba = image.convert("RGBA")
                background = Image.new("RGB", rgba.size, (255, 255, 255))
                background.paste(rgba, mask=rgba.split()[-1])
                image = background
            else:
                image = image.convert("RGB")
            image.thumbnail((MAX_SIDE_PX, MAX_SIDE_PX), Image.Resampling.LANCZOS)
            output = io.BytesIO()
            image.save(output, format="JPEG", quality=86, optimize=True)
    except ValidationAppError:
        raise
    except (UnidentifiedImageError, Image.DecompressionBombError, OSError, ValueError, SyntaxError):
        raise _unreadable()

    return ValidatedImage(content=output.getvalue())
