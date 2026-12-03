"""devolucoes_repasse_id

Form 9.11 (GRU): vínculo opcional da devolução com o repasse de origem.

Revision ID: a5b6c7d8e9f0
Revises: f4a5b6c7d8e9
Create Date: 2026-12-03
"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op
from sqlalchemy.dialects import postgresql


revision: str = "a5b6c7d8e9f0"
down_revision: str | Sequence[str] | None = "f4a5b6c7d8e9"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.add_column(
        "devolucoes",
        sa.Column(
            "repasse_id",
            postgresql.UUID(as_uuid=True),
            sa.ForeignKey("repasses.id", ondelete="SET NULL"),
            nullable=True,
        ),
    )
    op.create_index("idx_devolucoes_repasse", "devolucoes", ["repasse_id"])


def downgrade() -> None:
    op.drop_index("idx_devolucoes_repasse", table_name="devolucoes")
    op.drop_column("devolucoes", "repasse_id")
