"""vinculos_parentesco

Tabela de vínculos de parentesco declarados, usada pela trava de segregação de
funções na aprovação de pedidos (2.3 e 4.1 A.1).

Revision ID: k8f9a0b1c2d3
Revises: j7e8f9a0b1c2
Create Date: 2026-12-01
"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op
from sqlalchemy.dialects import postgresql

revision: str = "k8f9a0b1c2d3"
down_revision: str | Sequence[str] | None = "j7e8f9a0b1c2"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.create_table(
        "vinculos_parentesco",
        sa.Column(
            "id",
            postgresql.UUID(as_uuid=True),
            primary_key=True,
            server_default=sa.text("gen_random_uuid()"),
        ),
        sa.Column("rede_id", sa.String(64), sa.ForeignKey("redes.id", ondelete="CASCADE"), nullable=False),
        sa.Column("email_a", sa.String(255), nullable=False),
        sa.Column("email_b", sa.String(255), nullable=False),
        sa.Column("grau", sa.Integer, nullable=False),
        sa.Column("tipo", sa.String(64), nullable=True),
        sa.Column("declarado_por", sa.String(255), nullable=True),
        sa.Column("criado_em", sa.DateTime(timezone=True), server_default=sa.text("now()")),
        sa.CheckConstraint("grau BETWEEN 0 AND 3", name="ck_vinculos_parentesco_grau"),
        sa.CheckConstraint(
            "email_a = LOWER(email_a) AND email_b = LOWER(email_b) AND email_a <> email_b",
            name="ck_vinculos_parentesco_emails",
        ),
    )
    op.create_index("ix_vinculos_parentesco_rede_a", "vinculos_parentesco", ["rede_id", "email_a"])
    op.create_index("ix_vinculos_parentesco_rede_b", "vinculos_parentesco", ["rede_id", "email_b"])


def downgrade() -> None:
    op.drop_index("ix_vinculos_parentesco_rede_b", table_name="vinculos_parentesco")
    op.drop_index("ix_vinculos_parentesco_rede_a", table_name="vinculos_parentesco")
    op.drop_table("vinculos_parentesco")
