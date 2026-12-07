"""Support image and audio attachments in messages.

Revision ID: 82c4f6a19d30
Revises: 5d2f8a61c7e3
Create Date: 2026-10-11
"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = "82c4f6a19d30"
down_revision: Union[str, None] = "5d2f8a61c7e3"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.execute("ALTER TYPE message_type ADD VALUE IF NOT EXISTS 'IMAGE'")
    op.execute("ALTER TYPE message_type ADD VALUE IF NOT EXISTS 'AUDIO'")
    op.add_column("messages", sa.Column("attachment_key", sa.Text(), nullable=True))
    op.add_column("messages", sa.Column("attachment_content_type", sa.String(length=100), nullable=True))


def downgrade() -> None:
    op.execute("""
        UPDATE messages SET message_type = 'TEXT', attachment_key = NULL, attachment_content_type = NULL
        WHERE message_type::text IN ('IMAGE', 'AUDIO')
    """)
    op.drop_column("messages", "attachment_content_type")
    op.drop_column("messages", "attachment_key")
    op.execute("""
        ALTER TABLE messages ALTER COLUMN message_type TYPE VARCHAR(16)
        USING message_type::text
    """)
    op.execute("DROP TYPE message_type")
    op.execute("CREATE TYPE message_type AS ENUM ('TEXT', 'SYSTEM', 'OFFER')")
    op.execute("""
        ALTER TABLE messages ALTER COLUMN message_type TYPE message_type
        USING message_type::message_type
    """)
