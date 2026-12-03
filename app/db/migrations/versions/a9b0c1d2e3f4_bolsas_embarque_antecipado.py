"""bolsas_embarque_antecipado

4.1 B.3: data de embarque/chegada, autorização da CAPES para embarcar antes (com anexo)
e marca de perda dos auxílios deslocamento/instalação.

Revision ID: a9b0c1d2e3f4
Revises: z8a9b0c1d2e3
Create Date: 2026-12-03
"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op
from sqlalchemy.dialects import postgresql


revision: str = "a9b0c1d2e3f4"
down_revision: str | Sequence[str] | None = "z8a9b0c1d2e3"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.add_column("bolsas_mobilidade", sa.Column("data_embarque", sa.Date(), nullable=True))
    op.add_column(
        "bolsas_mobilidade",
        sa.Column(
            "autorizacao_embarque_antecipado",
            sa.Boolean(),
            nullable=False,
            server_default=sa.text("false"),
        ),
    )
    op.add_column(
        "bolsas_mobilidade",
        sa.Column(
            "autorizacao_embarque_arquivo_id",
            postgresql.UUID(as_uuid=True),
            sa.ForeignKey("arquivos.id", ondelete="SET NULL"),
            nullable=True,
        ),
    )
    op.add_column(
        "bolsas_mobilidade",
        sa.Column(
            "perda_auxilios_embarque",
            sa.Boolean(),
            nullable=False,
            server_default=sa.text("false"),
        ),
    )


def downgrade() -> None:
    op.drop_column("bolsas_mobilidade", "perda_auxilios_embarque")
    op.drop_column("bolsas_mobilidade", "autorizacao_embarque_arquivo_id")
    op.drop_column("bolsas_mobilidade", "autorizacao_embarque_antecipado")
    op.drop_column("bolsas_mobilidade", "data_embarque")
