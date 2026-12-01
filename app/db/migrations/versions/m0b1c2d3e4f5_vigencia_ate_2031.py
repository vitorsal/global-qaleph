"""vigencia_ate_2031

Estende os limites de ano de 2030 para 2031 (vigência 2026–2031; 4.1 C.4 permite
executar saldos repassados até o 5º ano).

Revision ID: m0b1c2d3e4f5
Revises: l9a0b1c2d3e4
Create Date: 2026-12-01
"""

from collections.abc import Sequence

from alembic import op

revision: str = "m0b1c2d3e4f5"
down_revision: str | Sequence[str] | None = "l9a0b1c2d3e4"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None

# (tabela, constraint, expressão)
_CHECKS = [
    ("bolsas_mobilidade", "ck_bolsas_mobilidade_ano", "ano IS NULL OR ano BETWEEN 2026 AND {fim}"),
    ("missoes_trabalho", "ck_missoes_trabalho_ano", "ano IS NULL OR ano BETWEEN 2026 AND {fim}"),
    ("despesas", "ck_despesas_exercicio", "exercicio IS NULL OR exercicio BETWEEN 2026 AND {fim}"),
    ("orcamento", "ck_orcamento_exercicio", "exercicio IS NULL OR exercicio BETWEEN 2026 AND {fim}"),
    ("contrapartidas", "ck_contrapartidas_exercicio", "exercicio BETWEEN 2026 AND {fim}"),
    ("faps", "ck_faps_exercicio", "exercicio BETWEEN 2026 AND {fim}"),
]


def _aplicar(fim: int) -> None:
    for tabela, nome, expr in _CHECKS:
        op.execute(f"ALTER TABLE {tabela} DROP CONSTRAINT IF EXISTS {nome}")
        op.execute(f"ALTER TABLE {tabela} ADD CONSTRAINT {nome} CHECK ({expr.format(fim=fim)})")


def upgrade() -> None:
    _aplicar(2031)


def downgrade() -> None:
    _aplicar(2030)
