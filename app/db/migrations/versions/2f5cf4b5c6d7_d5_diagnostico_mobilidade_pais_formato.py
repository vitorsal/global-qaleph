"""d5_diagnostico_mobilidade_pais_formato

Linha de base de mobilidade (D5):

1. Adiciona `pais` a `diagnostico_mobilidade`. O schema já derivava continente e BRICS
   do país, mas não havia onde guardá-lo. BRICS é ortogonal ao continente: o país conta
   no seu continente e também em BRICS (`is_brics`).
2. Torna `formato` opcional (sem default). Os registros importados nunca informaram o
   formato — o "presencial" vinha do default da coluna. Os registros sem país (todos os
   importados) voltam a NULL para aparecerem como "formato não informado".

Backup prévio: `backups/diagnostico_mobilidade_2026-11-20_antes_formato_pais.sql` (fora do git).

Revision ID: 2f5cf4b5c6d7
Revises: 2e4bf3a4b5c6
Create Date: 2026-11-20 20:00:00.000000
"""

from typing import Sequence, Union

from alembic import op

revision: str = "2f5cf4b5c6d7"
down_revision: Union[str, Sequence[str], None] = "2e4bf3a4b5c6"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.execute("ALTER TABLE diagnostico_mobilidade ADD COLUMN IF NOT EXISTS pais VARCHAR(128)")
    op.execute("ALTER TABLE diagnostico_mobilidade ALTER COLUMN formato DROP DEFAULT")
    op.execute("ALTER TABLE diagnostico_mobilidade ALTER COLUMN formato DROP NOT NULL")
    op.execute("UPDATE diagnostico_mobilidade SET formato = NULL WHERE pais IS NULL")


def downgrade() -> None:
    op.execute("UPDATE diagnostico_mobilidade SET formato = 'presencial' WHERE formato IS NULL")
    op.execute("ALTER TABLE diagnostico_mobilidade ALTER COLUMN formato SET DEFAULT 'presencial'")
    op.execute("ALTER TABLE diagnostico_mobilidade ALTER COLUMN formato SET NOT NULL")
    op.execute("ALTER TABLE diagnostico_mobilidade DROP COLUMN IF EXISTS pais")
