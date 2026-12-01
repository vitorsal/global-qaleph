"""acumulo_de_perfis

Remove o índice único (rede_id, email) de `membros_rede`, permitindo que o mesmo e-mail
acumule perfis na rede (2.3). Passa a ser único por (rede, e-mail, papel, tema, IES).

Revision ID: l9a0b1c2d3e4
Revises: k8f9a0b1c2d3
Create Date: 2026-12-01
"""

from collections.abc import Sequence

from alembic import op

revision: str = "l9a0b1c2d3e4"
down_revision: str | Sequence[str] | None = "k8f9a0b1c2d3"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.execute("DROP INDEX IF EXISTS uq_membros_rede_rede_email")
    op.execute(
        "CREATE INDEX IF NOT EXISTS ix_membros_rede_rede_email ON membros_rede (rede_id, email)"
    )
    op.execute(
        "CREATE UNIQUE INDEX IF NOT EXISTS uq_membros_rede_rede_email_papel_escopo "
        "ON membros_rede (rede_id, email, papel, COALESCE(tema_id::text, ''), COALESCE(ies_origem, ''))"
    )


def downgrade() -> None:
    op.execute("DROP INDEX IF EXISTS uq_membros_rede_rede_email_papel_escopo")
    op.execute("DROP INDEX IF EXISTS ix_membros_rede_rede_email")
    op.execute(
        "CREATE UNIQUE INDEX IF NOT EXISTS uq_membros_rede_rede_email ON membros_rede (rede_id, email)"
    )
