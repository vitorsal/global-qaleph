"""bolsas_nivel_curso

4.1 A.3: o Form. 9.4 registra o nível do curso do pós-graduando (mestrado/doutorado),
para vedar mestrando em Doutorado Sanduíche (OUT e IN).

Revision ID: y7f8a9b0c1d2
Revises: x6e7f8a9b0c1
Create Date: 2026-12-03
"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op


revision: str = "y7f8a9b0c1d2"
down_revision: str | Sequence[str] | None = "x6e7f8a9b0c1"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.add_column("bolsas_mobilidade", sa.Column("nivel_curso", sa.String(16), nullable=True))
    op.create_check_constraint(
        "ck_bolsas_nivel_curso",
        "bolsas_mobilidade",
        "nivel_curso IS NULL OR nivel_curso IN ('mestrado', 'doutorado')",
    )


def downgrade() -> None:
    op.drop_constraint("ck_bolsas_nivel_curso", "bolsas_mobilidade", type_="check")
    op.drop_column("bolsas_mobilidade", "nivel_curso")
