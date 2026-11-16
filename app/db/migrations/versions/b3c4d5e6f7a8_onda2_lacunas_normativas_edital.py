"""onda2_lacunas_normativas_edital

Revision ID: b3c4d5e6f7a8
Revises: a2b3c4d5e6f7
Create Date: 2026-11-16

Onda 2 da Auditoria Técnica — Cobertura das Lacunas Normativas do Edital 13/2025 e Anexo III:
1. Dimensão 1: Cria compartilhamento_infraestrutura e estende membros_comite (papéis, vigência, portaria).
2. Dimensão 2: Cria redes_internacionais e estende projetos_cooperacao_academica (ano_inicio, status, valor_captado, moeda).
3. Dimensão 5: Adiciona categoria_beneficiario, pais_origem, com_acordo, acordo_id, ppg_id, fonte_recurso
   em bolsas_mobilidade e categoria_beneficiario, agencia_fomento, com_acordo em diagnostico_mobilidade.
"""

from typing import Sequence, Union

from alembic import op

revision: str = "b3c4d5e6f7a8"
down_revision: Union[str, Sequence[str], None] = "a2b3c4d5e6f7"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # 1. Dimensão 1 — Compartilhamento de Infraestrutura entre IES (Edital 7.2.II)
    op.execute(
        """
        CREATE TABLE IF NOT EXISTS compartilhamento_infraestrutura (
            id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            rede_id VARCHAR(128) NOT NULL REFERENCES painel_config(rede_id) ON DELETE CASCADE,
            ies_cedente_id VARCHAR(64) NOT NULL,
            ies_beneficiaria_id VARCHAR(64) NOT NULL,
            tema_id VARCHAR(128),
            tipo_infraestrutura VARCHAR(64) NOT NULL,
            descricao_uso TEXT,
            qtd_beneficiarios INTEGER DEFAULT 0,
            ano INTEGER,
            evidencia_arquivo_id UUID REFERENCES arquivos(id) ON DELETE SET NULL,
            criado_em TIMESTAMPTZ DEFAULT NOW(),
            atualizado_em TIMESTAMPTZ DEFAULT NOW(),
            CONSTRAINT ck_compartilhamento_ies_distintas CHECK (ies_cedente_id <> ies_beneficiaria_id)
        );
        CREATE INDEX IF NOT EXISTS idx_compartilhamento_rede_cedente
            ON compartilhamento_infraestrutura (rede_id, ies_cedente_id);
        CREATE INDEX IF NOT EXISTS idx_compartilhamento_rede_benef
            ON compartilhamento_infraestrutura (rede_id, ies_beneficiaria_id);
        """
    )

    # 2. Dimensão 1 — Membros de Comitê (unificação com membros-ui.js e novos papéis)
    op.execute(
        """
        ALTER TABLE membros_comite
            ADD COLUMN IF NOT EXISTS tema_id VARCHAR(128),
            ADD COLUMN IF NOT EXISTS ppg_id VARCHAR(128),
            ADD COLUMN IF NOT EXISTS funcao_rede VARCHAR(64),
            ADD COLUMN IF NOT EXISTS data_inicio DATE,
            ADD COLUMN IF NOT EXISTS data_fim DATE,
            ADD COLUMN IF NOT EXISTS status VARCHAR(32) NOT NULL DEFAULT 'ativo',
            ADD COLUMN IF NOT EXISTS motivo_saida TEXT,
            ADD COLUMN IF NOT EXISTS portaria_arquivo_id UUID REFERENCES arquivos(id) ON DELETE SET NULL;

        ALTER TABLE membros_comite DROP CONSTRAINT IF EXISTS ck_membros_comite_papel;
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
            );
        """
    )

    # 3. Dimensão 2 — Projetos de Cooperação Acadêmica (campos complementares) & Redes Internacionais
    op.execute(
        """
        ALTER TABLE projetos_cooperacao_academica
            ADD COLUMN IF NOT EXISTS ano_inicio INTEGER,
            ADD COLUMN IF NOT EXISTS status VARCHAR(32) DEFAULT 'ativo',
            ADD COLUMN IF NOT EXISTS valor_captado NUMERIC,
            ADD COLUMN IF NOT EXISTS moeda VARCHAR(16) DEFAULT 'BRL';

        CREATE TABLE IF NOT EXISTS redes_internacionais (
            id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            rede_id VARCHAR(128) NOT NULL REFERENCES painel_config(rede_id) ON DELETE CASCADE,
            instituicao_id VARCHAR(64) NOT NULL,
            ppg_id VARCHAR(128),
            tema_id VARCHAR(128),
            nome_rede VARCHAR(500) NOT NULL,
            sigla VARCHAR(64),
            pais_sede VARCHAR(128),
            regiao_geografica VARCHAR(64),
            is_brics BOOLEAN NOT NULL DEFAULT FALSE,
            papel_ies VARCHAR(64) NOT NULL DEFAULT 'membro_pleno',
            qtd_paises INTEGER,
            ano_ingresso INTEGER,
            ano INTEGER,
            status VARCHAR(32) NOT NULL DEFAULT 'ativa',
            evidencia_arquivo_id UUID REFERENCES arquivos(id) ON DELETE SET NULL,
            criado_em TIMESTAMPTZ DEFAULT NOW(),
            atualizado_em TIMESTAMPTZ DEFAULT NOW()
        );
        CREATE INDEX IF NOT EXISTS idx_redes_internacionais_rede_ies
            ON redes_internacionais (rede_id, instituicao_id);
        """
    )

    # 4. Dimensão 5 — Mobilidade (categoria_beneficiario, pais_origem, com_acordo)
    op.execute(
        """
        ALTER TABLE diagnostico_mobilidade
            ADD COLUMN IF NOT EXISTS categoria_beneficiario VARCHAR(64),
            ADD COLUMN IF NOT EXISTS agencia_fomento VARCHAR(64),
            ADD COLUMN IF NOT EXISTS com_acordo BOOLEAN;

        ALTER TABLE bolsas_mobilidade
            ADD COLUMN IF NOT EXISTS categoria_beneficiario VARCHAR(64),
            ADD COLUMN IF NOT EXISTS pais_origem VARCHAR(128),
            ADD COLUMN IF NOT EXISTS continente VARCHAR(64),
            ADD COLUMN IF NOT EXISTS is_brics BOOLEAN NOT NULL DEFAULT FALSE,
            ADD COLUMN IF NOT EXISTS com_acordo BOOLEAN NOT NULL DEFAULT FALSE,
            ADD COLUMN IF NOT EXISTS acordo_id UUID REFERENCES acordos_cooperacao(id) ON DELETE SET NULL,
            ADD COLUMN IF NOT EXISTS ppg_id VARCHAR(128),
            ADD COLUMN IF NOT EXISTS fonte_recurso VARCHAR(64);
        """
    )


def downgrade() -> None:
    pass
