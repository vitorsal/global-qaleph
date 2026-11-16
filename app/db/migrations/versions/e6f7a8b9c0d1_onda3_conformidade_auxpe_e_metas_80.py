"""onda3_conformidade_auxpe_e_metas_80

Onda 3 da Auditoria Técnica:
- Segregação de rubricas oficiais e nível Comitê Gestor (TED/Convênio) vs Temas/Projetos (AUXPE)
- Campos e validações do Manual AUXPE em despesas e missoes_trabalho
- Código oficial das 5 contrapartidas GAIA em contrapartidas
- Conexão plano_acao <-> dimensao_indicador para regra de >= 80% nos marcos de 2 e 5 anos

Revision ID: e6f7a8b9c0d1
Revises: d5e6f7a8b9c0
Create Date: 2026-11-16 15:45:00.000000
"""

from typing import Sequence, Union

from alembic import op

revision: str = "e6f7a8b9c0d1"
down_revision: Union[str, Sequence[str], None] = "d5e6f7a8b9c0"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # 1. orcamento: tipo_recurso_auxpe e vedacao_verificada
    op.execute("ALTER TABLE orcamento ADD COLUMN IF NOT EXISTS tipo_recurso_auxpe VARCHAR(64);")
    op.execute("ALTER TABLE orcamento ADD COLUMN IF NOT EXISTS vedacao_verificada BOOLEAN DEFAULT FALSE;")

    # 2. contrapartidas: codigo_contrapartida_gaia
    op.execute("ALTER TABLE contrapartidas ADD COLUMN IF NOT EXISTS codigo_contrapartida_gaia VARCHAR(64);")
    op.execute(
        "CREATE INDEX IF NOT EXISTS idx_contrapartidas_gaia_codigo "
        "ON contrapartidas (rede_id, ies, exercicio, codigo_contrapartida_gaia);"
    )

    # 3. despesas: vínculo orçamentário, 4 eixos e campos AUXPE
    op.execute("ALTER TABLE despesas ADD COLUMN IF NOT EXISTS orcamento_id VARCHAR(255);")
    op.execute("ALTER TABLE despesas ADD COLUMN IF NOT EXISTS instituicao_id VARCHAR(64);")
    op.execute("ALTER TABLE despesas ADD COLUMN IF NOT EXISTS tema_id VARCHAR(128);")
    op.execute("ALTER TABLE despesas ADD COLUMN IF NOT EXISTS exercicio INTEGER;")
    op.execute("ALTER TABLE despesas ADD COLUMN IF NOT EXISTS rubrica VARCHAR(64);")
    op.execute("ALTER TABLE despesas ADD COLUMN IF NOT EXISTS meio_pagamento_auxpe VARCHAR(64);")
    op.execute("ALTER TABLE despesas ADD COLUMN IF NOT EXISTS vedacao_verificada BOOLEAN DEFAULT FALSE;")

    # 4. missoes_trabalho: campos AUXPE e acordo
    op.execute("ALTER TABLE missoes_trabalho ADD COLUMN IF NOT EXISTS categoria_membro VARCHAR(64);")
    op.execute("ALTER TABLE missoes_trabalho ADD COLUMN IF NOT EXISTS tipo_missao VARCHAR(64);")
    op.execute("ALTER TABLE missoes_trabalho ADD COLUMN IF NOT EXISTS com_acordo BOOLEAN DEFAULT FALSE;")
    op.execute(
        "ALTER TABLE missoes_trabalho ADD COLUMN IF NOT EXISTS acordo_id UUID "
        "REFERENCES acordos_cooperacao(id) ON DELETE SET NULL;"
    )
    op.execute("ALTER TABLE missoes_trabalho ADD COLUMN IF NOT EXISTS valor_passagens NUMERIC(14, 2);")
    op.execute("ALTER TABLE missoes_trabalho ADD COLUMN IF NOT EXISTS valor_diarias NUMERIC(14, 2);")
    op.execute("ALTER TABLE missoes_trabalho ADD COLUMN IF NOT EXISTS valor_seguro NUMERIC(14, 2);")

    # 5. plano_acao: metas de 2 e 5 anos e IES participantes
    op.execute("ALTER TABLE plano_acao ADD COLUMN IF NOT EXISTS ies_participantes VARCHAR[];")
    op.execute("ALTER TABLE plano_acao ADD COLUMN IF NOT EXISTS marco_ano_avaliacao VARCHAR(32);")
    op.execute("ALTER TABLE plano_acao ADD COLUMN IF NOT EXISTS meta_2_ano NUMERIC;")
    op.execute("ALTER TABLE plano_acao ADD COLUMN IF NOT EXISTS meta_5_ano NUMERIC;")
    op.execute("ALTER TABLE plano_acao ADD COLUMN IF NOT EXISTS valor_atingido_2_ano NUMERIC;")
    op.execute("ALTER TABLE plano_acao ADD COLUMN IF NOT EXISTS valor_atingido_5_ano NUMERIC;")

    # 6. dimensao_indicador: vínculo com plano_acao, tema_id e marco de avaliação
    op.execute(
        "ALTER TABLE dimensao_indicador ADD COLUMN IF NOT EXISTS plano_acao_id UUID "
        "REFERENCES plano_acao(id) ON DELETE CASCADE;"
    )
    op.execute("ALTER TABLE dimensao_indicador ADD COLUMN IF NOT EXISTS tema_id VARCHAR(128);")
    op.execute("ALTER TABLE dimensao_indicador ADD COLUMN IF NOT EXISTS marco_ano_avaliacao VARCHAR(32);")
    op.execute(
        "CREATE INDEX IF NOT EXISTS idx_dimensao_indicador_plano_acao "
        "ON dimensao_indicador (plano_acao_id);"
    )


