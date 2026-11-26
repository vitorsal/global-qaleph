"""onda7_reunioes_checkpoints_anexos

Suporte completo a checkpoints (semestral e trimestral por tema) na tabela
`reunioes` e múltiplos comprovantes por reunião na tabela `reuniao_anexos`.

Revision ID: d1y2z3a4b5c6
Revises: c0x1y2z3a4b5
Create Date: 2026-11-26 12:00:00.000000
"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op
from sqlalchemy import text
from sqlalchemy.dialects import postgresql


revision: str = "d1y2z3a4b5c6"
down_revision: str | Sequence[str] | None = "c0x1y2z3a4b5"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def _coluna_existe(conn, tabela: str, coluna: str) -> bool:
    return (
        conn.execute(
            text(
                """
                SELECT 1
                FROM information_schema.columns
                WHERE table_schema = 'public'
                  AND table_name = :tabela
                  AND column_name = :coluna
                """
            ),
            {"tabela": tabela, "coluna": coluna},
        ).scalar()
        is not None
    )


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


def _constraint_existe(conn, nome: str) -> bool:
    return (
        conn.execute(
            text("SELECT 1 FROM pg_constraint WHERE conname = :nome"),
            {"nome": nome},
        ).scalar()
        is not None
    )


def upgrade() -> None:
    conn = op.get_bind()

    if not _coluna_existe(conn, "reunioes", "tipo_reuniao"):
        op.add_column(
            "reunioes",
            sa.Column(
                "tipo_reuniao",
                sa.String(length=48),
                nullable=True,
                server_default="ordinaria",
            ),
        )
    if not _coluna_existe(conn, "reunioes", "periodo_referencia"):
        op.add_column(
            "reunioes",
            sa.Column("periodo_referencia", sa.String(length=24), nullable=True),
        )
    if not _coluna_existe(conn, "reunioes", "url_gravacao"):
        op.add_column(
            "reunioes",
            sa.Column("url_gravacao", sa.String(length=1024), nullable=True),
        )

    if not _constraint_existe(conn, "ck_reunioes_tipo"):
        op.create_check_constraint(
            "ck_reunioes_tipo",
            "reunioes",
            "tipo_reuniao IS NULL OR tipo_reuniao IN ("
            "'ordinaria', 'extraordinaria', 'checkpoint_semestral', "
            "'checkpoint_trimestral_tema', 'comite_internacionalizacao')",
        )

    if not _tabela_existe(conn, "reuniao_anexos"):
        op.create_table(
            "reuniao_anexos",
            sa.Column(
                "id",
                postgresql.UUID(as_uuid=True),
                primary_key=True,
                server_default=text("gen_random_uuid()"),
            ),
            sa.Column(
                "rede_id",
                sa.String(),
                sa.ForeignKey("painel_config.rede_id", ondelete="CASCADE"),
                nullable=False,
            ),
            sa.Column(
                "reuniao_id",
                postgresql.UUID(as_uuid=True),
                sa.ForeignKey("reunioes.id", ondelete="CASCADE"),
                nullable=False,
            ),
            sa.Column(
                "arquivo_id",
                postgresql.UUID(as_uuid=True),
                sa.ForeignKey("arquivos.id", ondelete="CASCADE"),
                nullable=False,
            ),
            sa.Column(
                "tipo_anexo",
                sa.String(length=48),
                nullable=False,
                server_default="outro",
            ),
            sa.Column("descricao", sa.String(length=255), nullable=True),
            sa.Column(
                "criado_em",
                sa.DateTime(timezone=True),
                nullable=True,
                server_default=text("NOW()"),
            ),
            sa.CheckConstraint(
                "tipo_anexo IN ('ata_assinada', 'lista_presenca', 'apresentacao', 'painel_previo', 'outro')",
                name="ck_reuniao_anexos_tipo",
            ),
        )

    op.execute(
        "CREATE INDEX IF NOT EXISTS ix_reuniao_anexos_rede ON reuniao_anexos (rede_id);"
    )
    op.execute(
        "CREATE INDEX IF NOT EXISTS ix_reuniao_anexos_reuniao ON reuniao_anexos (reuniao_id);"
    )


def downgrade() -> None:
    conn = op.get_bind()
    op.execute("DROP INDEX IF EXISTS ix_reuniao_anexos_reuniao;")
    op.execute("DROP INDEX IF EXISTS ix_reuniao_anexos_rede;")
    if _tabela_existe(conn, "reuniao_anexos"):
        op.drop_table("reuniao_anexos")
    if _constraint_existe(conn, "ck_reunioes_tipo"):
        op.drop_constraint("ck_reunioes_tipo", "reunioes", type_="check")
    if _coluna_existe(conn, "reunioes", "url_gravacao"):
        op.drop_column("reunioes", "url_gravacao")
    if _coluna_existe(conn, "reunioes", "periodo_referencia"):
        op.drop_column("reunioes", "periodo_referencia")
    if _coluna_existe(conn, "reunioes", "tipo_reuniao"):
        op.drop_column("reunioes", "tipo_reuniao")
