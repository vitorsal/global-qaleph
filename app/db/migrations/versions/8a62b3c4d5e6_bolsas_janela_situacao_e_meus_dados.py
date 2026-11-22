# -*- coding: utf-8 -*-
"""Adiciona janela e situacao_selecao em bolsas_mobilidade, além de dados bancários,
ações afirmativas e cartas de anuência em beneficiarios.

Revision ID: 8a62b3c4d5e6
Revises: 7f51a2b3c4d5
Create Date: 2026-11-22
"""

from typing import Sequence, Union

from alembic import op


revision: str = "8a62b3c4d5e6"
down_revision: Union[str, Sequence[str], None] = "7f51a2b3c4d5"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.execute(
        """
        ALTER TABLE bolsas_mobilidade
            ADD COLUMN IF NOT EXISTS janela VARCHAR(16),
            ADD COLUMN IF NOT EXISTS situacao_selecao VARCHAR(32);
        """
    )
    op.execute("ALTER TABLE bolsas_mobilidade DROP CONSTRAINT IF EXISTS ck_bolsas_janela;")
    op.execute(
        """
        ALTER TABLE bolsas_mobilidade
            ADD CONSTRAINT ck_bolsas_janela
            CHECK (janela IS NULL OR janela IN ('1_janela', '2_janela'));
        """
    )
    op.execute("ALTER TABLE bolsas_mobilidade DROP CONSTRAINT IF EXISTS ck_bolsas_situacao_selecao;")
    op.execute(
        """
        ALTER TABLE bolsas_mobilidade
            ADD CONSTRAINT ck_bolsas_situacao_selecao
            CHECK (situacao_selecao IS NULL OR situacao_selecao IN ('aprovado', 'cadastro_reserva'));
        """
    )
    op.execute("CREATE OR REPLACE VIEW bolsas AS SELECT * FROM bolsas_mobilidade;")

    op.execute(
        """
        ALTER TABLE beneficiarios
            ADD COLUMN IF NOT EXISTS banco VARCHAR(120),
            ADD COLUMN IF NOT EXISTS agencia VARCHAR(32),
            ADD COLUMN IF NOT EXISTS conta VARCHAR(32),
            ADD COLUMN IF NOT EXISTS beneficiario_acoes_afirmativas BOOLEAN,
            ADD COLUMN IF NOT EXISTS carta_anuencia_brasil_arquivo_id UUID REFERENCES arquivos(id) ON DELETE SET NULL,
            ADD COLUMN IF NOT EXISTS carta_anuencia_exterior_arquivo_id UUID REFERENCES arquivos(id) ON DELETE SET NULL;
        """
    )


def downgrade() -> None:
    for col in (
        "carta_anuencia_exterior_arquivo_id",
        "carta_anuencia_brasil_arquivo_id",
        "beneficiario_acoes_afirmativas",
        "conta",
        "agencia",
        "banco",
    ):
        op.execute(f"ALTER TABLE beneficiarios DROP COLUMN IF EXISTS {col};")

    op.execute("ALTER TABLE bolsas_mobilidade DROP CONSTRAINT IF EXISTS ck_bolsas_situacao_selecao;")
    op.execute("ALTER TABLE bolsas_mobilidade DROP CONSTRAINT IF EXISTS ck_bolsas_janela;")
    op.execute("DROP VIEW IF EXISTS bolsas CASCADE;")
    op.execute(
        """
        ALTER TABLE bolsas_mobilidade
            DROP COLUMN IF EXISTS situacao_selecao,
            DROP COLUMN IF EXISTS janela;
        """
    )
    op.execute("CREATE OR REPLACE VIEW bolsas AS SELECT * FROM bolsas_mobilidade;")
