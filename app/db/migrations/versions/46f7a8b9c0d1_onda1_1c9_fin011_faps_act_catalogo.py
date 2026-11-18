"""onda1_1c9_fin011_faps_act_catalogo

Onda 1 - Passo 1.C.9 (FIN-011):
Formaliza ACT e Plano de Trabalho em faps e cria catálogo de itens fomentados:
  - Adiciona numero_act, data_assinatura_act, vigencia_act_inicio, vigencia_act_fim,
    arquivo_act_id e arquivo_plano_trabalho_id em faps
  - Adiciona CHECK constraint ck_faps_status
  - Cria tabela catalogo_item_fomento_fap e faz seed dos 4 itens do Edital 15.1

Revision ID: 46f7a8b9c0d1
Revises: 35e6f7a8b9c0
Create Date: 2026-11-18 13:34:00.000000
"""

from typing import Sequence, Union

from alembic import op
from sqlalchemy import text

revision: str = "46f7a8b9c0d1"
down_revision: Union[str, Sequence[str], None] = "35e6f7a8b9c0"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    conn = op.get_bind()

    conn.execute(
        text(
            """
            ALTER TABLE faps
                ADD COLUMN IF NOT EXISTS numero_act VARCHAR(64),
                ADD COLUMN IF NOT EXISTS data_assinatura_act DATE,
                ADD COLUMN IF NOT EXISTS vigencia_act_inicio DATE,
                ADD COLUMN IF NOT EXISTS vigencia_act_fim DATE,
                ADD COLUMN IF NOT EXISTS arquivo_act_id UUID REFERENCES arquivos(id) ON DELETE SET NULL,
                ADD COLUMN IF NOT EXISTS arquivo_plano_trabalho_id UUID REFERENCES arquivos(id) ON DELETE SET NULL;
            """
        )
    )

    conn.execute(
        text(
            """
            UPDATE faps
            SET status = lower(btrim(status))
            WHERE status IS NOT NULL;

            UPDATE faps
            SET status = 'vigente'
            WHERE status IS NULL
               OR status NOT IN ('negociacao', 'vigente', 'encerrado');

            ALTER TABLE faps DROP CONSTRAINT IF EXISTS ck_faps_status;
            ALTER TABLE faps ADD CONSTRAINT ck_faps_status
                CHECK (status IN ('negociacao', 'vigente', 'encerrado'));
            """
        )
    )

    conn.execute(
        text(
            """
            CREATE TABLE IF NOT EXISTS catalogo_item_fomento_fap (
                codigo          VARCHAR(48) PRIMARY KEY,
                descricao       TEXT NOT NULL,
                base_normativa  VARCHAR(32) NOT NULL
            );
            """
        )
    )

    conn.execute(
        text(
            """
            INSERT INTO catalogo_item_fomento_fap (codigo, descricao, base_normativa)
            VALUES
                ('MOBILIDADE_NACIONAL', 'Mobilidade nacional de pesquisadores, docentes e discentes', 'Edital 15.1'),
                ('SEMINARIOS_INTERNOS_REDE', 'Seminários internos e eventos de articulação da Rede', 'Edital 15.1'),
                ('BOLSAS_APOIO_ADMINISTRATIVO', 'Bolsas de apoio administrativo/técnico', 'Edital 15.1'),
                ('OUTROS', 'Outros itens fomentados previstos no ACT/Plano de Trabalho', 'Edital 15.1')
            ON CONFLICT (codigo) DO NOTHING;
            """
        )
    )


def downgrade() -> None:
    conn = op.get_bind()

    conn.execute(text("DROP TABLE IF EXISTS catalogo_item_fomento_fap;"))

    conn.execute(
        text(
            """
            ALTER TABLE faps DROP CONSTRAINT IF EXISTS ck_faps_status;
            ALTER TABLE faps
                DROP COLUMN IF EXISTS arquivo_plano_trabalho_id,
                DROP COLUMN IF EXISTS arquivo_act_id,
                DROP COLUMN IF EXISTS vigencia_act_fim,
                DROP COLUMN IF EXISTS vigencia_act_inicio,
                DROP COLUMN IF EXISTS data_assinatura_act,
                DROP COLUMN IF EXISTS numero_act;
            """
        )
    )
