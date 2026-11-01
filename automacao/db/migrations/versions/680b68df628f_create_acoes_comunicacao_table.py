"""create_acoes_comunicacao_table

Revision ID: 680b68df628f
Revises: 43fd71dd4afe
Create Date: 2026-11-01 23:04:52.886562

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = '680b68df628f'
down_revision: Union[str, Sequence[str], None] = '43fd71dd4afe'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    """Upgrade schema."""
    op.execute("""
        CREATE TABLE IF NOT EXISTS acoes_comunicacao (
            id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            rede_id VARCHAR(64) NOT NULL REFERENCES painel_config(rede_id) ON DELETE CASCADE,
            data_publicacao DATE NOT NULL,
            tipo_midia VARCHAR(32) NOT NULL CHECK (tipo_midia IN ('SITE_INSTITUCIONAL', 'REDE_SOCIAL', 'IMPRENSA', 'EVENTO', 'OUTRO')),
            idioma VARCHAR(32) NOT NULL CHECK (idioma IN ('PORTUGUES', 'INGLES', 'ESPANHOL', 'OUTRO')),
            titulo_acao VARCHAR(500) NOT NULL,
            url_comprovacao VARCHAR(500),
            criado_em TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
            atualizado_em TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
        );
        CREATE INDEX IF NOT EXISTS idx_acoes_comunicacao_rede ON acoes_comunicacao (rede_id);
        CREATE INDEX IF NOT EXISTS idx_acoes_comunicacao_data ON acoes_comunicacao (rede_id, data_publicacao DESC);
    """)


def downgrade() -> None:
    """Downgrade schema."""
    op.execute("DROP TABLE IF EXISTS acoes_comunicacao CASCADE;")
