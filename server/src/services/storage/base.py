"""Storage base class and shared key-validation rules.

All backends (local + S3) route keys through :func:`validate_storage_key` so a
malicious or buggy caller cannot escape the storage root / bucket prefix with
``..`` segments, absolute paths or backslashes.
"""

from __future__ import annotations

from abc import ABC, abstractmethod


def validate_storage_key(key: str) -> str:
    """Return ``key`` unchanged if it is safe to use as a storage key.

    Raises ``ValueError`` for empty keys, absolute paths, backslashes, or any
    ``..`` path-traversal segment.
    """
    if not key or not isinstance(key, str):
        raise ValueError("Invalid storage key")
    if "\\" in key or key.startswith("/"):
        raise ValueError("Invalid storage key")
    if ".." in key.split("/"):
        raise ValueError("Invalid storage key")
    return key


class StorageService(ABC):
    """Minimal object store used for private media (college IDs, avatars, etc.)."""

    @abstractmethod
    def upload(self, file_bytes: bytes, storage_key: str, content_type: str) -> None:
        """Persist ``file_bytes`` at ``storage_key``."""
        raise NotImplementedError

    @abstractmethod
    def download(self, storage_key: str) -> bytes:
        """Return the bytes stored at ``storage_key``.

        Raises ``FileNotFoundError`` when nothing is stored there and
        ``ValueError`` for an unsafe key.
        """
        raise NotImplementedError

    @abstractmethod
    def delete(self, storage_key: str) -> None:
        """Remove the object at ``storage_key`` (best-effort; never raises if missing)."""
        raise NotImplementedError
