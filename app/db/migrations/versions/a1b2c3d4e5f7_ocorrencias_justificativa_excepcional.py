"""ocorrencias: justificativa excepcional do afastamento fora dos 30 dias

Revision ID: a1b2c3d4e5f7
Revises: f0a1b2c3d4e5
"""

from alembic import op

revision = "a1b2c3d4e5f7"
down_revision = "f0a1b2c3d4e5"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.execute("ALTER TABLE ocorrencias ADD COLUMN IF NOT EXISTS justificativa_excepcional TEXT")


def downgrade() -> None:
    op.execute("ALTER TABLE ocorrencias DROP COLUMN IF EXISTS justificativa_excepcional")
