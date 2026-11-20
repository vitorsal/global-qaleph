"""onda6_62_repasses_despesas_financeiro

Onda 2 (M2): Campos financeiros faltantes em repasses e despesas, tabela
repasse_parcelas, plano_trabalho_anual, situacao_prestacao_contas em
beneficiarios e CHECKs financeiros (NOT VALID).

Revision ID: 32c8f7e8f9a0
Revises: 31b7e6d7e8f9
Create Date: 2026-11-20 19:20:00.000000
"""

from collections.abc import Sequence

from alembic import op

revision: str = "32c8f7e8f9a0"
down_revision: str | Sequence[str] | None = "31b7e6d7e8f9"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    # 1. repasses: colunas faltantes (projeto_id, vigencia_*, prazo_prestacao_contas já existem)
    op.execute(
        """
        ALTER TABLE repasses
            ADD COLUMN IF NOT EXISTS data_repasse DATE,
            ADD COLUMN IF NOT EXISTS valor_bruto NUMERIC(15, 2),
            ADD COLUMN IF NOT EXISTS valor_liquido NUMERIC(15, 2),
            ADD COLUMN IF NOT EXISTS numero_ordem_bancaria VARCHAR(64),
            ADD COLUMN IF NOT EXISTS habilitacao_exterior_ate DATE;
        CREATE UNIQUE INDEX IF NOT EXISTS uq_repasses_rede_auxpe
            ON repasses (rede_id, numero_auxpe)
            WHERE numero_auxpe IS NOT NULL AND btrim(numero_auxpe) <> '';
        """
    )

    # 2. repasse_parcelas (FIN-10)
    op.execute(
        """
        CREATE TABLE IF NOT EXISTS repasse_parcelas (
            id UUID PRIMARY KEY,
            repasse_id UUID NOT NULL REFERENCES repasses(id) ON DELETE CASCADE,
            exercicio INTEGER NOT NULL,
            valor_previsto NUMERIC(15, 2) NOT NULL DEFAULT 0,
            valor_liberado NUMERIC(15, 2) NOT NULL DEFAULT 0,
            data_liberacao DATE,
            criado_em TIMESTAMPTZ NOT NULL DEFAULT NOW()
        );
        CREATE INDEX IF NOT EXISTS ix_repasse_parcelas_repasse_id
            ON repasse_parcelas (repasse_id);
        """
    )

    # 3. plano_trabalho_anual (MET-16)
    op.execute(
        """
        CREATE TABLE IF NOT EXISTS plano_trabalho_anual (
            id UUID PRIMARY KEY,
            rede_id VARCHAR(64) NOT NULL,
            nivel VARCHAR(32) NOT NULL,
            referencia_id VARCHAR(128),
            exercicio INTEGER NOT NULL,
            arquivo_id UUID REFERENCES arquivos(id) ON DELETE SET NULL,
            aprovado_capes_em DATE,
            criado_em TIMESTAMPTZ NOT NULL DEFAULT NOW()
        );
        CREATE INDEX IF NOT EXISTS ix_plano_trabalho_anual_rede_exercicio
            ON plano_trabalho_anual (rede_id, exercicio);
        """
    )

    # 4. despesas (FIN-03, FIN-04, FIN-06, FIN-07, FIN-08, FIN-32, MET-16)
    op.execute(
        """
        ALTER TABLE despesas
            ADD COLUMN IF NOT EXISTS moeda VARCHAR(8) DEFAULT 'BRL',
            ADD COLUMN IF NOT EXISTS valor_moeda_original NUMERIC(15, 2),
            ADD COLUMN IF NOT EXISTS taxa_conversao NUMERIC(12, 6),
            ADD COLUMN IF NOT EXISTS favorecido_socios_declarados BOOLEAN NOT NULL DEFAULT FALSE,
            ADD COLUMN IF NOT EXISTS plano_trabalho_id UUID REFERENCES plano_trabalho_anual(id) ON DELETE SET NULL;
        """
    )
    # Saneamento de códigos legados de meio de pagamento (FIN-07)
    op.execute(
        """
        UPDATE despesas
        SET meio_pagamento_auxpe = CASE meio_pagamento_auxpe
            WHEN 'cartao_pesquisador_credito' THEN 'CARTAO_CREDITO'
            WHEN 'saque_bb_autorizado' THEN 'SAQUE_TAA_BB'
            WHEN 'gru_devolucao' THEN 'BOLETO_GRU_TAA'
            WHEN 'ted_convenio' THEN 'TED_TAA_BB'
            ELSE meio_pagamento_auxpe
        END
        WHERE meio_pagamento_auxpe IN (
            'cartao_pesquisador_credito',
            'saque_bb_autorizado',
            'gru_devolucao',
            'ted_convenio'
        );
        """
    )
    op.execute(
        """
        ALTER TABLE despesas DROP CONSTRAINT IF EXISTS ck_despesas_meio_pagamento;
        ALTER TABLE despesas ADD CONSTRAINT ck_despesas_meio_pagamento CHECK (
            meio_pagamento_auxpe IS NULL OR meio_pagamento_auxpe IN (
                'CARTAO_CREDITO',
                'SAQUE_TAA_BB',
                'SAQUE_VISA_PLUS_EXTERIOR',
                'BOLETO_GRU_TAA',
                'BOLETO_GRU_CAIXA',
                'TED_TAA_BB'
            )
        ) NOT VALID;

        ALTER TABLE despesas DROP CONSTRAINT IF EXISTS ck_despesas_valor_positivo;
        ALTER TABLE despesas ADD CONSTRAINT ck_despesas_valor_positivo CHECK (
            valor IS NULL OR valor > 0 OR tipo_despesa = 'devolucao'
        ) NOT VALID;

        ALTER TABLE despesas DROP CONSTRAINT IF EXISTS ck_despesas_subrubrica_custeio;
        ALTER TABLE despesas ADD CONSTRAINT ck_despesas_subrubrica_custeio CHECK (
            tipo_despesa <> 'custeio' OR subrubrica_codigo IS NOT NULL
        ) NOT VALID;

        ALTER TABLE despesas DROP CONSTRAINT IF EXISTS ck_despesas_ausencia_parentesco_custeio;
        ALTER TABLE despesas ADD CONSTRAINT ck_despesas_ausencia_parentesco_custeio CHECK (
            tipo_despesa <> 'custeio' OR declaracao_ausencia_parentesco = TRUE
        ) NOT VALID;

        ALTER TABLE despesas DROP CONSTRAINT IF EXISTS ck_despesas_hospedagem_pj;
        ALTER TABLE despesas ADD CONSTRAINT ck_despesas_hospedagem_pj CHECK (
            subrubrica_codigo IS NULL
            OR subrubrica_codigo <> 'EV_PJ_HOSPEDAGEM_PALESTRANTE'
            OR favorecido_tipo_documento = 'CNPJ'
        ) NOT VALID;
        """
    )

    # 5. beneficiarios (FIN-36)
    op.execute(
        """
        ALTER TABLE beneficiarios
            ADD COLUMN IF NOT EXISTS situacao_prestacao_contas VARCHAR(32) DEFAULT 'adimplente';
        """
    )

    # 6. CHECKs financeiros em orcamento, repasses, rede_parametros_orcamentarios e plano_acao
    op.execute(
        """
        ALTER TABLE orcamento DROP CONSTRAINT IF EXISTS ck_orcamento_rubrica;
        ALTER TABLE orcamento ADD CONSTRAINT ck_orcamento_rubrica CHECK (
            rubrica IS NULL OR rubrica IN (
                'missoes_trabalho',
                'manutencao_projetos',
                'acoes_institucionais',
                'bolsas',
                'bolsas_mobilidade'
            )
        ) NOT VALID;

        ALTER TABLE orcamento DROP CONSTRAINT IF EXISTS ck_orcamento_valores_nao_negativos;
        ALTER TABLE orcamento ADD CONSTRAINT ck_orcamento_valores_nao_negativos CHECK (
            (aprovado IS NULL OR aprovado >= 0)
            AND (executado IS NULL OR executado >= 0)
            AND (solicitado IS NULL OR solicitado >= 0)
            AND (valor_empenhado IS NULL OR valor_empenhado >= 0)
            AND (devolvido IS NULL OR devolvido >= 0)
        ) NOT VALID;

        ALTER TABLE repasses DROP CONSTRAINT IF EXISTS ck_repasses_valor_nao_negativo;
        ALTER TABLE repasses ADD CONSTRAINT ck_repasses_valor_nao_negativo CHECK (
            valor_repassado IS NULL OR valor_repassado >= 0
        ) NOT VALID;

        ALTER TABLE rede_parametros_orcamentarios DROP CONSTRAINT IF EXISTS ck_rede_param_tetos_nao_negativos;
        ALTER TABLE rede_parametros_orcamentarios ADD CONSTRAINT ck_rede_param_tetos_nao_negativos CHECK (
            (teto_anual IS NULL OR teto_anual >= 0)
            AND (teto_total_4_anos IS NULL OR teto_total_4_anos >= 0)
        ) NOT VALID;

        ALTER TABLE plano_acao DROP CONSTRAINT IF EXISTS ck_plano_acao_metas_nao_negativas;
        ALTER TABLE plano_acao ADD CONSTRAINT ck_plano_acao_metas_nao_negativas CHECK (
            (meta_1_ano IS NULL OR meta_1_ano >= 0)
            AND (meta_2_ano IS NULL OR meta_2_ano >= 0)
            AND (meta_3_ano IS NULL OR meta_3_ano >= 0)
            AND (meta_5_ano IS NULL OR meta_5_ano >= 0)
        ) NOT VALID;
        """
    )


