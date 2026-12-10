"""Persist structured safety incident details and private report evidence.

Revision ID: 5a90c2d4e718
Revises: 3e0b7f16a942
Create Date: 2026-12-09
"""

from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa

revision: str = "5a90c2d4e718"
down_revision: Union[str, None] = "3e0b7f16a942"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column("reports", sa.Column("safety_category", sa.String(length=40), nullable=True))
    op.add_column("reports", sa.Column("target_reference", sa.Text(), nullable=True))
    op.add_column("reports", sa.Column("evidence_storage_key", sa.Text(), nullable=True))


def downgrade() -> None:
    op.drop_column("reports", "evidence_storage_key")
    op.drop_column("reports", "target_reference")
    op.drop_column("reports", "safety_category")
