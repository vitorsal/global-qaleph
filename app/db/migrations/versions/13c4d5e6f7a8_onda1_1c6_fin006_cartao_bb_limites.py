"""onda1_1c6_fin006_cartao_bb_limites

Onda 1 - Passo 1.C.6 (FIN-006):
Adiciona identificação de favorecido em despesas e aplica CHECK constraints de
meio de pagamento e limites operacionais do Cartão BB / TAA / GRU / TED:
  - Colunas favorecido_documento, favorecido_nome, favorecido_tipo_documento
  - ck_despesas_meio_pagamento
  - ck_despesas_saque_limite (SAQUE_TAA_BB <= 1000)
  - ck_despesas_ted_limite (TED_TAA_BB / BOLETO_GRU_TAA <= 20000)

Revision ID: 13c4d5e6f7a8
Revises: 02b3c4d5e6f7
Create Date: 2026-11-18 13:31:00.000000
"""

from typing import Sequence, Union

from alembic import op
from sqlalchemy import text

revision: str = "13c4d5e6f7a8"
down_revision: Union[str, Sequence[str], None] = "02b3c4d5e6f7"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    conn = op.get_bind()

    conn.execute(
        text(
            """
            ALTER TABLE despesas
                ADD COLUMN IF NOT EXISTS favorecido_documento VARCHAR(20),
                ADD COLUMN IF NOT EXISTS favorecido_nome VARCHAR(255),
                ADD COLUMN IF NOT EXISTS favorecido_tipo_documento VARCHAR(8);
            """
        )
    )

    conn.execute(
        text(
            """
            UPDATE despesas
            SET meio_pagamento_auxpe = CASE
                WHEN upper(btrim(meio_pagamento_auxpe)) IN (
                    'CARTAO_CREDITO',
                    'SAQUE_TAA_BB',
                    'BOLETO_GRU_TAA',
                    'BOLETO_GRU_CAIXA',
                    'TED_TAA_BB'
                ) THEN upper(btrim(meio_pagamento_auxpe))
                WHEN lower(btrim(meio_pagamento_auxpe)) IN (
                    'cartao_pesquisador_credito',
                    'saque_bb_autorizado',
                    'gru_devolucao',
                    'ted_convenio'
                ) THEN lower(btrim(meio_pagamento_auxpe))
                ELSE NULL
            END
            WHERE meio_pagamento_auxpe IS NOT NULL;
            """
        )
    )

    conn.execute(
        text(
            """
            ALTER TABLE despesas DROP CONSTRAINT IF EXISTS ck_despesas_meio_pagamento;
            ALTER TABLE despesas DROP CONSTRAINT IF EXISTS ck_despesas_saque_limite;
            ALTER TABLE despesas DROP CONSTRAINT IF EXISTS ck_despesas_ted_limite;

            ALTER TABLE despesas ADD CONSTRAINT ck_despesas_meio_pagamento
                CHECK (
                    meio_pagamento_auxpe IS NULL OR meio_pagamento_auxpe IN (
                        'CARTAO_CREDITO',
                        'SAQUE_TAA_BB',
                        'BOLETO_GRU_TAA',
                        'BOLETO_GRU_CAIXA',
                        'TED_TAA_BB',
                        'cartao_pesquisador_credito',
                        'saque_bb_autorizado',
                        'gru_devolucao',
                        'ted_convenio'
                    )
                );

            ALTER TABLE despesas ADD CONSTRAINT ck_despesas_saque_limite
                CHECK (
                    meio_pagamento_auxpe IS NULL
                    OR meio_pagamento_auxpe NOT IN ('SAQUE_TAA_BB', 'saque_bb_autorizado')
                    OR valor <= 1000
                );

            ALTER TABLE despesas ADD CONSTRAINT ck_despesas_ted_limite
                CHECK (
                    meio_pagamento_auxpe IS NULL
                    OR meio_pagamento_auxpe NOT IN ('TED_TAA_BB', 'BOLETO_GRU_TAA', 'ted_convenio')
                    OR valor <= 20000
                );
            """
        )
    )


def downgrade() -> None:
    conn = op.get_bind()

    conn.execute(
        text(
            """
            ALTER TABLE despesas DROP CONSTRAINT IF EXISTS ck_despesas_ted_limite;
            ALTER TABLE despesas DROP CONSTRAINT IF EXISTS ck_despesas_saque_limite;
            ALTER TABLE despesas DROP CONSTRAINT IF EXISTS ck_despesas_meio_pagamento;

            ALTER TABLE despesas
                DROP COLUMN IF EXISTS favorecido_tipo_documento,
                DROP COLUMN IF EXISTS favorecido_nome,
                DROP COLUMN IF EXISTS favorecido_documento;
            """
        )
    )
