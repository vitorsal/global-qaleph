"""duracao_canonica_intersticio

4.1 B.1: persiste `duracao_dias_corridos` e `duracao_mensalidades` (1 mensalidade = 30 dias,
passo 0,5) em bolsas e cotas. 4.1 A.4: o interstício passa a ter a duração do financiamento
concedido (antes fixo em 60 meses): `intersticio_prazo_limite` deixa de ser coluna gerada.

Revision ID: o2d3e4f5a6b7
Revises: n1c2d3e4f5a6
Create Date: 2026-12-01
"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op

revision: str = "o2d3e4f5a6b7"
down_revision: str | Sequence[str] | None = "n1c2d3e4f5a6"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None

_BACKFILL = """
    UPDATE {t} SET
        duracao_dias_corridos = COALESCE({dias}, ROUND(duracao_meses * 30)::int),
        duracao_mensalidades = CASE
            WHEN {dias} IS NOT NULL THEN CEIL({dias}::numeric / 15) / 2
            WHEN duracao_meses IS NOT NULL THEN ROUND(duracao_meses * 2) / 2
        END
    WHERE {dias} IS NOT NULL OR duracao_meses IS NOT NULL
"""


def upgrade() -> None:
    # bolsas_mobilidade
    op.execute("ALTER TABLE bolsas_mobilidade DROP COLUMN IF EXISTS intersticio_prazo_limite")
    op.add_column("bolsas_mobilidade", sa.Column("intersticio_prazo_limite", sa.Date, nullable=True))
    op.add_column("bolsas_mobilidade", sa.Column("duracao_dias_corridos", sa.Integer, nullable=True))
    op.add_column("bolsas_mobilidade", sa.Column("duracao_mensalidades", sa.Numeric(6, 1), nullable=True))
    op.execute("UPDATE bolsas_mobilidade SET intersticio_prazo_limite = intersticio_fim")
    op.execute(_BACKFILL.format(t="bolsas_mobilidade", dias="duracao_dias"))

    # bolsas_cotas
    op.alter_column(
        "bolsas_cotas", "duracao_meses", existing_type=sa.Integer, type_=sa.Numeric(5, 1)
    )
    op.add_column("bolsas_cotas", sa.Column("duracao_dias", sa.Integer, nullable=True))
    op.add_column("bolsas_cotas", sa.Column("duracao_dias_corridos", sa.Integer, nullable=True))
    op.add_column("bolsas_cotas", sa.Column("duracao_mensalidades", sa.Numeric(6, 1), nullable=True))
    op.execute(_BACKFILL.format(t="bolsas_cotas", dias="duracao_dias"))


def downgrade() -> None:
    for col in ("duracao_mensalidades", "duracao_dias_corridos", "duracao_dias"):
        op.drop_column("bolsas_cotas", col)
    op.alter_column(
        "bolsas_cotas", "duracao_meses", existing_type=sa.Numeric(5, 1), type_=sa.Integer,
        postgresql_using="ROUND(duracao_meses)::int",
    )
    op.drop_column("bolsas_mobilidade", "duracao_mensalidades")
    op.drop_column("bolsas_mobilidade", "duracao_dias_corridos")
    op.drop_column("bolsas_mobilidade", "intersticio_prazo_limite")
    op.execute(
        "ALTER TABLE bolsas_mobilidade ADD COLUMN intersticio_prazo_limite DATE "
        "GENERATED ALWAYS AS ((intersticio_inicio + INTERVAL '60 months')::date) STORED"
    )
