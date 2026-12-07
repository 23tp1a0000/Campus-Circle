from starlette.middleware.base import BaseHTTPMiddleware
from starlette.requests import Request

from src.core.config import settings

_NO_STORE_PREFIXES = tuple(
    f"{settings.API_V1_PREFIX}{suffix}" for suffix in ("/auth", "/users/me", "/admin")
)


class SecurityHeadersMiddleware(BaseHTTPMiddleware):
    async def dispatch(self, request: Request, call_next):
        response = await call_next(request)
        response.headers["X-Content-Type-Options"] = "nosniff"
        response.headers["X-Frame-Options"] = "DENY"
        response.headers["Referrer-Policy"] = "strict-origin-when-cross-origin"
        if request.url.path.startswith(_NO_STORE_PREFIXES):
            # Tokens, profile data and verification evidence must never be cached.
            response.headers["Cache-Control"] = "no-store"
        return response
