"""create_governanca_e_marcos_tables

Revision ID: 43fd71dd4afe
Revises: 
Create Date: 2026-11-01 22:59:21.916359

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = '43fd71dd4afe'
down_revision: Union[str, Sequence[str], None] = None
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    """Upgrade schema."""
    # 1. Tabela comites
    op.execute("""
        CREATE TABLE IF NOT EXISTS comites (
            id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            rede_id VARCHAR(64) NOT NULL REFERENCES painel_config(rede_id) ON DELETE CASCADE,
            tipo_comite VARCHAR(32) NOT NULL CHECK (tipo_comite IN ('GESTOR', 'ADMINISTRATIVO')),
            descricao TEXT,
            criado_em TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
            atualizado_em TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
        );
        CREATE INDEX IF NOT EXISTS idx_comites_rede ON comites (rede_id);
    """)

    # 2. Tabela membros_comite
    op.execute("""
        CREATE TABLE IF NOT EXISTS membros_comite (
            id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            comite_id UUID NOT NULL REFERENCES comites(id) ON DELETE CASCADE,
            instituicao_id VARCHAR(64) NOT NULL,
            nome_representante VARCHAR(255) NOT NULL,
            cargo_institucional VARCHAR(255),
            papel_comite VARCHAR(32) NOT NULL CHECK (papel_comite IN ('PRESIDENTE', 'MEMBRO_PRO_REITORIA', 'MEMBRO_RI', 'MEMBRO_EXTERNO')),
            email VARCHAR(255),
            criado_em TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
            atualizado_em TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
        );
        CREATE INDEX IF NOT EXISTS idx_membros_comite_comite ON membros_comite (comite_id);
        CREATE INDEX IF NOT EXISTS idx_membros_comite_ies ON membros_comite (instituicao_id);
    """)

    # 3. Tabela plano_governanca
    op.execute("""
        CREATE TABLE IF NOT EXISTS plano_governanca (
            id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            rede_id VARCHAR(64) NOT NULL UNIQUE REFERENCES painel_config(rede_id) ON DELETE CASCADE,
            organograma_deliberativo TEXT,
            politica_distribuicao_recursos TEXT,
            diretrizes_inclusao_assimetrias TEXT,
            plano_comunicacao_difusao TEXT,
            gestao_riscos_mitigacao TEXT,
            contrapartidas_institucionais TEXT,
            criado_em TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
            atualizado_em TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
        );
        CREATE INDEX IF NOT EXISTS idx_plano_governanca_rede ON plano_governanca (rede_id);
    """)

    # 4. Tabela marcos_governanca
    op.execute("""
        CREATE TABLE IF NOT EXISTS marcos_governanca (
            id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            rede_id VARCHAR(64) NOT NULL REFERENCES painel_config(rede_id) ON DELETE CASCADE,
            tipo_marco VARCHAR(64) NOT NULL CHECK (tipo_marco IN ('ATA_INICIAL_60_DIAS', 'RELATORIO_ANO_1', 'AVALIACAO_INTERMEDIARIA_ANO_2', 'RELATORIO_ANO_3', 'AVALIACAO_FINAL_ANO_5', 'INDICADORES_EVOLUCAO')),
            data_limite_capes DATE NOT NULL,
            data_entrega_efetiva DATE,
            status_entrega VARCHAR(32) NOT NULL DEFAULT 'PENDENTE' CHECK (status_entrega IN ('PENDENTE', 'ENTREGUE', 'APROVADA_CAPES', 'REJEITADA')),
            percentual_cumprimento_metas NUMERIC(5, 2),
            arquivo_comprobatorio_url VARCHAR(500),
            observacoes TEXT,
            criado_em TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
            atualizado_em TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
        );
        CREATE INDEX IF NOT EXISTS idx_marcos_governanca_rede ON marcos_governanca (rede_id);
        CREATE INDEX IF NOT EXISTS idx_marcos_governanca_tipo ON marcos_governanca (rede_id, tipo_marco);
    """)


def downgrade() -> None:
    """Downgrade schema."""
    op.execute("DROP TABLE IF EXISTS marcos_governanca CASCADE;")
    op.execute("DROP TABLE IF EXISTS plano_governanca CASCADE;")
    op.execute("DROP TABLE IF EXISTS membros_comite CASCADE;")
    op.execute("DROP TABLE IF EXISTS comites CASCADE;")
