"""Allow hashed one-time codes to address college email values.

Revision ID: 3e0b7f16a942
Revises: 6b2fc018d453
Create Date: 2026-12-09
"""

from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa

revision: str = "3e0b7f16a942"
down_revision: Union[str, None] = "6b2fc018d453"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.alter_column(
        "otp_verifications",
        "phone",
        existing_type=sa.String(length=20),
        type_=sa.String(length=255),
        existing_nullable=False,
    )
    op.add_column(
        "users",
        sa.Column(
            "college_email_verified", sa.Boolean(), nullable=False, server_default=sa.false()
        ),
    )
    op.alter_column("users", "college_email_verified", server_default=None)


def downgrade() -> None:
    op.execute("DELETE FROM otp_verifications WHERE purpose = 'college_email'")
    op.drop_column("users", "college_email_verified")
    op.alter_column(
        "otp_verifications",
        "phone",
        existing_type=sa.String(length=255),
        type_=sa.String(length=20),
        existing_nullable=False,
    )
