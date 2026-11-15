"""add_finalidade_acordos_cooperacao

Revision ID: c3d4e5f6a7b8
Revises: b2c3d4e5f6a7
Create Date: 2026-11-15

Adiciona coluna finalidade à tabela acordos_cooperacao para preservar a taxonomia
detalhada dos acordos (Cotutela / Dupla Titulação, Mobilidade, Pesquisa Conjunta,
Redes e Consórcios) separada do tipo_parceria macro (ACADEMICA_CIENTIFICA / MULTISSETORIAL_INOVACAO).
"""

from typing import Sequence, Union

from alembic import op

revision: str = "c3d4e5f6a7b8"
down_revision: Union[str, Sequence[str], None] = "b2c3d4e5f6a7"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.execute("ALTER TABLE acordos_cooperacao ADD COLUMN IF NOT EXISTS finalidade VARCHAR(64);")


def downgrade() -> None:
    op.execute("ALTER TABLE acordos_cooperacao DROP COLUMN IF EXISTS finalidade;")
