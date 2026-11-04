"""create_arquivos_table

Revision ID: 8f4b9c21d10e
Revises: 3c7ec83772aa
Create Date: 2026-11-04 08:55:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = '8f4b9c21d10e'
down_revision: Union[str, Sequence[str], None] = '3c7ec83772aa'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    """Upgrade schema."""
    op.execute("""
        CREATE TABLE IF NOT EXISTS arquivos (
            id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            nome_original VARCHAR(500) NOT NULL,
            caminho_relativo VARCHAR(500) NOT NULL UNIQUE,
            mime_type VARCHAR(255) NOT NULL DEFAULT 'application/octet-stream',
            tamanho_bytes BIGINT NOT NULL,
            data_upload TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP
        );
        CREATE INDEX IF NOT EXISTS idx_arquivos_data_upload ON arquivos (data_upload);
    """)


def downgrade() -> None:
    """Downgrade schema."""
    op.execute("DROP TABLE IF EXISTS arquivos CASCADE;")
