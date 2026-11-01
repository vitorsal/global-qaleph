"""create_relatorios_prestacao_contas_table

Revision ID: 3c7ec83772aa
Revises: 680b68df628f
Create Date: 2026-11-01 23:10:47.063083

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = '3c7ec83772aa'
down_revision: Union[str, Sequence[str], None] = '680b68df628f'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    """Upgrade schema."""
    op.execute("""
        CREATE TABLE IF NOT EXISTS relatorios_prestacao_contas (
            id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            rede_id VARCHAR(64) NOT NULL REFERENCES painel_config(rede_id) ON DELETE CASCADE,
            tipo_relatorio VARCHAR(64) NOT NULL CHECK (tipo_relatorio IN ('PRESTACAO_CONTAS_FINANCEIRA', 'RELATORIO_ANUAL_MONITORAMENTO', 'AVALIACAO_INTERMEDIARIA', 'AVALIACAO_FINAL', 'INDICADORES_EVOLUCAO')),
            ano_referencia INTEGER,
            titulo VARCHAR(255),
            prazo_limite DATE,
            status VARCHAR(32) NOT NULL DEFAULT 'PENDENTE' CHECK (status IN ('PENDENTE', 'EM_PREENCHIMENTO', 'CONCLUIDO', 'ENVIADO', 'APROVADO')),
            conteudo JSONB NOT NULL DEFAULT '{}'::jsonb,
            percentual_completude NUMERIC(5, 2) NOT NULL DEFAULT 0.0,
            campos_preenchidos INTEGER NOT NULL DEFAULT 0,
            campos_totais INTEGER NOT NULL DEFAULT 0,
            criado_em TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
            atualizado_em TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
        );
        CREATE INDEX IF NOT EXISTS idx_relatorios_rede_tipo ON relatorios_prestacao_contas (rede_id, tipo_relatorio);
        CREATE INDEX IF NOT EXISTS idx_relatorios_rede_ano ON relatorios_prestacao_contas (rede_id, ano_referencia);
    """)


def downgrade() -> None:
    """Downgrade schema."""
    op.execute("DROP TABLE IF EXISTS relatorios_prestacao_contas CASCADE;")
