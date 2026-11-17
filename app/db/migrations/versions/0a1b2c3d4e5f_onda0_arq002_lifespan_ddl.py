"""onda0_arq002_lifespan_ddl

Onda 0 - Passo 0.1 (ARQ-002):
Converte os 19 `ALTER TABLE ... ADD COLUMN IF NOT EXISTS` e as 9
`CREATE OR REPLACE VIEW` originalmente executados no `lifespan` de
`app/main.py` em uma migration Alembic versionada e idempotente.

Revision ID: 0a1b2c3d4e5f
Revises: i0d1e2f3a4b5
Create Date: 2026-11-17 16:40:00.000000
"""

from typing import Sequence, Union

from alembic import op

revision: str = "0a1b2c3d4e5f"
down_revision: Union[str, Sequence[str], None] = "i0d1e2f3a4b5"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None

_ALTER_COLUMNS = (
    "ALTER TABLE diagnostico_ies ADD COLUMN IF NOT EXISTS is_coordenadora BOOLEAN DEFAULT FALSE NOT NULL;",
    "ALTER TABLE orcamento ADD COLUMN IF NOT EXISTS ano_exercicio INTEGER;",
    "ALTER TABLE orcamento ADD COLUMN IF NOT EXISTS instituicao_id VARCHAR;",
    "ALTER TABLE orcamento ADD COLUMN IF NOT EXISTS tema_id VARCHAR;",
    "ALTER TABLE tema ADD COLUMN IF NOT EXISTS coordenador_id VARCHAR;",
    "ALTER TABLE plano_acao ADD COLUMN IF NOT EXISTS justificativa TEXT;",
    "ALTER TABLE plano_acao ADD COLUMN IF NOT EXISTS objetivos TEXT;",
    "ALTER TABLE plano_acao ADD COLUMN IF NOT EXISTS alinhamento_ods JSONB;",
    "ALTER TABLE plano_acao ADD COLUMN IF NOT EXISTS acoes_inclusao TEXT;",
    "ALTER TABLE plano_acao ADD COLUMN IF NOT EXISTS indicadores_metas JSONB;",
    "ALTER TABLE plano_acao ADD COLUMN IF NOT EXISTS estrategias_comunicacao_externa TEXT;",
    "ALTER TABLE plano_acao ADD COLUMN IF NOT EXISTS mecanismos_transferencia_conhecimento TEXT;",
    "ALTER TABLE diagnostico_ies ADD COLUMN IF NOT EXISTS possui_centro_idiomas BOOLEAN DEFAULT FALSE NOT NULL;",
    "ALTER TABLE diagnostico_ies ADD COLUMN IF NOT EXISTS possui_unidade_relacoes_internacionais BOOLEAN DEFAULT FALSE NOT NULL;",
    "ALTER TABLE bolsas_mobilidade ADD COLUMN IF NOT EXISTS origem_registro VARCHAR(32) DEFAULT 'MANUAL_EXTERNO' NOT NULL;",
    "ALTER TABLE missoes_trabalho ADD COLUMN IF NOT EXISTS origem_registro VARCHAR(32) DEFAULT 'MANUAL_EXTERNO' NOT NULL;",
    "ALTER TABLE producoes_impacto_sociedade ADD COLUMN IF NOT EXISTS titulo_producao VARCHAR(500);",
    "ALTER TABLE producoes_impacto_sociedade ADD COLUMN IF NOT EXISTS descricao_impacto TEXT;",
    "ALTER TABLE producoes_impacto_sociedade ADD COLUMN IF NOT EXISTS parceiro_envolvido VARCHAR(255);",
)

_COMPAT_VIEWS = (
    "CREATE OR REPLACE VIEW planos_acao AS SELECT * FROM plano_acao;",
    "CREATE OR REPLACE VIEW instituicoes_rede AS SELECT * FROM diagnostico_ies;",
    "CREATE OR REPLACE VIEW projetos_cooperacao AS SELECT * FROM projetos_cooperacao_academica;",
    "CREATE OR REPLACE VIEW bolsas AS SELECT * FROM bolsas_mobilidade;",
    "CREATE OR REPLACE VIEW missoes AS SELECT * FROM missoes_trabalho;",
    "CREATE OR REPLACE VIEW parcerias AS SELECT * FROM acordos_cooperacao;",
    "CREATE OR REPLACE VIEW cotutelas AS SELECT * FROM cotutelas_dupla_titulacao;",
    "CREATE OR REPLACE VIEW setor_nao_academico AS SELECT * FROM parceiros_nao_academicos;",
    "CREATE OR REPLACE VIEW producao_cientifica AS SELECT * FROM producoes_intelectuais;",
)


def upgrade() -> None:
    for stmt in _ALTER_COLUMNS:
        op.execute(stmt)
    for stmt in _COMPAT_VIEWS:
        op.execute(stmt)


def downgrade() -> None:
    # Apenas `planos_acao` não existia em `c0ffee0001ab_initial_schema`;
    # as demais colunas e views já pertencem ao schema inicial.
    op.execute("DROP VIEW IF EXISTS planos_acao CASCADE;")
