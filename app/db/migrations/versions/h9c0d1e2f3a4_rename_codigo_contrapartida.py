"""rename_codigo_contrapartida

Renomeia a coluna codigo_contrapartida_gaia para codigo_contrapartida na tabela
contrapartidas (padronização sem nome de cliente no código).

Revision ID: h9c0d1e2f3a4
Revises: g8b9c0d1e2f3
Create Date: 2026-11-16 18:06:00.000000
"""

from typing import Sequence, Union

from alembic import op

revision: str = "h9c0d1e2f3a4"
down_revision: Union[str, Sequence[str], None] = "g8b9c0d1e2f3"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.execute(
        """
        DO $$
        BEGIN
            IF EXISTS (
                SELECT 1 FROM information_schema.columns
                WHERE table_name = 'contrapartidas' AND column_name = 'codigo_contrapartida_gaia'
            ) THEN
                ALTER TABLE contrapartidas RENAME COLUMN codigo_contrapartida_gaia TO codigo_contrapartida;
            END IF;
        END $$;
        """
    )
    op.execute("DROP INDEX IF EXISTS ix_contrapartidas_codigo;")
    op.execute(
        "CREATE INDEX IF NOT EXISTS ix_contrapartidas_codigo "
        "ON contrapartidas (rede_id, ies, exercicio, codigo_contrapartida);"
    )


def downgrade() -> None:
    op.execute(
        """
        DO $$
        BEGIN
            IF EXISTS (
                SELECT 1 FROM information_schema.columns
                WHERE table_name = 'contrapartidas' AND column_name = 'codigo_contrapartida'
            ) THEN
                ALTER TABLE contrapartidas RENAME COLUMN codigo_contrapartida TO codigo_contrapartida_gaia;
            END IF;
        END $$;
        """
    )
