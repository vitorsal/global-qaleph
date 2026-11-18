"""onda1_1c7_fin010_exercicios_remanejamento

Onda 1 - Passo 1.C.7 (FIN-010):
Unifica exercício financeiro e adiciona controle de autorização prévia para remanejamento:
  - Backfill de orcamento.exercicio a partir de ano_exercicio
  - Marca orcamento.ano_exercicio como DEPRECATED via COMMENT ON COLUMN
  - Adiciona autorizacao_previa_capes_numero, autorizacao_previa_capes_data,
    arquivo_autorizacao_id e permitir_remanejamento em orcamento
  - Aplica CHECK constraints de intervalo de exercícios e autorização de remanejamento

Revision ID: 24d5e6f7a8b9
Revises: 13c4d5e6f7a8
Create Date: 2026-11-18 13:32:00.000000
"""

from typing import Sequence, Union

from alembic import op
from sqlalchemy import text

revision: str = "24d5e6f7a8b9"
down_revision: Union[str, Sequence[str], None] = "13c4d5e6f7a8"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    conn = op.get_bind()

    conn.execute(
        text(
            """
            UPDATE orcamento
            SET exercicio = COALESCE(exercicio, ano_exercicio)
            WHERE exercicio IS NULL AND ano_exercicio IS NOT NULL;
            """
        )
    )

    conn.execute(
        text(
            """
            COMMENT ON COLUMN orcamento.ano_exercicio IS
                'DEPRECATED (Onda 1.C.7 / FIN-010): unificado em exercicio. Remoção prevista na Onda 5 (5.3).';
            """
        )
    )

    conn.execute(
        text(
            """
            ALTER TABLE orcamento
                ADD COLUMN IF NOT EXISTS autorizacao_previa_capes_numero VARCHAR(64),
                ADD COLUMN IF NOT EXISTS autorizacao_previa_capes_data DATE,
                ADD COLUMN IF NOT EXISTS arquivo_autorizacao_id UUID REFERENCES arquivos(id) ON DELETE SET NULL,
                ADD COLUMN IF NOT EXISTS permitir_remanejamento BOOLEAN NOT NULL DEFAULT false;
            """
        )
    )

    conn.execute(
        text(
            """
            ALTER TABLE orcamento DROP CONSTRAINT IF EXISTS ck_orcamento_exercicio;
            ALTER TABLE orcamento ADD CONSTRAINT ck_orcamento_exercicio
                CHECK (exercicio IS NULL OR exercicio BETWEEN 2026 AND 2030);

            ALTER TABLE orcamento DROP CONSTRAINT IF EXISTS ck_orcamento_remanejamento_autorizacao;
            ALTER TABLE orcamento ADD CONSTRAINT ck_orcamento_remanejamento_autorizacao
                CHECK (
                    permitir_remanejamento = false
                    OR autorizacao_previa_capes_numero IS NOT NULL
                );

            ALTER TABLE despesas DROP CONSTRAINT IF EXISTS ck_despesas_exercicio;
            ALTER TABLE despesas ADD CONSTRAINT ck_despesas_exercicio
                CHECK (exercicio IS NULL OR exercicio BETWEEN 2026 AND 2030);

            ALTER TABLE repasses DROP CONSTRAINT IF EXISTS ck_repasses_ano;
            ALTER TABLE repasses ADD CONSTRAINT ck_repasses_ano
                CHECK (ano IS NULL OR ano BETWEEN 2026 AND 2029);

            ALTER TABLE contrapartidas DROP CONSTRAINT IF EXISTS ck_contrapartidas_exercicio;
            ALTER TABLE contrapartidas ADD CONSTRAINT ck_contrapartidas_exercicio
                CHECK (exercicio BETWEEN 2026 AND 2030);

            ALTER TABLE faps DROP CONSTRAINT IF EXISTS ck_faps_exercicio;
            ALTER TABLE faps ADD CONSTRAINT ck_faps_exercicio
                CHECK (exercicio BETWEEN 2026 AND 2030);

            ALTER TABLE bolsas_mobilidade DROP CONSTRAINT IF EXISTS ck_bolsas_mobilidade_ano;
            ALTER TABLE bolsas_mobilidade ADD CONSTRAINT ck_bolsas_mobilidade_ano
                CHECK (ano IS NULL OR ano BETWEEN 2026 AND 2030);

            ALTER TABLE missoes_trabalho DROP CONSTRAINT IF EXISTS ck_missoes_trabalho_ano;
            ALTER TABLE missoes_trabalho ADD CONSTRAINT ck_missoes_trabalho_ano
                CHECK (ano IS NULL OR ano BETWEEN 2026 AND 2030);
            """
        )
    )


def downgrade() -> None:
    conn = op.get_bind()

    conn.execute(
        text(
            """
            ALTER TABLE missoes_trabalho DROP CONSTRAINT IF EXISTS ck_missoes_trabalho_ano;
            ALTER TABLE bolsas_mobilidade DROP CONSTRAINT IF EXISTS ck_bolsas_mobilidade_ano;
            ALTER TABLE faps DROP CONSTRAINT IF EXISTS ck_faps_exercicio;
            ALTER TABLE contrapartidas DROP CONSTRAINT IF EXISTS ck_contrapartidas_exercicio;
            ALTER TABLE repasses DROP CONSTRAINT IF EXISTS ck_repasses_ano;
            ALTER TABLE despesas DROP CONSTRAINT IF EXISTS ck_despesas_exercicio;
            ALTER TABLE orcamento DROP CONSTRAINT IF EXISTS ck_orcamento_remanejamento_autorizacao;
            ALTER TABLE orcamento DROP CONSTRAINT IF EXISTS ck_orcamento_exercicio;

            ALTER TABLE orcamento
                DROP COLUMN IF EXISTS permitir_remanejamento,
                DROP COLUMN IF EXISTS arquivo_autorizacao_id,
                DROP COLUMN IF EXISTS autorizacao_previa_capes_data,
                DROP COLUMN IF EXISTS autorizacao_previa_capes_numero;

            COMMENT ON COLUMN orcamento.ano_exercicio IS NULL;
            """
        )
    )
