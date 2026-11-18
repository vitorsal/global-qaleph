"""onda5_56_diagnostico_ies_drop_jsonb_redundantes

Onda 5 - Passo 5.6 (ARQ-003):
Consolida infraestrutura institucional e notas de PPG em fonte única
(governanca_ies e tema_ppg), removendo os JSONB redundantes de diagnostico_ies:
  - ppgs
  - infraestrutura
  - governanca_institucional
  - nao_possui

Revision ID: 28e5f6a7b8c9
Revises: 27d4e5f6a7b8
Create Date: 2026-11-18 16:15:00.000000
"""

from typing import Sequence, Union

import sqlalchemy as sa
from alembic import op
from sqlalchemy import text
from sqlalchemy.dialects import postgresql

revision: str = "28e5f6a7b8c9"
down_revision: Union[str, Sequence[str], None] = "27d4e5f6a7b8"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None

COLUNAS_JSONB_REDUNDANTES: tuple[str, ...] = (
    "ppgs",
    "infraestrutura",
    "governanca_institucional",
    "nao_possui",
)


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
    for col in COLUNAS_JSONB_REDUNDANTES:
        if _coluna_existe(conn, "diagnostico_ies", col):
            op.drop_column("diagnostico_ies", col)


def downgrade() -> None:
    conn = op.get_bind()
    for col in COLUNAS_JSONB_REDUNDANTES:
        if not _coluna_existe(conn, "diagnostico_ies", col):
            op.add_column(
                "diagnostico_ies",
                sa.Column(col, postgresql.JSONB(astext_type=sa.Text()), nullable=True),
            )
