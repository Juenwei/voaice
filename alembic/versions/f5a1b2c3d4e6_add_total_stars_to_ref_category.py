"""add total_stars to ref_category table

Revision ID: f5a1b2c3d4e6
Revises: e4c8f1a2b3d5
Create Date: 2026-11-03 14:10:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = "f5a1b2c3d4e6"
down_revision: Union[str, Sequence[str], None] = "e4c8f1a2b3d5"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column(
        "ref_category",
        sa.Column(
            "total_stars",
            sa.Integer(),
            nullable=False,
            server_default="12",
        ),
    )


def downgrade() -> None:
    op.drop_column("ref_category", "total_stars")
