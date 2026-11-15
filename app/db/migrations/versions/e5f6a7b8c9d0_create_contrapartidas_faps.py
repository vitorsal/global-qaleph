"""create_contrapartidas_faps

Revision ID: e5f6a7b8c9d0
Revises: d4e5f6a7b8c9
Create Date: 2026-11-15

Cria as tabelas contrapartidas e faps para gestão de contrapartidas institucionais
das IES e aportes das Fundações de Amparo à Pesquisa (FAPs) no módulo de Orçamento.
"""

from typing import Sequence, Union

from alembic import op

revision: str = "e5f6a7b8c9d0"
down_revision: Union[str, Sequence[str], None] = "d4e5f6a7b8c9"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.execute(
        """
        CREATE TABLE IF NOT EXISTS contrapartidas (
            id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            rede_id         VARCHAR(64) NOT NULL REFERENCES painel_config(rede_id),
            ies             VARCHAR(64) NOT NULL,
            tipo            VARCHAR(64) NOT NULL,
            descricao       TEXT NOT NULL,
            valor_estimado  NUMERIC(12, 2) NOT NULL DEFAULT 0,
            exercicio       INTEGER NOT NULL,
            responsavel     VARCHAR(255),
            status          VARCHAR(32) NOT NULL DEFAULT 'ofertada',
            comprovacao     TEXT,
            arquivo_url     VARCHAR(500),
            criado_em       TIMESTAMPTZ DEFAULT NOW(),
            atualizado_em   TIMESTAMPTZ DEFAULT NOW()
        );
        """
    )
    op.execute("CREATE INDEX IF NOT EXISTS idx_contrapartidas_rede ON contrapartidas (rede_id);")
    op.execute("CREATE INDEX IF NOT EXISTS idx_contrapartidas_ies ON contrapartidas (rede_id, ies);")

    op.execute(
        """
        CREATE TABLE IF NOT EXISTS faps (
            id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            rede_id           VARCHAR(64) NOT NULL REFERENCES painel_config(rede_id),
            fap               VARCHAR(128) NOT NULL,
            ies_beneficiaria  VARCHAR(64) NOT NULL,
            itens_fomentados  VARCHAR[],
            valor_estimado    NUMERIC(12, 2) NOT NULL DEFAULT 0,
            valor_repassado   NUMERIC(12, 2) DEFAULT 0,
            valor_executado   NUMERIC(12, 2) DEFAULT 0,
            exercicio         INTEGER NOT NULL,
            status            VARCHAR(32) NOT NULL DEFAULT 'vigente',
            criado_em         TIMESTAMPTZ DEFAULT NOW(),
            atualizado_em     TIMESTAMPTZ DEFAULT NOW()
        );
        """
    )
    op.execute("CREATE INDEX IF NOT EXISTS idx_faps_rede ON faps (rede_id);")
    op.execute("CREATE INDEX IF NOT EXISTS idx_faps_ies ON faps (rede_id, ies_beneficiaria);")


def downgrade() -> None:
    op.execute("DROP TABLE IF EXISTS faps CASCADE;")
    op.execute("DROP TABLE IF EXISTS contrapartidas CASCADE;")
