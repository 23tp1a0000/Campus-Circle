from starlette.middleware.base import BaseHTTPMiddleware
from starlette.requests import Request

from src.core.config import settings

_NO_STORE_PREFIXES = tuple(
    f"{settings.API_V1_PREFIX}{suffix}" for suffix in ("/auth", "/users/me", "/admin")
)


def _build_csp() -> str:
    """Production CSP. connect-src includes the configured frontend origins so a
    separately-hosted SPA can still call the API; everything else is locked down."""
    origins = " ".join(settings.cors_origins_list)
    return (
        "default-src 'self'; "
        "script-src 'self'; "
        "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; "
        "font-src 'self' https://fonts.gstatic.com; "
        f"connect-src 'self' {origins}; "
        "img-src 'self' data:; "
        "frame-ancestors 'none'; "
        "base-uri 'self'; "
        "form-action 'self';"
    )


class SecurityHeadersMiddleware(BaseHTTPMiddleware):
    async def dispatch(self, request: Request, call_next):
        response = await call_next(request)
        response.headers["X-Content-Type-Options"] = "nosniff"
        response.headers["X-Frame-Options"] = "DENY"
        response.headers["Referrer-Policy"] = "strict-origin-when-cross-origin"
        # The sell form captures item photos with getUserMedia. Declare it
        # explicitly so the capability is allowed for this origin only and every
        # other powerful feature stays off.
        response.headers["Permissions-Policy"] = (
            "camera=(self), microphone=(), geolocation=(), payment=(), usb=()"
        )
        if settings.is_production:
            # The SPA is the XSS attack surface; a strict CSP is the primary
            # defence against token/image exfiltration from a stored JWT.
            response.headers["Content-Security-Policy"] = _build_csp()
        if request.url.path.startswith(_NO_STORE_PREFIXES):
            # Tokens, profile data and verification evidence must never be cached.
            response.headers["Cache-Control"] = "no-store"
        return response
