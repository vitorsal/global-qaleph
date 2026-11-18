"""onda1_1e5_dim008_baseline_item

Onda 1 - Passo 1.E.5 (DIM-008):
Cria a tabela normalizada de linha de base (2017-2024) dimensao_baseline_item
e adiciona arquivo_id e fase_projeto (com CHECK ck_dimensao_indicador_fase)
em dimensao_indicador.

Revision ID: dfb6c7d8e9a0
Revises: cea5b6d7e8f9
Create Date: 2026-11-18 14:00:00.000000
"""

from typing import Sequence, Union

from alembic import op
from sqlalchemy import text

revision: str = "dfb6c7d8e9a0"
down_revision: Union[str, Sequence[str], None] = "cea5b6d7e8f9"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    conn = op.get_bind()

    conn.execute(
        text(
            """
            CREATE TABLE IF NOT EXISTS dimensao_baseline_item (
                id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
                rede_id VARCHAR NOT NULL REFERENCES painel_config(rede_id) ON DELETE CASCADE,
                ies VARCHAR NOT NULL,
                dimensao INTEGER NOT NULL CHECK (dimensao BETWEEN 1 AND 7),
                subdimensao_codigo VARCHAR(64) NOT NULL,
                ano_referencia INTEGER CHECK (ano_referencia IS NULL OR ano_referencia BETWEEN 2017 AND 2024),
                valor NUMERIC,
                unidade VARCHAR(16),
                fonte VARCHAR(64),
                arquivo_id UUID REFERENCES arquivos(id) ON DELETE SET NULL,
                criado_em TIMESTAMPTZ DEFAULT now(),
                CONSTRAINT uq_dim_baseline_item UNIQUE (rede_id, ies, dimensao, subdimensao_codigo, ano_referencia)
            );
            """
        )
    )

    conn.execute(
        text(
            """
            ALTER TABLE dimensao_indicador
                ADD COLUMN IF NOT EXISTS arquivo_id UUID REFERENCES arquivos(id) ON DELETE SET NULL,
                ADD COLUMN IF NOT EXISTS fase_projeto VARCHAR(32);

            ALTER TABLE dimensao_indicador
                DROP CONSTRAINT IF EXISTS ck_dimensao_indicador_fase;
            ALTER TABLE dimensao_indicador
                ADD CONSTRAINT ck_dimensao_indicador_fase
                CHECK (fase_projeto IS NULL OR fase_projeto IN ('DIAGNOSTICO_2017_2024', 'EXECUCAO_VIGENCIA'));
            """
        )
    )


def downgrade() -> None:
    conn = op.get_bind()

    conn.execute(
        text(
            """
            ALTER TABLE dimensao_indicador
                DROP CONSTRAINT IF EXISTS ck_dimensao_indicador_fase,
                DROP COLUMN IF EXISTS fase_projeto,
                DROP COLUMN IF EXISTS arquivo_id;
            """
        )
    )

    conn.execute(text("DROP TABLE IF EXISTS dimensao_baseline_item;"))
