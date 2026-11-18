"""onda1_1c5_fin001_fin003_fin020_dominios

Onda 1 - Passo 1.C.5 (FIN-001 / FIN-003 / FIN-020):
Normaliza e aplica CHECK constraints de domínio em:
  - despesas.tipo_despesa (ck_despesas_tipo)
  - despesas.rubrica (ck_despesas_rubrica)
  - orcamento.natureza_despesa (ck_orcamento_natureza)
  - orcamento.instrumento_repasse (ck_orcamento_instrumento)
  - repasses.tipo_instrumento (ck_repasses_instrumento)

Revision ID: 02b3c4d5e6f7
Revises: f1a2b3c4d5e6
Create Date: 2026-11-18 13:30:00.000000
"""

from typing import Sequence, Union

from alembic import op
from sqlalchemy import text

revision: str = "02b3c4d5e6f7"
down_revision: Union[str, Sequence[str], None] = "f1a2b3c4d5e6"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    conn = op.get_bind()

    # 1) Backfill e normalização antes das CHECK constraints
    conn.execute(
        text(
            """
            UPDATE despesas
            SET tipo_despesa = lower(btrim(tipo_despesa))
            WHERE tipo_despesa IS NOT NULL;

            UPDATE despesas
            SET tipo_despesa = 'custeio'
            WHERE tipo_despesa = 'capital';

            UPDATE despesas
            SET tipo_despesa = 'custeio'
            WHERE tipo_despesa IS NOT NULL
              AND tipo_despesa NOT IN ('custeio', 'devolucao');
            """
        )
    )

    conn.execute(
        text(
            """
            UPDATE despesas
            SET rubrica = lower(btrim(rubrica))
            WHERE rubrica IS NOT NULL;

            UPDATE despesas
            SET rubrica = 'acoes_institucionais'
            WHERE rubrica = 'bolsas';

            UPDATE despesas
            SET rubrica = NULL
            WHERE rubrica IS NOT NULL
              AND rubrica NOT IN (
                  'missoes_trabalho',
                  'manutencao_projetos',
                  'acoes_institucionais'
              );
            """
        )
    )

    conn.execute(
        text(
            """
            UPDATE orcamento
            SET natureza_despesa = lower(btrim(natureza_despesa))
            WHERE natureza_despesa IS NOT NULL;

            UPDATE orcamento
            SET natureza_despesa = 'custeio'
            WHERE natureza_despesa = 'capital';

            UPDATE orcamento
            SET natureza_despesa = NULL
            WHERE natureza_despesa IS NOT NULL
              AND natureza_despesa NOT IN ('custeio', 'missoes', 'bolsas');
            """
        )
    )

    conn.execute(
        text(
            """
            UPDATE orcamento
            SET instrumento_repasse = lower(btrim(instrumento_repasse))
            WHERE instrumento_repasse IS NOT NULL;

            UPDATE orcamento
            SET instrumento_repasse = 'outro'
            WHERE instrumento_repasse IS NOT NULL
              AND instrumento_repasse NOT IN (
                  'descentralizacao_orcamentaria',
                  'transferencia_voluntaria',
                  'auxpe',
                  'ted_simec',
                  'convenio_transfere_gov',
                  'ted',
                  'convenio',
                  'outro'
              );
            """
        )
    )

    conn.execute(
        text(
            """
            UPDATE repasses
            SET tipo_instrumento = lower(btrim(tipo_instrumento))
            WHERE tipo_instrumento IS NOT NULL;

            UPDATE repasses
            SET tipo_instrumento = 'outro'
            WHERE tipo_instrumento IS NOT NULL
              AND tipo_instrumento NOT IN (
                  'auxpe',
                  'ted_simec',
                  'convenio_transfere_gov',
                  'descentralizacao_orcamentaria',
                  'ted',
                  'convenio',
                  'outro'
              );
            """
        )
    )

    # 2) CHECK constraints idempotentes
    conn.execute(
        text(
            """
            ALTER TABLE despesas DROP CONSTRAINT IF EXISTS ck_despesas_tipo;
            ALTER TABLE despesas ADD CONSTRAINT ck_despesas_tipo
                CHECK (tipo_despesa IS NULL OR tipo_despesa IN ('custeio', 'devolucao'));

            ALTER TABLE despesas DROP CONSTRAINT IF EXISTS ck_despesas_rubrica;
            ALTER TABLE despesas ADD CONSTRAINT ck_despesas_rubrica
                CHECK (
                    rubrica IS NULL OR rubrica IN (
                        'missoes_trabalho',
                        'manutencao_projetos',
                        'acoes_institucionais'
                    )
                );

            ALTER TABLE orcamento DROP CONSTRAINT IF EXISTS ck_orcamento_natureza;
            ALTER TABLE orcamento ADD CONSTRAINT ck_orcamento_natureza
                CHECK (
                    natureza_despesa IS NULL
                    OR natureza_despesa IN ('custeio', 'missoes', 'bolsas')
                );

            ALTER TABLE orcamento DROP CONSTRAINT IF EXISTS ck_orcamento_instrumento;
            ALTER TABLE orcamento ADD CONSTRAINT ck_orcamento_instrumento
                CHECK (
                    instrumento_repasse IS NULL OR instrumento_repasse IN (
                        'descentralizacao_orcamentaria',
                        'transferencia_voluntaria',
                        'auxpe',
                        'ted_simec',
                        'convenio_transfere_gov',
                        'ted',
                        'convenio',
                        'outro'
                    )
                );

            ALTER TABLE repasses DROP CONSTRAINT IF EXISTS ck_repasses_instrumento;
            ALTER TABLE repasses ADD CONSTRAINT ck_repasses_instrumento
                CHECK (
                    tipo_instrumento IS NULL OR tipo_instrumento IN (
                        'auxpe',
                        'ted_simec',
                        'convenio_transfere_gov',
                        'descentralizacao_orcamentaria',
                        'ted',
                        'convenio',
                        'outro'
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
            ALTER TABLE repasses DROP CONSTRAINT IF EXISTS ck_repasses_instrumento;
            ALTER TABLE orcamento DROP CONSTRAINT IF EXISTS ck_orcamento_instrumento;
            ALTER TABLE orcamento DROP CONSTRAINT IF EXISTS ck_orcamento_natureza;
            ALTER TABLE despesas DROP CONSTRAINT IF EXISTS ck_despesas_rubrica;
            ALTER TABLE despesas DROP CONSTRAINT IF EXISTS ck_despesas_tipo;
            """
        )
    )
