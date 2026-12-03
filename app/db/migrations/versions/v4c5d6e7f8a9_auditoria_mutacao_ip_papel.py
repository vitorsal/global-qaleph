"""auditoria_mutacao_ip_papel

4.3: cada evento da trilha guarda o perfil ativo no momento da ação e o IP de origem.

Revision ID: v4c5d6e7f8a9
Revises: u3b4c5d6e7f8
Create Date: 2026-12-03
"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op


revision: str = "v4c5d6e7f8a9"
down_revision: str | Sequence[str] | None = "u3b4c5d6e7f8"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.add_column("auditoria_mutacao", sa.Column("papel", sa.String(64), nullable=True))
    op.add_column("auditoria_mutacao", sa.Column("ip", sa.String(45), nullable=True))


def downgrade() -> None:
    op.drop_column("auditoria_mutacao", "ip")
    op.drop_column("auditoria_mutacao", "papel")
