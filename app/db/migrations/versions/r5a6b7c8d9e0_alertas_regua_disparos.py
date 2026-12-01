"""alertas_regua_disparos

Trava de deduplicação da régua de alertas por evento (4.4).

Revision ID: r5a6b7c8d9e0
Revises: q4f5a6b7c8d9
Create Date: 2026-12-01
"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op
from sqlalchemy.dialects import postgresql

revision: str = "r5a6b7c8d9e0"
down_revision: str | Sequence[str] | None = "q4f5a6b7c8d9"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.create_table(
        "alertas_regua_disparos",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True,
                  server_default=sa.text("gen_random_uuid()")),
        sa.Column("rede_id", sa.String, sa.ForeignKey("redes.id", ondelete="CASCADE"), nullable=False),
        sa.Column("evento", sa.String(64), nullable=False),
        sa.Column("entidade_id", sa.String(128), nullable=False),
        sa.Column("marco", sa.Integer, nullable=False),
        sa.Column("disparado_em", sa.DateTime(timezone=True), server_default=sa.text("now()")),
        sa.UniqueConstraint("rede_id", "evento", "entidade_id", "marco", name="uq_alertas_regua"),
    )
    op.create_index("ix_alertas_regua_disparos_rede_id", "alertas_regua_disparos", ["rede_id"])


def downgrade() -> None:
    op.drop_index("ix_alertas_regua_disparos_rede_id", table_name="alertas_regua_disparos")
    op.drop_table("alertas_regua_disparos")
