"""Request metadata helpers."""
from typing import Optional

from fastapi import Request

from src.core.config import settings


def get_client_ip(request: Request) -> Optional[str]:
    """Client IP. X-Forwarded-For is honoured only when TRUST_PROXY_HEADERS is on,
    and then only the right-most entry (the one appended by our own proxy)."""
    if settings.TRUST_PROXY_HEADERS:
        forwarded = request.headers.get("x-forwarded-for")
        if forwarded:
            return forwarded.split(",")[-1].strip()[:64]
    return request.client.host[:64] if request.client else None


def get_user_agent(request: Request) -> Optional[str]:
    agent = request.headers.get("user-agent")
    return agent[:255] if agent else None
