"""bolsas_justificativa_reserva

4.1 B.4 / Form. 10.10: indicação na 2ª janela com cadastro reserva da 1ª janela ainda
não chamado no exercício exige justificativa.

Revision ID: c1d2e3f4a5b6
Revises: b0c1d2e3f4a5
Create Date: 2026-12-03
"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op


revision: str = "c1d2e3f4a5b6"
down_revision: str | Sequence[str] | None = "b0c1d2e3f4a5"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.add_column(
        "bolsas_mobilidade", sa.Column("justificativa_preterir_reserva", sa.Text(), nullable=True)
    )


def downgrade() -> None:
    op.drop_column("bolsas_mobilidade", "justificativa_preterir_reserva")
