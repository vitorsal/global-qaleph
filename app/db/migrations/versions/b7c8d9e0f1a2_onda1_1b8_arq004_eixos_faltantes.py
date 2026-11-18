"""onda1_1b8_arq004_eixos_faltantes

Onda 1 - Passo 1.B.8 (ARQ-004):
Adiciona eixos de filtro faltantes (ano, ano_referencia, ano_vigencia, tema_id,
arquivo_id, arquivo_ato_criacao_id) em acordos_cooperacao, tema, comites,
diagnostico_swot, beneficiarios e bolsas_cotas, realiza backfill de ano em
acordos_cooperacao, atualiza a view parcerias e cria índices de eixo.

Revision ID: b7c8d9e0f1a2
Revises: a6b7c8d9e0f1
Create Date: 2026-11-18 09:15:00.000000
"""

from typing import Sequence, Union

from alembic import op
from sqlalchemy import text

revision: str = "b7c8d9e0f1a2"
down_revision: Union[str, Sequence[str], None] = "a6b7c8d9e0f1"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    conn = op.get_bind()

    conn.execute(
        text(
            """
            ALTER TABLE acordos_cooperacao
                ADD COLUMN IF NOT EXISTS ano INTEGER;
            """
        )
    )
    conn.execute(
        text(
            """
            UPDATE acordos_cooperacao
            SET ano = EXTRACT(YEAR FROM data_inicio)::integer
            WHERE ano IS NULL AND data_inicio IS NOT NULL;
            """
        )
    )
    conn.execute(
        text(
            """
            CREATE OR REPLACE VIEW parcerias AS SELECT * FROM acordos_cooperacao;
            """
        )
    )

    conn.execute(
        text(
            """
            ALTER TABLE tema
                ADD COLUMN IF NOT EXISTS ano_referencia INTEGER,
                ADD COLUMN IF NOT EXISTS arquivo_id UUID REFERENCES arquivos(id) ON DELETE SET NULL;
            """
        )
    )
    conn.execute(
        text(
            """
            ALTER TABLE comites
                ADD COLUMN IF NOT EXISTS ano_vigencia INTEGER,
                ADD COLUMN IF NOT EXISTS arquivo_ato_criacao_id UUID REFERENCES arquivos(id) ON DELETE SET NULL;
            """
        )
    )
    conn.execute(
        text(
            """
            ALTER TABLE diagnostico_swot
                ADD COLUMN IF NOT EXISTS ano_referencia INTEGER;
            """
        )
    )
    conn.execute(
        text(
            """
            ALTER TABLE beneficiarios
                ADD COLUMN IF NOT EXISTS tema_id VARCHAR,
                ADD COLUMN IF NOT EXISTS ano INTEGER,
                ADD COLUMN IF NOT EXISTS arquivo_id UUID REFERENCES arquivos(id) ON DELETE SET NULL;
            """
        )
    )
    conn.execute(
        text(
            """
            ALTER TABLE bolsas_cotas
                ADD COLUMN IF NOT EXISTS arquivo_id UUID REFERENCES arquivos(id) ON DELETE SET NULL;
            """
        )
    )

    conn.execute(
        text(
            """
            CREATE INDEX IF NOT EXISTS idx_axis_acordos_cooperacao_ano
                ON acordos_cooperacao (rede_id, ano);
            CREATE INDEX IF NOT EXISTS idx_axis_beneficiarios_tema_id
                ON beneficiarios (rede_id, tema_id);
            CREATE INDEX IF NOT EXISTS idx_axis_beneficiarios_ano
                ON beneficiarios (rede_id, ano);
            """
        )
    )


def downgrade() -> None:
    conn = op.get_bind()

    conn.execute(
        text(
            """
            DROP INDEX IF EXISTS
                idx_axis_beneficiarios_ano,
                idx_axis_beneficiarios_tema_id,
                idx_axis_acordos_cooperacao_ano;
            """
        )
    )

    conn.execute(text("DROP VIEW IF EXISTS parcerias;"))
    conn.execute(
        text(
            """
            ALTER TABLE acordos_cooperacao
                DROP COLUMN IF EXISTS ano;
            """
        )
    )
    conn.execute(
        text(
            """
            CREATE OR REPLACE VIEW parcerias AS SELECT * FROM acordos_cooperacao;
            """
        )
    )

    conn.execute(
        text(
            """
            ALTER TABLE bolsas_cotas
                DROP COLUMN IF EXISTS arquivo_id;
            """
        )
    )
    conn.execute(
        text(
            """
            ALTER TABLE beneficiarios
                DROP COLUMN IF EXISTS arquivo_id,
                DROP COLUMN IF EXISTS ano,
                DROP COLUMN IF EXISTS tema_id;
            """
        )
    )
    conn.execute(
        text(
            """
            ALTER TABLE diagnostico_swot
                DROP COLUMN IF EXISTS ano_referencia;
            """
        )
    )
    conn.execute(
        text(
            """
            ALTER TABLE comites
                DROP COLUMN IF EXISTS arquivo_ato_criacao_id,
                DROP COLUMN IF EXISTS ano_vigencia;
            """
        )
    )
    conn.execute(
        text(
            """
            ALTER TABLE tema
                DROP COLUMN IF EXISTS arquivo_id,
                DROP COLUMN IF EXISTS ano_referencia;
            """
        )
    )
