"""add profile fields to child table

Revision ID: e4c8f1a2b3d5
Revises: d1f6b8a2c904
Create Date: 2026-11-03 13:00:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = "e4c8f1a2b3d5"
down_revision: Union[str, Sequence[str], None] = "d1f6b8a2c904"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column(
        "child",
        sa.Column(
            "streak_days",
            sa.Integer(),
            nullable=False,
            server_default="0",
        ),
    )
    op.add_column(
        "child",
        sa.Column(
            "level",
            sa.String(length=100),
            nullable=True,
            server_default="Beginner Articulation",
        ),
    )
    op.add_column(
        "child",
        sa.Column(
            "therapist_name",
            sa.String(length=255),
            nullable=True,
        ),
    )
    op.add_column(
        "child",
        sa.Column(
            "target_sounds",
            sa.JSON(),
            nullable=True,
            server_default="[]",
        ),
    )


def downgrade() -> None:
    op.drop_column("child", "target_sounds")
    op.drop_column("child", "therapist_name")
    op.drop_column("child", "level")
    op.drop_column("child", "streak_days")

