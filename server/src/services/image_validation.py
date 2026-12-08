"""
Validation and sanitisation of the uploaded college-ID image.

Filename and Content-Type are only hints. The bytes are checked against the
real PNG/JPEG signatures, fully decoded with Pillow, then re-encoded as a plain
JPEG — which drops EXIF/GPS metadata and any payload hidden in the original.
"""

import io
import os
from dataclasses import dataclass

from fastapi import UploadFile
from PIL import Image, ImageOps, UnidentifiedImageError

from src.core.config import settings
from src.core.exceptions import ValidationAppError

INVALID_FILE_MESSAGE = "Please upload a PNG, JPG or JPEG image up to 5 MB."
INVALID_FILE_CODE = "invalid_file"

ALLOWED_EXTENSIONS = {".png", ".jpg", ".jpeg"}
ALLOWED_CONTENT_TYPES = {"image/png", "image/jpeg"}
MIN_SIDE_PX = 200
MAX_SIDE_PX = 3000
MAX_DECODED_PIXELS = 40_000_000

_PNG_SIGNATURE = b"\x89PNG\r\n\x1a\n"
_JPEG_SIGNATURE = b"\xff\xd8\xff"

Image.MAX_IMAGE_PIXELS = MAX_DECODED_PIXELS  # decompression-bomb guard


@dataclass
class ValidatedImage:
    content: bytes
    content_type: str = "image/jpeg"
    extension: str = ".jpg"


def _reject() -> ValidationAppError:
    return ValidationAppError(INVALID_FILE_MESSAGE, code=INVALID_FILE_CODE)


def read_limited(upload: UploadFile, max_bytes: int) -> bytes:
    chunks, total = [], 0
    while True:
        chunk = upload.file.read(64 * 1024)
        if not chunk:
            break
        total += len(chunk)
        if total > max_bytes:
            raise _reject()
        chunks.append(chunk)
    return b"".join(chunks)


def validate_college_id_image(upload: UploadFile) -> ValidatedImage:
    extension = os.path.splitext(upload.filename or "")[1].lower()
    if extension not in ALLOWED_EXTENSIONS:
        raise _reject()
    if (upload.content_type or "").lower() not in ALLOWED_CONTENT_TYPES:
        raise _reject()

    raw = read_limited(upload, settings.ID_CARD_MAX_SIZE_MB * 1024 * 1024)
    if not raw or not (raw.startswith(_PNG_SIGNATURE) or raw.startswith(_JPEG_SIGNATURE)):
        raise _reject()

    try:
        with Image.open(io.BytesIO(raw)) as probe:
            if probe.format not in {"PNG", "JPEG"}:
                raise _reject()
            probe.verify()
        with Image.open(io.BytesIO(raw)) as image:
            image.load()
            image = ImageOps.exif_transpose(image)
            if min(image.size) < MIN_SIDE_PX:
                raise _reject()
            if image.mode in ("RGBA", "LA", "P"):
                rgba = image.convert("RGBA")
                background = Image.new("RGB", rgba.size, (255, 255, 255))
                background.paste(rgba, mask=rgba.split()[-1])
                image = background
            else:
                image = image.convert("RGB")
            image.thumbnail((MAX_SIDE_PX, MAX_SIDE_PX))
            output = io.BytesIO()
            image.save(output, format="JPEG", quality=85, optimize=True)
    except ValidationAppError:
        raise
    except (UnidentifiedImageError, Image.DecompressionBombError, OSError, ValueError, SyntaxError):
        raise _reject()

    return ValidatedImage(content=output.getvalue())
