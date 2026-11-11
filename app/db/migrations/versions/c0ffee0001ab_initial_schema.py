"""initial_schema — schema completo do Qaleph Global

Revision ID: c0ffee0001ab
Revises:
Create Date: 2026-11-11

Substitui init-db.sql como fonte de verdade do schema.
Para ambientes já existentes, rode: alembic stamp c0ffee0001ab
"""

from typing import Sequence, Union

from alembic import op

revision: str = "c0ffee0001ab"
down_revision: Union[str, Sequence[str], None] = None
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # --------------------------------------------------------------------------
    # Extensions
    # --------------------------------------------------------------------------
    op.execute('CREATE EXTENSION IF NOT EXISTS "uuid-ossp"')
    op.execute('CREATE EXTENSION IF NOT EXISTS "pgcrypto"')

    # --------------------------------------------------------------------------
    # 1. redes (tenants)
    # --------------------------------------------------------------------------
    op.execute("""
        CREATE TABLE IF NOT EXISTS redes (
            id          VARCHAR(64) PRIMARY KEY,
            nome        VARCHAR(255) NOT NULL,
            ativa       BOOLEAN DEFAULT TRUE,
            config      JSONB DEFAULT '{}'::jsonb,
            criado_em   TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
            atualizado_em TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
        )
    """)

    # --------------------------------------------------------------------------
    # 2. usuarios
    # --------------------------------------------------------------------------
    op.execute("""
        CREATE TABLE IF NOT EXISTS usuarios (
            id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            google_id   VARCHAR(128) UNIQUE,
            email       VARCHAR(255) UNIQUE NOT NULL,
            nome        VARCHAR(255),
            foto        VARCHAR(512),
            plataforma  BOOLEAN DEFAULT FALSE,
            criado_em   TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
            atualizado_em TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
        )
    """)
    op.execute("CREATE INDEX IF NOT EXISTS idx_usuarios_email ON usuarios (LOWER(email))")

    # --------------------------------------------------------------------------
    # 3. colecoes_documentos (armazém genérico Firestore-like)
    # --------------------------------------------------------------------------
    op.execute("""
        CREATE TABLE IF NOT EXISTS colecoes_documentos (
            rede_id   VARCHAR(64) NOT NULL REFERENCES redes(id) ON DELETE CASCADE,
            colecao   VARCHAR(64) NOT NULL,
            doc_id    VARCHAR(128) NOT NULL,
            dados     JSONB NOT NULL DEFAULT '{}'::jsonb,
            criado_em TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
            atualizado_em TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
            PRIMARY KEY (rede_id, colecao, doc_id)
        )
    """)
    op.execute("CREATE INDEX IF NOT EXISTS idx_colecoes_lookup ON colecoes_documentos (rede_id, colecao)")
    op.execute("CREATE INDEX IF NOT EXISTS idx_colecoes_dados_gin ON colecoes_documentos USING gin (dados)")

    # --------------------------------------------------------------------------
    # 4. view_membros_usuarios
    # --------------------------------------------------------------------------
    op.execute("""
        CREATE OR REPLACE VIEW view_membros_usuarios AS
        SELECT
            u.id              AS usuario_id,
            u.email,
            u.nome,
            u.foto,
            u.plataforma,
            c.rede_id,
            r.nome            AS rede_nome,
            c.dados->>'papel' AS papel,
            COALESCE((c.dados->>'ativo')::boolean, TRUE) AS ativo,
            c.dados->>'ies_origem'  AS ies_origem,
            c.dados->>'tema_id'     AS tema_id,
            c.dados->>'projeto_id'  AS projeto_id,
            r.config->>'ies_coordenadora' AS ies_coordenadora,
            r.config->>'contrato_fim'     AS contrato_fim
        FROM usuarios u
        LEFT JOIN colecoes_documentos c
            ON c.colecao = 'membros' AND LOWER(c.dados->>'email') = LOWER(u.email)
        LEFT JOIN redes r ON r.id = c.rede_id
    """)

    # --------------------------------------------------------------------------
    # 5. painel_config (âncora de todas as tabelas relacionais)
    # --------------------------------------------------------------------------
    op.execute("""
        CREATE TABLE IF NOT EXISTS painel_config (
            rede_id                      VARCHAR(64) PRIMARY KEY,
            periodo_inicio               VARCHAR(32),
            periodo_fim                  VARCHAR(32),
            atualizado_em                DATE,
            rede_nome                    VARCHAR(255),
            tecnico_capes                JSONB,
            data_assinatura_termo_outorga DATE,
            data_ata_primeira_reuniao    DATE
        )
    """)

    # --------------------------------------------------------------------------
    # 6. projeto
    # --------------------------------------------------------------------------
    op.execute("""
        CREATE TABLE IF NOT EXISTS projeto (
            id          VARCHAR(128) PRIMARY KEY,
            rede_id     VARCHAR(64) NOT NULL REFERENCES painel_config(rede_id),
            tema_id     VARCHAR(128) NOT NULL,
            titulo      VARCHAR(255) NOT NULL,
            descricao   TEXT,
            coordenador VARCHAR(255),
            ies_executora VARCHAR(64),
            status      VARCHAR(32) DEFAULT 'ativo',
            criado_em   TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
            atualizado_em TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
        )
    """)
    op.execute("CREATE INDEX IF NOT EXISTS idx_projeto_tema ON projeto (rede_id, tema_id)")

    # --------------------------------------------------------------------------
    # 7. tema
    # --------------------------------------------------------------------------
    op.execute("""
        CREATE TABLE IF NOT EXISTS tema (
            nome        VARCHAR(255) NOT NULL,
            rede_id     VARCHAR(64)  NOT NULL REFERENCES painel_config(rede_id),
            numero      INTEGER,
            coordenador VARCHAR(255),
            coordenador_id VARCHAR(128),
            ods         INTEGER[],
            politicas   VARCHAR[],
            coordenadores JSONB,
            grandes_areas VARCHAR[],
            ies_participantes VARCHAR[],
            justificativa TEXT,
            objetivos   TEXT,
            ppgs        JSONB,
            PRIMARY KEY (nome, rede_id)
        )
    """)
    op.execute("CREATE INDEX IF NOT EXISTS idx_tema_rede ON tema (rede_id)")

    # --------------------------------------------------------------------------
    # 8. tema_ppg
    # --------------------------------------------------------------------------
    op.execute("""
        CREATE TABLE IF NOT EXISTS tema_ppg (
            id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            rede_id          VARCHAR(64) NOT NULL REFERENCES painel_config(rede_id),
            tema_nome        VARCHAR(255) NOT NULL,
            ies              VARCHAR(64) NOT NULL,
            codigo_ppg       VARCHAR(64) NOT NULL,
            nome_ppg         VARCHAR(255),
            nota             INTEGER NOT NULL,
            is_ies_coordenadora BOOLEAN DEFAULT FALSE NOT NULL,
            area_avaliacao   VARCHAR(255),
            modalidade       VARCHAR(64),
            criado_em        TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
            atualizado_em    TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
        )
    """)
    op.execute("CREATE INDEX IF NOT EXISTS idx_tema_ppg_tema ON tema_ppg (rede_id, tema_nome)")
    op.execute("CREATE INDEX IF NOT EXISTS idx_tema_ppg_ies  ON tema_ppg (rede_id, ies, nota)")

    # --------------------------------------------------------------------------
    # 9. diagnostico_ies
    # --------------------------------------------------------------------------
    op.execute("""
        CREATE TABLE IF NOT EXISTS diagnostico_ies (
            ies                                     VARCHAR(64) NOT NULL,
            rede_id                                 VARCHAR(64) NOT NULL REFERENCES painel_config(rede_id),
            papel                                   VARCHAR(64),
            is_coordenadora                         BOOLEAN NOT NULL DEFAULT FALSE,
            possui_centro_idiomas                   BOOLEAN NOT NULL DEFAULT FALSE,
            possui_unidade_relacoes_internacionais  BOOLEAN NOT NULL DEFAULT FALSE,
            municipio                               VARCHAR(255),
            uf                                      VARCHAR(2),
            status                                  VARCHAR(32),
            data_envio                              DATE,
            base                                    INTEGER[],
            atual                                   INTEGER[],
            ppgs                                    JSONB,
            infraestrutura                          JSONB,
            anuencia_proposta                       JSONB,
            apoio_fap                               JSONB,
            cnpj                                    VARCHAR(14),
            contrapartidas                          JSONB,
            cotutela_dupla_titulacao                JSONB,
            curriculo_lingua_estrangeira            JSONB,
            dirigente_maximo                        JSONB,
            endereco_sede                           VARCHAR(255),
            governanca_institucional                JSONB,
            instrumento_repasse                     JSONB,
            integracao_sociedade_civil              JSONB,
            nao_possui                              JSONB,
            natureza_juridica                       VARCHAR(128),
            nome_completo                           VARCHAR(255),
            outras_iniciativas                      TEXT,
            outras_redes                            JSONB,
            pdi                                     JSONB,
            periodos_apurados                       VARCHAR[],
            PRIMARY KEY (ies, rede_id)
        )
    """)
    op.execute("CREATE INDEX IF NOT EXISTS idx_diagnostico_ies_rede ON diagnostico_ies (rede_id)")
    op.execute("CREATE OR REPLACE VIEW instituicoes_rede AS SELECT * FROM diagnostico_ies")

    # --------------------------------------------------------------------------
    # 10. plano_acao
    # --------------------------------------------------------------------------
    op.execute("""
        CREATE TABLE IF NOT EXISTS plano_acao (
            id                                   UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            rede_id                              VARCHAR(64) NOT NULL REFERENCES painel_config(rede_id),
            tema_nome                            VARCHAR(255) NOT NULL,
            ies                                  VARCHAR(64),
            numero                               INTEGER,
            titulo                               VARCHAR(255),
            descricao                            TEXT,
            tipo                                 VARCHAR(64),
            responsavel                          VARCHAR(255),
            parceiro                             VARCHAR(255),
            status                               VARCHAR(32),
            progresso                            INTEGER,
            data_inicio                          DATE,
            data_fim                             DATE,
            prazo                                DATE,
            orcamento                            NUMERIC,
            ods                                  INTEGER[],
            politicas                            VARCHAR[],
            reduz_assimetrias                    BOOLEAN,
            justificativa_nao_execucao           TEXT,
            indicadores                          JSONB,
            justificativa                        TEXT,
            objetivos                            TEXT,
            alinhamento_ods                      JSONB,
            acoes_inclusao                       TEXT,
            indicadores_metas                    JSONB,
            estrategias_comunicacao_externa      TEXT,
            mecanismos_transferencia_conhecimento TEXT
        )
    """)
    op.execute("CREATE INDEX IF NOT EXISTS idx_plano_acao_rede ON plano_acao (rede_id, tema_nome)")

    # --------------------------------------------------------------------------
    # 11. disciplinas_ioc  (Dimensão 3)
    # --------------------------------------------------------------------------
    op.execute("""
        CREATE TABLE IF NOT EXISTS disciplinas_ioc (
            id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            rede_id      VARCHAR(64) NOT NULL REFERENCES painel_config(rede_id),
            ppg_id       VARCHAR(64) NOT NULL,
            nome         VARCHAR(255) NOT NULL,
            idioma       VARCHAR(64) NOT NULL,
            ano_letivo   INTEGER NOT NULL,
            semestre     INTEGER NOT NULL CHECK (semestre IN (1, 2)),
            matriculados INTEGER NOT NULL DEFAULT 0 CHECK (matriculados >= 0),
            criado_em    TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
            atualizado_em TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
        )
    """)
    op.execute("CREATE INDEX IF NOT EXISTS idx_disciplinas_ioc_rede_periodo ON disciplinas_ioc (rede_id, ano_letivo, semestre)")
    op.execute("CREATE INDEX IF NOT EXISTS idx_disciplinas_ioc_ppg ON disciplinas_ioc (rede_id, ppg_id)")

    # --------------------------------------------------------------------------
    # 12. iniciativas_ioc  (Dimensão 3)
    # --------------------------------------------------------------------------
    op.execute("""
        CREATE TABLE IF NOT EXISTS iniciativas_ioc (
            id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            rede_id        VARCHAR(64) NOT NULL REFERENCES painel_config(rede_id),
            instituicao_id VARCHAR(64) NOT NULL,
            nome           VARCHAR(255) NOT NULL,
            tipo           VARCHAR(64) NOT NULL,
            data_inicio    DATE NOT NULL,
            docentes       INTEGER NOT NULL DEFAULT 0 CHECK (docentes >= 0),
            discentes      INTEGER NOT NULL DEFAULT 0 CHECK (discentes >= 0),
            tecnicos       INTEGER NOT NULL DEFAULT 0 CHECK (tecnicos >= 0),
            criado_em      TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
            atualizado_em  TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
        )
    """)
    op.execute("CREATE INDEX IF NOT EXISTS idx_iniciativas_ioc_rede_ies ON iniciativas_ioc (rede_id, instituicao_id)")
    op.execute("CREATE INDEX IF NOT EXISTS idx_iniciativas_ioc_data ON iniciativas_ioc (rede_id, data_inicio)")

    # --------------------------------------------------------------------------
    # 13. eventos_iah  (Dimensão 4)
    # --------------------------------------------------------------------------
    op.execute("""
        CREATE TABLE IF NOT EXISTS eventos_iah (
            id                   UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            rede_id              VARCHAR(64) NOT NULL REFERENCES painel_config(rede_id),
            instituicao_id       VARCHAR(64) NOT NULL,
            titulo               VARCHAR(255) NOT NULL,
            tipo_evento          VARCHAR(64) NOT NULL
                CHECK (tipo_evento IN ('seminario','congresso','conferencia','reuniao_rede','aula_magna','coloquio')),
            data_realizacao      DATE NOT NULL,
            descricao            TEXT NOT NULL,
            publico_estimado     INTEGER NOT NULL DEFAULT 0 CHECK (publico_estimado >= 0),
            publico_internacional INTEGER NOT NULL DEFAULT 0 CHECK (publico_internacional >= 0),
            criado_em            TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
            atualizado_em        TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
        )
    """)
    op.execute("CREATE INDEX IF NOT EXISTS idx_eventos_iah_rede_data ON eventos_iah (rede_id, data_realizacao)")
    op.execute("CREATE INDEX IF NOT EXISTS idx_eventos_iah_tipo ON eventos_iah (rede_id, tipo_evento)")

    # --------------------------------------------------------------------------
    # 14. presencas_estrangeiros  (Dimensão 4)
    # --------------------------------------------------------------------------
    op.execute("""
        CREATE TABLE IF NOT EXISTS presencas_estrangeiros (
            id                 UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            rede_id            VARCHAR(64) NOT NULL REFERENCES painel_config(rede_id),
            instituicao_id     VARCHAR(64) NOT NULL,
            identificador      VARCHAR(128),
            nome               VARCHAR(255) NOT NULL,
            categoria          VARCHAR(64) NOT NULL
                CHECK (categoria IN ('docente','pesquisador','tecnico','pos_graduando')),
            pais_origem        VARCHAR(128) NOT NULL,
            tipo_vinculo       VARCHAR(64) NOT NULL,
            is_mobilidade_formal BOOLEAN NOT NULL DEFAULT FALSE,
            data_inicio        DATE NOT NULL,
            data_fim           DATE,
            observacao         TEXT,
            criado_em          TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
            atualizado_em      TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
        )
    """)
    op.execute("CREATE INDEX IF NOT EXISTS idx_presencas_estrangeiros_rede ON presencas_estrangeiros (rede_id, is_mobilidade_formal)")
    op.execute("CREATE INDEX IF NOT EXISTS idx_presencas_estrangeiros_data ON presencas_estrangeiros (rede_id, data_inicio)")

    # --------------------------------------------------------------------------
    # 15. diagnostico_mobilidade  (Dimensão 5)
    # --------------------------------------------------------------------------
    op.execute("""
        CREATE TABLE IF NOT EXISTS diagnostico_mobilidade (
            id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            rede_id        VARCHAR(64) NOT NULL REFERENCES painel_config(rede_id),
            instituicao_id VARCHAR(64) NOT NULL,
            continente     VARCHAR(32) NOT NULL
                CHECK (continente IN ('AMERICA_NORTE','AMERICA_SUL','EUROPA','ASIA','AFRICA','OCEANIA')),
            tipo_fluxo     VARCHAR(8) NOT NULL CHECK (tipo_fluxo IN ('IN','OUT')),
            modalidade     VARCHAR(128) NOT NULL,
            qtd_bolsas     INTEGER NOT NULL DEFAULT 0 CHECK (qtd_bolsas >= 0),
            ano_referencia INTEGER,
            criado_em      TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
            atualizado_em  TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
        )
    """)
    op.execute("CREATE INDEX IF NOT EXISTS idx_diag_mob_rede_inst ON diagnostico_mobilidade (rede_id, instituicao_id)")
    op.execute("CREATE INDEX IF NOT EXISTS idx_diag_mob_fluxo ON diagnostico_mobilidade (rede_id, tipo_fluxo, continente)")

    # --------------------------------------------------------------------------
    # 16. bolsas_mobilidade  (Dimensão 5)
    # --------------------------------------------------------------------------
    op.execute("""
        CREATE TABLE IF NOT EXISTS bolsas_mobilidade (
            id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            rede_id          VARCHAR(64) NOT NULL REFERENCES painel_config(rede_id),
            instituicao_id   VARCHAR(64) NOT NULL,
            beneficiario_id  VARCHAR(128),
            beneficiario_nome VARCHAR(255),
            modalidade       VARCHAR(64) NOT NULL,
            duracao_meses    NUMERIC(4,1),
            duracao_dias     INTEGER,
            tipo_fluxo       VARCHAR(8) NOT NULL CHECK (tipo_fluxo IN ('IN','OUT')),
            pais_destino     VARCHAR(128),
            data_inicio      DATE,
            data_fim         DATE,
            status           VARCHAR(32) DEFAULT 'planejada',
            valor_mensal     NUMERIC(12,2),
            tema_id          VARCHAR(128),
            projeto_id       VARCHAR(128),
            origem_registro  VARCHAR(32) NOT NULL DEFAULT 'MANUAL_EXTERNO'
                CHECK (origem_registro IN ('SISTEMA_PEDIDOS','MANUAL_EXTERNO')),
            criado_em        TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
            atualizado_em    TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
        )
    """)
    op.execute("CREATE INDEX IF NOT EXISTS idx_bolsas_mob_rede ON bolsas_mobilidade (rede_id, modalidade)")
    op.execute("CREATE INDEX IF NOT EXISTS idx_bolsas_mob_tema ON bolsas_mobilidade (rede_id, tema_id)")
    op.execute("CREATE OR REPLACE VIEW bolsas AS SELECT * FROM bolsas_mobilidade")

    # --------------------------------------------------------------------------
    # 17. missoes_trabalho  (Dimensão 5)
    # --------------------------------------------------------------------------
    op.execute("""
        CREATE TABLE IF NOT EXISTS missoes_trabalho (
            id                   UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            rede_id              VARCHAR(64) NOT NULL REFERENCES painel_config(rede_id),
            titulo               VARCHAR(255) NOT NULL,
            descricao            TEXT,
            membro_nome          VARCHAR(255),
            pais_destino         VARCHAR(128) NOT NULL,
            duracao_dias         INTEGER NOT NULL CHECK (duracao_dias >= 7 AND duracao_dias <= 20),
            auxilio_deslocamento BOOLEAN NOT NULL DEFAULT FALSE,
            seguro_viagem        BOOLEAN NOT NULL DEFAULT FALSE,
            instituicao_id       VARCHAR(64),
            tema_id              VARCHAR(128),
            projeto_id           VARCHAR(128),
            data_inicio          DATE,
            data_fim             DATE,
            valor_total          NUMERIC(12,2),
            origem_registro      VARCHAR(32) NOT NULL DEFAULT 'MANUAL_EXTERNO'
                CHECK (origem_registro IN ('SISTEMA_PEDIDOS','MANUAL_EXTERNO')),
            criado_em            TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
            atualizado_em        TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
            CONSTRAINT ck_missoes_nivel_exclusivo CHECK (
                (CASE WHEN instituicao_id IS NOT NULL THEN 1 ELSE 0 END +
                 CASE WHEN tema_id       IS NOT NULL THEN 1 ELSE 0 END +
                 CASE WHEN projeto_id    IS NOT NULL THEN 1 ELSE 0 END) = 1
            )
        )
    """)
    op.execute("CREATE INDEX IF NOT EXISTS idx_missoes_rede  ON missoes_trabalho (rede_id, pais_destino)")
    op.execute("CREATE INDEX IF NOT EXISTS idx_missoes_nivel ON missoes_trabalho (rede_id, instituicao_id, tema_id, projeto_id)")
    op.execute("CREATE OR REPLACE VIEW missoes AS SELECT * FROM missoes_trabalho")

    # --------------------------------------------------------------------------
    # 18. acordos_cooperacao  (Dimensão 2)
    # --------------------------------------------------------------------------
    op.execute("""
        CREATE TABLE IF NOT EXISTS acordos_cooperacao (
            id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            rede_id          VARCHAR(64) NOT NULL REFERENCES painel_config(rede_id) ON DELETE CASCADE,
            instituicao_id   VARCHAR(64) NOT NULL,
            nome_parceiro    VARCHAR(255) NOT NULL,
            pais             VARCHAR(128) NOT NULL,
            regiao_geografica VARCHAR(64) NOT NULL
                CHECK (regiao_geografica IN
                    ('AFRICA','AMERICA_NORTE','AMERICA_LATINA_CARIBE','ASIA','EUROPA','OCEANIA','BRICS')),
            tipo_parceria    VARCHAR(64) NOT NULL
                CHECK (tipo_parceria IN ('ACADEMICA_CIENTIFICA','MULTISSETORIAL_INOVACAO')),
            tema_id          VARCHAR(128),
            data_inicio      DATE,
            data_fim         DATE,
            status           VARCHAR(32) DEFAULT 'ativo' NOT NULL,
            descricao        TEXT,
            criado_em        TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
            atualizado_em    TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
        )
    """)
    op.execute("CREATE INDEX IF NOT EXISTS idx_acordos_cooperacao_rede ON acordos_cooperacao (rede_id, instituicao_id)")
    op.execute("CREATE INDEX IF NOT EXISTS idx_acordos_cooperacao_tema ON acordos_cooperacao (rede_id, tema_id)")
    op.execute("CREATE OR REPLACE VIEW parcerias AS SELECT * FROM acordos_cooperacao")

    # --------------------------------------------------------------------------
    # 19. projetos_cooperacao_academica  (Dimensão 2)
    # --------------------------------------------------------------------------
    op.execute("""
        CREATE TABLE IF NOT EXISTS projetos_cooperacao_academica (
            id                    UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            rede_id               VARCHAR(64) NOT NULL REFERENCES painel_config(rede_id),
            instituicao_id        VARCHAR(64) NOT NULL,
            ppg_id                VARCHAR(64),
            nome_projeto          VARCHAR(255) NOT NULL,
            fomento               VARCHAR(64) NOT NULL
                CHECK (fomento IN ('nacional','internacional','ambos')),
            ies_estrangeira_parceira VARCHAR(255) NOT NULL,
            pais_parceiro         VARCHAR(128),
            data_inicio           DATE,
            data_assinatura       DATE,
            data_fim              DATE,
            descricao             TEXT,
            criado_em             TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
            atualizado_em         TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
            CONSTRAINT ck_projetos_cooperacao_data
                CHECK (data_inicio IS NOT NULL OR data_assinatura IS NOT NULL)
        )
    """)
    op.execute("CREATE INDEX IF NOT EXISTS idx_projetos_coop_rede    ON projetos_cooperacao_academica (rede_id, instituicao_id)")
    op.execute("CREATE INDEX IF NOT EXISTS idx_projetos_coop_fomento ON projetos_cooperacao_academica (rede_id, fomento)")
    op.execute("CREATE OR REPLACE VIEW projetos_cooperacao AS SELECT * FROM projetos_cooperacao_academica")

    # --------------------------------------------------------------------------
    # 20. cotutelas_dupla_titulacao
    # --------------------------------------------------------------------------
    op.execute("""
        CREATE TABLE IF NOT EXISTS cotutelas_dupla_titulacao (
            id                      UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            rede_id                 VARCHAR(64) NOT NULL REFERENCES painel_config(rede_id) ON DELETE CASCADE,
            ppg_id                  VARCHAR(64) NOT NULL,
            instituicao_id          VARCHAR(64),
            tipo_titulacao          VARCHAR(32) NOT NULL
                CHECK (tipo_titulacao IN ('COTUTELA','DUPLA_TITULACAO')),
            ies_estrangeira         VARCHAR(255) NOT NULL,
            qtd_alunos_beneficiados INTEGER DEFAULT 0 NOT NULL CHECK (qtd_alunos_beneficiados >= 0),
            ano_referencia          INTEGER,
            descricao               TEXT,
            criado_em               TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
            atualizado_em           TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
        )
    """)
    op.execute("CREATE INDEX IF NOT EXISTS idx_cotutelas_rede ON cotutelas_dupla_titulacao (rede_id, ppg_id)")
    op.execute("CREATE OR REPLACE VIEW cotutelas AS SELECT * FROM cotutelas_dupla_titulacao")

    # --------------------------------------------------------------------------
    # 21. producoes_destaque
    # --------------------------------------------------------------------------
    op.execute("""
        CREATE TABLE IF NOT EXISTS producoes_destaque (
            id                     UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            rede_id                VARCHAR(64) NOT NULL REFERENCES painel_config(rede_id) ON DELETE CASCADE,
            tema_id                VARCHAR(128) NOT NULL,
            instituicao_id         VARCHAR(64),
            titulo                 VARCHAR(500) NOT NULL,
            tipo_producao          VARCHAR(64) NOT NULL,
            ano                    INTEGER,
            doi                    VARCHAR(255),
            veiculo                VARCHAR(255),
            autores                TEXT,
            is_impacto_nao_academico BOOLEAN DEFAULT FALSE NOT NULL,
            detalhes_impacto       TEXT,
            criado_em              TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
            atualizado_em          TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
        )
    """)
    op.execute("CREATE INDEX IF NOT EXISTS idx_producoes_destaque_rede ON producoes_destaque (rede_id, tema_id)")

    # --------------------------------------------------------------------------
    # 22. parceiros_nao_academicos  (Dimensão 6)
    # --------------------------------------------------------------------------
    op.execute("""
        CREATE TABLE IF NOT EXISTS parceiros_nao_academicos (
            id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            rede_id        VARCHAR(64) NOT NULL REFERENCES painel_config(rede_id) ON DELETE CASCADE,
            instituicao_id VARCHAR(64) NOT NULL,
            tema_id        VARCHAR(128) NOT NULL,
            nome_entidade  VARCHAR(255) NOT NULL,
            tipo_entidade  VARCHAR(64) NOT NULL
                CHECK (tipo_entidade IN ('EMPRESA','GOVERNO','TERCEIRO_SETOR','SOCIEDADE_CIVIL','POLO_INOVACAO')),
            justificativa  TEXT NOT NULL,
            data_inicio    DATE,
            data_fim       DATE,
            status         VARCHAR(32) DEFAULT 'ativo' NOT NULL,
            criado_em      TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
            atualizado_em  TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
        )
    """)
    op.execute("CREATE INDEX IF NOT EXISTS idx_parceiros_nao_acad_rede  ON parceiros_nao_academicos (rede_id, instituicao_id)")
    op.execute("CREATE INDEX IF NOT EXISTS idx_parceiros_nao_acad_tema  ON parceiros_nao_academicos (rede_id, tema_id)")
    op.execute("CREATE OR REPLACE VIEW setor_nao_academico AS SELECT * FROM parceiros_nao_academicos")

    # --------------------------------------------------------------------------
    # 23. producoes_impacto_sociedade  (Dimensão 6)
    # --------------------------------------------------------------------------
    op.execute("""
        CREATE TABLE IF NOT EXISTS producoes_impacto_sociedade (
            id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            rede_id             VARCHAR(64) NOT NULL REFERENCES painel_config(rede_id) ON DELETE CASCADE,
            instituicao_id      VARCHAR(64) NOT NULL,
            tema_id             VARCHAR(128),
            parceiro_id         UUID REFERENCES parceiros_nao_academicos(id) ON DELETE SET NULL,
            nome_parceiro       VARCHAR(255),
            parceiro_envolvido  VARCHAR(255),
            titulo              VARCHAR(500),
            titulo_producao     VARCHAR(500),
            tipo_producao       VARCHAR(64) DEFAULT 'tecnica',
            impacto_gerado      TEXT,
            descricao_impacto   TEXT,
            ano                 INTEGER,
            autores             TEXT,
            detalhes            TEXT,
            criado_em           TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
            atualizado_em       TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
        )
    """)
    op.execute("CREATE INDEX IF NOT EXISTS idx_prod_impacto_rede_ies ON producoes_impacto_sociedade (rede_id, instituicao_id)")
    op.execute("CREATE INDEX IF NOT EXISTS idx_prod_impacto_tema      ON producoes_impacto_sociedade (rede_id, tema_id)")

    # --------------------------------------------------------------------------
    # 24. producoes_intelectuais
    # --------------------------------------------------------------------------
    op.execute("""
        CREATE TABLE IF NOT EXISTS producoes_intelectuais (
            id                            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            rede_id                       VARCHAR(64) NOT NULL REFERENCES painel_config(rede_id) ON DELETE CASCADE,
            instituicao_id                VARCHAR(64) NOT NULL,
            tema_id                       VARCHAR(128) NOT NULL,
            fase_projeto                  VARCHAR(32) NOT NULL DEFAULT 'EXECUCAO_VIGENCIA'
                CHECK (fase_projeto IN ('DIAGNOSTICO_2017_2024','EXECUCAO_VIGENCIA')),
            categoria                     VARCHAR(32) NOT NULL DEFAULT 'CIENTIFICA'
                CHECK (categoria IN ('CIENTIFICA','TECNOLOGICA','IMPACTO_SOCIEDADE','DIVULGACAO')),
            subtipo                       VARCHAR(64),
            titulo                        VARCHAR(500) NOT NULL,
            is_destaque_impacto           BOOLEAN NOT NULL DEFAULT FALSE,
            descricao                     TEXT,
            resultados_obtidos_esperados  TEXT,
            impactos_obtidos_esperados    TEXT,
            agencias_fomentadoras         VARCHAR(255),
            possui_credito_capes          BOOLEAN NOT NULL DEFAULT FALSE,
            registrado_lattes_inpi        BOOLEAN NOT NULL DEFAULT FALSE,
            criado_em                     TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
            atualizado_em                 TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
        )
    """)
    op.execute("CREATE INDEX IF NOT EXISTS idx_prod_intelectuais_rede      ON producoes_intelectuais (rede_id, instituicao_id)")
    op.execute("CREATE INDEX IF NOT EXISTS idx_prod_intelectuais_tema      ON producoes_intelectuais (rede_id, tema_id)")
    op.execute("CREATE INDEX IF NOT EXISTS idx_prod_intelectuais_fase      ON producoes_intelectuais (rede_id, fase_projeto)")
    op.execute("CREATE INDEX IF NOT EXISTS idx_prod_intelectuais_categoria ON producoes_intelectuais (rede_id, categoria)")
    op.execute("CREATE OR REPLACE VIEW producao_cientifica AS SELECT * FROM producoes_intelectuais")

    # --------------------------------------------------------------------------
    # 25. comites
    # --------------------------------------------------------------------------
    op.execute("""
        CREATE TABLE IF NOT EXISTS comites (
            id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            rede_id     VARCHAR(64) NOT NULL REFERENCES painel_config(rede_id) ON DELETE CASCADE,
            tipo_comite VARCHAR(32) NOT NULL CHECK (tipo_comite IN ('GESTOR','ADMINISTRATIVO')),
            descricao   TEXT,
            criado_em   TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
            atualizado_em TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
        )
    """)
    op.execute("CREATE INDEX IF NOT EXISTS idx_comites_rede ON comites (rede_id)")

    # --------------------------------------------------------------------------
    # 26. membros_comite
    # --------------------------------------------------------------------------
    op.execute("""
        CREATE TABLE IF NOT EXISTS membros_comite (
            id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            comite_id           UUID NOT NULL REFERENCES comites(id) ON DELETE CASCADE,
            instituicao_id      VARCHAR(64) NOT NULL,
            nome_representante  VARCHAR(255) NOT NULL,
            cargo_institucional VARCHAR(255),
            papel_comite        VARCHAR(32) NOT NULL
                CHECK (papel_comite IN ('PRESIDENTE','MEMBRO_PRO_REITORIA','MEMBRO_RI','MEMBRO_EXTERNO')),
            email               VARCHAR(255),
            criado_em           TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
            atualizado_em       TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
        )
    """)
    op.execute("CREATE INDEX IF NOT EXISTS idx_membros_comite_comite ON membros_comite (comite_id)")
    op.execute("CREATE INDEX IF NOT EXISTS idx_membros_comite_ies    ON membros_comite (instituicao_id)")

    # --------------------------------------------------------------------------
    # 27. plano_governanca
    # --------------------------------------------------------------------------
    op.execute("""
        CREATE TABLE IF NOT EXISTS plano_governanca (
            id                              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            rede_id                         VARCHAR(64) NOT NULL UNIQUE
                REFERENCES painel_config(rede_id) ON DELETE CASCADE,
            organograma_deliberativo        TEXT,
            politica_distribuicao_recursos  TEXT,
            diretrizes_inclusao_assimetrias TEXT,
            plano_comunicacao_difusao       TEXT,
            gestao_riscos_mitigacao         TEXT,
            contrapartidas_institucionais   TEXT,
            criado_em                       TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
            atualizado_em                   TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
        )
    """)
    op.execute("CREATE INDEX IF NOT EXISTS idx_plano_governanca_rede ON plano_governanca (rede_id)")

    # --------------------------------------------------------------------------
    # 28. marcos_governanca
    # --------------------------------------------------------------------------
    op.execute("""
        CREATE TABLE IF NOT EXISTS marcos_governanca (
            id                           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            rede_id                      VARCHAR(64) NOT NULL
                REFERENCES painel_config(rede_id) ON DELETE CASCADE,
            tipo_marco                   VARCHAR(64) NOT NULL
                CHECK (tipo_marco IN (
                    'ATA_INICIAL_60_DIAS','RELATORIO_ANO_1','AVALIACAO_INTERMEDIARIA_ANO_2',
                    'RELATORIO_ANO_3','AVALIACAO_FINAL_ANO_5','INDICADORES_EVOLUCAO')),
            data_limite_capes            DATE NOT NULL,
            data_entrega_efetiva         DATE,
            status_entrega               VARCHAR(32) NOT NULL DEFAULT 'PENDENTE'
                CHECK (status_entrega IN ('PENDENTE','ENTREGUE','APROVADA_CAPES','REJEITADA')),
            percentual_cumprimento_metas NUMERIC(5,2),
            arquivo_comprobatorio_url    VARCHAR(500),
            observacoes                  TEXT,
            criado_em                    TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
            atualizado_em                TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
        )
    """)
    op.execute("CREATE INDEX IF NOT EXISTS idx_marcos_governanca_rede ON marcos_governanca (rede_id)")
    op.execute("CREATE INDEX IF NOT EXISTS idx_marcos_governanca_tipo ON marcos_governanca (rede_id, tipo_marco)")

    # --------------------------------------------------------------------------
    # 29. acoes_comunicacao
    # --------------------------------------------------------------------------
    op.execute("""
        CREATE TABLE IF NOT EXISTS acoes_comunicacao (
            id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            rede_id          VARCHAR(64) NOT NULL
                REFERENCES painel_config(rede_id) ON DELETE CASCADE,
            data_publicacao  DATE NOT NULL,
            tipo_midia       VARCHAR(32) NOT NULL
                CHECK (tipo_midia IN ('SITE_INSTITUCIONAL','REDE_SOCIAL','IMPRENSA','EVENTO','OUTRO')),
            idioma           VARCHAR(32) NOT NULL
                CHECK (idioma IN ('PORTUGUES','INGLES','ESPANHOL','OUTRO')),
            titulo_acao      VARCHAR(500) NOT NULL,
            url_comprovacao  VARCHAR(500),
            criado_em        TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
            atualizado_em    TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
        )
    """)
    op.execute("CREATE INDEX IF NOT EXISTS idx_acoes_comunicacao_rede ON acoes_comunicacao (rede_id)")
    op.execute("CREATE INDEX IF NOT EXISTS idx_acoes_comunicacao_data ON acoes_comunicacao (rede_id, data_publicacao DESC)")

    # --------------------------------------------------------------------------
    # 30. relatorios_prestacao_contas
    # --------------------------------------------------------------------------
    op.execute("""
        CREATE TABLE IF NOT EXISTS relatorios_prestacao_contas (
            id                    UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            rede_id               VARCHAR(64) NOT NULL
                REFERENCES painel_config(rede_id) ON DELETE CASCADE,
            tipo_relatorio        VARCHAR(64) NOT NULL
                CHECK (tipo_relatorio IN (
                    'PRESTACAO_CONTAS_FINANCEIRA','RELATORIO_ANUAL_MONITORAMENTO',
                    'AVALIACAO_INTERMEDIARIA','AVALIACAO_FINAL','INDICADORES_EVOLUCAO')),
            ano_referencia        INTEGER,
            titulo                VARCHAR(255),
            prazo_limite          DATE,
            status                VARCHAR(32) NOT NULL DEFAULT 'PENDENTE'
                CHECK (status IN ('PENDENTE','EM_PREENCHIMENTO','CONCLUIDO','ENVIADO','APROVADO')),
            conteudo              JSONB NOT NULL DEFAULT '{}'::jsonb,
            percentual_completude NUMERIC(5,2) NOT NULL DEFAULT 0.0,
            campos_preenchidos    INTEGER NOT NULL DEFAULT 0,
            campos_totais         INTEGER NOT NULL DEFAULT 0,
            criado_em             TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
            atualizado_em         TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
        )
    """)
    op.execute("CREATE INDEX IF NOT EXISTS idx_relatorios_rede_tipo ON relatorios_prestacao_contas (rede_id, tipo_relatorio)")
    op.execute("CREATE INDEX IF NOT EXISTS idx_relatorios_rede_ano  ON relatorios_prestacao_contas (rede_id, ano_referencia)")

    # --------------------------------------------------------------------------
    # 31. arquivos
    # --------------------------------------------------------------------------
    op.execute("""
        CREATE TABLE IF NOT EXISTS arquivos (
            id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            nome_original    VARCHAR(500) NOT NULL,
            caminho_relativo VARCHAR(500) NOT NULL UNIQUE,
            mime_type        VARCHAR(255) NOT NULL DEFAULT 'application/octet-stream',
            tamanho_bytes    BIGINT NOT NULL,
            data_upload      TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP
        )
    """)
    op.execute("CREATE INDEX IF NOT EXISTS idx_arquivos_data_upload ON arquivos (data_upload)")

    # --------------------------------------------------------------------------
    # 32. governanca_ies  (Dimensão 1)
    # --------------------------------------------------------------------------
    op.execute("""
        CREATE TABLE IF NOT EXISTS governanca_ies (
            id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            rede_id             VARCHAR(64) NOT NULL REFERENCES painel_config(rede_id),
            ies                 VARCHAR(64) NOT NULL,
            ano                 INTEGER,
            pei_publicado       VARCHAR(32),
            pei_arquivo         VARCHAR(500),
            unidade_ri          VARCHAR(32),
            centro_linguistico  VARCHAR(32),
            recursos            VARCHAR[],
            recursos_descricao  TEXT,
            sem_recursos        BOOLEAN,
            ppgs_nota_5         INTEGER,
            ppgs_nota_6         INTEGER,
            ppgs_nota_7         INTEGER,
            observacoes         TEXT,
            semeado_de          VARCHAR(64)
        )
    """)
    op.execute("CREATE INDEX IF NOT EXISTS idx_governanca_ies_rede ON governanca_ies (rede_id, ies)")

    # --------------------------------------------------------------------------
    # 33. plano_acao_pei  (PEI por IES)
    # --------------------------------------------------------------------------
    op.execute("""
        CREATE TABLE IF NOT EXISTS plano_acao_pei (
            id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            rede_id          VARCHAR(64) NOT NULL REFERENCES painel_config(rede_id),
            ies              VARCHAR(64) NOT NULL,
            papel            VARCHAR(64),
            status           VARCHAR(32),
            data_envio       DATE,
            arquivo          VARCHAR(500),
            tamanho          VARCHAR(64),
            alinhamento_pdi  JSONB,
            anuencia         JSONB,
            pdi_referencia   JSONB
        )
    """)
    op.execute("CREATE INDEX IF NOT EXISTS idx_plano_acao_pei_rede ON plano_acao_pei (rede_id, ies)")

    # --------------------------------------------------------------------------
    # 34. dimensao_indicador
    # --------------------------------------------------------------------------
    op.execute("""
        CREATE TABLE IF NOT EXISTS dimensao_indicador (
            id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            rede_id           VARCHAR(64) NOT NULL REFERENCES painel_config(rede_id),
            dim               INTEGER,
            nome              VARCHAR(255),
            valor             NUMERIC,
            meta              NUMERIC,
            label             VARCHAR(255),
            ies               VARCHAR(64),
            ppg               VARCHAR(64),
            data_inicio       DATE,
            atualizado_em     DATE,
            atualizado_por    VARCHAR(255),
            fonte_auto        VARCHAR(255),
            tipo              VARCHAR(64),
            unidade           VARCHAR(64),
            proxima           DATE,
            observacao        TEXT,
            periodo_referencia VARCHAR(64)
        )
    """)
    op.execute("CREATE INDEX IF NOT EXISTS idx_dimensao_indicador_rede ON dimensao_indicador (rede_id, dim)")

    # --------------------------------------------------------------------------
    # 35. dimensao_baseline
    # --------------------------------------------------------------------------
    op.execute("""
        CREATE TABLE IF NOT EXISTS dimensao_baseline (
            id      UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            rede_id VARCHAR(64) NOT NULL REFERENCES painel_config(rede_id),
            ies     VARCHAR(64) NOT NULL,
            label   VARCHAR(255),
            vals    INTEGER[],
            ordem   INTEGER
        )
    """)
    op.execute("CREATE INDEX IF NOT EXISTS idx_dimensao_baseline_rede ON dimensao_baseline (rede_id, ies)")

    # --------------------------------------------------------------------------
    # 36. orcamento
    # --------------------------------------------------------------------------
    op.execute("""
        CREATE TABLE IF NOT EXISTS orcamento (
            id                   VARCHAR(128) PRIMARY KEY,
            rede_id              VARCHAR(64) NOT NULL REFERENCES painel_config(rede_id),
            escopo               VARCHAR(64),
            nome                 VARCHAR(255),
            coordenador          VARCHAR(255),
            papel                VARCHAR(64),
            aprovado             NUMERIC,
            executado            NUMERIC,
            exercicio            INTEGER,
            ano_exercicio        INTEGER,
            fonte                VARCHAR(64),
            fonte_nome           VARCHAR(255),
            instrumento_repasse  VARCHAR(255),
            missao_parametros    JSONB,
            natureza_despesa     VARCHAR(64),
            nivel                VARCHAR(64),
            instituicao_id       VARCHAR(64),
            tema_id              VARCHAR(128),
            projeto_id           VARCHAR(128) REFERENCES projeto(id) ON DELETE SET NULL,
            rubrica              VARCHAR(64),
            solicitado           NUMERIC,
            valor_empenhado      NUMERIC,
            tema                 VARCHAR(255),
            ies                  VARCHAR(64),
            CONSTRAINT ck_orcamento_recurso_nivel_exclusivo CHECK (
                (CASE WHEN instituicao_id IS NOT NULL THEN 1 ELSE 0 END +
                 CASE WHEN tema_id        IS NOT NULL THEN 1 ELSE 0 END +
                 CASE WHEN projeto_id     IS NOT NULL THEN 1 ELSE 0 END) = 1
            )
        )
    """)
    op.execute("CREATE INDEX IF NOT EXISTS idx_orcamento_rede ON orcamento (rede_id)")


