"""onda1_1b1_gc001_diagnostico_ies_regiao

Onda 1 - Passo 1.B.1 (GC-001):
Adiciona regiao, uf_sede e municipio_sede em diagnostico_ies, faz backfill
a partir de uf/municipio, garante unicidade de is_coordenadora por rede_id,
aplica CHECK constraint ck_diagnostico_ies_regiao e recria a view
instituicoes_rede.

Revision ID: a0b1c2d3e4f5
Revises: 9d0e1f2a3b4c
Create Date: 2026-11-18 09:20:00.000000
"""

from typing import Sequence, Union

from alembic import op
from sqlalchemy import text

revision: str = "a0b1c2d3e4f5"
down_revision: Union[str, Sequence[str], None] = "9d0e1f2a3b4c"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    conn = op.get_bind()

    conn.execute(
        text(
            """
            ALTER TABLE diagnostico_ies
                ADD COLUMN IF NOT EXISTS regiao VARCHAR(12),
                ADD COLUMN IF NOT EXISTS uf_sede VARCHAR(2),
                ADD COLUMN IF NOT EXISTS municipio_sede VARCHAR(255);
            """
        )
    )

    conn.execute(
        text(
            """
            UPDATE diagnostico_ies
            SET uf_sede = UPPER(BTRIM(uf))
            WHERE uf_sede IS NULL
              AND uf IS NOT NULL
              AND BTRIM(uf) <> '';
            """
        )
    )

    conn.execute(
        text(
            """
            UPDATE diagnostico_ies
            SET municipio_sede = BTRIM(municipio)
            WHERE municipio_sede IS NULL
              AND municipio IS NOT NULL
              AND BTRIM(municipio) <> '';
            """
        )
    )

    conn.execute(
        text(
            """
            UPDATE diagnostico_ies
            SET regiao = CASE COALESCE(uf_sede, UPPER(BTRIM(uf)))
                WHEN 'AC' THEN 'NORTE'
                WHEN 'AP' THEN 'NORTE'
                WHEN 'AM' THEN 'NORTE'
                WHEN 'PA' THEN 'NORTE'
                WHEN 'RO' THEN 'NORTE'
                WHEN 'RR' THEN 'NORTE'
                WHEN 'TO' THEN 'NORTE'
                WHEN 'AL' THEN 'NORDESTE'
                WHEN 'BA' THEN 'NORDESTE'
                WHEN 'CE' THEN 'NORDESTE'
                WHEN 'MA' THEN 'NORDESTE'
                WHEN 'PB' THEN 'NORDESTE'
                WHEN 'PE' THEN 'NORDESTE'
                WHEN 'PI' THEN 'NORDESTE'
                WHEN 'RN' THEN 'NORDESTE'
                WHEN 'SE' THEN 'NORDESTE'
                WHEN 'DF' THEN 'CENTRO_OESTE'
                WHEN 'GO' THEN 'CENTRO_OESTE'
                WHEN 'MT' THEN 'CENTRO_OESTE'
                WHEN 'MS' THEN 'CENTRO_OESTE'
                WHEN 'ES' THEN 'SUDESTE'
                WHEN 'MG' THEN 'SUDESTE'
                WHEN 'RJ' THEN 'SUDESTE'
                WHEN 'SP' THEN 'SUDESTE'
                WHEN 'PR' THEN 'SUL'
                WHEN 'RS' THEN 'SUL'
                WHEN 'SC' THEN 'SUL'
                ELSE regiao
            END
            WHERE regiao IS NULL;
            """
        )
    )

    conn.execute(
        text(
            """
            UPDATE diagnostico_ies
            SET regiao = NULL
            WHERE regiao IS NOT NULL
              AND regiao NOT IN ('NORTE', 'NORDESTE', 'CENTRO_OESTE', 'SUDESTE', 'SUL');
            """
        )
    )

    conn.execute(
        text(
            """
            WITH ranked AS (
                SELECT
                    ctid,
                    ROW_NUMBER() OVER (
                        PARTITION BY rede_id
                        ORDER BY
                            CASE WHEN LOWER(COALESCE(papel, '')) = 'coordenadora' THEN 0 ELSE 1 END,
                            ies ASC NULLS LAST,
                            ctid ASC
                    ) AS rn
                FROM diagnostico_ies
                WHERE is_coordenadora IS TRUE
            )
            UPDATE diagnostico_ies d
            SET is_coordenadora = FALSE
            FROM ranked r
            WHERE d.ctid = r.ctid
              AND r.rn > 1;
            """
        )
    )

    conn.execute(
        text(
            "ALTER TABLE diagnostico_ies DROP CONSTRAINT IF EXISTS ck_diagnostico_ies_regiao;"
        )
    )
    conn.execute(
        text(
            """
            ALTER TABLE diagnostico_ies ADD CONSTRAINT ck_diagnostico_ies_regiao
                CHECK (regiao IS NULL OR regiao IN ('NORTE', 'NORDESTE', 'CENTRO_OESTE', 'SUDESTE', 'SUL'));
            """
        )
    )

    conn.execute(
        text(
            """
            CREATE UNIQUE INDEX IF NOT EXISTS uq_diagnostico_ies_coordenadora
                ON diagnostico_ies(rede_id)
                WHERE is_coordenadora;
            """
        )
    )

    conn.execute(
        text("CREATE OR REPLACE VIEW instituicoes_rede AS SELECT * FROM diagnostico_ies;")
    )


def downgrade() -> None:
    conn = op.get_bind()

    conn.execute(text("DROP VIEW IF EXISTS instituicoes_rede;"))
    conn.execute(text("DROP INDEX IF EXISTS uq_diagnostico_ies_coordenadora;"))
    conn.execute(
        text(
            "ALTER TABLE diagnostico_ies DROP CONSTRAINT IF EXISTS ck_diagnostico_ies_regiao;"
        )
    )
    conn.execute(
        text(
            """
            ALTER TABLE diagnostico_ies
                DROP COLUMN IF EXISTS municipio_sede,
                DROP COLUMN IF EXISTS uf_sede,
                DROP COLUMN IF EXISTS regiao;
            """
        )
    )
    conn.execute(
        text("CREATE OR REPLACE VIEW instituicoes_rede AS SELECT * FROM diagnostico_ies;")
    )
