"""store the back of a student's college ID

Revision ID: 3c71d2a4b905
Revises: b4c8e1a92d10
Create Date: 2026-09-30

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = "3c71d2a4b905"
down_revision: Union[str, None] = "b4c8e1a92d10"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column("users", sa.Column("college_id_card_back_storage_key", sa.String(length=500), nullable=True))


def downgrade() -> None:
    op.drop_column("users", "college_id_card_back_storage_key")