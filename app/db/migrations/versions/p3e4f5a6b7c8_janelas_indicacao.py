"""janelas_indicacao

Formulário 10.10: janelas de indicação de bolsas por exercício.

Revision ID: p3e4f5a6b7c8
Revises: o2d3e4f5a6b7
Create Date: 2026-12-01
"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op
from sqlalchemy.dialects import postgresql

revision: str = "p3e4f5a6b7c8"
down_revision: str | Sequence[str] | None = "o2d3e4f5a6b7"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.create_table(
        "janelas_indicacao",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True,
                  server_default=sa.text("gen_random_uuid()")),
        sa.Column("rede_id", sa.String, sa.ForeignKey("redes.id", ondelete="CASCADE"), nullable=False),
        sa.Column("exercicio", sa.Integer, nullable=False),
        sa.Column("janela", sa.String(16), nullable=False),
        sa.Column("data_abertura", sa.Date, nullable=False),
        sa.Column("data_encerramento", sa.Date, nullable=False),
        sa.Column("reaberta_ate", sa.Date, nullable=True),
        sa.Column("cotas_previstas", sa.Integer, nullable=True),
        sa.Column("regra_agrupamento_lotes", sa.Text, nullable=True),
        sa.Column("criado_por", sa.String(255), nullable=True),
        sa.Column("atualizado_por", sa.String(255), nullable=True),
        sa.Column("criado_em", sa.DateTime(timezone=True), server_default=sa.text("now()")),
        sa.Column("atualizado_em", sa.DateTime(timezone=True), server_default=sa.text("now()")),
        sa.UniqueConstraint("rede_id", "exercicio", "janela", name="uq_janelas_indicacao_rede_ex_jan"),
        sa.CheckConstraint("exercicio BETWEEN 2026 AND 2031", name="ck_janelas_indicacao_exercicio"),
        sa.CheckConstraint("janela IN ('1_janela', '2_janela')", name="ck_janelas_indicacao_janela"),
        sa.CheckConstraint("data_encerramento >= data_abertura", name="ck_janelas_indicacao_periodo"),
    )
    op.create_index("ix_janelas_indicacao_rede_id", "janelas_indicacao", ["rede_id"])


def downgrade() -> None:
    op.drop_index("ix_janelas_indicacao_rede_id", table_name="janelas_indicacao")
    op.drop_table("janelas_indicacao")