def downgrade() -> None:
    op.execute("DROP INDEX IF EXISTS idx_dimensao_indicador_plano_acao;")
    op.execute("ALTER TABLE dimensao_indicador DROP COLUMN IF EXISTS marco_ano_avaliacao;")
    op.execute("ALTER TABLE dimensao_indicador DROP COLUMN IF EXISTS tema_id;")
    op.execute("ALTER TABLE dimensao_indicador DROP COLUMN IF EXISTS plano_acao_id;")

    op.execute("ALTER TABLE plano_acao DROP COLUMN IF EXISTS valor_atingido_5_ano;")
    op.execute("ALTER TABLE plano_acao DROP COLUMN IF EXISTS valor_atingido_2_ano;")
    op.execute("ALTER TABLE plano_acao DROP COLUMN IF EXISTS meta_5_ano;")
    op.execute("ALTER TABLE plano_acao DROP COLUMN IF EXISTS meta_2_ano;")
    op.execute("ALTER TABLE plano_acao DROP COLUMN IF EXISTS marco_ano_avaliacao;")
    op.execute("ALTER TABLE plano_acao DROP COLUMN IF EXISTS ies_participantes;")

    op.execute("ALTER TABLE missoes_trabalho DROP COLUMN IF EXISTS valor_seguro;")
    op.execute("ALTER TABLE missoes_trabalho DROP COLUMN IF EXISTS valor_diarias;")
    op.execute("ALTER TABLE missoes_trabalho DROP COLUMN IF EXISTS valor_passagens;")
    op.execute("ALTER TABLE missoes_trabalho DROP COLUMN IF EXISTS acordo_id;")
    op.execute("ALTER TABLE missoes_trabalho DROP COLUMN IF EXISTS com_acordo;")
    op.execute("ALTER TABLE missoes_trabalho DROP COLUMN IF EXISTS tipo_missao;")
    op.execute("ALTER TABLE missoes_trabalho DROP COLUMN IF EXISTS categoria_membro;")

    op.execute("ALTER TABLE despesas DROP COLUMN IF EXISTS vedacao_verificada;")
    op.execute("ALTER TABLE despesas DROP COLUMN IF EXISTS meio_pagamento_auxpe;")
    op.execute("ALTER TABLE despesas DROP COLUMN IF EXISTS rubrica;")
    op.execute("ALTER TABLE despesas DROP COLUMN IF EXISTS exercicio;")
    op.execute("ALTER TABLE despesas DROP COLUMN IF EXISTS tema_id;")
    op.execute("ALTER TABLE despesas DROP COLUMN IF EXISTS instituicao_id;")
    op.execute("ALTER TABLE despesas DROP COLUMN IF EXISTS orcamento_id;")

    op.execute("DROP INDEX IF EXISTS idx_contrapartidas_gaia_codigo;")
    op.execute("ALTER TABLE contrapartidas DROP COLUMN IF EXISTS codigo_contrapartida_gaia;")

    op.execute("ALTER TABLE orcamento DROP COLUMN IF EXISTS vedacao_verificada;")
    op.execute("ALTER TABLE orcamento DROP COLUMN IF EXISTS tipo_recurso_auxpe;")
