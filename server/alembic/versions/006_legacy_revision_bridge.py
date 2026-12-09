"""Recognize the legacy database revision that follows chat attachment support.

Revision ID: 6b2fc018d453
Revises: 82c4f6a19d30
"""

from typing import Sequence, Union

revision: str = "6b2fc018d453"
down_revision: Union[str, None] = "82c4f6a19d30"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    pass


def downgrade() -> None:
    pass
