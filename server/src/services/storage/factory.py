"""Factory returning the configured storage backend.

Used directly and as a FastAPI dependency (``Depends(get_storage_service)``).
The instance is cached so a single backend is shared for the process lifetime.
"""

from __future__ import annotations

from functools import lru_cache

from src.core.config import settings
from src.services.storage.base import StorageService


@lru_cache(maxsize=1)
def get_storage_service() -> StorageService:
    if settings.STORAGE_BACKEND == "s3":
        from src.services.storage.s3_storage import S3StorageService

        return S3StorageService()
    from src.services.storage.local_storage import LocalStorageService

    return LocalStorageService(settings.LOCAL_STORAGE_PATH)
