"""Security audit trail. Never pass passwords, OTPs, tokens or secrets here."""

import uuid
from typing import Optional

from fastapi import Request
from sqlalchemy.orm import Session

from src.models.audit_log import AuditLog
from src.utils.network import get_client_ip, get_user_agent


def log_event(
    db: Session,
    action: str,
    *,
    request: Optional[Request] = None,
    user_id: Optional[uuid.UUID] = None,
    entity_type: Optional[str] = None,
    entity_id: Optional[uuid.UUID] = None,
    description: Optional[str] = None,
) -> None:
    """Add an audit row to the caller's transaction (the caller commits)."""
    db.add(
        AuditLog(
            user_id=user_id,
            action=action,
            entity_type=entity_type,
            entity_id=entity_id,
            description=description,
            ip_address=get_client_ip(request) if request else None,
            user_agent=get_user_agent(request) if request else None,
        )
    )
