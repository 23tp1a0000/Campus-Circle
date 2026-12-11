"""Origin and double-submit CSRF checks for browser cookie authentication."""

import hmac

from starlette.middleware.base import BaseHTTPMiddleware
from starlette.requests import Request
from starlette.responses import JSONResponse

from src.core.config import settings

SAFE_METHODS = {"GET", "HEAD", "OPTIONS", "TRACE"}
CSRF_COOKIE = "cc_csrf_token"
CSRF_HEADER = "x-csrf-token"


class CSRFSecurityMiddleware(BaseHTTPMiddleware):
    async def dispatch(self, request: Request, call_next):
        if request.method.upper() not in SAFE_METHODS:
            origin = request.headers.get("origin")
            if origin and origin.rstrip("/") not in settings.cors_origins_list:
                return JSONResponse(
                    status_code=403,
                    content={
                        "detail": {"message": "Untrusted request origin.", "code": "csrf_origin"}
                    },
                )

            # Explicit Authorization remains available for purpose-limited
            # registration/reset flows and non-browser integrations. Browser
            # access-cookie requests must prove possession of the matching CSRF
            # value, which is never itself an authentication credential.
            if request.cookies.get(settings.AUTH_COOKIE_NAME) and not request.headers.get(
                "authorization"
            ):
                cookie_token = request.cookies.get(CSRF_COOKIE, "")
                header_token = request.headers.get(CSRF_HEADER, "")
                if (
                    not cookie_token
                    or not header_token
                    or not hmac.compare_digest(cookie_token, header_token)
                ):
                    return JSONResponse(
                        status_code=403,
                        content={
                            "detail": {"message": "CSRF validation failed.", "code": "csrf_invalid"}
                        },
                    )

        return await call_next(request)
