"""d5_intersticio_out_missao_niveis

- Form. 5.4: `atualizacao_cadastral_em` (atualização cadastral em 10 dias pós-retorno);
  zera o interstício de bolsas IN (interstício vale só para OUT).
- Form. 5.5: missão de trabalho passa a aceitar IES junto de Tema/Projeto (Tema e Projeto
  seguem exclusivos entre si) — `ck_missoes_trabalho_nivel_exclusivo` reescrita.

Revision ID: d8e9f0a1b2c3
Revises: c7d8e9f0a1b2
Create Date: 2026-12-03
"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op


revision: str = "d8e9f0a1b2c3"
down_revision: str | Sequence[str] | None = "c7d8e9f0a1b2"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None

_CK = "ck_missoes_trabalho_nivel_exclusivo"


def upgrade() -> None:
    op.add_column(
        "bolsas_mobilidade", sa.Column("atualizacao_cadastral_em", sa.Date(), nullable=True)
    )
    op.execute(
        "UPDATE bolsas_mobilidade SET intersticio_inicio = NULL, intersticio_fim = NULL, "
        "intersticio_prazo_limite = NULL, intersticio_adiado_ate = NULL WHERE tipo_fluxo = 'IN'"
    )
    op.execute("ALTER TABLE missoes_trabalho DROP CONSTRAINT IF EXISTS ck_missoes_nivel_exclusivo")
    op.drop_constraint(_CK, "missoes_trabalho", type_="check")
    op.create_check_constraint(
        _CK,
        "missoes_trabalho",
        "(CASE WHEN tema_id IS NOT NULL THEN 1 ELSE 0 END + "
        "CASE WHEN projeto_id IS NOT NULL THEN 1 ELSE 0 END) <= 1 "
        "AND (instituicao_id IS NOT NULL OR tema_id IS NOT NULL OR projeto_id IS NOT NULL)",
    )


def downgrade() -> None:
    op.drop_constraint(_CK, "missoes_trabalho", type_="check")
    op.create_check_constraint(
        _CK,
        "missoes_trabalho",
        "(CASE WHEN instituicao_id IS NOT NULL THEN 1 ELSE 0 END + "
        "CASE WHEN tema_id IS NOT NULL THEN 1 ELSE 0 END + "
        "CASE WHEN projeto_id IS NOT NULL THEN 1 ELSE 0 END) = 1",
    )
    op.drop_column("bolsas_mobilidade", "atualizacao_cadastral_em")
