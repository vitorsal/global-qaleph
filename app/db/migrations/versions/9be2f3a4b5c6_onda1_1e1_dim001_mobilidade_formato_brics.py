"""onda1_1e1_dim001_mobilidade_formato_brics

Onda 1 - Passo 1.E.1 (DIM-001):
Atualiza diagnostico_mobilidade e bolsas_mobilidade com suporte a formato
(presencial, virtual, hibrido), flag is_brics e mantenedora, além de
CHECK constraints de categoria de beneficiário e ano de referência.
Atualiza a view bolsas.

Revision ID: 9be2f3a4b5c6
Revises: 8ad1e2f3a4b5
Create Date: 2026-11-18 13:55:00.000000
"""

from typing import Sequence, Union

from alembic import op
from sqlalchemy import text

revision: str = "9be2f3a4b5c6"
down_revision: Union[str, Sequence[str], None] = "8ad1e2f3a4b5"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    conn = op.get_bind()

    conn.execute(
        text(
            """
            ALTER TABLE diagnostico_mobilidade
                ADD COLUMN IF NOT EXISTS is_brics BOOLEAN NOT NULL DEFAULT false,
                ADD COLUMN IF NOT EXISTS formato VARCHAR(12) NOT NULL DEFAULT 'presencial',
                ADD COLUMN IF NOT EXISTS mantenedora VARCHAR(128);
            """
        )
    )

    conn.execute(
        text(
            """
            ALTER TABLE diagnostico_mobilidade
                DROP CONSTRAINT IF EXISTS ck_diag_mob_formato;
            ALTER TABLE diagnostico_mobilidade
                ADD CONSTRAINT ck_diag_mob_formato
                CHECK (formato IN ('presencial', 'virtual', 'hibrido'));

            ALTER TABLE diagnostico_mobilidade
                DROP CONSTRAINT IF EXISTS ck_diag_mob_categoria;
            ALTER TABLE diagnostico_mobilidade
                ADD CONSTRAINT ck_diag_mob_categoria
                CHECK (
                    categoria_beneficiario IS NULL
                    OR categoria_beneficiario IN (
                        'pos_graduando', 'docente', 'pesquisador', 'gestor', 'tecnico'
                    )
                );

            ALTER TABLE diagnostico_mobilidade
                DROP CONSTRAINT IF EXISTS ck_diag_mob_ano;
            ALTER TABLE diagnostico_mobilidade
                ADD CONSTRAINT ck_diag_mob_ano
                CHECK (ano_referencia IS NULL OR ano_referencia BETWEEN 2017 AND 2024);
            """
        )
    )

    conn.execute(
        text(
            """
            ALTER TABLE bolsas_mobilidade
                ADD COLUMN IF NOT EXISTS formato VARCHAR(12) NOT NULL DEFAULT 'presencial';
            """
        )
    )

    conn.execute(
        text(
            """
            ALTER TABLE bolsas_mobilidade
                DROP CONSTRAINT IF EXISTS ck_bolsas_formato;
            ALTER TABLE bolsas_mobilidade
                ADD CONSTRAINT ck_bolsas_formato
                CHECK (formato IN ('presencial', 'virtual', 'hibrido'));

            ALTER TABLE bolsas_mobilidade
                DROP CONSTRAINT IF EXISTS ck_bolsas_categoria;
            ALTER TABLE bolsas_mobilidade
                ADD CONSTRAINT ck_bolsas_categoria
                CHECK (
                    categoria_beneficiario IS NULL
                    OR categoria_beneficiario IN (
                        'pos_graduando', 'docente', 'pesquisador', 'gestor', 'tecnico'
                    )
                );
            """
        )
    )

    conn.execute(text("CREATE OR REPLACE VIEW bolsas AS SELECT * FROM bolsas_mobilidade;"))


def downgrade() -> None:
    conn = op.get_bind()

    conn.execute(text("DROP VIEW IF EXISTS bolsas;"))

    conn.execute(
        text(
            """
            ALTER TABLE bolsas_mobilidade
                DROP CONSTRAINT IF EXISTS ck_bolsas_categoria,
                DROP CONSTRAINT IF EXISTS ck_bolsas_formato,
                DROP COLUMN IF EXISTS formato;
            """
        )
    )

    conn.execute(text("CREATE OR REPLACE VIEW bolsas AS SELECT * FROM bolsas_mobilidade;"))

    conn.execute(
        text(
            """
            ALTER TABLE diagnostico_mobilidade
                DROP CONSTRAINT IF EXISTS ck_diag_mob_ano,
                DROP CONSTRAINT IF EXISTS ck_diag_mob_categoria,
                DROP CONSTRAINT IF EXISTS ck_diag_mob_formato,
                DROP COLUMN IF EXISTS mantenedora,
                DROP COLUMN IF EXISTS formato,
                DROP COLUMN IF EXISTS is_brics;
            """
        )
    )
