"""bolsas_maquina_estados

4.2 A: a indicação de bolsa ganha os estados `aguardando_beneficiario`, `em_analise`,
`devolvido` e `rejeitado`, e guarda quem indicou (segregação de funções na decisão).

Revision ID: d2e3f4a5b6c7
Revises: c1d2e3f4a5b6
Create Date: 2026-12-03
"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op


revision: str = "d2e3f4a5b6c7"
down_revision: str | Sequence[str] | None = "c1d2e3f4a5b6"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None

ANTIGOS = (
    "'rascunho', 'planejada', 'concedida', 'implementada', 'em_andamento', 'em_curso', "
    "'suspensa_licenca_parental', 'concluida', 'cancelada', 'desistencia', 'em_intersticio', "
    "'finalizada'"
)
NOVOS = "'aguardando_beneficiario', 'em_analise', 'devolvido', 'rejeitado', " + ANTIGOS


def upgrade() -> None:
    op.drop_constraint("ck_bolsas_status", "bolsas_mobilidade", type_="check")
    op.create_check_constraint(
        "ck_bolsas_status", "bolsas_mobilidade", f"status IS NULL OR status IN ({NOVOS})"
    )
    op.add_column("bolsas_mobilidade", sa.Column("indicado_por", sa.String(255), nullable=True))


def downgrade() -> None:
    op.drop_column("bolsas_mobilidade", "indicado_por")
    op.drop_constraint("ck_bolsas_status", "bolsas_mobilidade", type_="check")
    op.create_check_constraint(
        "ck_bolsas_status", "bolsas_mobilidade", f"status IS NULL OR status IN ({ANTIGOS})"
    )
