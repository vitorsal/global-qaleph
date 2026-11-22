# -*- coding: utf-8 -*-
"""Alinha ck_acolhimento_tipo aos 5 eixos oficiais de acolhimento_iah.

Revision ID: 6e40f1a2b3c4
Revises: 5d39e0f1a2b3
Create Date: 2026-11-22
"""

from alembic import op


revision = "6e40f1a2b3c4"
down_revision = "5d39e0f1a2b3"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.execute(
        """
        UPDATE acolhimento_iah
        SET tipo = CASE lower(trim(tipo))
            WHEN 'moradia' THEN 'ALJ'
            WHEN 'alojamento_moradia' THEN 'ALJ'
            WHEN 'curso_portugues' THEN 'PLE'
            WHEN 'documentacao' THEN 'VAM'
            WHEN 'suporte_visto_documentacao' THEN 'VAM'
            WHEN 'recepcao' THEN 'PSI'
            WHEN 'tutoria' THEN 'PSI'
            WHEN 'integracao' THEN 'PSI'
            WHEN 'outro' THEN 'PSI'
            ELSE upper(trim(tipo))
        END
        WHERE tipo IS NOT NULL
          AND upper(trim(tipo)) NOT IN ('ALJ', 'AUX', 'PSI', 'PLE', 'VAM');
        """
    )
    op.execute(
        """
        ALTER TABLE acolhimento_iah
            DROP CONSTRAINT IF EXISTS ck_acolhimento_tipo;
        ALTER TABLE acolhimento_iah
            ADD CONSTRAINT ck_acolhimento_tipo CHECK (
                tipo IS NULL OR tipo IN ('ALJ', 'AUX', 'PSI', 'PLE', 'VAM')
            );
        """
    )


def downgrade() -> None:
    op.execute(
        """
        ALTER TABLE acolhimento_iah
            DROP CONSTRAINT IF EXISTS ck_acolhimento_tipo;
        ALTER TABLE acolhimento_iah
            ADD CONSTRAINT ck_acolhimento_tipo CHECK (
                tipo IS NULL OR tipo IN (
                    'recepcao',
                    'moradia',
                    'documentacao',
                    'curso_portugues',
                    'tutoria',
                    'integracao',
                    'outro'
                )
            ) NOT VALID;
        """
    )
