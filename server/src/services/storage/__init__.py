"""Storage abstraction used by the CampusCircle backend.

Two backends are provided:

* ``LocalStorageService`` - development; writes under ``LOCAL_STORAGE_PATH`` and
  is never mounted as a static route (only reachable through authenticated
  endpoints).
* ``S3StorageService`` - production; writes to an S3 bucket with server-side
  AES256 encryption (the bucket is expected to "Block all public access").

Keys are always generated server-side (``uuid4().hex`` + the validated
extension); the client's original filename is discarded. ``get_storage_service``
returns the configured backend as a FastAPI dependency / callable.

NOTE: this package MUST be committed. It was previously dropped from the repo
because ``.gitignore`` contained a blanket ``storage/`` rule; that is fixed.
"""

from src.services.storage.base import StorageService, validate_storage_key
from src.services.storage.factory import get_storage_service

__all__ = ["StorageService", "validate_storage_key", "get_storage_service"]
