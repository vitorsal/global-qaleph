"""create_onda0_relational_tables

Revision ID: f6a7b8c9d0e1
Revises: e5f6a7b8c9d0
Create Date: 2026-11-16

Cria as 13 tabelas relacionais PostgreSQL para eliminar o split-brain com
colecoes_documentos (JSONB): riscos, reunioes, termos, despesas, repasses,
comunicacao_ppgs, acolhimento_iah, propriedade_intelectual, documentos,
editais_internos, bolsas_cotas, beneficiarios e diagnostico_swot.
"""

from typing import Sequence, Union

from alembic import op

revision: str = "f6a7b8c9d0e1"
down_revision: Union[str, Sequence[str], None] = "e5f6a7b8c9d0"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.execute(
        """
        CREATE TABLE IF NOT EXISTS riscos (
            id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            rede_id             VARCHAR(64) NOT NULL REFERENCES painel_config(rede_id) ON DELETE CASCADE,
            instituicao_id      VARCHAR(64),
            tema_id             VARCHAR(128),
            ano_referencia      INTEGER,
            titulo              VARCHAR(500) NOT NULL,
            categoria           VARCHAR(64),
            probabilidade       VARCHAR(32),
            impacto             VARCHAR(32),
            responsavel         VARCHAR(255),
            status              VARCHAR(32) DEFAULT 'identificado',
            mitigacao           TEXT,
            prazo_mitigacao     DATE,
            evidencia_arquivo_id VARCHAR(128),
            criado_em           TIMESTAMPTZ DEFAULT NOW(),
            atualizado_em       TIMESTAMPTZ DEFAULT NOW()
        );
        CREATE INDEX IF NOT EXISTS idx_riscos_rede ON riscos (rede_id);
        """
    )

    op.execute(
        """
        CREATE TABLE IF NOT EXISTS reunioes (
            id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            rede_id             VARCHAR(64) NOT NULL REFERENCES painel_config(rede_id) ON DELETE CASCADE,
            ies                 VARCHAR(64),
            instancia           VARCHAR(128),
            data                DATE,
            primeira_reuniao    BOOLEAN DEFAULT FALSE,
            pauta               TEXT,
            participantes       JSONB,
            deliberacoes        TEXT,
            arquivo_ata         VARCHAR(500),
            data_envio_capes    DATE,
            criado_em           TIMESTAMPTZ DEFAULT NOW(),
            atualizado_em       TIMESTAMPTZ DEFAULT NOW()
        );
        CREATE INDEX IF NOT EXISTS idx_reunioes_rede ON reunioes (rede_id);
        """
    )

    op.execute(
        """
        CREATE TABLE IF NOT EXISTS termos (
            id                      UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            rede_id                 VARCHAR(64) NOT NULL REFERENCES painel_config(rede_id) ON DELETE CASCADE,
            ies                     VARCHAR(64),
            tipo                    VARCHAR(64),
            numero_processo         VARCHAR(128),
            parte_tipo              VARCHAR(64),
            parte_id                VARCHAR(255),
            data_assinatura         DATE,
            local_assinatura        VARCHAR(255),
            vigencia_inicio         DATE,
            vigencia_fim            DATE,
            data_envio_capes        DATE,
            arquivo_assinado        VARCHAR(500),
            codigo_validacao_capes  VARCHAR(128),
            status                  VARCHAR(32) DEFAULT 'vigente',
            criado_em               TIMESTAMPTZ DEFAULT NOW(),
            atualizado_em           TIMESTAMPTZ DEFAULT NOW()
        );
        CREATE INDEX IF NOT EXISTS idx_termos_rede ON termos (rede_id);
        """
    )

    op.execute(
        """
        CREATE TABLE IF NOT EXISTS despesas (
            id                              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            rede_id                         VARCHAR(64) NOT NULL REFERENCES painel_config(rede_id) ON DELETE CASCADE,
            ies                             VARCHAR(64),
            tema                            VARCHAR(128),
            projeto_id                      VARCHAR(128),
            pedido_id                       VARCHAR(128),
            data_despesa                    DATE,
            tipo_despesa                    VARCHAR(128),
            subtipo_despesa                 TEXT,
            forma_pagamento                 VARCHAR(64),
            numero_comprovante              VARCHAR(128),
            declaracao_ausencia_parentesco  BOOLEAN DEFAULT FALSE,
            valor                           NUMERIC(14, 2),
            arquivo_id                      VARCHAR(128),
            criado_em                       TIMESTAMPTZ DEFAULT NOW(),
            atualizado_em                   TIMESTAMPTZ DEFAULT NOW()
        );
        CREATE INDEX IF NOT EXISTS idx_despesas_rede ON despesas (rede_id);
        """
    )

    op.execute(
        """
        CREATE TABLE IF NOT EXISTS repasses (
            id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            rede_id             VARCHAR(64) NOT NULL REFERENCES painel_config(rede_id) ON DELETE CASCADE,
            ies                 VARCHAR(64),
            numero_auxpe        VARCHAR(128),
            numero_processo     VARCHAR(128),
            situacao            VARCHAR(64),
            tipo_instrumento    VARCHAR(64),
            valor_repassado     NUMERIC(14, 2),
            criado_em           TIMESTAMPTZ DEFAULT NOW(),
            atualizado_em       TIMESTAMPTZ DEFAULT NOW()
        );
        CREATE INDEX IF NOT EXISTS idx_repasses_rede ON repasses (rede_id);
        """
    )

    op.execute(
        """
        CREATE TABLE IF NOT EXISTS comunicacao_ppgs (
            id                      UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            rede_id                 VARCHAR(64) NOT NULL REFERENCES painel_config(rede_id) ON DELETE CASCADE,
            ies                     VARCHAR(64),
            ppg                     VARCHAR(255),
            nota                    VARCHAR(16),
            idiomas                 JSONB,
            link                    VARCHAR(500),
            traducao_verificada_em  DATE,
            situacao_pagina         VARCHAR(64),
            observacoes             TEXT,
            criado_em               TIMESTAMPTZ DEFAULT NOW(),
            atualizado_em           TIMESTAMPTZ DEFAULT NOW()
        );
        CREATE INDEX IF NOT EXISTS idx_comunicacao_ppgs_rede ON comunicacao_ppgs (rede_id);
        """
    )

    op.execute(
        """
        CREATE TABLE IF NOT EXISTS acolhimento_iah (
            id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            rede_id         VARCHAR(64) NOT NULL REFERENCES painel_config(rede_id) ON DELETE CASCADE,
            ies             VARCHAR(64),
            instituicao_id  VARCHAR(64),
            tipo            VARCHAR(128),
            titulo          VARCHAR(500),
            data_inicio     DATE,
            data_fim        DATE,
            publico_alvo    VARCHAR(255),
            qtd_atendidos   INTEGER,
            descricao       TEXT,
            arquivo_id      VARCHAR(128),
            dados_extras    JSONB,
            criado_em       TIMESTAMPTZ DEFAULT NOW(),
            atualizado_em   TIMESTAMPTZ DEFAULT NOW()
        );
        CREATE INDEX IF NOT EXISTS idx_acolhimento_iah_rede ON acolhimento_iah (rede_id);
        """
    )

    op.execute(
        """
        CREATE TABLE IF NOT EXISTS propriedade_intelectual (
            id                      UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            rede_id                 VARCHAR(64) NOT NULL REFERENCES painel_config(rede_id) ON DELETE CASCADE,
            ies                     VARCHAR(64),
            projeto_id              VARCHAR(128),
            tipo                    VARCHAR(64),
            titulo                  VARCHAR(500) NOT NULL,
            numero_deposito         VARCHAR(128),
            data_deposito           DATE,
            orgao                   VARCHAR(128),
            pais                    VARCHAR(128),
            status                  VARCHAR(64),
            vantagens_auferidas     TEXT,
            data_comunicacao_capes  DATE,
            criado_em               TIMESTAMPTZ DEFAULT NOW(),
            atualizado_em           TIMESTAMPTZ DEFAULT NOW()
        );
        CREATE INDEX IF NOT EXISTS idx_pi_rede ON propriedade_intelectual (rede_id);
        """
    )

    op.execute(
        """
        CREATE TABLE IF NOT EXISTS documentos (
            id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            rede_id             VARCHAR(64) NOT NULL REFERENCES painel_config(rede_id) ON DELETE CASCADE,
            ies                 VARCHAR(64),
            escopo              VARCHAR(64),
            vinculo_id          VARCHAR(128),
            tipo                VARCHAR(64),
            etapa               VARCHAR(64),
            obrigatorio_para    VARCHAR(128),
            prazo               DATE,
            data_envio          DATE,
            status              VARCHAR(64),
            arquivo             VARCHAR(500),
            criado_em           TIMESTAMPTZ DEFAULT NOW(),
            atualizado_em       TIMESTAMPTZ DEFAULT NOW()
        );
        CREATE INDEX IF NOT EXISTS idx_documentos_rede ON documentos (rede_id);
        """
    )

    op.execute(
        """
        CREATE TABLE IF NOT EXISTS editais_internos (
            id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            rede_id         VARCHAR(64) NOT NULL REFERENCES painel_config(rede_id) ON DELETE CASCADE,
            ies_emissora    VARCHAR(64),
            numero          VARCHAR(128),
            titulo          VARCHAR(500) NOT NULL,
            tipo_fluxo      VARCHAR(32),
            publico_alvo    VARCHAR(128),
            vagas           INTEGER,
            data_publicacao DATE,
            data_resultado  DATE,
            link            VARCHAR(500),
            criado_em       TIMESTAMPTZ DEFAULT NOW(),
            atualizado_em   TIMESTAMPTZ DEFAULT NOW()
        );
        CREATE INDEX IF NOT EXISTS idx_editais_internos_rede ON editais_internos (rede_id);
        """
    )

    op.execute(
        """
        CREATE TABLE IF NOT EXISTS bolsas_cotas (
            id                      UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            rede_id                 VARCHAR(64) NOT NULL REFERENCES painel_config(rede_id) ON DELETE CASCADE,
            ies                     VARCHAR(64),
            tema                    VARCHAR(128),
            projeto_id              VARCHAR(128),
            ano                     INTEGER,
            modalidade              VARCHAR(128),
            destino                 VARCHAR(128),
            duracao_meses           INTEGER,
            quantidade              INTEGER,
            valor_unitario          NUMERIC(14, 2),
            valor_total             NUMERIC(14, 2),
            valor_original_aprovado NUMERIC(14, 2),
            alocacao_instancia      VARCHAR(64),
            alocacao_tema           VARCHAR(128),
            alocacao_projeto_id     VARCHAR(128),
            criado_em               TIMESTAMPTZ DEFAULT NOW(),
            atualizado_em           TIMESTAMPTZ DEFAULT NOW()
        );
        CREATE INDEX IF NOT EXISTS idx_bolsas_cotas_rede ON bolsas_cotas (rede_id);
        """
    )

    op.execute(
        """
        CREATE TABLE IF NOT EXISTS beneficiarios (
            id                      UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            rede_id                 VARCHAR(64) NOT NULL REFERENCES painel_config(rede_id) ON DELETE CASCADE,
            nome                    VARCHAR(255) NOT NULL,
            vinculo                 VARCHAR(64),
            ies                     VARCHAR(64),
            ppg                     VARCHAR(255),
            genero                  VARCHAR(64),
            pcd                     VARCHAR(32),
            faixa_socioeconomica    VARCHAR(64),
            ordem                   INTEGER,
            aposentado              BOOLEAN DEFAULT FALSE,
            cpf                     VARCHAR(32),
            data_nascimento         DATE,
            email                   VARCHAR(255),
            endereco_brasil         TEXT,
            instituicao_exterior    VARCHAR(255),
            nacionalidade           VARCHAR(128),
            orcid_id                VARCHAR(64),
            pais_residencia         VARCHAR(128),
            passaporte              VARCHAR(64),
            raca_cor                VARCHAR(64),
            regime_vinculo          VARCHAR(64),
            lattes_id               VARCHAR(64),
            codigo_sucupira_ppg     VARCHAR(64),
            cadastro_completo       BOOLEAN DEFAULT FALSE,
            origem                  VARCHAR(64),
            criado_por_pedido       VARCHAR(128),
            criado_em               TIMESTAMPTZ DEFAULT NOW(),
            atualizado_em           TIMESTAMPTZ DEFAULT NOW()
        );
        CREATE INDEX IF NOT EXISTS idx_beneficiarios_rede ON beneficiarios (rede_id);
        """
    )

    op.execute(
        """
        CREATE TABLE IF NOT EXISTS diagnostico_swot (
            id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            rede_id         VARCHAR(64) NOT NULL REFERENCES painel_config(rede_id) ON DELETE CASCADE,
            forcas          TEXT,
            fraquezas       TEXT,
            oportunidades   TEXT,
            ameacas         TEXT,
            criado_em       TIMESTAMPTZ DEFAULT NOW(),
            atualizado_em   TIMESTAMPTZ DEFAULT NOW()
        );
        CREATE INDEX IF NOT EXISTS idx_diagnostico_swot_rede ON diagnostico_swot (rede_id);
        """
    )


def downgrade() -> None:
    for tabela in [
        "diagnostico_swot",
        "beneficiarios",
        "bolsas_cotas",
        "editais_internos",
        "documentos",
        "propriedade_intelectual",
        "acolhimento_iah",
        "comunicacao_ppgs",
        "repasses",
        "despesas",
        "termos",
        "reunioes",
        "riscos",
    ]:
        op.execute(f"DROP TABLE IF EXISTS {tabela} CASCADE;")
