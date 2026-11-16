"""add_cita_capes_acoes_comunicacao

Adiciona a coluna cita_capes (Boolean) em acoes_comunicacao para controle
explícito da menção obrigatória à CAPES (Edital 13/2025).

Revision ID: g8b9c0d1e2f3
Revises: f7a8b9c0d1e2
Create Date: 2026-11-16 17:34:00.000000
"""

from typing import Sequence, Union

import sqlalchemy as sa
from alembic import op

revision: str = "g8b9c0d1e2f3"
down_revision: Union[str, Sequence[str], None] = "f7a8b9c0d1e2"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column(
        "acoes_comunicacao",
        sa.Column(
            "cita_capes",
            sa.Boolean(),
            nullable=False,
            server_default=sa.text("false"),
        ),
    )


def downgrade() -> None:
    op.drop_column("acoes_comunicacao", "cita_capes")
