"""Add admission_number to student_profiles table.

Revision ID: f73a11b02891
Revises: e94f18bc2710
Create Date: 2026-10-22 11:30:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = 'f73a11b02891'
down_revision: Union[str, Sequence[str], None] = 'e94f18bc2710'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column('student_profiles', sa.Column('admission_number', sa.String(length=32), nullable=True))
    op.create_index(op.f('ix_student_profiles_admission_number'), 'student_profiles', ['admission_number'], unique=True)


def downgrade() -> None:
    op.drop_index(op.f('ix_student_profiles_admission_number'), table_name='student_profiles')
    op.drop_column('student_profiles', 'admission_number')
