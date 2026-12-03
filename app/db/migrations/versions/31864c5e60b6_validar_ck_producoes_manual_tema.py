"""validar_ck_producoes_manual_tema

Revision ID: 31864c5e60b6
Revises: a1b2c3d4e5f7
Create Date: 2026-12-03 19:40:09.904998

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = '31864c5e60b6'
down_revision: Union[str, Sequence[str], None] = 'a1b2c3d4e5f7'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    """Valida a constraint ck_producoes_manual_tema em producoes_intelectuais."""
    op.execute(
        "ALTER TABLE producoes_intelectuais VALIDATE CONSTRAINT ck_producoes_manual_tema;"
    )


def downgrade() -> None:
    """Restaura ck_producoes_manual_tema como NOT VALID."""
    op.execute(
        """
        ALTER TABLE producoes_intelectuais
            DROP CONSTRAINT IF EXISTS ck_producoes_manual_tema;
        ALTER TABLE producoes_intelectuais
            ADD CONSTRAINT ck_producoes_manual_tema
            CHECK (fonte_dados <> 'manual' OR tema_id IS NOT NULL) NOT VALID;
        """
    )
