"""messaging management: unsend, delete for me, delete chat, mute

Revision ID: 5d2f8a61c7e3
Revises: 3c71d2a4b905
Create Date: 2026-10-09

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql


revision: str = "5d2f8a61c7e3"
down_revision: Union[str, None] = "3c71d2a4b905"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # messages: "unsend" tombstone markers + an index so `after=` polling by updated_at is cheap
    op.add_column("messages", sa.Column("deleted_for_everyone_at", sa.DateTime(timezone=True), nullable=True))
    op.add_column(
        "messages",
        sa.Column("deleted_by_id", postgresql.UUID(as_uuid=True), sa.ForeignKey("users.id", ondelete="SET NULL"),
                  nullable=True),
    )
    op.create_index("ix_message_conversation_updated", "messages", ["conversation_id", "updated_at"])

    # "delete for me"
    op.create_table(
        "message_user_deletions",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column("message_id", postgresql.UUID(as_uuid=True), sa.ForeignKey("messages.id", ondelete="CASCADE"),
                  nullable=False),
        sa.Column("user_id", postgresql.UUID(as_uuid=True), sa.ForeignKey("users.id", ondelete="CASCADE"),
                  nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.UniqueConstraint("message_id", "user_id", name="uq_message_user_deletion"),
    )
    op.create_index("ix_message_user_deletions_message_id", "message_user_deletions", ["message_id"])
    op.create_index("ix_message_user_deletions_user_id", "message_user_deletions", ["user_id"])

    # per-participant chat state: delete chat (hide + clear history) and mute
    op.add_column("conversation_participants", sa.Column("hidden_at", sa.DateTime(timezone=True), nullable=True))
    op.add_column("conversation_participants", sa.Column("cleared_at", sa.DateTime(timezone=True), nullable=True))
    op.add_column(
        "conversation_participants",
        sa.Column("is_muted", sa.Boolean(), nullable=False, server_default=sa.false()),
    )
    op.create_index("ix_participant_user_hidden", "conversation_participants", ["user_id", "hidden_at"])


def downgrade() -> None:
    op.drop_index("ix_participant_user_hidden", table_name="conversation_participants")
    op.drop_column("conversation_participants", "is_muted")
    op.drop_column("conversation_participants", "cleared_at")
    op.drop_column("conversation_participants", "hidden_at")

    op.drop_index("ix_message_user_deletions_user_id", table_name="message_user_deletions")
    op.drop_index("ix_message_user_deletions_message_id", table_name="message_user_deletions")
    op.drop_table("message_user_deletions")

    op.drop_index("ix_message_conversation_updated", table_name="messages")
    op.drop_column("messages", "deleted_by_id")
    op.drop_column("messages", "deleted_for_everyone_at")
