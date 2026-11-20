"""jsonb_legado_orcamento_envelopes_repasses

Leva para o relacional o que `orcamento_service` ainda gravava em
`colecoes_documentos`:
  - envelopes orçamentários (coleção `orcamento`, ids `env_*`)
      → orcamento_envelopes + orcamento_envelope_linhas
  - dados do instrumento de repasse (vigência, prazo de prestação de contas,
    parcelas, cronograma, anexos, histórico) → novas colunas em `repasses`

Não migra dados: a decisão foi descartar o conteúdo legado.

Revision ID: 2b18c9d0e1f2
Revises: 2a07b8c9d0e1
Create Date: 2026-11-20 13:00:00.000000
"""

from typing import Sequence, Union

import sqlalchemy as sa
from alembic import op
from sqlalchemy.dialects import postgresql

revision: str = "2b18c9d0e1f2"
down_revision: Union[str, Sequence[str], None] = "2a07b8c9d0e1"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None

COLUNAS_REPASSES = [
    ("chave", sa.String(128)),
    ("fonte", sa.String(32)),
    ("projeto_id", sa.String()),
    ("vigencia_inicio", sa.Date()),
    ("vigencia_fim", sa.Date()),
    ("prazo_prestacao_contas", sa.Date()),
    ("parcelas", postgresql.JSONB()),
    ("cronograma_desembolso", postgresql.JSONB()),
    ("anexos_formalizacao", postgresql.JSONB()),
    ("historico", postgresql.JSONB()),
]


def upgrade() -> None:
    op.create_table(
        "orcamento_envelopes",
        sa.Column("id", sa.String(64), primary_key=True),
        sa.Column("rede_id", sa.String(64), nullable=False),
        sa.Column("agencia_financiadora", sa.String(128), nullable=False),
        sa.Column("fonte", sa.String(32)),
        sa.Column("fonte_nome", sa.String(128)),
        sa.Column("valor_total_aprovado", sa.Numeric(16, 2), nullable=False),
        sa.Column("vigencia_inicio", sa.String(10)),
        sa.Column("vigencia_fim", sa.String(10)),
        sa.Column("exercicio", sa.Integer()),
        sa.Column("criado_por", sa.String(255)),
        sa.Column("atualizado_por", sa.String(255)),
        sa.Column("criado_em", sa.DateTime(timezone=True), server_default=sa.text("now()")),
        sa.Column("atualizado_em", sa.DateTime(timezone=True), server_default=sa.text("now()")),
    )
    op.create_index("ix_orcamento_envelopes_rede_id", "orcamento_envelopes", ["rede_id"])

    op.create_table(
        "orcamento_envelope_linhas",
        sa.Column(
            "id",
            postgresql.UUID(as_uuid=True),
            primary_key=True,
            server_default=sa.text("gen_random_uuid()"),
        ),
        sa.Column(
            "envelope_id",
            sa.String(64),
            sa.ForeignKey("orcamento_envelopes.id", ondelete="CASCADE"),
            nullable=False,
        ),
        sa.Column("ordem", sa.Integer(), nullable=False, server_default="0"),
        sa.Column("tema", sa.String(255)),
        sa.Column("rubrica", sa.String(64)),
        sa.Column("ano", sa.Integer()),
        sa.Column("valor", sa.Numeric(16, 2), nullable=False, server_default="0"),
    )
    op.create_index(
        "ix_orcamento_envelope_linhas_envelope_id", "orcamento_envelope_linhas", ["envelope_id"]
    )

    for nome, tipo in COLUNAS_REPASSES:
        op.add_column("repasses", sa.Column(nome, tipo, nullable=True))
    op.create_index(
        "uq_repasses_rede_chave",
        "repasses",
        ["rede_id", "chave"],
        unique=True,
        postgresql_where=sa.text("chave IS NOT NULL"),
    )


def downgrade() -> None:
    op.drop_index("uq_repasses_rede_chave", table_name="repasses")
    for nome, _ in reversed(COLUNAS_REPASSES):
        op.drop_column("repasses", nome)
    op.drop_table("orcamento_envelope_linhas")
    op.drop_table("orcamento_envelopes")
