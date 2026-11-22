# -*- coding: utf-8 -*-
"""Alinha ck_redes_int_papel_ies com o domínio oficial de redes_internacionais.

Revision ID: 4c28d9e0f1a2
Revises: 3b17c8d9e0f1
Create Date: 2026-11-21
"""

from alembic import op


revision = "4c28d9e0f1a2"
down_revision = "3b17c8d9e0f1"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.execute(
        """
        UPDATE redes_internacionais
        SET papel_ies = CASE papel_ies
            WHEN 'membro' THEN 'membro_pleno'
            WHEN 'parceira' THEN 'membro_associado'
            WHEN 'participante' THEN 'membro_associado'
            ELSE papel_ies
        END
        WHERE papel_ies IN ('membro', 'parceira', 'participante');
        """
    )
    op.execute(
        """
        ALTER TABLE redes_internacionais
            DROP CONSTRAINT IF EXISTS ck_redes_int_papel_ies;
        ALTER TABLE redes_internacionais
            ADD CONSTRAINT ck_redes_int_papel_ies CHECK (
                papel_ies IS NULL OR papel_ies IN (
                    'coordenadora', 'membro_pleno', 'membro_associado', 'observadora'
                )
            );
        """
    )


def downgrade() -> None:
    op.execute(
        """
        ALTER TABLE redes_internacionais
            DROP CONSTRAINT IF EXISTS ck_redes_int_papel_ies;
        ALTER TABLE redes_internacionais
            ADD CONSTRAINT ck_redes_int_papel_ies CHECK (
                papel_ies IS NULL OR papel_ies IN (
                    'coordenadora', 'membro', 'parceira', 'participante', 'observadora'
                )
            ) NOT VALID;
        """
    )
