"""acordos_cooperacao_fonte_externa

Adiciona coluna `fonte_externa_id` e índice único parcial em
`acordos_cooperacao` para deduplicação de acordos importados do DOU.

Revision ID: 29f6a7b8c9d0
Revises: 28e5f6a7b8c9
Create Date: 2026-11-19 20:50:00.000000
"""

from typing import Sequence, Union

import sqlalchemy as sa
from alembic import op
from sqlalchemy import text

revision: str = "29f6a7b8c9d0"
down_revision: Union[str, Sequence[str], None] = "28e5f6a7b8c9"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None

TABELA = "acordos_cooperacao"
COLUNA = "fonte_externa_id"
INDICE = "uq_acordos_cooperacao_fonte_externa"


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


def _indice_existe(conn, indice: str) -> bool:
    return (
        conn.execute(
            text(
                """
                SELECT 1
                FROM pg_indexes
                WHERE schemaname = 'public'
                  AND indexname = :indice
                """
            ),
            {"indice": indice},
        ).scalar()
        is not None
    )


def upgrade() -> None:
    conn = op.get_bind()
    if not _coluna_existe(conn, TABELA, COLUNA):
        op.add_column(TABELA, sa.Column(COLUNA, sa.String(length=120), nullable=True))

    if not _indice_existe(conn, INDICE):
        op.create_index(
            INDICE,
            TABELA,
            ["rede_id", "instituicao_id", COLUNA],
            unique=True,
            postgresql_where=sa.text("fonte_externa_id IS NOT NULL"),
        )


def downgrade() -> None:
    conn = op.get_bind()
    if _indice_existe(conn, INDICE):
        op.drop_index(INDICE, table_name=TABELA)
    if _coluna_existe(conn, TABELA, COLUNA):
        op.drop_column(TABELA, COLUNA)
