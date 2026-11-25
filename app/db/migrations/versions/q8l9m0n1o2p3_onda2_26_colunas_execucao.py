"""onda2_26_colunas_execucao

Onda 2.6 — colunas e travas da fase de execução que o plano reúne num único
passo de banco:

  - **M-05 / S-13** `marcos_governanca.ano_referencia` (+ janela 2026–2031):
    sem o ano, o cumprimento de metas do Edital 27.3 não se desagrega por
    exercício.
  - **D-10** `ck_tema_coordenador_regime`: o coordenador de tema só pode ter
    vínculo efetivo permanente (Manual Sistema 7.1.1; Anexo X Cl. 3ª III) —
    `projeto` já tinha `ck_projeto_regime_vinculo`, `tema` não.
  - **F-06** `ck_missoes_afastamento`: missão custeada pela CAPES exige o ato
    de afastamento publicado (Portaria 8/2018 art. 16 §1º).
  - **F-15** `bolsas_mobilidade.intersticio_prazo_limite`: 60 meses para
    integralizar o interstício (Portaria 289/2018 arts. 100-101).
  - **F-17** `bolsas_mobilidade.prazo_pc_chegada` / `prazo_pc_retorno`:
    prestação de contas de chegada em 30 dias e de retorno em 60 dias
    (Portaria 289/2018 arts. 21-22, 96-97).
  - **D-01** `painel_config.nota_merito` + `parecer_merito_arquivo_id`:
    Edital 21.4.2 / 21.4.3.
  - **F-09** `despesas.fonte_taxa`: o Manual AUXPE Seção 4 manda usar o dólar
    turismo do BB, enquanto o sistema converte por PTAX/BCB; registrar a fonte
    torna a divergência auditável em vez de invisível.

Nota sobre **F-17**: `bolsas_mobilidade.data_retorno_previsto` já é gerada como
`data_fim + 60` e, apesar do nome, é o prazo do art. 22 — a coluna recebe um
comentário apontando a equivalência com `prazo_pc_retorno`, e é mantida porque
`prazos_bolsa`, `monitoramento_prazos` e `beneficiarios_service` a leem. A
consolidação de uma das duas é limpeza posterior, não desta janela.

Revision ID: q8l9m0n1o2p3
Revises: p7k8l9m0n1o2
Create Date: 2026-11-25 11:50:00.000000
"""

from collections.abc import Sequence

from alembic import op


