"""drop_pei_columns_governanca_ies

Revision ID: b2c3d4e5f6a7
Revises: a1b2c3d4e5f6
Create Date: 2026-11-15

Remove colunas obsoletas/duplicadas de PEI (pei_publicado e pei_arquivo)
da tabela governanca_ies; o PEI agora é gerenciado exclusivamente em plano_acao_pei.
"""

from typing import Sequence, Union

from alembic import op

revision: str = "b2c3d4e5f6a7"
down_revision: Union[str, Sequence[str], None] = "a1b2c3d4e5f6"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.execute("ALTER TABLE governanca_ies DROP COLUMN IF EXISTS pei_publicado;")
    op.execute("ALTER TABLE governanca_ies DROP COLUMN IF EXISTS pei_arquivo;")


def downgrade() -> None:
    op.execute("ALTER TABLE governanca_ies ADD COLUMN IF NOT EXISTS pei_publicado VARCHAR(32);")
    op.execute("ALTER TABLE governanca_ies ADD COLUMN IF NOT EXISTS pei_arquivo VARCHAR(500);")
