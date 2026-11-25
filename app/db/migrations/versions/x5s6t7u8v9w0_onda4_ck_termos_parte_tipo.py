# -*- coding: utf-8 -*-
"""onda4 ck_termos_parte_tipo

Alinha `ck_termos_parte_tipo` com `ck_termos_coerencia` e com `ParteTipoTermoEnum` (D-02),
admitindo 'comite' e 'rede' além dos valores anteriores.

Revision ID: x5s6t7u8v9w0
Revises: w4r5s6t7u8v9
Create Date: 2026-11-25 20:20:00.000000
"""

from alembic import op


revision = "x5s6t7u8v9w0"
down_revision = "w4r5s6t7u8v9"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.drop_constraint("ck_termos_parte_tipo", "termos", type_="check")
    op.create_check_constraint(
        "ck_termos_parte_tipo",
        "termos",
        "parte_tipo IS NULL OR parte_tipo IN ('ies', 'projeto', 'beneficiario', 'comite', 'rede', 'comite_gestor')",
    )


def downgrade() -> None:
    op.drop_constraint("ck_termos_parte_tipo", "termos", type_="check")
    op.create_check_constraint(
        "ck_termos_parte_tipo",
        "termos",
        "parte_tipo IS NULL OR parte_tipo IN ('ies', 'projeto', 'beneficiario', 'comite_gestor')",
    )
