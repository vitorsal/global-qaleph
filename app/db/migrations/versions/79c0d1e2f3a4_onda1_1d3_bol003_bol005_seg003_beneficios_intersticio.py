"""onda1_1d3_bol003_bol005_seg003_beneficios_intersticio

Onda 1 - Passo 1.D.3 (BOL-003, BOL-005, SEG-003):
Adiciona benefícios detalhados, fracionamento, interstício, não-acumulação e
suspensão por licença parental em bolsas_mobilidade, e atualiza a view bolsas.

Revision ID: 79c0d1e2f3a4
Revises: 68b9c0d1e2f3
Create Date: 2026-11-18 13:47:00.000000
"""

from typing import Sequence, Union

from alembic import op
from sqlalchemy import text

revision: str = "79c0d1e2f3a4"
down_revision: Union[str, Sequence[str], None] = "68b9c0d1e2f3"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    conn = op.get_bind()

    conn.execute(
        text(
            """
            ALTER TABLE bolsas_mobilidade
                ADD COLUMN IF NOT EXISTS valor_mensalidade NUMERIC(14, 2),
                ADD COLUMN IF NOT EXISTS valor_auxilio_deslocamento NUMERIC(14, 2),
                ADD COLUMN IF NOT EXISTS valor_auxilio_instalacao NUMERIC(14, 2),
                ADD COLUMN IF NOT EXISTS valor_seguro_saude NUMERIC(14, 2),
                ADD COLUMN IF NOT EXISTS valor_adicional_localidade NUMERIC(14, 2),
                ADD COLUMN IF NOT EXISTS is_cidade_alto_custo BOOLEAN NOT NULL DEFAULT false,
                ADD COLUMN IF NOT EXISTS moeda VARCHAR(8) NOT NULL DEFAULT 'BRL',
                ADD COLUMN IF NOT EXISTS taxa_conversao NUMERIC(10, 4),
                ADD COLUMN IF NOT EXISTS valor_total_concessao NUMERIC(14, 2),
                ADD COLUMN IF NOT EXISTS qtd_periodos_fracionamento INTEGER NOT NULL DEFAULT 1,
                ADD COLUMN IF NOT EXISTS duracao_acumulada_meses NUMERIC(5, 1),
                ADD COLUMN IF NOT EXISTS bolsa_origem_id UUID REFERENCES bolsas_mobilidade(id) ON DELETE SET NULL,
                ADD COLUMN IF NOT EXISTS data_retorno_brasil DATE,
                ADD COLUMN IF NOT EXISTS intersticio_inicio DATE,
                ADD COLUMN IF NOT EXISTS intersticio_fim DATE,
                ADD COLUMN IF NOT EXISTS declaracao_nao_acumulacao BOOLEAN NOT NULL DEFAULT false,
                ADD COLUMN IF NOT EXISTS data_suspensao DATE,
                ADD COLUMN IF NOT EXISTS data_retomada DATE,
                ADD COLUMN IF NOT EXISTS motivo_suspensao VARCHAR(64);
            """
        )
    )

    conn.execute(
        text(
            """
            UPDATE bolsas_mobilidade
            SET status = lower(btrim(status))
            WHERE status IS NOT NULL;

            UPDATE bolsas_mobilidade
            SET status = 'planejada'
            WHERE status IS NOT NULL
              AND status NOT IN (
                  'planejada',
                  'concedida',
                  'implementada',
                  'em_andamento',
                  'em_curso',
                  'suspensa_licenca_parental',
                  'concluida',
                  'cancelada',
                  'desistencia',
                  'em_intersticio',
                  'finalizada'
              );
            """
        )
    )

    conn.execute(
        text(
            """
            ALTER TABLE bolsas_mobilidade
                DROP CONSTRAINT IF EXISTS ck_bolsas_fracionamento_range;
            ALTER TABLE bolsas_mobilidade
                ADD CONSTRAINT ck_bolsas_fracionamento_range
                CHECK (qtd_periodos_fracionamento BETWEEN 1 AND 3);

            ALTER TABLE bolsas_mobilidade
                DROP CONSTRAINT IF EXISTS ck_bolsas_fracionamento_pvb;
            ALTER TABLE bolsas_mobilidade
                ADD CONSTRAINT ck_bolsas_fracionamento_pvb
                CHECK (
                    qtd_periodos_fracionamento = 1
                    OR modalidade IN ('PROFESSOR_VISITANTE_BRASIL', 'PROFESSOR_VISITANTE_IN')
                );

            ALTER TABLE bolsas_mobilidade
                DROP CONSTRAINT IF EXISTS ck_bolsas_duracao_acumulada_36;
            ALTER TABLE bolsas_mobilidade
                ADD CONSTRAINT ck_bolsas_duracao_acumulada_36
                CHECK (duracao_acumulada_meses IS NULL OR duracao_acumulada_meses <= 36);

            ALTER TABLE bolsas_mobilidade
                DROP CONSTRAINT IF EXISTS ck_bolsas_status;
            ALTER TABLE bolsas_mobilidade
                ADD CONSTRAINT ck_bolsas_status
                CHECK (
                    status IS NULL OR status IN (
                        'planejada',
                        'concedida',
                        'implementada',
                        'em_andamento',
                        'em_curso',
                        'suspensa_licenca_parental',
                        'concluida',
                        'cancelada',
                        'desistencia',
                        'em_intersticio',
                        'finalizada'
                    )
                );
            """
        )
    )

    conn.execute(text("CREATE OR REPLACE VIEW bolsas AS SELECT * FROM bolsas_mobilidade;"))


