"""Request metadata helpers."""

from typing import Optional

from fastapi import Request

from src.core.config import settings


def get_client_ip(request: Request) -> Optional[str]:
    """Client IP.

    X-Forwarded-For is honoured only when ``TRUST_PROXY_HEADERS`` is on. A
    trusted reverse proxy appends its own hop to the RIGHT, so the ORIGINAL
    client is the LEFT-most entry - that is what we rate-limit on.

    IMPORTANT: only enable ``TRUST_PROXY_HEADERS`` when the proxy in front of
    the app strips any inbound ``X-Forwarded-For`` (otherwise a client can spoof
    it). With it off we fall back to the direct connection's peer address.
    """
    if settings.TRUST_PROXY_HEADERS:
        forwarded = request.headers.get("x-forwarded-for")
        if forwarded:
            return forwarded.split(",")[0].strip()[:64]
    return request.client.host[:64] if request.client else None


def get_user_agent(request: Request) -> Optional[str]:
    agent = request.headers.get("user-agent")
    return agent[:255] if agent else None
