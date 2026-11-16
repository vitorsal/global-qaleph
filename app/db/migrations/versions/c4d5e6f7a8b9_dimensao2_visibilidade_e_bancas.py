"""dimensao2_visibilidade_e_bancas

Revision ID: c4d5e6f7a8b9
Revises: b3c4d5e6f7a8
Create Date: 2026-11-16

Dimensão 2 (Cooperação e Visibilidade Internacional):
1. Cria tabela visibilidade_internacional (eventos no exterior, prêmios, cátedras, comitês editoriais).
2. Adiciona tipo_participacao em bancas_internacionais (examinador_externo, coorientador_estrangeiro, presidente_convidado).
"""

from typing import Sequence, Union

from alembic import op

revision: str = "c4d5e6f7a8b9"
down_revision: Union[str, Sequence[str], None] = "b3c4d5e6f7a8"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.execute(
        """
        CREATE TABLE IF NOT EXISTS visibilidade_internacional (
            id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            rede_id VARCHAR(128) NOT NULL REFERENCES painel_config(rede_id) ON DELETE CASCADE,
            instituicao_id VARCHAR(64) NOT NULL,
            ppg_id VARCHAR(128),
            tema_id VARCHAR(128),
            tipo_registro VARCHAR(64) NOT NULL,
            titulo VARCHAR(500) NOT NULL,
            entidade_organizadora VARCHAR(255),
            pais VARCHAR(128),
            regiao_geografica VARCHAR(64),
            is_brics BOOLEAN NOT NULL DEFAULT FALSE,
            cidade VARCHAR(128),
            data_evento DATE,
            ano INTEGER,
            papel_participacao VARCHAR(128),
            publico_estimado INTEGER DEFAULT 0,
            descricao TEXT,
            evidencia_arquivo_id UUID REFERENCES arquivos(id) ON DELETE SET NULL,
            criado_em TIMESTAMPTZ DEFAULT NOW(),
            atualizado_em TIMESTAMPTZ DEFAULT NOW()
        );
        CREATE INDEX IF NOT EXISTS idx_visibilidade_int_rede_ies
            ON visibilidade_internacional (rede_id, instituicao_id);
        CREATE INDEX IF NOT EXISTS idx_visibilidade_int_tipo
            ON visibilidade_internacional (rede_id, tipo_registro);

        ALTER TABLE bancas_internacionais
            ADD COLUMN IF NOT EXISTS tipo_participacao VARCHAR(64) DEFAULT 'examinador_externo';
        """
    )


def downgrade() -> None:
    pass
