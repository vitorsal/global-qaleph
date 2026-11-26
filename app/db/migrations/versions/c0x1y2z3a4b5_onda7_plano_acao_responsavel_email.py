"""onda7_plano_acao_responsavel_email

Adiciona coluna opcional `responsavel_email` na tabela `plano_acao`
com índice `(rede_id, responsavel_email)` e normalização em minúsculas,
para habilitar o envio de avisos e o vínculo de edição pelo responsável da ação.

Revision ID: c0x1y2z3a4b5
Revises: b9w0x1y2z3a4
Create Date: 2026-11-26 11:00:00.000000
"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op
from sqlalchemy import text


revision: str = "c0x1y2z3a4b5"
down_revision: str | Sequence[str] | None = "b9w0x1y2z3a4"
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


def _constraint_existe(conn, nome: str) -> bool:
    return (
        conn.execute(
            text(
                """
                SELECT 1
                FROM pg_constraint
                WHERE conname = :nome
                """
            ),
            {"nome": nome},
        ).scalar()
        is not None
    )


def upgrade() -> None:
    conn = op.get_bind()
    if not _coluna_existe(conn, "plano_acao", "responsavel_email"):
        op.add_column(
            "plano_acao",
            sa.Column("responsavel_email", sa.String(length=255), nullable=True),
        )
    op.execute(
        "CREATE INDEX IF NOT EXISTS ix_plano_acao_rede_responsavel_email "
        "ON plano_acao (rede_id, responsavel_email);"
    )
    if not _constraint_existe(conn, "ck_plano_acao_responsavel_email_lower"):
        op.create_check_constraint(
            "ck_plano_acao_responsavel_email_lower",
            "plano_acao",
            "responsavel_email IS NULL OR responsavel_email = LOWER(responsavel_email)",
        )


def downgrade() -> None:
    conn = op.get_bind()
    if _constraint_existe(conn, "ck_plano_acao_responsavel_email_lower"):
        op.drop_constraint("ck_plano_acao_responsavel_email_lower", "plano_acao", type_="check")
    op.execute("DROP INDEX IF EXISTS ix_plano_acao_rede_responsavel_email;")
    if _coluna_existe(conn, "plano_acao", "responsavel_email"):
        op.drop_column("plano_acao", "responsavel_email")
