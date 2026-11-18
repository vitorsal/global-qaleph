"""onda1_1e6_met001_gc011_metas_marcos

Onda 1 - Passo 1.E.6 (MET-001 / GC-011):
Amplia plano_acao com metas e valores atingidos de 1 e 3 anos, sanitiza
progresso e marco_ano_avaliacao, aplica CHECK constraints, recria a view
planos_acao, cria vw_cumprimento_metas_marco e atualiza marcos_governanca
com reuniao_id, liberacao_recursos_suspensa e ck_marcos_percentual.

Revision ID: e0c7d8e9a0b1
Revises: dfb6c7d8e9a0
Create Date: 2026-11-18 14:05:00.000000
"""

from typing import Sequence, Union

from alembic import op
from sqlalchemy import text

revision: str = "e0c7d8e9a0b1"
down_revision: Union[str, Sequence[str], None] = "dfb6c7d8e9a0"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    conn = op.get_bind()

    conn.execute(
        text(
            """
            ALTER TABLE plano_acao
                ADD COLUMN IF NOT EXISTS meta_1_ano NUMERIC,
                ADD COLUMN IF NOT EXISTS meta_3_ano NUMERIC,
                ADD COLUMN IF NOT EXISTS valor_atingido_1_ano NUMERIC,
                ADD COLUMN IF NOT EXISTS valor_atingido_3_ano NUMERIC;
            """
        )
    )

    conn.execute(
        text(
            """
            UPDATE plano_acao
            SET progresso = CASE
                WHEN progresso < 0 THEN 0
                WHEN progresso > 100 THEN 100
                ELSE progresso
            END
            WHERE progresso IS NOT NULL AND (progresso < 0 OR progresso > 100);

            UPDATE plano_acao
            SET marco_ano_avaliacao = lower(btrim(marco_ano_avaliacao))
            WHERE marco_ano_avaliacao IS NOT NULL;

            UPDATE plano_acao
            SET marco_ano_avaliacao = 'ano_2_intermediario'
            WHERE marco_ano_avaliacao IS NOT NULL
              AND marco_ano_avaliacao NOT IN ('ano_1', 'ano_2_intermediario', 'ano_3', 'ano_5_final');
            """
        )
    )

    conn.execute(
        text(
            """
            ALTER TABLE plano_acao
                DROP CONSTRAINT IF EXISTS ck_plano_acao_progresso,
                DROP CONSTRAINT IF EXISTS ck_plano_acao_marco;

            ALTER TABLE plano_acao
                ADD CONSTRAINT ck_plano_acao_progresso
                CHECK (progresso IS NULL OR progresso BETWEEN 0 AND 100);

            ALTER TABLE plano_acao
                ADD CONSTRAINT ck_plano_acao_marco
                CHECK (
                    marco_ano_avaliacao IS NULL
                    OR marco_ano_avaliacao IN ('ano_1', 'ano_2_intermediario', 'ano_3', 'ano_5_final')
                );
            """
        )
    )

    conn.execute(text("CREATE OR REPLACE VIEW planos_acao AS SELECT * FROM plano_acao;"))

    conn.execute(
        text(
            """
            CREATE OR REPLACE VIEW vw_cumprimento_metas_marco AS
            SELECT
                rede_id,
                COALESCE(marco_ano_avaliacao, 'ano_2_intermediario') AS marco_ano_avaliacao,
                count(*) AS metas_estipuladas,
                count(*) FILTER (
                    WHERE (COALESCE(marco_ano_avaliacao, 'ano_2_intermediario') = 'ano_1' AND meta_1_ano IS NOT NULL AND COALESCE(valor_atingido_1_ano, 0) >= meta_1_ano)
                       OR (COALESCE(marco_ano_avaliacao, 'ano_2_intermediario') = 'ano_2_intermediario' AND meta_2_ano IS NOT NULL AND COALESCE(valor_atingido_2_ano, 0) >= meta_2_ano)
                       OR (COALESCE(marco_ano_avaliacao, 'ano_2_intermediario') = 'ano_3' AND meta_3_ano IS NOT NULL AND COALESCE(valor_atingido_3_ano, 0) >= meta_3_ano)
                       OR (COALESCE(marco_ano_avaliacao, 'ano_2_intermediario') = 'ano_5_final' AND meta_5_ano IS NOT NULL AND COALESCE(valor_atingido_5_ano, 0) >= meta_5_ano)
                ) AS metas_cumpridas,
                round(100.0 * count(*) FILTER (
                    WHERE (COALESCE(marco_ano_avaliacao, 'ano_2_intermediario') = 'ano_1' AND meta_1_ano IS NOT NULL AND COALESCE(valor_atingido_1_ano, 0) >= meta_1_ano)
                       OR (COALESCE(marco_ano_avaliacao, 'ano_2_intermediario') = 'ano_2_intermediario' AND meta_2_ano IS NOT NULL AND COALESCE(valor_atingido_2_ano, 0) >= meta_2_ano)
                       OR (COALESCE(marco_ano_avaliacao, 'ano_2_intermediario') = 'ano_3' AND meta_3_ano IS NOT NULL AND COALESCE(valor_atingido_3_ano, 0) >= meta_3_ano)
                       OR (COALESCE(marco_ano_avaliacao, 'ano_2_intermediario') = 'ano_5_final' AND meta_5_ano IS NOT NULL AND COALESCE(valor_atingido_5_ano, 0) >= meta_5_ano)
                ) / nullif(count(*), 0), 2) AS percentual
            FROM plano_acao
            GROUP BY 1, 2;
            """
        )
    )

    conn.execute(
        text(
            """
            ALTER TABLE marcos_governanca
                ADD COLUMN IF NOT EXISTS reuniao_id UUID REFERENCES reunioes(id) ON DELETE SET NULL,
                ADD COLUMN IF NOT EXISTS liberacao_recursos_suspensa BOOLEAN NOT NULL DEFAULT false;

            ALTER TABLE marcos_governanca
                DROP CONSTRAINT IF EXISTS ck_marcos_percentual;
            ALTER TABLE marcos_governanca
                ADD CONSTRAINT ck_marcos_percentual
                CHECK (percentual_cumprimento_metas IS NULL OR percentual_cumprimento_metas BETWEEN 0 AND 100);
            """
        )
    )


def downgrade() -> None:
    conn = op.get_bind()

    conn.execute(text("DROP VIEW IF EXISTS vw_cumprimento_metas_marco;"))
    conn.execute(text("DROP VIEW IF EXISTS planos_acao;"))

    conn.execute(
        text(
            """
            ALTER TABLE marcos_governanca
                DROP CONSTRAINT IF EXISTS ck_marcos_percentual,
                DROP COLUMN IF EXISTS liberacao_recursos_suspensa,
                DROP COLUMN IF EXISTS reuniao_id;
            """
        )
    )

    conn.execute(
        text(
            """
            ALTER TABLE plano_acao
                DROP CONSTRAINT IF EXISTS ck_plano_acao_marco,
                DROP CONSTRAINT IF EXISTS ck_plano_acao_progresso,
                DROP COLUMN IF EXISTS valor_atingido_3_ano,
                DROP COLUMN IF EXISTS valor_atingido_1_ano,
                DROP COLUMN IF EXISTS meta_3_ano,
                DROP COLUMN IF EXISTS meta_1_ano;
            """
        )
    )

    conn.execute(text("CREATE OR REPLACE VIEW planos_acao AS SELECT * FROM plano_acao;"))
