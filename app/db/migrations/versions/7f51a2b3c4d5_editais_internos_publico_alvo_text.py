# -*- coding: utf-8 -*-
"""Amplia editais_internos.publico_alvo para TEXT para suportar múltiplas modalidades.

Revision ID: 7f51a2b3c4d5
Revises: 6e40f1a2b3c4
Create Date: 2026-11-22
"""

from alembic import op


revision = "7f51a2b3c4d5"
down_revision = "6e40f1a2b3c4"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.execute(
        """
        ALTER TABLE editais_internos
            ALTER COLUMN publico_alvo TYPE TEXT;
        """
    )


def downgrade() -> None:
    op.execute(
        """
        ALTER TABLE editais_internos
            ALTER COLUMN publico_alvo TYPE VARCHAR(128)
            USING left(publico_alvo, 128);
        """
    )
