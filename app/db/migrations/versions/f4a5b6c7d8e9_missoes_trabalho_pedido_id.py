"""missoes_trabalho_pedido_id

Revision ID: f4a5b6c7d8e9
Revises: b370875cbbe1
Create Date: 2026-12-03 16:00:00

"""
from typing import Sequence, Union

from alembic import op


revision: str = "f4a5b6c7d8e9"
down_revision: Union[str, Sequence[str], None] = "b370875cbbe1"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    """Vincula a missão (Form 5.5) ao pedido (Form 9.3) que a originou (idempotência do hook)."""
    op.execute(
        """
        ALTER TABLE missoes_trabalho ADD COLUMN IF NOT EXISTS pedido_id UUID
            REFERENCES pedidos(id) ON DELETE SET NULL;
        CREATE UNIQUE INDEX IF NOT EXISTS ux_missoes_trabalho_pedido_id
            ON missoes_trabalho (pedido_id) WHERE pedido_id IS NOT NULL;
        """
    )


def downgrade() -> None:
    op.execute(
        """
        DROP INDEX IF EXISTS ux_missoes_trabalho_pedido_id;
        ALTER TABLE missoes_trabalho DROP COLUMN IF EXISTS pedido_id;
        """
    )
