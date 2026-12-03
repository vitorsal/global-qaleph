"""dimensao1_link_comunicacao_marcos_sei

Forms 1.6 e 1.7: texto da citação CAPES, autor da marcação manual do link,
protocolo SEI e justificativa de não execução do marco.

Revision ID: c7d8e9f0a1b2
Revises: b6c7d8e9f0a1
Create Date: 2026-12-03
"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op


revision: str = "c7d8e9f0a1b2"
down_revision: str | Sequence[str] | None = "b6c7d8e9f0a1"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.add_column("acoes_comunicacao", sa.Column("citacao_capes_texto", sa.Text(), nullable=True))
    op.add_column(
        "acoes_comunicacao",
        sa.Column("link_marcado_manualmente_por", sa.String(255), nullable=True),
    )
    op.add_column("marcos_governanca", sa.Column("protocolo_sei", sa.String(64), nullable=True))
    op.add_column(
        "marcos_governanca", sa.Column("justificativa_nao_execucao", sa.Text(), nullable=True)
    )


def downgrade() -> None:
    op.drop_column("marcos_governanca", "justificativa_nao_execucao")
    op.drop_column("marcos_governanca", "protocolo_sei")
    op.drop_column("acoes_comunicacao", "link_marcado_manualmente_por")
    op.drop_column("acoes_comunicacao", "citacao_capes_texto")
