"""ocorrencias

Formulário 9.12: ocorrências, afastamento extraordinário e interrupção/desistência,
com prazo normativo, estorno proporcional e vínculo à GRU (Formulário 9.11).

Revision ID: q4f5a6b7c8d9
Revises: p3e4f5a6b7c8
Create Date: 2026-12-01
"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op
from sqlalchemy.dialects import postgresql

revision: str = "q4f5a6b7c8d9"
down_revision: str | Sequence[str] | None = "p3e4f5a6b7c8"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.create_table(
        "ocorrencias",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True,
                  server_default=sa.text("gen_random_uuid()")),
        sa.Column("rede_id", sa.String, sa.ForeignKey("redes.id", ondelete="CASCADE"), nullable=False),
        sa.Column("vinculo_tipo", sa.String(16), nullable=False),
        sa.Column("vinculo_id", sa.String(64), nullable=False),
        sa.Column("tipo", sa.String(48), nullable=False),
        sa.Column("data_ocorrencia", sa.Date, nullable=False),
        sa.Column("data_inicio", sa.Date, nullable=True),
        sa.Column("data_termino", sa.Date, nullable=True),
        sa.Column("justificativa", sa.Text, nullable=False),
        sa.Column("arquivo_id", postgresql.UUID(as_uuid=True),
                  sa.ForeignKey("arquivos.id", ondelete="SET NULL"), nullable=True),
        sa.Column("prazo_dias", sa.Integer, nullable=True),
        sa.Column("data_comunicacao", sa.Date, nullable=False),
        sa.Column("fora_do_prazo", sa.Boolean, nullable=False, server_default=sa.text("false")),
        sa.Column("mensalidades_nao_utilizadas", sa.Numeric(6, 1), nullable=True),
        sa.Column("valor_estorno", sa.Numeric(14, 2), nullable=True),
        sa.Column("orcamento_id", sa.String, sa.ForeignKey("orcamento.id", ondelete="SET NULL"),
                  nullable=True),
        sa.Column("estorno_aplicado", sa.Boolean, nullable=False, server_default=sa.text("false")),
        sa.Column("devolucao_id", postgresql.UUID(as_uuid=True),
                  sa.ForeignKey("devolucoes.id", ondelete="SET NULL"), nullable=True),
        sa.Column("exige_gru", sa.Boolean, nullable=False, server_default=sa.text("false")),
        sa.Column("resolvida_em", sa.Date, nullable=True),
        sa.Column("criado_por", sa.String(255), nullable=True),
        sa.Column("criado_em", sa.DateTime(timezone=True), server_default=sa.text("now()")),
        sa.CheckConstraint(
            "tipo IN ('afastamento_extraordinario', 'caso_fortuito_forca_maior', "
            "'afastamento_coordenador_projeto', 'interrupcao_desistencia')",
            name="ck_ocorrencias_tipo",
        ),
        sa.CheckConstraint(
            "vinculo_tipo IN ('bolsa', 'missao', 'projeto')", name="ck_ocorrencias_vinculo_tipo"
        ),
    )
    op.create_index("ix_ocorrencias_rede_id", "ocorrencias", ["rede_id"])
    op.create_index("ix_ocorrencias_vinculo", "ocorrencias", ["rede_id", "vinculo_id"])


def downgrade() -> None:
    op.drop_index("ix_ocorrencias_vinculo", table_name="ocorrencias")
    op.drop_index("ix_ocorrencias_rede_id", table_name="ocorrencias")
    op.drop_table("ocorrencias")
