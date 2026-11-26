"""onda7_tema_drop_jsonb_ppgs

Remove a coluna JSONB legada `tema.ppgs` (substituída pela tabela
relacional `tema_ppg` com vínculo por `tema_id UUID`).

Revision ID: b9w0x1y2z3a4
Revises: a8v9w0x1y2z3
Create Date: 2026-11-26 09:00:00.000000
"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op
from sqlalchemy import text
from sqlalchemy.dialects import postgresql


revision: str = "b9w0x1y2z3a4"
down_revision: str | Sequence[str] | None = "a8v9w0x1y2z3"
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


def upgrade() -> None:
    conn = op.get_bind()
    if _coluna_existe(conn, "tema", "ppgs"):
        op.drop_column("tema", "ppgs")


def downgrade() -> None:
    conn = op.get_bind()
    if not _coluna_existe(conn, "tema", "ppgs"):
        op.add_column(
            "tema",
            sa.Column("ppgs", postgresql.JSONB(astext_type=sa.Text()), nullable=True),
        )
