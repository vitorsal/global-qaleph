"""link_situacao_comunicacao

Verificador de disponibilidade de URLs (5.3 / Formulário 1.6): status do link em
três estados, contador de falhas consecutivas e origem do status (manual x
automático) com prevalência de 7 dias.

Revision ID: s1o2p3q4r5s6
Revises: r5a6b7c8d9e0
Create Date: 2026-12-02
"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op


revision: str = "s1o2p3q4r5s6"
down_revision: str | Sequence[str] | None = "r5a6b7c8d9e0"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.add_column(
        "acoes_comunicacao",
        sa.Column("link_situacao", sa.String(16), nullable=True),
    )
    op.add_column(
        "acoes_comunicacao",
        sa.Column(
            "link_falhas_consecutivas",
            sa.Integer,
            nullable=False,
            server_default=sa.text("0"),
        ),
    )
    op.add_column(
        "acoes_comunicacao",
        sa.Column(
            "link_origem_status",
            sa.String(16),
            nullable=False,
            server_default=sa.text("'automatico'"),
        ),
    )
    op.add_column(
        "acoes_comunicacao",
        sa.Column("link_marcado_manualmente_em", sa.DateTime(timezone=True), nullable=True),
    )
    op.create_check_constraint(
        "ck_acoes_comunicacao_link_situacao",
        "acoes_comunicacao",
        "link_situacao IS NULL OR link_situacao IN ('ativo', 'fora_do_ar')",
    )
    op.create_check_constraint(
        "ck_acoes_comunicacao_link_origem_status",
        "acoes_comunicacao",
        "link_origem_status IN ('automatico', 'manual')",
    )
    op.execute(
        "UPDATE acoes_comunicacao SET link_situacao = "
        "CASE WHEN link_ok IS TRUE THEN 'ativo' WHEN link_ok IS FALSE THEN 'fora_do_ar' ELSE NULL END"
    )


def downgrade() -> None:
    op.drop_constraint("ck_acoes_comunicacao_link_origem_status", "acoes_comunicacao", type_="check")
    op.drop_constraint("ck_acoes_comunicacao_link_situacao", "acoes_comunicacao", type_="check")
    op.drop_column("acoes_comunicacao", "link_marcado_manualmente_em")
    op.drop_column("acoes_comunicacao", "link_origem_status")
    op.drop_column("acoes_comunicacao", "link_falhas_consecutivas")
    op.drop_column("acoes_comunicacao", "link_situacao")
