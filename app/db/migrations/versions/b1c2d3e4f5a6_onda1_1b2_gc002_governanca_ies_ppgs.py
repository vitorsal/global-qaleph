"""onda1_1b2_gc002_governanca_ies_ppgs

Onda 1 - Passo 1.B.2 (GC-002):
Adiciona ppgs_nota_3, ppgs_nota_4 e ppgs_total_porte em governanca_ies,
normaliza valores não negativos, faz backfill do total de porte e aplica
CHECK constraint ck_governanca_ies_ppgs_notas_3_4.

Revision ID: b1c2d3e4f5a6
Revises: a0b1c2d3e4f5
Create Date: 2026-11-18 09:20:00.000000
"""

from typing import Sequence, Union

from alembic import op
from sqlalchemy import text

revision: str = "b1c2d3e4f5a6"
down_revision: Union[str, Sequence[str], None] = "a0b1c2d3e4f5"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    conn = op.get_bind()

    conn.execute(
        text(
            """
            ALTER TABLE governanca_ies
                ADD COLUMN IF NOT EXISTS ppgs_nota_3 INTEGER DEFAULT 0,
                ADD COLUMN IF NOT EXISTS ppgs_nota_4 INTEGER DEFAULT 0,
                ADD COLUMN IF NOT EXISTS ppgs_total_porte INTEGER DEFAULT 0;
            """
        )
    )

    conn.execute(
        text(
            """
            UPDATE governanca_ies
            SET ppgs_nota_3 = GREATEST(COALESCE(ppgs_nota_3, 0), 0),
                ppgs_nota_4 = GREATEST(COALESCE(ppgs_nota_4, 0), 0);
            """
        )
    )

    conn.execute(
        text(
            """
            UPDATE governanca_ies
            SET ppgs_total_porte = COALESCE(ppgs_nota_3, 0)
                + COALESCE(ppgs_nota_4, 0)
                + COALESCE(ppgs_nota_5, 0)
                + COALESCE(ppgs_nota_6, 0)
                + COALESCE(ppgs_nota_7, 0)
            WHERE ppgs_total_porte IS NULL OR ppgs_total_porte = 0;
            """
        )
    )

    conn.execute(
        text(
            "ALTER TABLE governanca_ies DROP CONSTRAINT IF EXISTS ck_governanca_ies_ppgs_notas_3_4;"
        )
    )
    conn.execute(
        text(
            """
            ALTER TABLE governanca_ies ADD CONSTRAINT ck_governanca_ies_ppgs_notas_3_4
                CHECK (ppgs_nota_3 >= 0 AND ppgs_nota_4 >= 0);
            """
        )
    )


def downgrade() -> None:
    conn = op.get_bind()

    conn.execute(
        text(
            "ALTER TABLE governanca_ies DROP CONSTRAINT IF EXISTS ck_governanca_ies_ppgs_notas_3_4;"
        )
    )
    conn.execute(
        text(
            """
            ALTER TABLE governanca_ies
                DROP COLUMN IF EXISTS ppgs_total_porte,
                DROP COLUMN IF EXISTS ppgs_nota_4,
                DROP COLUMN IF EXISTS ppgs_nota_3;
            """
        )
    )
