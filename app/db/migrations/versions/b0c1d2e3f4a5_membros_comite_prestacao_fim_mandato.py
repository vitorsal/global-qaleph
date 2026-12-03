"""membros_comite_prestacao_fim_mandato

4.1 A.1 (item 17.5) / Form. 10.9: situação da prestação de contas no fim do mandato do
Pró-Reitor, comprovante e data de regularização.

Revision ID: b0c1d2e3f4a5
Revises: a9b0c1d2e3f4
Create Date: 2026-12-03
"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op
from sqlalchemy.dialects import postgresql


revision: str = "b0c1d2e3f4a5"
down_revision: str | Sequence[str] | None = "a9b0c1d2e3f4"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.add_column(
        "membros_comite", sa.Column("situacao_prestacao_contas", sa.String(16), nullable=True)
    )
    op.create_check_constraint(
        "ck_membros_comite_situacao_prestacao",
        "membros_comite",
        "situacao_prestacao_contas IS NULL OR situacao_prestacao_contas IN ('registrada', 'pendente')",
    )
    op.add_column(
        "membros_comite",
        sa.Column(
            "prestacao_contas_arquivo_id",
            postgresql.UUID(as_uuid=True),
            sa.ForeignKey("arquivos.id", ondelete="SET NULL"),
            nullable=True,
        ),
    )
    op.add_column(
        "membros_comite",
        sa.Column("prestacao_contas_regularizada_em", sa.Date(), nullable=True),
    )


def downgrade() -> None:
    op.drop_column("membros_comite", "prestacao_contas_regularizada_em")
    op.drop_column("membros_comite", "prestacao_contas_arquivo_id")
    op.drop_constraint("ck_membros_comite_situacao_prestacao", "membros_comite", type_="check")
    op.drop_column("membros_comite", "situacao_prestacao_contas")
