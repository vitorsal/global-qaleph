"""onda0_seg002_auditoria_mutacao

Onda 0 - Passo 0.3 (SEG-002):
Cria a tabela `auditoria_mutacao` e adiciona `criado_por` / `atualizado_por`
nas 8 tabelas financeiras (`orcamento`, `despesas`, `repasses`, `contrapartidas`,
`faps`, `bolsas_cotas`, `bolsas_mobilidade`, `missoes_trabalho`).

Revision ID: 1b2c3d4e5f6a
Revises: 0a1b2c3d4e5f
Create Date: 2026-11-17 16:50:00.000000
"""

from typing import Sequence, Union

from alembic import op

revision: str = "1b2c3d4e5f6a"
down_revision: Union[str, Sequence[str], None] = "0a1b2c3d4e5f"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None

_TABELAS_FINANCEIRAS = (
    "orcamento",
    "despesas",
    "repasses",
    "contrapartidas",
    "faps",
    "bolsas_cotas",
    "bolsas_mobilidade",
    "missoes_trabalho",
)


def upgrade() -> None:
    op.execute(
        """
        CREATE TABLE IF NOT EXISTS auditoria_mutacao (
            id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            rede_id VARCHAR,
            tabela VARCHAR(64) NOT NULL,
            registro_id VARCHAR(64),
            operacao VARCHAR(8) NOT NULL,
            estado_anterior JSONB,
            estado_novo JSONB,
            motivo TEXT,
            usuario_id UUID,
            ocorrido_em TIMESTAMPTZ NOT NULL DEFAULT now()
        );
        """
    )
    op.execute(
        "CREATE INDEX IF NOT EXISTS idx_auditoria_mutacao_rede_tabela "
        "ON auditoria_mutacao (rede_id, tabela);"
    )
    op.execute(
        "CREATE INDEX IF NOT EXISTS idx_auditoria_mutacao_ocorrido_em "
        "ON auditoria_mutacao (ocorrido_em DESC);"
    )

    for tabela in _TABELAS_FINANCEIRAS:
        op.execute(
            f"ALTER TABLE {tabela} ADD COLUMN IF NOT EXISTS criado_por VARCHAR(255);"
        )
        op.execute(
            f"ALTER TABLE {tabela} ADD COLUMN IF NOT EXISTS atualizado_por VARCHAR(255);"
        )


def downgrade() -> None:
    for tabela in reversed(_TABELAS_FINANCEIRAS):
        op.execute(f"ALTER TABLE {tabela} DROP COLUMN IF EXISTS atualizado_por;")
        op.execute(f"ALTER TABLE {tabela} DROP COLUMN IF EXISTS criado_por;")

    op.execute("DROP TABLE IF EXISTS auditoria_mutacao CASCADE;")