def downgrade() -> None:
    # Remover views
    for view in [
        "view_membros_usuarios", "instituicoes_rede", "projetos_cooperacao",
        "bolsas", "missoes", "parcerias", "cotutelas",
        "setor_nao_academico", "producao_cientifica",
    ]:
        op.execute(f"DROP VIEW IF EXISTS {view} CASCADE")

    # Remover tabelas em ordem reversa de dependência
    for table in [
        "orcamento",
        "dimensao_baseline",
        "dimensao_indicador",
        "plano_acao_pei",
        "governanca_ies",
        "arquivos",
        "relatorios_prestacao_contas",
        "acoes_comunicacao",
        "marcos_governanca",
        "plano_governanca",
        "membros_comite",
        "comites",
        "producoes_intelectuais",
        "producoes_impacto_sociedade",
        "parceiros_nao_academicos",
        "producoes_destaque",
        "cotutelas_dupla_titulacao",
        "projetos_cooperacao_academica",
        "acordos_cooperacao",
        "missoes_trabalho",
        "bolsas_mobilidade",
        "diagnostico_mobilidade",
        "presencas_estrangeiros",
        "eventos_iah",
        "iniciativas_ioc",
        "disciplinas_ioc",
        "plano_acao",
        "tema",
        "diagnostico_ies",
        "tema_ppg",
        "projeto",
        "painel_config",
        "colecoes_documentos",
        "usuarios",
        "redes",
    ]:
        op.execute(f"DROP TABLE IF EXISTS {table} CASCADE")
