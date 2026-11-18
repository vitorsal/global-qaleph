"""onda1_1e7_met003_indicadores_relatorios

Onda 1 - Passo 1.E.7 (MET-003):
Adiciona campos qualitativos em dimensao_indicador com CHECK constraints
de tipo, dimensão (1..7) e marco_ano_avaliacao, e atualiza ck_relatorios_tipo
em relatorios_prestacao_contas para incluir PRESTACAO_CONTAS_ANUAL e
PRESTACAO_CONTAS_FINAL mantendo os valores existentes.

Revision ID: f1d8e9a0b1c2
Revises: e0c7d8e9a0b1
Create Date: 2026-11-18 14:10:00.000000
"""

from typing import Sequence, Union

from alembic import op
from sqlalchemy import text

revision: str = "f1d8e9a0b1c2"
down_revision: Union[str, Sequence[str], None] = "e0c7d8e9a0b1"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    conn = op.get_bind()

    conn.execute(
        text(
            """
            ALTER TABLE dimensao_indicador
                ADD COLUMN IF NOT EXISTS situacao_atual_qualitativa VARCHAR(64),
                ADD COLUMN IF NOT EXISTS meta_intermediaria_texto TEXT,
                ADD COLUMN IF NOT EXISTS meta_final_texto TEXT;

            ALTER TABLE dimensao_indicador
                DROP CONSTRAINT IF EXISTS ck_dimensao_indicador_tipo,
                DROP CONSTRAINT IF EXISTS ck_dimensao_indicador_dim,
                DROP CONSTRAINT IF EXISTS ck_dimensao_indicador_marco;

            ALTER TABLE dimensao_indicador
                ADD CONSTRAINT ck_dimensao_indicador_tipo
                CHECK (tipo IS NULL OR tipo IN ('quantitativo', 'qualitativo', 'binario'));

            ALTER TABLE dimensao_indicador
                ADD CONSTRAINT ck_dimensao_indicador_dim
                CHECK (dim BETWEEN 1 AND 7);

            ALTER TABLE dimensao_indicador
                ADD CONSTRAINT ck_dimensao_indicador_marco
                CHECK (
                    marco_ano_avaliacao IS NULL
                    OR marco_ano_avaliacao IN ('ano_1', 'ano_2_intermediario', 'ano_3', 'ano_5_final')
                );
            """
        )
    )

    conn.execute(
        text(
            """
            ALTER TABLE relatorios_prestacao_contas
                DROP CONSTRAINT IF EXISTS relatorios_prestacao_contas_tipo_relatorio_check,
                DROP CONSTRAINT IF EXISTS ck_relatorios_tipo;

            ALTER TABLE relatorios_prestacao_contas
                ADD CONSTRAINT ck_relatorios_tipo
                CHECK (
                    tipo_relatorio IN (
                        'PRESTACAO_CONTAS_ANUAL',
                        'PRESTACAO_CONTAS_FINAL',
                        'PRESTACAO_CONTAS_FINANCEIRA',
                        'RELATORIO_ANUAL_MONITORAMENTO',
                        'AVALIACAO_INTERMEDIARIA',
                        'AVALIACAO_FINAL',
                        'INDICADORES_EVOLUCAO'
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
            ALTER TABLE relatorios_prestacao_contas
                DROP CONSTRAINT IF EXISTS relatorios_prestacao_contas_tipo_relatorio_check,
                DROP CONSTRAINT IF EXISTS ck_relatorios_tipo;

            ALTER TABLE relatorios_prestacao_contas
                ADD CONSTRAINT ck_relatorios_tipo
                CHECK (
                    tipo_relatorio IN (
                        'PRESTACAO_CONTAS_FINANCEIRA',
                        'RELATORIO_ANUAL_MONITORAMENTO',
                        'AVALIACAO_INTERMEDIARIA',
                        'AVALIACAO_FINAL',
                        'INDICADORES_EVOLUCAO'
                    )
                );
            """
        )
    )

    conn.execute(
        text(
            """
            ALTER TABLE dimensao_indicador
                DROP CONSTRAINT IF EXISTS ck_dimensao_indicador_marco,
                DROP CONSTRAINT IF EXISTS ck_dimensao_indicador_dim,
                DROP CONSTRAINT IF EXISTS ck_dimensao_indicador_tipo,
                DROP COLUMN IF EXISTS meta_final_texto,
                DROP COLUMN IF EXISTS meta_intermediaria_texto,
                DROP COLUMN IF EXISTS situacao_atual_qualitativa;
            """
        )
    )
