"""onda1_padronizacao_4_eixos_e_producao

Revision ID: a2b3c4d5e6f7
Revises: f6a7b8c9d0e1
Create Date: 2026-11-16

Onda 1 da Auditoria Técnica:
1. Sincroniza colunas de ProducaoIntelectual (ano, doi, veiculo, issn_isbn, coautores_estrangeiros, paises_coautores, ppg_id, arquivo_id).
2. Sincroniza colunas de PlanoAcaoPei e GovernancaIes com os formulários existentes.
3. Padroniza os 4 eixos de filtro (instituicao_id/ies, tema_id, ano, arquivo_id) nas tabelas relacionais.
"""

from typing import Sequence, Union

from alembic import op

revision: str = "a2b3c4d5e6f7"
down_revision: Union[str, Sequence[str], None] = "f6a7b8c9d0e1"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # 1. ProducaoIntelectual (correção de perda de dados do formulário producao_cientifica)
    op.execute(
        """
        ALTER TABLE producoes_intelectuais
            ADD COLUMN IF NOT EXISTS ano INTEGER,
            ADD COLUMN IF NOT EXISTS doi VARCHAR(255),
            ADD COLUMN IF NOT EXISTS veiculo VARCHAR(500),
            ADD COLUMN IF NOT EXISTS issn_isbn VARCHAR(64),
            ADD COLUMN IF NOT EXISTS coautores_estrangeiros TEXT,
            ADD COLUMN IF NOT EXISTS paises_coautores VARCHAR[],
            ADD COLUMN IF NOT EXISTS ppg_id VARCHAR(128),
            ADD COLUMN IF NOT EXISTS arquivo_id UUID REFERENCES arquivos(id) ON DELETE SET NULL;
        """
    )

    # 2. PlanoAcaoPei & GovernancaIes (sincronização com formulários)
    op.execute(
        """
        ALTER TABLE plano_acao_pei
            ADD COLUMN IF NOT EXISTS ato_normativo VARCHAR(255),
            ADD COLUMN IF NOT EXISTS ano_inicio INTEGER,
            ADD COLUMN IF NOT EXISTS ano_fim INTEGER,
            ADD COLUMN IF NOT EXISTS link_publico VARCHAR(500),
            ADD COLUMN IF NOT EXISTS eixos JSONB,
            ADD COLUMN IF NOT EXISTS metas_resumo TEXT,
            ADD COLUMN IF NOT EXISTS arquivo_id UUID REFERENCES arquivos(id) ON DELETE SET NULL;

        ALTER TABLE governanca_ies
            ADD COLUMN IF NOT EXISTS unidade_ri_arquivo_id UUID REFERENCES arquivos(id) ON DELETE SET NULL,
            ADD COLUMN IF NOT EXISTS centro_linguistico_arquivo_id UUID REFERENCES arquivos(id) ON DELETE SET NULL,
            ADD COLUMN IF NOT EXISTS recursos_arquivo_id UUID REFERENCES arquivos(id) ON DELETE SET NULL;
        """
    )

    # 3. Padronização dos 4 eixos (IES, Tema, Ano, Evidência) nas tabelas de domínio
    alteracoes = [
        ("plano_governanca", ["ano_vigencia INTEGER", "arquivo_id UUID REFERENCES arquivos(id) ON DELETE SET NULL"]),
        ("acoes_comunicacao", ["instituicao_id VARCHAR(64)", "tema_id VARCHAR(128)", "ano INTEGER", "arquivo_id UUID REFERENCES arquivos(id) ON DELETE SET NULL"]),
        ("acordos_cooperacao", ["arquivo_id UUID REFERENCES arquivos(id) ON DELETE SET NULL"]),
        ("projetos_cooperacao_academica", ["tema_id VARCHAR(128)", "ano INTEGER", "arquivo_id UUID REFERENCES arquivos(id) ON DELETE SET NULL"]),
        ("cotutelas_dupla_titulacao", ["tema_id VARCHAR(128)", "arquivo_id UUID REFERENCES arquivos(id) ON DELETE SET NULL"]),
        ("bancas_internacionais", ["instituicao_id VARCHAR(64)", "tema_id VARCHAR(128)", "ano INTEGER", "arquivo_id UUID REFERENCES arquivos(id) ON DELETE SET NULL"]),
        ("disciplinas_ioc", ["instituicao_id VARCHAR(64)", "tema_id VARCHAR(128)", "arquivo_id UUID REFERENCES arquivos(id) ON DELETE SET NULL"]),
        ("iniciativas_ioc", ["tema_id VARCHAR(128)", "ano INTEGER", "arquivo_id UUID REFERENCES arquivos(id) ON DELETE SET NULL"]),
        ("eventos_iah", ["tema_id VARCHAR(128)", "ano INTEGER", "arquivo_id UUID REFERENCES arquivos(id) ON DELETE SET NULL"]),
        ("presencas_estrangeiros", ["tema_id VARCHAR(128)", "ano INTEGER", "arquivo_id UUID REFERENCES arquivos(id) ON DELETE SET NULL"]),
        ("diagnostico_mobilidade", ["tema_id VARCHAR(128)", "arquivo_id UUID REFERENCES arquivos(id) ON DELETE SET NULL"]),
        ("bolsas_mobilidade", ["ano INTEGER", "arquivo_id UUID REFERENCES arquivos(id) ON DELETE SET NULL"]),
        ("missoes_trabalho", ["ano INTEGER", "arquivo_id UUID REFERENCES arquivos(id) ON DELETE SET NULL"]),
        ("parceiros_nao_academicos", ["ano INTEGER", "arquivo_id UUID REFERENCES arquivos(id) ON DELETE SET NULL"]),
        ("producoes_impacto_sociedade", ["arquivo_id UUID REFERENCES arquivos(id) ON DELETE SET NULL"]),
        ("plano_acao", ["ano_meta INTEGER", "arquivo_id UUID REFERENCES arquivos(id) ON DELETE SET NULL"]),
        ("orcamento", ["arquivo_id UUID REFERENCES arquivos(id) ON DELETE SET NULL"]),
        ("contrapartidas", ["tema_id VARCHAR(128)", "arquivo_id UUID REFERENCES arquivos(id) ON DELETE SET NULL"]),
        ("faps", ["tema_id VARCHAR(128)", "arquivo_id UUID REFERENCES arquivos(id) ON DELETE SET NULL"]),
        ("relatorios_prestacao_contas", ["ies VARCHAR(64)", "tema_id VARCHAR(128)", "arquivo_id UUID REFERENCES arquivos(id) ON DELETE SET NULL"]),
        ("comunicacao_ppgs", ["tema_id VARCHAR(128)", "ano INTEGER", "arquivo_id UUID REFERENCES arquivos(id) ON DELETE SET NULL"]),
        ("propriedade_intelectual", ["tema_id VARCHAR(128)", "ano INTEGER", "arquivo_id UUID REFERENCES arquivos(id) ON DELETE SET NULL"]),
        ("acolhimento_iah", ["tema_id VARCHAR(128)", "ano INTEGER"]),
    ]

    for tabela, cols in alteracoes:
        clausulas = ", ".join(f"ADD COLUMN IF NOT EXISTS {c}" for c in cols)
        op.execute(f"ALTER TABLE {tabela} {clausulas};")


def downgrade() -> None:
    pass
