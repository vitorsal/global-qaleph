"""onda1_1c4_fin008_devolucoes

Onda 1 - Passo 1.C.4 (FIN-008):
Cria a tabela devolucoes para registro de devoluções de recursos via GRU e
adiciona a coluna devolvido na tabela orcamento.

Revision ID: f1a2b3c4d5e6
Revises: e0f1a2b3c4d5
Create Date: 2026-11-18 10:33:00.000000
"""

from typing import Sequence, Union

from alembic import op
from sqlalchemy import text

revision: str = "f1a2b3c4d5e6"
down_revision: Union[str, Sequence[str], None] = "e0f1a2b3c4d5"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    conn = op.get_bind()

    conn.execute(
        text(
            """
            CREATE TABLE IF NOT EXISTS devolucoes (
                id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
                rede_id VARCHAR NOT NULL REFERENCES painel_config(rede_id) ON DELETE CASCADE,
                relatorio_id UUID REFERENCES relatorios_prestacao_contas(id) ON DELETE SET NULL,
                orcamento_id VARCHAR REFERENCES orcamento(id) ON DELETE SET NULL,
                ies VARCHAR,
                tema_id VARCHAR,
                exercicio INTEGER NOT NULL,
                valor NUMERIC(14, 2) NOT NULL CHECK (valor > 0),
                motivo TEXT NOT NULL,
                numero_gru VARCHAR(64),
                data_devolucao DATE NOT NULL,
                comprovante_arquivo_id UUID REFERENCES arquivos(id) ON DELETE RESTRICT,
                criado_em TIMESTAMPTZ DEFAULT now(),
                atualizado_em TIMESTAMPTZ DEFAULT now()
            );
            """
        )
    )

    conn.execute(
        text(
            """
            ALTER TABLE orcamento
                ADD COLUMN IF NOT EXISTS devolvido NUMERIC(14, 2) DEFAULT 0;
            """
        )
    )


def downgrade() -> None:
    conn = op.get_bind()

    conn.execute(
        text(
            """
            ALTER TABLE orcamento
                DROP COLUMN IF EXISTS devolvido;
            """
        )
    )

    conn.execute(
        text(
            """
            DROP TABLE IF EXISTS devolucoes;
            """
        )
    )
