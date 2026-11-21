# -*- coding: utf-8 -*-
"""onda7: atualiza papéis oficiais de membros e comitês (exclui legados).

Revision ID: 3b17c8d9e0f1
Revises: 3a06f5e6a7c8
Create Date: 2026-11-21
"""

from alembic import op


revision = "3b17c8d9e0f1"
down_revision = "3a06f5e6a7c8"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.execute(
        """
        UPDATE membros_rede
        SET papel = 'representante_programa',
            funcao_rede = CASE
                WHEN funcao_rede = 'representante_ppg' THEN 'representante_programa'
                ELSE funcao_rede
            END
        WHERE papel = 'representante_ppg'
        """
    )
    op.execute(
        """
        UPDATE membros_rede
        SET papel = 'representante_programa'
        WHERE papel = 'coord_projeto'
        """
    )
    op.execute(
        """
        UPDATE membros_rede
        SET papel = 'beneficiario'
        WHERE papel IN ('tecnico', 'leitor')
        """
    )

    op.execute("ALTER TABLE membros_rede DROP CONSTRAINT IF EXISTS ck_membros_rede_papel")
    op.execute(
        """
        ALTER TABLE membros_rede
        ADD CONSTRAINT ck_membros_rede_papel CHECK (
            papel IN (
                'comite_administrativo',
                'comite_gestor',
                'coord_tema',
                'representante_programa',
                'responsavel_plano_acao',
                'beneficiario'
            )
        )
        """
    )

    op.execute(
        """
        UPDATE membros_comite
        SET papel_comite = 'REPRESENTANTE_PROGRAMA'
        WHERE papel_comite = 'REPRESENTANTE_PPG'
        """
    )
    op.execute(
        """
        UPDATE membros_comite
        SET funcao_rede = 'representante_programa'
        WHERE funcao_rede = 'representante_ppg'
        """
    )
    op.execute("ALTER TABLE membros_comite DROP CONSTRAINT IF EXISTS ck_membros_comite_papel")
    op.execute(
        """
        ALTER TABLE membros_comite
        ADD CONSTRAINT ck_membros_comite_papel CHECK (
            papel_comite IN (
                'PRESIDENTE',
                'MEMBRO_PRO_REITORIA',
                'MEMBRO_RI',
                'MEMBRO_EXTERNO',
                'COORDENADOR_TEMA',
                'REPRESENTANTE_PROGRAMA',
                'REPRESENTANTE_PPG'
            )
        )
        """
    )


def downgrade() -> None:
    op.execute(
        """
        UPDATE membros_rede
        SET papel = 'representante_ppg'
        WHERE papel = 'representante_programa'
        """
    )
    op.execute(
        """
        UPDATE membros_rede
        SET papel = 'leitor'
        WHERE papel IN ('responsavel_plano_acao', 'beneficiario')
        """
    )
    op.execute("ALTER TABLE membros_rede DROP CONSTRAINT IF EXISTS ck_membros_rede_papel")
    op.execute(
        """
        ALTER TABLE membros_rede
        ADD CONSTRAINT ck_membros_rede_papel CHECK (
            papel IN (
                'comite_administrativo',
                'comite_gestor',
                'coord_tema',
                'coord_projeto',
                'representante_ppg',
                'tecnico',
                'leitor'
            )
        )
        """
    )

    op.execute(
        """
        UPDATE membros_comite
        SET papel_comite = 'REPRESENTANTE_PPG'
        WHERE papel_comite = 'REPRESENTANTE_PROGRAMA'
        """
    )
    op.execute("ALTER TABLE membros_comite DROP CONSTRAINT IF EXISTS ck_membros_comite_papel")
    op.execute(
        """
        ALTER TABLE membros_comite
        ADD CONSTRAINT ck_membros_comite_papel CHECK (
            papel_comite IN (
                'PRESIDENTE',
                'MEMBRO_PRO_REITORIA',
                'MEMBRO_RI',
                'MEMBRO_EXTERNO',
                'COORDENADOR_TEMA',
                'REPRESENTANTE_PPG'
            )
        )
        """
    )
