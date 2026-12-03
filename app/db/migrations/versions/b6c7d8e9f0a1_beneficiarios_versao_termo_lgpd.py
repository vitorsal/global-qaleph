"""beneficiarios_versao_termo_lgpd

Form 9.9: registra a versão do termo LGPD aceito pelo beneficiário.

Revision ID: b6c7d8e9f0a1
Revises: a5b6c7d8e9f0
Create Date: 2026-12-03
"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op


revision: str = "b6c7d8e9f0a1"
down_revision: str | Sequence[str] | None = "a5b6c7d8e9f0"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.add_column("beneficiarios", sa.Column("versao_termo_lgpd", sa.String(32), nullable=True))
    # Aceites anteriores à versão registrada ficam atribuídos à primeira versão do termo.
    op.execute(
        "UPDATE beneficiarios SET versao_termo_lgpd = '2026.1' "
        "WHERE data_consentimento IS NOT NULL AND versao_termo_lgpd IS NULL"
    )


def downgrade() -> None:
    op.drop_column("beneficiarios", "versao_termo_lgpd")
