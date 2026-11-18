"""onda1_1e8_seg004_fin009_pi_cobertura

Onda 1 - Passo 1.E.8 (SEG-004 / FIN-009):
Amplia propriedade_intelectual com campos de custos, participação de criadores,
ganho econômico, Lattes, licenciamento e crédito CAPES + CHECK constraints;
adiciona numero_processo_capes em painel_config; cria view
vw_cobertura_beneficiarios_ies.

Revision ID: 02e9a0b1c2d3
Revises: f1d8e9a0b1c2
Create Date: 2026-11-18 14:15:00.000000
"""

from typing import Sequence, Union

from alembic import op
from sqlalchemy import text

revision: str = "02e9a0b1c2d3"
down_revision: Union[str, Sequence[str], None] = "f1d8e9a0b1c2"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    conn = op.get_bind()

    conn.execute(
        text(
            """
            ALTER TABLE propriedade_intelectual
                ADD COLUMN IF NOT EXISTS valor_custo_deposito NUMERIC(14, 2),
                ADD COLUMN IF NOT EXISTS valor_custo_manutencao NUMERIC(14, 2),
                ADD COLUMN IF NOT EXISTS fonte_custeio VARCHAR(32),
                ADD COLUMN IF NOT EXISTS percentual_participacao_criadores NUMERIC(5, 2),
                ADD COLUMN IF NOT EXISTS norma_interna_referencia VARCHAR(255),
                ADD COLUMN IF NOT EXISTS valor_ganho_economico NUMERIC(14, 2),
                ADD COLUMN IF NOT EXISTS registrado_lattes BOOLEAN NOT NULL DEFAULT false,
                ADD COLUMN IF NOT EXISTS data_comunicacao_licenciamento DATE,
                ADD COLUMN IF NOT EXISTS possui_credito_capes BOOLEAN NOT NULL DEFAULT false;

            ALTER TABLE propriedade_intelectual
                DROP CONSTRAINT IF EXISTS ck_pi_tipo,
                DROP CONSTRAINT IF EXISTS ck_pi_status;

            ALTER TABLE propriedade_intelectual
                ADD CONSTRAINT ck_pi_tipo
                CHECK (
                    tipo IS NULL
                    OR tipo IN (
                        'patente_invencao',
                        'modelo_utilidade',
                        'desenho_industrial',
                        'programa_computador',
                        'cultivar',
                        'topografia',
                        'marca'
                    )
                );

            ALTER TABLE propriedade_intelectual
                ADD CONSTRAINT ck_pi_status
                CHECK (
                    status IS NULL
                    OR status IN ('depositado', 'concedido', 'licenciado', 'comercializado')
                );
            """
        )
    )

    conn.execute(
        text(
            """
            ALTER TABLE painel_config
                ADD COLUMN IF NOT EXISTS numero_processo_capes VARCHAR(32);
            """
        )
    )

    conn.execute(
        text(
            """
            CREATE OR REPLACE VIEW vw_cobertura_beneficiarios_ies AS
            SELECT
                rede_id,
                instituicao_id,
                tema_id,
                count(*) FILTER (WHERE origem = 'bolsa') AS bolsas,
                count(*) FILTER (WHERE origem = 'missao') AS missoes
            FROM (
                SELECT rede_id, instituicao_id, tema_id, 'bolsa'::text AS origem
                FROM bolsas_mobilidade
                UNION ALL
                SELECT rede_id, instituicao_id, tema_id, 'missao'::text AS origem
                FROM missoes_trabalho
                WHERE instituicao_id IS NOT NULL
            ) sub
            GROUP BY 1, 2, 3;
            """
        )
    )


def downgrade() -> None:
    conn = op.get_bind()

    conn.execute(text("DROP VIEW IF EXISTS vw_cobertura_beneficiarios_ies;"))

    conn.execute(
        text(
            """
            ALTER TABLE painel_config
                DROP COLUMN IF EXISTS numero_processo_capes;
            """
        )
    )

    conn.execute(
        text(
            """
            ALTER TABLE propriedade_intelectual
                DROP CONSTRAINT IF EXISTS ck_pi_status,
                DROP CONSTRAINT IF EXISTS ck_pi_tipo,
                DROP COLUMN IF EXISTS possui_credito_capes,
                DROP COLUMN IF EXISTS data_comunicacao_licenciamento,
                DROP COLUMN IF EXISTS registrado_lattes,
                DROP COLUMN IF EXISTS valor_ganho_economico,
                DROP COLUMN IF EXISTS norma_interna_referencia,
                DROP COLUMN IF EXISTS percentual_participacao_criadores,
                DROP COLUMN IF EXISTS fonte_custeio,
                DROP COLUMN IF EXISTS valor_custo_manutencao,
                DROP COLUMN IF EXISTS valor_custo_deposito;
            """
        )
    )
