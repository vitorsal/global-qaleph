"""onda1_1d2_bol002_bolsas_duracao

Onda 1 - Passo 1.D.2 (BOL-002):
Impõe faixas normativas de duração por modalidade em bolsas_mobilidade:
  - Sanitiza eventuais registros fora de faixa antes de aplicar a constraint.
  - Adiciona CHECK constraint ck_bolsas_duracao_modalidade.

Revision ID: 68b9c0d1e2f3
Revises: 57a8b9c0d1e2
Create Date: 2026-11-18 13:46:00.000000
"""

from typing import Sequence, Union

from alembic import op
from sqlalchemy import text

revision: str = "68b9c0d1e2f3"
down_revision: Union[str, Sequence[str], None] = "57a8b9c0d1e2"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    conn = op.get_bind()

    conn.execute(
        text(
            """
            UPDATE bolsas_mobilidade
            SET duracao_meses = NULL
            WHERE modalidade IN ('DOUTORADO_SANDUICHE_EXTERIOR', 'DOUTORADO_SANDUICHE')
              AND duracao_meses IS NOT NULL
              AND (duracao_meses < 4 OR duracao_meses > 9);

            UPDATE bolsas_mobilidade
            SET duracao_meses = NULL
            WHERE modalidade IN ('PROFESSOR_VISITANTE_SENIOR', 'PROFESSOR_VISITANTE_JUNIOR', 'PROFESSOR_VISITANTE_OUT')
              AND duracao_meses IS NOT NULL
              AND (duracao_meses < 2 OR duracao_meses > 10);

            UPDATE bolsas_mobilidade
            SET duracao_dias = NULL
            WHERE modalidade IN ('CAPACITACAO_CURTA_DURACAO', 'CAPACITACAO_CURTA')
              AND duracao_dias IS NOT NULL
              AND (duracao_dias < 15 OR duracao_dias > 90);

            UPDATE bolsas_mobilidade
            SET duracao_meses = NULL
            WHERE modalidade IN ('PROFESSOR_VISITANTE_BRASIL', 'PROFESSOR_VISITANTE_IN')
              AND duracao_meses IS NOT NULL
              AND (duracao_meses < 0.5 OR duracao_meses > 12);

            UPDATE bolsas_mobilidade
            SET duracao_meses = NULL
            WHERE modalidade IN ('JOVEM_TALENTO_BRASIL', 'POS_DOUTORADO_BRASIL', 'JOVEM_TALENTO', 'POS_DOC_IN')
              AND duracao_meses IS NOT NULL
              AND (duracao_meses < 6 OR duracao_meses > 12);

            UPDATE bolsas_mobilidade
            SET duracao_meses = NULL
            WHERE modalidade = 'DOUTORADO_SANDUICHE_BRASIL'
              AND duracao_meses IS NOT NULL
              AND (duracao_meses < 6 OR duracao_meses > 10);
            """
        )
    )

    conn.execute(
        text(
            """
            ALTER TABLE bolsas_mobilidade
                DROP CONSTRAINT IF EXISTS ck_bolsas_duracao_modalidade;
            ALTER TABLE bolsas_mobilidade
                ADD CONSTRAINT ck_bolsas_duracao_modalidade
                CHECK (
                    (modalidade IN ('DOUTORADO_SANDUICHE_EXTERIOR', 'DOUTORADO_SANDUICHE') AND (duracao_meses IS NULL OR duracao_meses BETWEEN 4 AND 9))
                    OR (modalidade IN ('PROFESSOR_VISITANTE_SENIOR', 'PROFESSOR_VISITANTE_JUNIOR', 'PROFESSOR_VISITANTE_OUT') AND (duracao_meses IS NULL OR duracao_meses BETWEEN 2 AND 10))
                    OR (modalidade IN ('CAPACITACAO_CURTA_DURACAO', 'CAPACITACAO_CURTA') AND (duracao_dias IS NULL OR duracao_dias BETWEEN 15 AND 90))
                    OR (modalidade IN ('PROFESSOR_VISITANTE_BRASIL', 'PROFESSOR_VISITANTE_IN') AND (duracao_meses IS NULL OR duracao_meses BETWEEN 0.5 AND 12))
                    OR (modalidade IN ('JOVEM_TALENTO_BRASIL', 'POS_DOUTORADO_BRASIL', 'JOVEM_TALENTO', 'POS_DOC_IN') AND (duracao_meses IS NULL OR duracao_meses BETWEEN 6 AND 12))
                    OR (modalidade = 'DOUTORADO_SANDUICHE_BRASIL' AND (duracao_meses IS NULL OR duracao_meses BETWEEN 6 AND 10))
                );
            """
        )
    )


def downgrade() -> None:
    conn = op.get_bind()

    conn.execute(
        text(
            """
            ALTER TABLE bolsas_mobilidade
                DROP CONSTRAINT IF EXISTS ck_bolsas_duracao_modalidade;
            """
        )
    )