revision: str = "q8l9m0n1o2p3"
down_revision: str | Sequence[str] | None = "p7k8l9m0n1o2"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    # M-05 / S-13
    op.execute(
        """
        ALTER TABLE marcos_governanca ADD COLUMN IF NOT EXISTS ano_referencia INTEGER;
        UPDATE marcos_governanca
        SET ano_referencia = EXTRACT(YEAR FROM data_limite_capes)::int
        WHERE ano_referencia IS NULL AND data_limite_capes IS NOT NULL;

        ALTER TABLE marcos_governanca DROP CONSTRAINT IF EXISTS ck_marcos_governanca_ano_ref;
        ALTER TABLE marcos_governanca ADD CONSTRAINT ck_marcos_governanca_ano_ref
            CHECK (ano_referencia IS NULL OR ano_referencia BETWEEN 2026 AND 2031) NOT VALID;
        CREATE INDEX IF NOT EXISTS ix_marcos_governanca_rede_ano
            ON marcos_governanca (rede_id, ano_referencia);
        """
    )

    # D-10
    op.execute(
        """
        ALTER TABLE tema DROP CONSTRAINT IF EXISTS ck_tema_coordenador_regime;
        ALTER TABLE tema ADD CONSTRAINT ck_tema_coordenador_regime
            CHECK (coordenador_regime_vinculo IS NULL
                   OR coordenador_regime_vinculo = 'efetivo_permanente') NOT VALID;
        """
    )

    # F-06
    op.execute(
        """
        ALTER TABLE missoes_trabalho DROP CONSTRAINT IF EXISTS ck_missoes_afastamento;
        ALTER TABLE missoes_trabalho ADD CONSTRAINT ck_missoes_afastamento
            CHECK (fonte_recurso IS DISTINCT FROM 'capes'
                   OR afastamento_arquivo_id IS NOT NULL) NOT VALID;
        """
    )

    # F-15 e F-17 — prazos derivados, sempre coerentes com as datas de origem.
    op.execute(
        """
        ALTER TABLE bolsas_mobilidade
            ADD COLUMN IF NOT EXISTS intersticio_prazo_limite DATE
            GENERATED ALWAYS AS ((intersticio_inicio + INTERVAL '60 months')::date) STORED;
        ALTER TABLE bolsas_mobilidade
            ADD COLUMN IF NOT EXISTS prazo_pc_chegada DATE
            GENERATED ALWAYS AS (data_inicio + 30) STORED;
        ALTER TABLE bolsas_mobilidade
            ADD COLUMN IF NOT EXISTS prazo_pc_retorno DATE
            GENERATED ALWAYS AS (data_fim + 60) STORED;

        COMMENT ON COLUMN bolsas_mobilidade.intersticio_prazo_limite IS
            'F-15: limite de 60 meses para integralizar o interstício (Portaria 289/2018 arts. 100-101).';
        COMMENT ON COLUMN bolsas_mobilidade.prazo_pc_chegada IS
            'F-17: prestação de contas de chegada em 30 dias (Portaria 289/2018 arts. 21, 96).';
        COMMENT ON COLUMN bolsas_mobilidade.prazo_pc_retorno IS
            'F-17: prestação de contas de retorno em 60 dias (Portaria 289/2018 arts. 22, 97).';
        COMMENT ON COLUMN bolsas_mobilidade.data_retorno_previsto IS
            'Equivalente a prazo_pc_retorno (data_fim + 60). Mantida por compatibilidade com '
            'prazos_bolsa, monitoramento_prazos e beneficiarios_service.';
        """
    )

    # D-01
    op.execute(
        """
        ALTER TABLE painel_config ADD COLUMN IF NOT EXISTS nota_merito NUMERIC(5, 2);
        ALTER TABLE painel_config ADD COLUMN IF NOT EXISTS parecer_merito_arquivo_id UUID;

        ALTER TABLE painel_config DROP CONSTRAINT IF EXISTS fk_painel_config_parecer_merito;
        ALTER TABLE painel_config ADD CONSTRAINT fk_painel_config_parecer_merito
            FOREIGN KEY (parecer_merito_arquivo_id) REFERENCES arquivos(id)
            ON DELETE SET NULL NOT VALID;

        ALTER TABLE painel_config DROP CONSTRAINT IF EXISTS ck_painel_config_nota_merito;
        ALTER TABLE painel_config ADD CONSTRAINT ck_painel_config_nota_merito
            CHECK (nota_merito IS NULL OR nota_merito BETWEEN 0 AND 100) NOT VALID;
        """
    )

    # F-09
    op.execute(
        """
        ALTER TABLE despesas ADD COLUMN IF NOT EXISTS fonte_taxa VARCHAR(32);

        ALTER TABLE despesas DROP CONSTRAINT IF EXISTS ck_despesas_fonte_taxa;
        ALTER TABLE despesas ADD CONSTRAINT ck_despesas_fonte_taxa
            CHECK (fonte_taxa IS NULL
                   OR fonte_taxa IN ('ptax_bcb', 'dolar_turismo_bb', 'contrato_cambio', 'outra'))
            NOT VALID;
        COMMENT ON COLUMN despesas.fonte_taxa IS
            'F-09: origem da taxa de conversão. O Manual AUXPE Seção 4 prevê o dólar turismo do '
            'BB; o sistema converte por PTAX/BCB. Registrar a fonte torna a divergência auditável.';
        """
    )


def downgrade() -> None:
    op.execute(
        """
        ALTER TABLE despesas DROP CONSTRAINT IF EXISTS ck_despesas_fonte_taxa;
        ALTER TABLE despesas DROP COLUMN IF EXISTS fonte_taxa;

        ALTER TABLE painel_config DROP CONSTRAINT IF EXISTS ck_painel_config_nota_merito;
        ALTER TABLE painel_config DROP CONSTRAINT IF EXISTS fk_painel_config_parecer_merito;
        ALTER TABLE painel_config DROP COLUMN IF EXISTS parecer_merito_arquivo_id;
        ALTER TABLE painel_config DROP COLUMN IF EXISTS nota_merito;

        ALTER TABLE bolsas_mobilidade DROP COLUMN IF EXISTS prazo_pc_retorno;
        ALTER TABLE bolsas_mobilidade DROP COLUMN IF EXISTS prazo_pc_chegada;
        ALTER TABLE bolsas_mobilidade DROP COLUMN IF EXISTS intersticio_prazo_limite;

        ALTER TABLE missoes_trabalho DROP CONSTRAINT IF EXISTS ck_missoes_afastamento;
        ALTER TABLE tema DROP CONSTRAINT IF EXISTS ck_tema_coordenador_regime;

        DROP INDEX IF EXISTS ix_marcos_governanca_rede_ano;
        ALTER TABLE marcos_governanca DROP CONSTRAINT IF EXISTS ck_marcos_governanca_ano_ref;
        ALTER TABLE marcos_governanca DROP COLUMN IF EXISTS ano_referencia;
        """
    )
