# Storage

`StorageService` abstraction (`server/src/services/storage/`) with
`LocalStorageService` (dev, writes under `LOCAL_STORAGE_PATH`, and is never
mounted as a static route — only reachable through authenticated endpoints)
and `S3StorageService` (prod, reads AWS credentials only from environment
variables, uploads with `ServerSideEncryption=AES256`, and expects the bucket
to have "Block all public access" enabled). Selected via `STORAGE_BACKEND`.

Key layout in use:
```
verification/{registration_session_id}/{random}.jpg   (private college-ID evidence)
messages/{conversation_id}/{message_id}.{ext}         (private chat photo or voice note)
```
Keys are always generated server-side (`uuid4().hex` + the validated
extension) — the client's original filename is discarded.

College-ID images are private for the account's lifetime: they are never
given a public URL, and are only readable via
`GET /api/v1/admin/verification/users/{user_id}/college-id`, an admin-only,
audit-logged endpoint that streams the bytes back through the API.

Chat photos and voice notes are also private. Their generated storage keys
are only served by the authenticated message-media endpoint after verifying
that the requester is a participant who can still view the message.
