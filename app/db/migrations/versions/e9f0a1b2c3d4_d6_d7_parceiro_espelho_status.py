"""d6_d7_parceiro_espelho_status

- Form. 6.1: `producoes_intelectuais.parceiro_id` (parceiro não acadêmico opcional).
- Form. 7.2: `producoes_impacto_sociedade.producao_origem_id` (espelhamento automático D6→D7).
- Form. 7.1: status de parcerias padronizado em ativa / em_prospeccao / encerrada.

Revision ID: e9f0a1b2c3d4
Revises: d8e9f0a1b2c3
Create Date: 2026-12-03
"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op
from sqlalchemy.dialects import postgresql


revision: str = "e9f0a1b2c3d4"
down_revision: str | Sequence[str] | None = "d8e9f0a1b2c3"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.add_column(
        "producoes_intelectuais",
        sa.Column("parceiro_id", postgresql.UUID(as_uuid=True), nullable=True),
    )
    op.create_foreign_key(
        "fk_producoes_intelectuais_parceiro",
        "producoes_intelectuais",
        "parceiros_nao_academicos",
        ["parceiro_id"],
        ["id"],
        ondelete="SET NULL",
    )
    op.add_column(
        "producoes_impacto_sociedade",
        sa.Column("producao_origem_id", postgresql.UUID(as_uuid=True), nullable=True),
    )
    op.create_foreign_key(
        "fk_producoes_impacto_producao_origem",
        "producoes_impacto_sociedade",
        "producoes_intelectuais",
        ["producao_origem_id"],
        ["id"],
        ondelete="CASCADE",
    )
    op.create_unique_constraint(
        "uq_producoes_impacto_producao_origem", "producoes_impacto_sociedade", ["producao_origem_id"]
    )
    op.execute(
        "UPDATE parceiros_nao_academicos SET status = CASE lower(btrim(status)) "
        "WHEN 'em_negociacao' THEN 'em_prospeccao' "
        "WHEN 'concluido' THEN 'encerrada' "
        "WHEN 'inativa' THEN 'encerrada' WHEN 'inativo' THEN 'encerrada' "
        "ELSE 'ativa' END "
        "WHERE status NOT IN ('ativa', 'em_prospeccao', 'encerrada')"
    )
    op.alter_column("parceiros_nao_academicos", "status", server_default=sa.text("'ativa'"))
    op.create_check_constraint(
        "ck_parceiros_status",
        "parceiros_nao_academicos",
        "status IN ('ativa', 'em_prospeccao', 'encerrada')",
    )


def downgrade() -> None:
    op.drop_constraint("ck_parceiros_status", "parceiros_nao_academicos", type_="check")
    op.alter_column("parceiros_nao_academicos", "status", server_default=None)
    op.drop_constraint(
        "uq_producoes_impacto_producao_origem", "producoes_impacto_sociedade", type_="unique"
    )
    op.drop_constraint(
        "fk_producoes_impacto_producao_origem", "producoes_impacto_sociedade", type_="foreignkey"
    )
    op.drop_column("producoes_impacto_sociedade", "producao_origem_id")
    op.drop_constraint(
        "fk_producoes_intelectuais_parceiro", "producoes_intelectuais", type_="foreignkey"
    )
    op.drop_column("producoes_intelectuais", "parceiro_id")
