"""onda1_1d1_bol001_bolsas_modalidade_fluxo

Onda 1 - Passo 1.D.1 (BOL-001):
Padroniza modalidades e consistência modalidade x tipo_fluxo em bolsas_mobilidade:
  - Normaliza valores legados de pós-doutorado para POS_DOUTORADO_BRASIL (tipo_fluxo = 'IN').
  - Adiciona CHECK constraints ck_bolsas_modalidade e ck_bolsas_modalidade_fluxo
    (incluindo valores legados transitoriamente conforme Garantia #4 até Onda 2/5).

Revision ID: 57a8b9c0d1e2
Revises: 46f7a8b9c0d1
Create Date: 2026-11-18 13:45:00.000000
"""

from typing import Sequence, Union

from alembic import op
from sqlalchemy import text

revision: str = "57a8b9c0d1e2"
down_revision: Union[str, Sequence[str], None] = "46f7a8b9c0d1"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    conn = op.get_bind()

    conn.execute(
        text(
            """
            UPDATE bolsas_mobilidade
            SET modalidade = 'POS_DOUTORADO_BRASIL',
                tipo_fluxo = 'IN'
            WHERE upper(btrim(modalidade)) IN (
                'POS_DOC_EXTERIOR',
                'POS_DOC_IN',
                'POS_DOUTORADO'
            );
            """
        )
    )

    conn.execute(
        text(
            """
            ALTER TABLE bolsas_mobilidade
                DROP CONSTRAINT IF EXISTS ck_bolsas_modalidade;
            ALTER TABLE bolsas_mobilidade
                ADD CONSTRAINT ck_bolsas_modalidade
                CHECK (
                    modalidade IN (
                        'DOUTORADO_SANDUICHE_EXTERIOR',
                        'PROFESSOR_VISITANTE_SENIOR',
                        'PROFESSOR_VISITANTE_JUNIOR',
                        'CAPACITACAO_CURTA_DURACAO',
                        'PROFESSOR_VISITANTE_BRASIL',
                        'JOVEM_TALENTO_BRASIL',
                        'POS_DOUTORADO_BRASIL',
                        'DOUTORADO_SANDUICHE_BRASIL',
                        'DOUTORADO_SANDUICHE',
                        'PROFESSOR_VISITANTE_OUT',
                        'CAPACITACAO_CURTA',
                        'PROFESSOR_VISITANTE_IN',
                        'JOVEM_TALENTO',
                        'POS_DOC_IN'
                    )
                );
            """
        )
    )

    conn.execute(
        text(
            """
            ALTER TABLE bolsas_mobilidade
                DROP CONSTRAINT IF EXISTS ck_bolsas_modalidade_fluxo;
            ALTER TABLE bolsas_mobilidade
                ADD CONSTRAINT ck_bolsas_modalidade_fluxo
                CHECK (
                    (
                        modalidade IN (
                            'DOUTORADO_SANDUICHE_EXTERIOR',
                            'PROFESSOR_VISITANTE_SENIOR',
                            'PROFESSOR_VISITANTE_JUNIOR',
                            'CAPACITACAO_CURTA_DURACAO',
                            'DOUTORADO_SANDUICHE',
                            'PROFESSOR_VISITANTE_OUT',
                            'CAPACITACAO_CURTA'
                        )
                        AND tipo_fluxo = 'OUT'
                    )
                    OR (
                        modalidade IN (
                            'PROFESSOR_VISITANTE_BRASIL',
                            'JOVEM_TALENTO_BRASIL',
                            'POS_DOUTORADO_BRASIL',
                            'DOUTORADO_SANDUICHE_BRASIL',
                            'PROFESSOR_VISITANTE_IN',
                            'JOVEM_TALENTO',
                            'POS_DOC_IN'
                        )
                        AND tipo_fluxo = 'IN'
                    )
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
                DROP CONSTRAINT IF EXISTS ck_bolsas_modalidade_fluxo;
            """
        )
    )
    conn.execute(
        text(
            """
            ALTER TABLE bolsas_mobilidade
                DROP CONSTRAINT IF EXISTS ck_bolsas_modalidade;
            """
        )
    )
