"""Local filesystem storage backend (development).

Writes live under ``LOCAL_STORAGE_PATH`` (a directory created on first use). The
directory is never mounted as a static route - objects are only ever served
through authenticated API endpoints that re-validate the caller's access.
"""

from __future__ import annotations

import os

from src.core.config import settings
from src.services.storage.base import StorageService, validate_storage_key


class LocalStorageService(StorageService):
    def __init__(self, root_path: str | None = None):
        self.root = os.path.abspath(root_path or settings.LOCAL_STORAGE_PATH)
        os.makedirs(self.root, exist_ok=True)

    def _resolve(self, storage_key: str) -> str:
        validate_storage_key(storage_key)
        path = os.path.abspath(os.path.join(self.root, storage_key))
        if path != self.root and not path.startswith(self.root + os.sep):
            raise ValueError("Invalid storage key")
        return path

    def upload(self, file_bytes: bytes, storage_key: str, content_type: str) -> None:
        path = self._resolve(storage_key)
        parent = os.path.dirname(path)
        if parent:
            os.makedirs(parent, exist_ok=True)
        with open(path, "wb") as handle:
            handle.write(file_bytes)

    def download(self, storage_key: str) -> bytes:
        path = self._resolve(storage_key)
        if not os.path.isfile(path):
            raise FileNotFoundError(f"No such object: {storage_key}")
        with open(path, "rb") as handle:
            return handle.read()

    def delete(self, storage_key: str) -> None:
        path = self._resolve(storage_key)
        if os.path.isfile(path):
            os.remove(path)
