"""auditoria_papel_registro_e_imutabilidade

Revision ID: b370875cbbe1
Revises: e3f4a5b6c7d8
Create Date: 2026-12-03 15:08:12.731573

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = 'b370875cbbe1'
down_revision: Union[str, Sequence[str], None] = 'e3f4a5b6c7d8'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    """Adiciona `papel` em `auditoria_acesso_dados`, remove CHECK UUID restritivo de
    `registro_id` e cria triggers PostgreSQL de imutabilidade nas tabelas de auditoria (4.3).
    """
    op.execute(
        """
        ALTER TABLE auditoria_acesso_dados
            ADD COLUMN IF NOT EXISTS papel VARCHAR(64);

        ALTER TABLE auditoria_mutacao
            DROP CONSTRAINT IF EXISTS ck_auditoria_mutacao_registro_uuid;
        ALTER TABLE auditoria_acesso_dados
            DROP CONSTRAINT IF EXISTS ck_auditoria_acesso_registro_uuid;

        CREATE OR REPLACE FUNCTION fn_auditoria_imutavel()
        RETURNS TRIGGER
        LANGUAGE plpgsql
        AS $$
        BEGIN
            RAISE EXCEPTION 'Trilha de auditoria (%) é imutável: operação % não permitida.',
                TG_TABLE_NAME, TG_OP;
        END;
        $$;

        DROP TRIGGER IF EXISTS trg_auditoria_mutacao_imutavel ON auditoria_mutacao;
        CREATE TRIGGER trg_auditoria_mutacao_imutavel
            BEFORE UPDATE OR DELETE ON auditoria_mutacao
            FOR EACH ROW
            EXECUTE FUNCTION fn_auditoria_imutavel();

        DROP TRIGGER IF EXISTS trg_auditoria_acesso_dados_imutavel ON auditoria_acesso_dados;
        CREATE TRIGGER trg_auditoria_acesso_dados_imutavel
            BEFORE UPDATE OR DELETE ON auditoria_acesso_dados
            FOR EACH ROW
            EXECUTE FUNCTION fn_auditoria_imutavel();
        """
    )


def downgrade() -> None:
    """Remove triggers de imutabilidade, restaura constraints antigas e remove coluna `papel`."""
    op.execute(
        """
        DROP TRIGGER IF EXISTS trg_auditoria_acesso_dados_imutavel ON auditoria_acesso_dados;
        DROP TRIGGER IF EXISTS trg_auditoria_mutacao_imutavel ON auditoria_mutacao;
        DROP FUNCTION IF EXISTS fn_auditoria_imutavel();

        ALTER TABLE auditoria_mutacao DROP CONSTRAINT IF EXISTS ck_auditoria_mutacao_registro_uuid;
        ALTER TABLE auditoria_mutacao ADD CONSTRAINT ck_auditoria_mutacao_registro_uuid CHECK (
            registro_id IS NULL OR registro_id ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
        ) NOT VALID;

        ALTER TABLE auditoria_acesso_dados DROP CONSTRAINT IF EXISTS ck_auditoria_acesso_registro_uuid;
        ALTER TABLE auditoria_acesso_dados ADD CONSTRAINT ck_auditoria_acesso_registro_uuid CHECK (
            registro_id IS NULL OR registro_id ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
        ) NOT VALID;

        ALTER TABLE auditoria_acesso_dados DROP COLUMN IF EXISTS papel;
        """
    )
