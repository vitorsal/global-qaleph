"""onda0_seg001_auditoria_acesso_dados

Onda 0 - Passo 0.6 (SEG-001):
Cria a tabela `auditoria_acesso_dados` para rastrear leituras e exportações
de dados pessoais (LGPD).

Revision ID: 5f6a7b8c9d0e
Revises: 4e5f6a7b8c9d
Create Date: 2026-11-17 17:03:00.000000
"""

from typing import Sequence, Union

from alembic import op

revision: str = "5f6a7b8c9d0e"
down_revision: Union[str, Sequence[str], None] = "4e5f6a7b8c9d"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.execute(
        """
        CREATE TABLE IF NOT EXISTS auditoria_acesso_dados (
            id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            usuario_id UUID REFERENCES usuarios(id) ON DELETE SET NULL,
            tabela VARCHAR(64) NOT NULL,
            registro_id VARCHAR,
            operacao VARCHAR(8) NOT NULL DEFAULT 'READ',
            rede_id VARCHAR,
            ip VARCHAR(45),
            ocorrido_em TIMESTAMPTZ NOT NULL DEFAULT now()
        );
        """
    )
    op.execute(
        "CREATE INDEX IF NOT EXISTS idx_auditoria_acesso_rede_tabela "
        "ON auditoria_acesso_dados (rede_id, tabela);"
    )
    op.execute(
        "CREATE INDEX IF NOT EXISTS idx_auditoria_acesso_usuario "
        "ON auditoria_acesso_dados (usuario_id);"
    )
    op.execute(
        "CREATE INDEX IF NOT EXISTS idx_auditoria_acesso_ocorrido_em "
        "ON auditoria_acesso_dados (ocorrido_em DESC);"
    )


def downgrade() -> None:
    op.execute("DROP TABLE IF EXISTS auditoria_acesso_dados CASCADE;")
