"""onda1_1b7_gc003_seg003_editais_bolsas

Onda 1 - Passo 1.B.7 (GC-003 / SEG-003):
Adiciona colunas de mérito, inelegibilidade, recursos, divulgação e declaração
Lei 15.124 em editais_internos; vincula bolsas_mobilidade a editais_internos
e atualiza a view bolsas.

Revision ID: a6b7c8d9e0f1
Revises: f5a6b7c8d9e0
Create Date: 2026-11-18 09:10:00.000000
"""

from typing import Sequence, Union

from alembic import op
from sqlalchemy import text

revision: str = "a6b7c8d9e0f1"
down_revision: Union[str, Sequence[str], None] = "f5a6b7c8d9e0"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    conn = op.get_bind()

    conn.execute(
        text(
            """
            ALTER TABLE editais_internos
                ADD COLUMN IF NOT EXISTS criterios_merito TEXT,
                ADD COLUMN IF NOT EXISTS criterios_inelegibilidade TEXT,
                ADD COLUMN IF NOT EXISTS prazo_recurso_dias INTEGER,
                ADD COLUMN IF NOT EXISTS data_limite_recurso DATE,
                ADD COLUMN IF NOT EXISTS qtd_recursos_interpostos INTEGER DEFAULT 0,
                ADD COLUMN IF NOT EXISTS data_resposta_recursos DATE,
                ADD COLUMN IF NOT EXISTS arquivo_decisao_recursos_id UUID REFERENCES arquivos(id) ON DELETE SET NULL,
                ADD COLUMN IF NOT EXISTS meios_divulgacao VARCHAR[],
                ADD COLUMN IF NOT EXISTS declaracao_lei_15124 BOOLEAN NOT NULL DEFAULT false;
            """
        )
    )

    conn.execute(
        text(
            """
            ALTER TABLE bolsas_mobilidade
                ADD COLUMN IF NOT EXISTS edital_interno_id UUID REFERENCES editais_internos(id) ON DELETE SET NULL;
            """
        )
    )

    conn.execute(
        text(
            """
            CREATE OR REPLACE VIEW bolsas AS SELECT * FROM bolsas_mobilidade;
            """
        )
    )


def downgrade() -> None:
    conn = op.get_bind()

    conn.execute(text("DROP VIEW IF EXISTS bolsas;"))
    conn.execute(
        text(
            """
            ALTER TABLE bolsas_mobilidade
                DROP COLUMN IF EXISTS edital_interno_id;
            """
        )
    )
    conn.execute(
        text(
            """
            CREATE OR REPLACE VIEW bolsas AS SELECT * FROM bolsas_mobilidade;
            """
        )
    )
    conn.execute(
        text(
            """
            ALTER TABLE editais_internos
                DROP COLUMN IF EXISTS declaracao_lei_15124,
                DROP COLUMN IF EXISTS meios_divulgacao,
                DROP COLUMN IF EXISTS arquivo_decisao_recursos_id,
                DROP COLUMN IF EXISTS data_resposta_recursos,
                DROP COLUMN IF EXISTS qtd_recursos_interpostos,
                DROP COLUMN IF EXISTS data_limite_recurso,
                DROP COLUMN IF EXISTS prazo_recurso_dias,
                DROP COLUMN IF EXISTS criterios_inelegibilidade,
                DROP COLUMN IF EXISTS criterios_merito;
            """
        )
    )
