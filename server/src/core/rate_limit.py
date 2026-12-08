"""
Minimal per-IP sliding-window limiter used as a FastAPI dependency.

State is in-process: it protects a single instance and resets on restart.
Per-phone OTP throttling and login lockouts are enforced separately in
PostgreSQL (see otp_service / auth_service) so they hold across processes.
For multi-instance deployments also enforce limits at the gateway/proxy.
"""

import threading
import time
from collections import defaultdict, deque

from fastapi import Request

from src.core.config import settings
from src.core.exceptions import RateLimitedError
from src.utils.network import get_client_ip

_ALL_LIMITERS: list["SlidingWindowLimiter"] = []


class SlidingWindowLimiter:
    def __init__(self, name: str, limit: int, window_seconds: int):
        self.name = name
        self.limit = limit
        self.window = window_seconds
        self._hits: dict[str, deque[float]] = defaultdict(deque)
        self._lock = threading.Lock()
        _ALL_LIMITERS.append(self)

    def __call__(self, request: Request) -> None:
        if not settings.RATE_LIMIT_ENABLED:
            return
        key = get_client_ip(request) or "unknown"
        now = time.monotonic()
        with self._lock:
            hits = self._hits[key]
            while hits and now - hits[0] > self.window:
                hits.popleft()
            if len(hits) >= self.limit:
                retry_after = int(self.window - (now - hits[0])) + 1
                raise RateLimitedError(
                    "Too many requests. Please wait a moment and try again.",
                    code="rate_limited",
                    retry_after=retry_after,
                )
            hits.append(now)
            if len(self._hits) > 10_000:  # bound memory under address churn
                for stale in [
                    k for k, v in self._hits.items() if not v or now - v[-1] > self.window
                ]:
                    del self._hits[stale]

    def reset(self) -> None:
        with self._lock:
            self._hits.clear()


def reset_all_limiters() -> None:
    for limiter in _ALL_LIMITERS:
        limiter.reset()


# One limiter per sensitive operation (10-minute windows).
send_otp_limiter = SlidingWindowLimiter("send_otp", limit=10, window_seconds=600)
verify_otp_limiter = SlidingWindowLimiter("verify_otp", limit=30, window_seconds=600)
register_limiter = SlidingWindowLimiter("register", limit=30, window_seconds=600)
login_limiter = SlidingWindowLimiter("login", limit=30, window_seconds=600)
reset_send_limiter = SlidingWindowLimiter("reset_send", limit=10, window_seconds=600)
reset_verify_limiter = SlidingWindowLimiter("reset_verify", limit=30, window_seconds=600)
reset_complete_limiter = SlidingWindowLimiter("reset_complete", limit=20, window_seconds=600)
profile_photo_limiter = SlidingWindowLimiter("profile_photo", limit=20, window_seconds=600)
college_id_upload_limiter = SlidingWindowLimiter("college_id_upload", limit=10, window_seconds=600)
listing_write_limiter = SlidingWindowLimiter("listing_write", limit=40, window_seconds=600)
message_limiter = SlidingWindowLimiter("message_send", limit=60, window_seconds=60)
report_limiter = SlidingWindowLimiter("report", limit=10, window_seconds=600)
message_delete_limiter = SlidingWindowLimiter("message_delete", limit=60, window_seconds=60)
chat_manage_limiter = SlidingWindowLimiter("chat_manage", limit=60, window_seconds=60)

# Public media endpoints (no auth, enumerable keys) get their own tighter limits.
listing_media_limiter = SlidingWindowLimiter("listing_media", limit=120, window_seconds=60)
avatar_media_limiter = SlidingWindowLimiter("avatar_media", limit=120, window_seconds=60)
