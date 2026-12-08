"""Application-level exception types mapped to structured JSON error responses.

When a `code` is supplied the response detail is `{"code": ..., "message": ...}`
so the frontend can react to specific situations (expired OTP, cooldown, ...)
without parsing prose. Without a code the detail stays a plain string.
"""

from typing import Any, Optional

from fastapi import HTTPException, status


def _detail(message: str, code: Optional[str]) -> Any:
    return {"code": code, "message": message} if code else message


class _AppHTTPException(HTTPException):
    default_status = status.HTTP_400_BAD_REQUEST
    default_message = "Request failed"

    def __init__(
        self,
        detail: Optional[str] = None,
        *,
        code: Optional[str] = None,
        headers: Optional[dict[str, str]] = None,
    ):
        super().__init__(
            status_code=self.default_status,
            detail=_detail(detail or self.default_message, code),
            headers=headers,
        )


class NotFoundError(_AppHTTPException):
    default_status = status.HTTP_404_NOT_FOUND
    default_message = "Resource not found"


class ForbiddenError(_AppHTTPException):
    default_status = status.HTTP_403_FORBIDDEN
    default_message = "You do not have permission to perform this action"


class UnauthorizedError(_AppHTTPException):
    default_status = status.HTTP_401_UNAUTHORIZED
    default_message = "Authentication required"


class ConflictError(_AppHTTPException):
    default_status = status.HTTP_409_CONFLICT
    default_message = "Conflicting state"


class ValidationAppError(_AppHTTPException):
    default_status = status.HTTP_422_UNPROCESSABLE_ENTITY
    default_message = "Validation failed"


class RateLimitedError(_AppHTTPException):
    default_status = status.HTTP_429_TOO_MANY_REQUESTS
    default_message = "Too many requests"

    def __init__(
        self,
        detail: Optional[str] = None,
        *,
        code: Optional[str] = None,
        retry_after: Optional[int] = None,
    ):
        headers = {"Retry-After": str(max(1, int(retry_after)))} if retry_after else None
        super().__init__(detail, code=code, headers=headers)


class ServiceUnavailableError(_AppHTTPException):
    default_status = status.HTTP_503_SERVICE_UNAVAILABLE
    default_message = "Service temporarily unavailable"


class InternalAppError(_AppHTTPException):
    default_status = status.HTTP_500_INTERNAL_SERVER_ERROR
    default_message = "Something went wrong. Please try again."
