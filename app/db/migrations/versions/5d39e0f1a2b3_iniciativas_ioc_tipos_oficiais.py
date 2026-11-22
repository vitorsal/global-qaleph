# -*- coding: utf-8 -*-
"""Alinha ck_iniciativas_ioc_tipo aos 6 tipos oficiais de iniciativas_ioc.

Revision ID: 5d39e0f1a2b3
Revises: 4c28d9e0f1a2
Create Date: 2026-11-22
"""

from alembic import op


revision = "5d39e0f1a2b3"
down_revision = "4c28d9e0f1a2"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.execute(
        """
        UPDATE iniciativas_ioc
        SET tipo = CASE upper(trim(tipo))
            WHEN 'CAPACITACAO_LINGUISTICA' THEN 'LINGUA_ESTRANGEIRA'
            WHEN 'DIVERSIFICACAO_CURRICULAR' THEN 'REFORMA_MATRIZ_CURRICULAR'
            WHEN 'CURSO' THEN 'LINGUA_ESTRANGEIRA'
            WHEN 'DISCIPLINA' THEN 'REFORMA_MATRIZ_CURRICULAR'
            WHEN 'PROGRAMA' THEN 'REFORMA_MATRIZ_CURRICULAR'
            WHEN 'WORKSHOP' THEN 'INTERCULTURALIDADE'
            WHEN 'SEMINARIO' THEN 'INTERCULTURALIDADE'
            WHEN 'EVENTO' THEN 'INTERCULTURALIDADE'
            WHEN 'OUTRO' THEN 'INTERCULTURALIDADE'
            ELSE upper(trim(tipo))
        END
        WHERE tipo IS NOT NULL
          AND tipo NOT IN (
              'PLE_PLA_ESTRANGEIROS',
              'LINGUA_ESTRANGEIRA',
              'REFORMA_MATRIZ_CURRICULAR',
              'COIL_MODULO_INTERNACIONAL',
              'INTERCULTURALIDADE',
              'GESTAO_RI'
          );
        """
    )
    op.execute(
        """
        ALTER TABLE iniciativas_ioc
            DROP CONSTRAINT IF EXISTS ck_iniciativas_ioc_tipo;
        ALTER TABLE iniciativas_ioc
            ADD CONSTRAINT ck_iniciativas_ioc_tipo CHECK (
                tipo IS NULL OR tipo IN (
                    'PLE_PLA_ESTRANGEIROS',
                    'LINGUA_ESTRANGEIRA',
                    'REFORMA_MATRIZ_CURRICULAR',
                    'COIL_MODULO_INTERNACIONAL',
                    'INTERCULTURALIDADE',
                    'GESTAO_RI'
                )
            );
        """
    )


def downgrade() -> None:
    op.execute(
        """
        ALTER TABLE iniciativas_ioc
            DROP CONSTRAINT IF EXISTS ck_iniciativas_ioc_tipo;
        ALTER TABLE iniciativas_ioc
            ADD CONSTRAINT ck_iniciativas_ioc_tipo CHECK (
                tipo IS NULL
                OR upper(tipo) IN (
                    'DISCIPLINA',
                    'CURSO',
                    'WORKSHOP',
                    'SEMINARIO',
                    'PROGRAMA',
                    'EVENTO',
                    'OUTRO',
                    'LINGUA_ESTRANGEIRA',
                    'REFORMA_MATRIZ_CURRICULAR'
                )
            ) NOT VALID;
        """
    )
