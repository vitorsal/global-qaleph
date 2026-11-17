"""onda0_gc011_painel_config_date

Onda 0 - Passo 0.5 (GC-011):
Converte `painel_config.periodo_inicio` e `painel_config.periodo_fim` de
`String` para `Date`, tolerando valores nos formatos `AAAA-MM` e `AAAA-MM-DD`.

Revision ID: 4e5f6a7b8c9d
Revises: 3d4e5f6a7b8c
Create Date: 2026-11-17 17:00:00.000000
"""

from typing import Sequence, Union

from alembic import op

revision: str = "4e5f6a7b8c9d"
down_revision: Union[str, Sequence[str], None] = "3d4e5f6a7b8c"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def _alter_to_date(col: str) -> str:
    return f"""
    ALTER TABLE painel_config
    ALTER COLUMN {col} TYPE DATE USING (
        CASE
            WHEN {col} IS NULL OR TRIM({col}) = '' THEN NULL
            WHEN TRIM({col}) ~ '^\\d{{4}}-\\d{{2}}-\\d{{2}}$' THEN TRIM({col})::date
            WHEN TRIM({col}) ~ '^\\d{{4}}-\\d{{2}}$' THEN (TRIM({col}) || '-01')::date
            ELSE NULL
        END
    );
    """


def upgrade() -> None:
    op.execute(_alter_to_date("periodo_inicio"))
    op.execute(_alter_to_date("periodo_fim"))


def downgrade() -> None:
    op.execute(
        """
        ALTER TABLE painel_config
        ALTER COLUMN periodo_inicio TYPE VARCHAR(32) USING to_char(periodo_inicio, 'YYYY-MM-DD'),
        ALTER COLUMN periodo_fim TYPE VARCHAR(32) USING to_char(periodo_fim, 'YYYY-MM-DD');
        """
    )
