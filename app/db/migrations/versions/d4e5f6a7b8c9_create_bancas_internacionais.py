"""create_bancas_internacionais

Revision ID: d4e5f6a7b8c9
Revises: c3d4e5f6a7b8
Create Date: 2026-11-15

Cria a tabela bancas_internacionais na Dimensão 2 para registro leve de defesas
de Mestrado/Doutorado com participação de membros estrangeiros.
"""

from typing import Sequence, Union

from alembic import op

revision: str = "d4e5f6a7b8c9"
down_revision: Union[str, Sequence[str], None] = "c3d4e5f6a7b8"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.execute(
        """
        CREATE TABLE IF NOT EXISTS bancas_internacionais (
            id                      UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            rede_id                 VARCHAR(128) NOT NULL REFERENCES painel_config(rede_id),
            ppg_id                  VARCHAR(255) NOT NULL,
            nivel                   VARCHAR(32) NOT NULL,
            titulo_trabalho         VARCHAR(500) NOT NULL,
            discente_nome           VARCHAR(255) NOT NULL,
            membro_estrangeiro_nome VARCHAR(255) NOT NULL,
            ies_estrangeira         VARCHAR(255) NOT NULL,
            pais_estrangeiro        VARCHAR(128) NOT NULL,
            data_defesa             DATE NOT NULL,
            formato                 VARCHAR(64) NOT NULL,
            criado_em               TIMESTAMP DEFAULT NOW(),
            atualizado_em           TIMESTAMP DEFAULT NOW()
        );
        """
    )
    op.execute(
        "CREATE INDEX IF NOT EXISTS idx_bancas_internacionais_rede ON bancas_internacionais (rede_id, data_defesa);"
    )


def downgrade() -> None:
    op.execute("DROP TABLE IF EXISTS bancas_internacionais CASCADE;")
