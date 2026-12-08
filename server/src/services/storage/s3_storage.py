"""S3 storage backend (production).

Reads AWS credentials only from environment variables (``AWS_*`` in settings).
Objects are uploaded with ``ServerSideEncryption=AES256`` and the bucket is
expected to have "Block all public access" enabled. Keys are prefixed with
``AWS_S3_PREFIX`` so multiple environments can share a bucket safely.
"""

from __future__ import annotations

from src.core.config import settings
from src.services.storage.base import StorageService, validate_storage_key


class S3StorageService(StorageService):
    def __init__(self) -> None:
        # Lazy import so the local backend never requires boto3 at import time.
        import boto3

        self.bucket = settings.AWS_S3_BUCKET
        self.prefix = settings.AWS_S3_PREFIX
        self.client = boto3.client(
            "s3",
            region_name=settings.AWS_REGION or None,
            aws_access_key_id=settings.AWS_ACCESS_KEY_ID or None,
            aws_secret_access_key=settings.AWS_SECRET_ACCESS_KEY or None,
        )

    def _full_key(self, storage_key: str) -> str:
        validate_storage_key(storage_key)
        return f"{self.prefix}{storage_key}"

    def upload(self, file_bytes: bytes, storage_key: str, content_type: str) -> None:
        key = self._full_key(storage_key)
        extra_args: dict[str, object] = {"ServerSideEncryption": "AES256"}
        if content_type:
            extra_args["ContentType"] = content_type
        self.client.put_object(Bucket=self.bucket, Key=key, Body=file_bytes, **extra_args)

    def download(self, storage_key: str) -> bytes:
        from botocore.exceptions import ClientError

        key = self._full_key(storage_key)
        try:
            response = self.client.get_object(Bucket=self.bucket, Key=key)
            return response["Body"].read()
        except ClientError as exc:
            code = exc.response.get("Error", {}).get("Code", "")
            if code in ("404", "NoSuchKey", "NoSuchBucket"):
                raise FileNotFoundError(f"No such object: {storage_key}") from exc
            raise

    def delete(self, storage_key: str) -> None:
        key = self._full_key(storage_key)
        self.client.delete_object(Bucket=self.bucket, Key=key)
