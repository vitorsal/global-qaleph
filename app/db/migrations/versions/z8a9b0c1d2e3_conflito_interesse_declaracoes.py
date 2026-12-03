"""conflito_interesse_declaracoes

- 4.1 A.1 (item 17.6) / 2.3: comissão de avaliação da Chamada Interna (Form. 5.2);
- 4.1 A.1: histórico de coordenadores do projeto (autoindicação "mesmo que deixe a
  coordenação");
- 4.1 A.4 / Form. 9.9: declaração de não acumulação na ficha do beneficiário.

Revision ID: z8a9b0c1d2e3
Revises: y7f8a9b0c1d2
Create Date: 2026-12-03
"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op
from sqlalchemy.dialects import postgresql


revision: str = "z8a9b0c1d2e3"
down_revision: str | Sequence[str] | None = "y7f8a9b0c1d2"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.add_column(
        "editais_internos",
        sa.Column("comissao_avaliacao", postgresql.JSONB(), nullable=True),
    )
    op.add_column(
        "projeto",
        sa.Column(
            "coordenadores_anteriores_ids",
            postgresql.ARRAY(postgresql.UUID(as_uuid=True)),
            nullable=True,
        ),
    )
    op.add_column(
        "beneficiarios",
        sa.Column(
            "declaracao_nao_acumulacao",
            sa.Boolean(),
            nullable=False,
            server_default=sa.text("false"),
        ),
    )
    op.add_column(
        "beneficiarios",
        sa.Column("declaracao_nao_acumulacao_em", sa.DateTime(timezone=True), nullable=True),
    )


def downgrade() -> None:
    op.drop_column("beneficiarios", "declaracao_nao_acumulacao_em")
    op.drop_column("beneficiarios", "declaracao_nao_acumulacao")
    op.drop_column("projeto", "coordenadores_anteriores_ids")
    op.drop_column("editais_internos", "comissao_avaliacao")
