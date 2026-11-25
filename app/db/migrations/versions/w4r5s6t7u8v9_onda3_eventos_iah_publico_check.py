"""onda3_eventos_iah_publico_check

Estreita `ck_eventos_iah_publico_internacional` em `eventos_iah` para exigir
`publico_internacional <= publico_estimado` quando `publico_estimado > 0`,
alinhando o banco ao `@model_validator` de `app/schemas/casa.py`.

Revision ID: w4r5s6t7u8v9
Revises: v3q4r5s6t7u8
Create Date: 2026-11-25 19:50:00.000000
"""

from collections.abc import Sequence

from alembic import op


revision: str = "w4r5s6t7u8v9"
down_revision: str | Sequence[str] | None = "v3q4r5s6t7u8"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.execute(
        "ALTER TABLE marcos_governanca "
        "DROP CONSTRAINT IF EXISTS marcos_governanca_tipo_marco_check"
    )
    op.execute(
        "ALTER TABLE eventos_iah "
        "DROP CONSTRAINT IF EXISTS ck_eventos_iah_publico_internacional"
    )
    op.execute(
        "ALTER TABLE eventos_iah "
        "ADD CONSTRAINT ck_eventos_iah_publico_internacional "
        "CHECK (publico_internacional >= 0 "
        "AND (publico_estimado = 0 OR publico_internacional <= publico_estimado)) "
        "NOT VALID"
    )
    op.execute(
        "ALTER TABLE eventos_iah "
        "VALIDATE CONSTRAINT ck_eventos_iah_publico_internacional"
    )


def downgrade() -> None:
    op.execute(
        "ALTER TABLE eventos_iah "
        "DROP CONSTRAINT IF EXISTS ck_eventos_iah_publico_internacional"
    )
    op.execute(
        "ALTER TABLE eventos_iah "
        "ADD CONSTRAINT ck_eventos_iah_publico_internacional "
        "CHECK (publico_internacional >= 0) NOT VALID"
    )
    op.execute(
        "ALTER TABLE eventos_iah "
        "VALIDATE CONSTRAINT ck_eventos_iah_publico_internacional"
    )
