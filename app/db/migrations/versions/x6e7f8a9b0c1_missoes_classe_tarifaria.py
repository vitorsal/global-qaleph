"""missoes_classe_tarifaria

4.1 C.2: passagens das missões de trabalho restritas à classe econômica com tarifa
promocional.

Revision ID: x6e7f8a9b0c1
Revises: w5d6e7f8a9b0
Create Date: 2026-12-03
"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op


revision: str = "x6e7f8a9b0c1"
down_revision: str | Sequence[str] | None = "w5d6e7f8a9b0"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.add_column("missoes_trabalho", sa.Column("classe_tarifaria", sa.String(32), nullable=True))
    op.create_check_constraint(
        "ck_missoes_classe_tarifaria",
        "missoes_trabalho",
        "classe_tarifaria IS NULL OR classe_tarifaria = 'economica_promocional'",
    )


def downgrade() -> None:
    op.drop_constraint("ck_missoes_classe_tarifaria", "missoes_trabalho", type_="check")
    op.drop_column("missoes_trabalho", "classe_tarifaria")