def downgrade() -> None:
    conn = op.get_bind()

    conn.execute(text("DROP VIEW IF EXISTS bolsas;"))

    conn.execute(
        text(
            """
            ALTER TABLE bolsas_mobilidade
                DROP CONSTRAINT IF EXISTS ck_bolsas_status,
                DROP CONSTRAINT IF EXISTS ck_bolsas_duracao_acumulada_36,
                DROP CONSTRAINT IF EXISTS ck_bolsas_fracionamento_pvb,
                DROP CONSTRAINT IF EXISTS ck_bolsas_fracionamento_range;
            """
        )
    )

    conn.execute(
        text(
            """
            ALTER TABLE bolsas_mobilidade
                DROP COLUMN IF EXISTS motivo_suspensao,
                DROP COLUMN IF EXISTS data_retomada,
                DROP COLUMN IF EXISTS data_suspensao,
                DROP COLUMN IF EXISTS declaracao_nao_acumulacao,
                DROP COLUMN IF EXISTS intersticio_fim,
                DROP COLUMN IF EXISTS intersticio_inicio,
                DROP COLUMN IF EXISTS data_retorno_brasil,
                DROP COLUMN IF EXISTS bolsa_origem_id,
                DROP COLUMN IF EXISTS duracao_acumulada_meses,
                DROP COLUMN IF EXISTS qtd_periodos_fracionamento,
                DROP COLUMN IF EXISTS valor_total_concessao,
                DROP COLUMN IF EXISTS taxa_conversao,
                DROP COLUMN IF EXISTS moeda,
                DROP COLUMN IF EXISTS is_cidade_alto_custo,
                DROP COLUMN IF EXISTS valor_adicional_localidade,
                DROP COLUMN IF EXISTS valor_seguro_saude,
                DROP COLUMN IF EXISTS valor_auxilio_instalacao,
                DROP COLUMN IF EXISTS valor_auxilio_deslocamento,
                DROP COLUMN IF EXISTS valor_mensalidade;
            """
        )
    )

    conn.execute(text("CREATE OR REPLACE VIEW bolsas AS SELECT * FROM bolsas_mobilidade;"))