def downgrade() -> None:
    op.execute(
        """
        ALTER TABLE plano_acao DROP CONSTRAINT IF EXISTS ck_plano_acao_metas_nao_negativas;
        ALTER TABLE rede_parametros_orcamentarios DROP CONSTRAINT IF EXISTS ck_rede_param_tetos_nao_negativos;
        ALTER TABLE repasses DROP CONSTRAINT IF EXISTS ck_repasses_valor_nao_negativo;
        ALTER TABLE orcamento DROP CONSTRAINT IF EXISTS ck_orcamento_valores_nao_negativos;
        ALTER TABLE orcamento DROP CONSTRAINT IF EXISTS ck_orcamento_rubrica;
        """
    )
    op.execute("ALTER TABLE beneficiarios DROP COLUMN IF EXISTS situacao_prestacao_contas;")
    op.execute(
        """
        ALTER TABLE despesas DROP CONSTRAINT IF EXISTS ck_despesas_hospedagem_pj;
        ALTER TABLE despesas DROP CONSTRAINT IF EXISTS ck_despesas_ausencia_parentesco_custeio;
        ALTER TABLE despesas DROP CONSTRAINT IF EXISTS ck_despesas_subrubrica_custeio;
        ALTER TABLE despesas DROP CONSTRAINT IF EXISTS ck_despesas_valor_positivo;
        ALTER TABLE despesas
            DROP COLUMN IF EXISTS plano_trabalho_id,
            DROP COLUMN IF EXISTS favorecido_socios_declarados,
            DROP COLUMN IF EXISTS taxa_conversao,
            DROP COLUMN IF EXISTS valor_moeda_original,
            DROP COLUMN IF EXISTS moeda;
        """
    )
    op.execute("DROP TABLE IF EXISTS plano_trabalho_anual;")
    op.execute("DROP TABLE IF EXISTS repasse_parcelas;")
    op.execute(
        """
        DROP INDEX IF EXISTS uq_repasses_rede_auxpe;
        ALTER TABLE repasses
            DROP COLUMN IF EXISTS habilitacao_exterior_ate,
            DROP COLUMN IF EXISTS numero_ordem_bancaria,
            DROP COLUMN IF EXISTS valor_liquido,
            DROP COLUMN IF EXISTS valor_bruto,
            DROP COLUMN IF EXISTS data_repasse;
        """
    )
