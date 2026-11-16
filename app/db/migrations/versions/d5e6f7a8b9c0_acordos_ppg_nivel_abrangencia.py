"""acordos_ppg_nivel_abrangencia

Revision ID: d5e6f7a8b9c0
Revises: c4d5e6f7a8b9
Create Date: 2026-11-16

Adiciona ppg_id e nivel_abrangencia (institucional, ppg, rede_tematica) em acordos_cooperacao.
"""

from typing import Sequence, Union

from alembic import op

revision: str = "d5e6f7a8b9c0"
down_revision: Union[str, Sequence[str], None] = "c4d5e6f7a8b9"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.execute(
        """
        ALTER TABLE acordos_cooperacao
            ADD COLUMN IF NOT EXISTS ppg_id VARCHAR(128),
            ADD COLUMN IF NOT EXISTS nivel_abrangencia VARCHAR(32) DEFAULT 'institucional';
        """
    )


def downgrade() -> None:
    pass
