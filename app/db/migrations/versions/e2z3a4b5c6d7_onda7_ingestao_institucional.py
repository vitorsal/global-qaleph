"""onda7_ingestao_institucional

Cria tabela `ingestao_institucional` para ingestão ampla por IES (toda a universidade)
de fontes abertas (Sucupira/Observatório, CKAN CAPES, OpenAlex, DOU, Periódicos CAPES)
com classificação automática contra `tema_ppg` sem contaminar cálculos oficiais da Rede.

Revision ID: e2z3a4b5c6d7
Revises: d1y2z3a4b5c6
Create Date: 2026-11-26 12:20:00.000000
"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op
from sqlalchemy import text
from sqlalchemy.dialects import postgresql


revision: str = "e2z3a4b5c6d7"
down_revision: str | Sequence[str] | None = "d1y2z3a4b5c6"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def _tabela_existe(conn, tabela: str) -> bool:
    return (
        conn.execute(
            text(
                """
                SELECT 1
                FROM information_schema.tables
                WHERE table_schema = 'public'
                  AND table_name = :tabela
                """
            ),
            {"tabela": tabela},
        ).scalar()
        is not None
    )


def upgrade() -> None:
    conn = op.get_bind()
    if not _tabela_existe(conn, "ingestao_institucional"):
        op.create_table(
            "ingestao_institucional",
            sa.Column(
                "id",
                postgresql.UUID(as_uuid=True),
                primary_key=True,
                server_default=text("gen_random_uuid()"),
            ),
            sa.Column(
                "rede_id",
                sa.String(length=64),
                sa.ForeignKey("painel_config.rede_id", ondelete="CASCADE"),
                nullable=False,
            ),
            sa.Column("ies", sa.String(length=64), nullable=False),
            sa.Column("fonte", sa.String(length=48), nullable=False),
            sa.Column("categoria", sa.String(length=48), nullable=False),
            sa.Column("chave_externa", sa.String(length=255), nullable=False),
            sa.Column("ano_referencia", sa.Integer(), nullable=True),
            sa.Column("codigo_ppg", sa.String(length=64), nullable=True),
            sa.Column(
                "pertence_rede",
                sa.Boolean(),
                nullable=False,
                server_default=text("false"),
            ),
            sa.Column(
                "tema_id",
                postgresql.UUID(as_uuid=True),
                sa.ForeignKey("tema.id", ondelete="SET NULL"),
                nullable=True,
            ),
            sa.Column(
                "status_triagem",
                sa.String(length=32),
                nullable=False,
                server_default="geral_ies",
            ),
            sa.Column("titulo", sa.String(length=512), nullable=True),
            sa.Column(
                "dados",
                postgresql.JSONB(),
                nullable=False,
                server_default=text("'{}'::jsonb"),
            ),
            sa.Column(
                "coletado_em",
                sa.DateTime(timezone=True),
                nullable=True,
                server_default=text("NOW()"),
            ),
            sa.Column(
                "atualizado_em",
                sa.DateTime(timezone=True),
                nullable=True,
                server_default=text("NOW()"),
            ),
            sa.CheckConstraint(
                "status_triagem IN ('auto_rede', 'geral_ies', 'pendente_triagem', 'promovido', 'descartado')",
                name="ck_ingestao_institucional_status",
            ),
        )

    op.execute(
        "CREATE UNIQUE INDEX IF NOT EXISTS uq_ingestao_institucional_chave "
        "ON ingestao_institucional (rede_id, ies, fonte, categoria, chave_externa);"
    )
    op.execute(
        "CREATE INDEX IF NOT EXISTS ix_ingestao_institucional_rede_cat "
        "ON ingestao_institucional (rede_id, fonte, categoria, status_triagem);"
    )
    op.execute(
        "CREATE INDEX IF NOT EXISTS ix_ingestao_institucional_ppg "
        "ON ingestao_institucional (rede_id, codigo_ppg);"
    )


def downgrade() -> None:
    conn = op.get_bind()
    op.execute("DROP INDEX IF EXISTS ix_ingestao_institucional_ppg;")
    op.execute("DROP INDEX IF EXISTS ix_ingestao_institucional_rede_cat;")
    op.execute("DROP INDEX IF EXISTS uq_ingestao_institucional_chave;")
    if _tabela_existe(conn, "ingestao_institucional"):
        op.drop_table("ingestao_institucional")
