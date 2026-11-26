# -*- coding: utf-8 -*-
"""Onda 7: fila PostgreSQL `fila_coletores` para worker separado de coletores."""

from __future__ import annotations

import sqlalchemy as sa
from alembic import op
from sqlalchemy import text
from sqlalchemy.dialects import postgresql


revision = "f3a4b5c6d7e8"
down_revision = "e2z3a4b5c6d7"
branch_labels = None
depends_on = None


def upgrade() -> None:
    bind = op.get_bind()
    insp = sa.inspect(bind)
    if not insp.has_table("fila_coletores"):
        op.create_table(
            "fila_coletores",
            sa.Column(
                "id",
                postgresql.UUID(as_uuid=True),
                primary_key=True,
                server_default=text("gen_random_uuid()"),
            ),
            sa.Column(
                "rede_id",
                sa.String(length=64),
                sa.ForeignKey("painel_config.rede_id", ondelete="CASCADE"),
                nullable=False,
            ),
            sa.Column("modulo", sa.String(length=64), nullable=False),
            sa.Column("ies", sa.String(length=64), nullable=True),
            sa.Column(
                "parametros",
                postgresql.JSONB(),
                nullable=False,
                server_default=text("'{}'::jsonb"),
            ),
            sa.Column(
                "status",
                sa.String(length=24),
                nullable=False,
                server_default="pendente",
            ),
            sa.Column(
                "tentativas",
                sa.Integer(),
                nullable=False,
                server_default=text("0"),
            ),
            sa.Column("erro", sa.Text(), nullable=True),
            sa.Column("resultado", postgresql.JSONB(), nullable=True),
            sa.Column("solicitado_por", sa.String(length=255), nullable=True),
            sa.Column(
                "criado_em",
                sa.DateTime(timezone=True),
                nullable=False,
                server_default=text("NOW()"),
            ),
            sa.Column("iniciado_em", sa.DateTime(timezone=True), nullable=True),
            sa.Column("finalizado_em", sa.DateTime(timezone=True), nullable=True),
            sa.CheckConstraint(
                "status IN ('pendente', 'executando', 'concluido', 'erro')",
                name="ck_fila_coletores_status",
            ),
        )
        op.create_index(
            "idx_fila_coletores_status_criado",
            "fila_coletores",
            ["status", "criado_em"],
        )
        op.create_index(
            "idx_fila_coletores_rede",
            "fila_coletores",
            ["rede_id"],
        )


def downgrade() -> None:
    bind = op.get_bind()
    insp = sa.inspect(bind)
    if insp.has_table("fila_coletores"):
        op.drop_index("idx_fila_coletores_rede", table_name="fila_coletores")
        op.drop_index("idx_fila_coletores_status_criado", table_name="fila_coletores")
        op.drop_table("fila_coletores")
