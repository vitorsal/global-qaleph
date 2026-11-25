"""beneficiarios_campos_normativos

Adiciona colunas normativas exigidas pelos Anexos XI/XII, Portaria CAPES 289/2018
(Arts. 60 §5º e 64) e Manual AUXPE à tabela `beneficiarios`:
- Endereço estruturado no Brasil: `cep_brasil`, `cidade_brasil`, `uf_brasil`
- Endereço no exterior: `endereco_exterior`
- Qualificação bancária: `tipo_conta_bancaria`
- Situação migratória e vínculo público: `situacao_migratoria`, `servidor_publico`, `afastamento_dou_publicado`
- Domicílio eletrônico oficial: `aceite_domicilio_eletronico`

Revision ID: k2f3a4b5c6d7
Revises: j1e2f3a4b5c6
Create Date: 2026-11-25 10:00:00.000000
"""

from collections.abc import Sequence

from alembic import op


revision: str = "k2f3a4b5c6d7"
down_revision: str | Sequence[str] | None = "j1e2f3a4b5c6"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.execute(
        """
        ALTER TABLE beneficiarios
            ADD COLUMN IF NOT EXISTS cep_brasil VARCHAR(16),
            ADD COLUMN IF NOT EXISTS cidade_brasil VARCHAR(120),
            ADD COLUMN IF NOT EXISTS uf_brasil VARCHAR(2),
            ADD COLUMN IF NOT EXISTS endereco_exterior TEXT,
            ADD COLUMN IF NOT EXISTS tipo_conta_bancaria VARCHAR(32),
            ADD COLUMN IF NOT EXISTS situacao_migratoria VARCHAR(64),
            ADD COLUMN IF NOT EXISTS servidor_publico BOOLEAN,
            ADD COLUMN IF NOT EXISTS afastamento_dou_publicado BOOLEAN,
            ADD COLUMN IF NOT EXISTS aceite_domicilio_eletronico BOOLEAN NOT NULL DEFAULT FALSE;
        """
    )
    op.execute(
        """
        ALTER TABLE beneficiarios DROP CONSTRAINT IF EXISTS ck_beneficiarios_uf_brasil;
        ALTER TABLE beneficiarios ADD CONSTRAINT ck_beneficiarios_uf_brasil CHECK (
            uf_brasil IS NULL OR uf_brasil ~ '^[A-Z]{2}$'
        ) NOT VALID;

        ALTER TABLE beneficiarios DROP CONSTRAINT IF EXISTS ck_beneficiarios_tipo_conta;
        ALTER TABLE beneficiarios ADD CONSTRAINT ck_beneficiarios_tipo_conta CHECK (
            tipo_conta_bancaria IS NULL OR tipo_conta_bancaria IN ('conta_corrente_individual')
        ) NOT VALID;
        """
    )


def downgrade() -> None:
    op.execute(
        """
        ALTER TABLE beneficiarios DROP CONSTRAINT IF EXISTS ck_beneficiarios_tipo_conta;
        ALTER TABLE beneficiarios DROP CONSTRAINT IF EXISTS ck_beneficiarios_uf_brasil;
        ALTER TABLE beneficiarios
            DROP COLUMN IF EXISTS aceite_domicilio_eletronico,
            DROP COLUMN IF EXISTS afastamento_dou_publicado,
            DROP COLUMN IF EXISTS servidor_publico,
            DROP COLUMN IF EXISTS situacao_migratoria,
            DROP COLUMN IF NOT EXISTS tipo_conta_bancaria,
            DROP COLUMN IF EXISTS endereco_exterior,
            DROP COLUMN IF EXISTS uf_brasil,
            DROP COLUMN IF EXISTS cidade_brasil,
            DROP COLUMN IF EXISTS cep_brasil;
        """
    )
