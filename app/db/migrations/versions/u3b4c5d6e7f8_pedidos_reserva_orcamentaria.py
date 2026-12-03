"""pedidos_reserva_orcamentaria

4.1 C.3 e 4.2 A.6: ao aprovar um pedido, o valor passa de Disponível para Reservado na
Linha Orçamentária. O pedido guarda a linha em que reservou (`orcamento_id`) e quanto
da reserva ainda está de pé (`valor_reservado`), para estornar na rejeição, no
cancelamento ou na prestação aprovada, e para a despesa do pedido consumir a própria
reserva sem descontá-la duas vezes.

Revision ID: u3b4c5d6e7f8
Revises: t2a3b4c5d6e7
Create Date: 2026-12-03
"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op


revision: str = "u3b4c5d6e7f8"
down_revision: str | Sequence[str] | None = "t2a3b4c5d6e7"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.add_column(
        "pedidos",
        sa.Column(
            "orcamento_id",
            sa.String(),
            sa.ForeignKey("orcamento.id", ondelete="SET NULL"),
            nullable=True,
        ),
    )
    op.add_column("pedidos", sa.Column("valor_reservado", sa.Numeric(14, 2), nullable=True))
    op.create_check_constraint(
        "ck_pedidos_valor_reservado_nao_negativo",
        "pedidos",
        "valor_reservado IS NULL OR valor_reservado >= 0",
    )
    op.create_index("ix_pedidos_orcamento_id", "pedidos", ["orcamento_id"])


def downgrade() -> None:
    op.drop_index("ix_pedidos_orcamento_id", table_name="pedidos")
    op.drop_constraint("ck_pedidos_valor_reservado_nao_negativo", "pedidos", type_="check")
    op.drop_column("pedidos", "valor_reservado")
    op.drop_column("pedidos", "orcamento_id")
