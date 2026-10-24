"""Add Cloudinary fields to resumes and job_drives tables.

Revision ID: a8d7e6f54321
Revises: f73a11b02891
Create Date: 2026-10-25 01:00:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = 'a8d7e6f54321'
down_revision: Union[str, Sequence[str], None] = 'f73a11b02891'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # Resumes table additions
    op.add_column('resumes', sa.Column('cloudinary_public_id', sa.String(length=255), nullable=True))
    op.create_index(op.f('ix_resumes_cloudinary_public_id'), 'resumes', ['cloudinary_public_id'], unique=False)
    op.add_column('resumes', sa.Column('cloudinary_url', sa.String(length=512), nullable=True))

    # Job drives table additions
    op.add_column('job_drives', sa.Column('company_logo_public_id', sa.String(length=255), nullable=True))
    op.create_index(op.f('ix_job_drives_company_logo_public_id'), 'job_drives', ['company_logo_public_id'], unique=False)


def downgrade() -> None:
    op.drop_index(op.f('ix_job_drives_company_logo_public_id'), table_name='job_drives')
    op.drop_column('job_drives', 'company_logo_public_id')

    op.drop_column('resumes', 'cloudinary_url')
    op.drop_index(op.f('ix_resumes_cloudinary_public_id'), table_name='resumes')
    op.drop_column('resumes', 'cloudinary_public_id')
