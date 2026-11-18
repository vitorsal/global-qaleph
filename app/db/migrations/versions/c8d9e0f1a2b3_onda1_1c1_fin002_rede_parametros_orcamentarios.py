"""onda1_1c1_fin002_rede_parametros_orcamentarios

Onda 1 - Passo 1.C.1 (FIN-002):
Cria a tabela rede_parametros_orcamentarios para armazenar parâmetros de porte
agregado, tetos orçamentários e dados de readequação por rede.

Revision ID: c8d9e0f1a2b3
Revises: b7c8d9e0f1a2
Create Date: 2026-11-18 10:30:00.000000
"""

from typing import Sequence, Union

from alembic import op
from sqlalchemy import text

revision: str = "c8d9e0f1a2b3"
down_revision: Union[str, Sequence[str], None] = "b7c8d9e0f1a2"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    conn = op.get_bind()

    conn.execute(
        text(
            """
            CREATE TABLE IF NOT EXISTS rede_parametros_orcamentarios (
                rede_id VARCHAR PRIMARY KEY REFERENCES painel_config(rede_id) ON DELETE CASCADE,
                qtd_ies INTEGER NOT NULL,
                porte_agregado_ppgs INTEGER NOT NULL,
                porte_agregado_limitado INTEGER NOT NULL,
                teto_anual NUMERIC(16, 2) NOT NULL,
                teto_total_4_anos NUMERIC(16, 2) NOT NULL,
                valor_solicitado NUMERIC(16, 2),
                valor_aprovado NUMERIC(16, 2),
                percentual_reducao NUMERIC(5, 2),
                data_readequacao DATE,
                arquivo_readequacao_id UUID REFERENCES arquivos(id) ON DELETE SET NULL,
                criado_em TIMESTAMPTZ DEFAULT now(),
                atualizado_em TIMESTAMPTZ DEFAULT now(),
                CONSTRAINT ck_rede_param_porte_200 CHECK (porte_agregado_limitado <= 200),
                CONSTRAINT ck_rede_param_reducao_30 CHECK (percentual_reducao IS NULL OR percentual_reducao <= 30)
            );
            """
        )
    )


def downgrade() -> None:
    conn = op.get_bind()

    conn.execute(
        text(
            """
            DROP TABLE IF EXISTS rede_parametros_orcamentarios;
            """
        )
    )
