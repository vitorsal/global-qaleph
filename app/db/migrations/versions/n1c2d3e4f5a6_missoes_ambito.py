"""missoes_ambito

Formulário 5.5: `ambito` (internacional/nacional), `uf`, `municipio`; trava de 7–20 dias
apenas para internacionais; fluxo/país só obrigatórios no âmbito internacional; missão
nacional exige UF + Município e proíbe fonte CAPES (4.1 C.2, Edital 13.1.1/13.1.2).

Revision ID: n1c2d3e4f5a6
Revises: m0b1c2d3e4f5
Create Date: 2026-12-01
"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op

revision: str = "n1c2d3e4f5a6"
down_revision: str | Sequence[str] | None = "m0b1c2d3e4f5"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None

T = "missoes_trabalho"
_NOVOS = {
    "ck_missoes_trabalho_ambito": "ambito IN ('internacional', 'nacional')",
    "ck_missoes_trabalho_duracao_dias": (
        "(ambito = 'internacional' AND duracao_dias >= 7 AND duracao_dias <= 20) "
        "OR (ambito = 'nacional' AND duracao_dias >= 1)"
    ),
    "ck_missoes_nacional_uf_municipio": (
        "ambito <> 'nacional' OR (uf IS NOT NULL AND btrim(uf) <> '' "
        "AND municipio IS NOT NULL AND btrim(municipio) <> '')"
    ),
    "ck_missoes_nacional_sem_capes": (
        "ambito <> 'nacional' OR (fonte_recurso IS NOT NULL AND fonte_recurso <> 'capes')"
    ),
    "ck_missoes_tipo_fluxo": "ambito = 'nacional' OR COALESCE(tipo_fluxo IN ('IN', 'OUT'), false)",
    "ck_missoes_fluxo_pais": (
        "ambito = 'nacional' "
        "OR (tipo_fluxo = 'OUT' AND pais_destino IS NOT NULL AND lower(btrim(pais_destino)) <> 'brasil') "
        "OR (tipo_fluxo = 'IN' AND pais_origem IS NOT NULL)"
    ),
}
_ANTIGOS = {
    "ck_missoes_trabalho_duracao_dias": "duracao_dias >= 7 AND duracao_dias <= 20",
    "ck_missoes_tipo_fluxo": "tipo_fluxo IN ('IN', 'OUT')",
    "ck_missoes_fluxo_pais": (
        "(tipo_fluxo = 'OUT' AND pais_destino IS NOT NULL AND lower(btrim(pais_destino)) <> 'brasil') "
        "OR (tipo_fluxo = 'IN' AND pais_origem IS NOT NULL)"
    ),
}


def _recriar(checks: dict[str, str]) -> None:
    for nome, expr in checks.items():
        op.execute(f"ALTER TABLE {T} DROP CONSTRAINT IF EXISTS {nome}")
        op.execute(f"ALTER TABLE {T} ADD CONSTRAINT {nome} CHECK ({expr})")


def upgrade() -> None:
    op.add_column(
        T,
        sa.Column("ambito", sa.String(16), nullable=False, server_default=sa.text("'internacional'")),
    )
    op.add_column(T, sa.Column("uf", sa.String(2), nullable=True))
    op.add_column(T, sa.Column("municipio", sa.String(120), nullable=True))
    op.alter_column(T, "tipo_fluxo", existing_type=sa.String(3), nullable=True)
    _recriar(_NOVOS)


def downgrade() -> None:
    for nome in (
        "ck_missoes_nacional_sem_capes",
        "ck_missoes_nacional_uf_municipio",
        "ck_missoes_trabalho_ambito",
    ):
        op.execute(f"ALTER TABLE {T} DROP CONSTRAINT IF EXISTS {nome}")
    op.execute(f"DELETE FROM {T} WHERE ambito = 'nacional'")
    _recriar(_ANTIGOS)
    op.alter_column(T, "tipo_fluxo", existing_type=sa.String(3), nullable=False)
    op.drop_column(T, "municipio")
    op.drop_column(T, "uf")
    op.drop_column(T, "ambito")
