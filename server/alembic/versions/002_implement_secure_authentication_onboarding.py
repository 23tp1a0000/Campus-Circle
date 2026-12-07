"""implement secure authentication onboarding

Revision ID: b4c8e1a92d10
Revises: 7f63a4ddf31e
Create Date: 2026-09-24 23:41:43.419334

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = 'b4c8e1a92d10'
down_revision: Union[str, None] = '7f63a4ddf31e'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # Generated with alembic autogenerate, then reviewed by hand.
    op.create_table('login_attempts',
    sa.Column('subject_hash', sa.String(length=64), nullable=False),
    sa.Column('ip_address', sa.String(length=64), nullable=True),
    sa.Column('id', sa.UUID(), nullable=False),
    sa.Column('created_at', sa.DateTime(timezone=True), nullable=False),
    sa.Column('updated_at', sa.DateTime(timezone=True), nullable=False),
    sa.PrimaryKeyConstraint('id')
    )
    op.create_index('ix_login_attempts_subject_created', 'login_attempts', ['subject_hash', 'created_at'], unique=False)
    op.create_table('otp_verifications',
    sa.Column('phone', sa.String(length=20), nullable=False),
    sa.Column('purpose', sa.String(length=30), nullable=False),
    sa.Column('code_hash', sa.String(length=64), nullable=False),
    sa.Column('expires_at', sa.DateTime(timezone=True), nullable=False),
    sa.Column('attempt_count', sa.Integer(), server_default='0', nullable=False),
    sa.Column('max_attempts', sa.Integer(), nullable=False),
    sa.Column('last_sent_at', sa.DateTime(timezone=True), nullable=False),
    sa.Column('verified_at', sa.DateTime(timezone=True), nullable=True),
    sa.Column('consumed_at', sa.DateTime(timezone=True), nullable=True),
    sa.Column('invalidated_at', sa.DateTime(timezone=True), nullable=True),
    sa.Column('id', sa.UUID(), nullable=False),
    sa.Column('created_at', sa.DateTime(timezone=True), nullable=False),
    sa.Column('updated_at', sa.DateTime(timezone=True), nullable=False),
    sa.PrimaryKeyConstraint('id')
    )
    op.create_index('ix_otp_expires_at', 'otp_verifications', ['expires_at'], unique=False)
    op.create_index('ix_otp_phone_purpose_created', 'otp_verifications', ['phone', 'purpose', 'created_at'], unique=False)
    op.create_table('registration_sessions',
    sa.Column('phone', sa.String(length=20), nullable=False),
    sa.Column('otp_verification_id', sa.UUID(), nullable=True),
    sa.Column('id_card_storage_key', sa.String(length=500), nullable=True),
    sa.Column('id_card_size_bytes', sa.Integer(), nullable=True),
    sa.Column('expires_at', sa.DateTime(timezone=True), nullable=False),
    sa.Column('completed_at', sa.DateTime(timezone=True), nullable=True),
    sa.Column('id', sa.UUID(), nullable=False),
    sa.Column('created_at', sa.DateTime(timezone=True), nullable=False),
    sa.Column('updated_at', sa.DateTime(timezone=True), nullable=False),
    sa.ForeignKeyConstraint(['otp_verification_id'], ['otp_verifications.id'], ondelete='SET NULL'),
    sa.PrimaryKeyConstraint('id')
    )
    op.create_index(op.f('ix_registration_sessions_phone'), 'registration_sessions', ['phone'], unique=False)
    op.create_index('ix_registration_sessions_phone_expires', 'registration_sessions', ['phone', 'expires_at'], unique=False)
    op.add_column('users', sa.Column('college_id_card_storage_key', sa.String(length=500), nullable=True))


def downgrade() -> None:
    # Generated with alembic autogenerate, then reviewed by hand.
    op.drop_column('users', 'college_id_card_storage_key')
    op.drop_index('ix_registration_sessions_phone_expires', table_name='registration_sessions')
    op.drop_index(op.f('ix_registration_sessions_phone'), table_name='registration_sessions')
    op.drop_table('registration_sessions')
    op.drop_index('ix_otp_phone_purpose_created', table_name='otp_verifications')
    op.drop_index('ix_otp_expires_at', table_name='otp_verifications')
    op.drop_table('otp_verifications')
    op.drop_index('ix_login_attempts_subject_created', table_name='login_attempts')
    op.drop_table('login_attempts')
