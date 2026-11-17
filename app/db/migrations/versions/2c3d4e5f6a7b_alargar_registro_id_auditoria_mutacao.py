"""alargar_registro_id_auditoria_mutacao

Ajusta `auditoria_mutacao.registro_id` de `VARCHAR(64)` para `VARCHAR`
para suportar chaves primárias compostas longas (ex.: `orcamento.id`).

Revision ID: 2c3d4e5f6a7b
Revises: 1b2c3d4e5f6a
Create Date: 2026-11-17 16:56:00.000000
"""

from typing import Sequence, Union

from alembic import op

revision: str = "2c3d4e5f6a7b"
down_revision: Union[str, Sequence[str], None] = "1b2c3d4e5f6a"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.execute("ALTER TABLE auditoria_mutacao ALTER COLUMN registro_id TYPE VARCHAR;")


def downgrade() -> None:
    op.execute(
        "ALTER TABLE auditoria_mutacao ALTER COLUMN registro_id TYPE VARCHAR(64) "
        "USING LEFT(registro_id, 64);"
    )
