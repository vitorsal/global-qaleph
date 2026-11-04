-- ==============================================================================
-- Esquema de Inicialização do PostgreSQL 17 - Qaleph Global
-- ==============================================================================

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ------------------------------------------------------------------------------
-- 1. Tabela Central de Redes (Tenants)
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS redes (
    id VARCHAR(64) PRIMARY KEY,
    nome VARCHAR(255) NOT NULL,
    ativa BOOLEAN DEFAULT TRUE,
    config JSONB DEFAULT '{}'::jsonb,
    criado_em TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    atualizado_em TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- ------------------------------------------------------------------------------
-- 2. Tabela de Usuários (Identidades validadas via Google OAuth)
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS usuarios (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    google_id VARCHAR(128) UNIQUE,
    email VARCHAR(255) UNIQUE NOT NULL,
    nome VARCHAR(255),
    foto VARCHAR(512),
    plataforma BOOLEAN DEFAULT FALSE,
    criado_em TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    atualizado_em TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_usuarios_email ON usuarios (LOWER(email));

-- ------------------------------------------------------------------------------
-- 3. Tabela de Documentos das Coleções
-- Substitui todas as subcoleções Firestore (redes/{rede}/{colecao}/{doc_id})
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS colecoes_documentos (
    rede_id VARCHAR(64) NOT NULL REFERENCES redes(id) ON DELETE CASCADE,
    colecao VARCHAR(64) NOT NULL,
    doc_id VARCHAR(128) NOT NULL,
    dados JSONB NOT NULL DEFAULT '{}'::jsonb,
    criado_em TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    atualizado_em TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (rede_id, colecao, doc_id)
);

-- Índices para alta performance de consulta e busca em atributos JSONB
CREATE INDEX IF NOT EXISTS idx_colecoes_lookup ON colecoes_documentos (rede_id, colecao);
CREATE INDEX IF NOT EXISTS idx_colecoes_dados_gin ON colecoes_documentos USING gin (dados);

-- ------------------------------------------------------------------------------
-- 4. View de Membros e Permissões por Rede
-- Relaciona a identidade global do usuário aos seus vínculos cadastrados
-- ------------------------------------------------------------------------------
CREATE OR REPLACE VIEW view_membros_usuarios AS
SELECT
    u.id AS usuario_id,
    u.email,
    u.nome,
    u.foto,
    u.plataforma,
    c.rede_id,
    r.nome AS rede_nome,
    c.dados->>'papel' AS papel,
    COALESCE((c.dados->>'ativo')::boolean, TRUE) AS ativo,
    c.dados->>'ies_origem' AS ies_origem,
    c.dados->>'tema_id' AS tema_id,
    c.dados->>'projeto_id' AS projeto_id,
    r.config->>'ies_coordenadora' AS ies_coordenadora,
    r.config->>'contrato_fim' AS contrato_fim
FROM usuarios u
LEFT JOIN colecoes_documentos c
    ON c.colecao = 'membros' AND LOWER(c.dados->>'email') = LOWER(u.email)
LEFT JOIN redes r
    ON r.id = c.rede_id;

-- ------------------------------------------------------------------------------
-- 5. Tabelas Estruturais e Relacionais do Edital CAPES
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS painel_config (
    rede_id VARCHAR(64) PRIMARY KEY,
    periodo_inicio VARCHAR(32),
    periodo_fim VARCHAR(32),
    atualizado_em DATE,
    rede_nome VARCHAR(255),
    tecnico_capes JSONB,
    data_assinatura_termo_outorga DATE,
    data_ata_primeira_reuniao DATE
);

CREATE TABLE IF NOT EXISTS projeto (
    id VARCHAR(128) PRIMARY KEY,
    rede_id VARCHAR(64) NOT NULL REFERENCES painel_config(rede_id),
    tema_id VARCHAR(128) NOT NULL,
    titulo VARCHAR(255) NOT NULL,
    descricao TEXT,
    coordenador VARCHAR(255),
    ies_executora VARCHAR(64),
    status VARCHAR(32) DEFAULT 'ativo',
    criado_em TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    atualizado_em TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_projeto_tema ON projeto (rede_id, tema_id);

CREATE TABLE IF NOT EXISTS tema_ppg (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    rede_id VARCHAR(64) NOT NULL REFERENCES painel_config(rede_id),
    tema_nome VARCHAR(255) NOT NULL,
    ies VARCHAR(64) NOT NULL,
    codigo_ppg VARCHAR(64) NOT NULL,
    nome_ppg VARCHAR(255),
    nota INTEGER NOT NULL,
    is_ies_coordenadora BOOLEAN DEFAULT FALSE NOT NULL,
    area_avaliacao VARCHAR(255),
    modalidade VARCHAR(64),
    criado_em TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    atualizado_em TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_tema_ppg_tema ON tema_ppg (rede_id, tema_nome);
CREATE INDEX IF NOT EXISTS idx_tema_ppg_ies ON tema_ppg (rede_id, ies, nota);

-- Dimensão 3 (IoC - Currículo Internacional)
CREATE TABLE IF NOT EXISTS disciplinas_ioc (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    rede_id VARCHAR(64) NOT NULL REFERENCES painel_config(rede_id),
    ppg_id VARCHAR(64) NOT NULL,
    nome VARCHAR(255) NOT NULL,
    idioma VARCHAR(64) NOT NULL,
    ano_letivo INTEGER NOT NULL,
    semestre INTEGER NOT NULL CHECK (semestre IN (1, 2)),
    matriculados INTEGER NOT NULL DEFAULT 0 CHECK (matriculados >= 0),
    criado_em TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    atualizado_em TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_disciplinas_ioc_rede_periodo ON disciplinas_ioc (rede_id, ano_letivo, semestre);
CREATE INDEX IF NOT EXISTS idx_disciplinas_ioc_ppg ON disciplinas_ioc (rede_id, ppg_id);

CREATE TABLE IF NOT EXISTS iniciativas_ioc (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    rede_id VARCHAR(64) NOT NULL REFERENCES painel_config(rede_id),
    instituicao_id VARCHAR(64) NOT NULL,
    nome VARCHAR(255) NOT NULL,
    tipo VARCHAR(64) NOT NULL,
    data_inicio DATE NOT NULL,
    docentes INTEGER NOT NULL DEFAULT 0 CHECK (docentes >= 0),
    discentes INTEGER NOT NULL DEFAULT 0 CHECK (discentes >= 0),
    tecnicos INTEGER NOT NULL DEFAULT 0 CHECK (tecnicos >= 0),
    criado_em TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    atualizado_em TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_iniciativas_ioc_rede_ies ON iniciativas_ioc (rede_id, instituicao_id);
CREATE INDEX IF NOT EXISTS idx_iniciativas_ioc_data ON iniciativas_ioc (rede_id, data_inicio);

-- Visualização e compatibilidade de Instituições da Rede
ALTER TABLE diagnostico_ies ADD COLUMN IF NOT EXISTS possui_centro_idiomas BOOLEAN DEFAULT FALSE NOT NULL;
ALTER TABLE diagnostico_ies ADD COLUMN IF NOT EXISTS possui_unidade_relacoes_internacionais BOOLEAN DEFAULT FALSE NOT NULL;
CREATE OR REPLACE VIEW instituicoes_rede AS SELECT * FROM diagnostico_ies;

-- Dimensão 4 (IaH - Internacionalização em Casa)
CREATE TABLE IF NOT EXISTS eventos_iah (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    rede_id VARCHAR(64) NOT NULL REFERENCES painel_config(rede_id),
    instituicao_id VARCHAR(64) NOT NULL,
    titulo VARCHAR(255) NOT NULL,
    tipo_evento VARCHAR(64) NOT NULL CHECK (tipo_evento IN ('seminario', 'congresso', 'conferencia', 'reuniao_rede', 'aula_magna', 'coloquio')),
    data_realizacao DATE NOT NULL,
    descricao TEXT NOT NULL,
    publico_estimado INTEGER NOT NULL DEFAULT 0 CHECK (publico_estimado >= 0),
    publico_internacional INTEGER NOT NULL DEFAULT 0 CHECK (publico_internacional >= 0),
    criado_em TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    atualizado_em TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_eventos_iah_rede_data ON eventos_iah (rede_id, data_realizacao);
CREATE INDEX IF NOT EXISTS idx_eventos_iah_tipo ON eventos_iah (rede_id, tipo_evento);

CREATE TABLE IF NOT EXISTS presencas_estrangeiros (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    rede_id VARCHAR(64) NOT NULL REFERENCES painel_config(rede_id),
    instituicao_id VARCHAR(64) NOT NULL,
    identificador VARCHAR(128),
    nome VARCHAR(255) NOT NULL,
    categoria VARCHAR(64) NOT NULL CHECK (categoria IN ('docente', 'pesquisador', 'tecnico', 'pos_graduando')),
    pais_origem VARCHAR(128) NOT NULL,
    tipo_vinculo VARCHAR(64) NOT NULL,
    is_mobilidade_formal BOOLEAN NOT NULL DEFAULT FALSE,
    data_inicio DATE NOT NULL,
    data_fim DATE,
    observacao TEXT,
    criado_em TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    atualizado_em TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_presencas_estrangeiros_rede ON presencas_estrangeiros (rede_id, is_mobilidade_formal);
CREATE INDEX IF NOT EXISTS idx_presencas_estrangeiros_data ON presencas_estrangeiros (rede_id, data_inicio);

-- Dimensão 2 / Diagnóstico (Projetos de Cooperação Internacional na Pós-Graduação - Anexo III 6.2.4)
CREATE TABLE IF NOT EXISTS projetos_cooperacao_academica (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    rede_id VARCHAR(64) NOT NULL REFERENCES painel_config(rede_id),
    instituicao_id VARCHAR(64) NOT NULL,
    ppg_id VARCHAR(64),
    nome_projeto VARCHAR(255) NOT NULL,
    fomento VARCHAR(64) NOT NULL CHECK (fomento IN ('nacional', 'internacional', 'ambos')),
    ies_estrangeira_parceira VARCHAR(255) NOT NULL,
    pais_parceiro VARCHAR(128),
    data_inicio DATE,
    data_assinatura DATE,
    data_fim DATE,
    descricao TEXT,
    criado_em TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    atualizado_em TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT ck_projetos_cooperacao_data CHECK (data_inicio IS NOT NULL OR data_assinatura IS NOT NULL)
);
CREATE INDEX IF NOT EXISTS idx_projetos_coop_rede ON projetos_cooperacao_academica (rede_id, instituicao_id);
CREATE INDEX IF NOT EXISTS idx_projetos_coop_fomento ON projetos_cooperacao_academica (rede_id, fomento);
CREATE OR REPLACE VIEW projetos_cooperacao AS SELECT * FROM projetos_cooperacao_academica;

-- Dimensão 5 (Mobilidade Internacional IN/OUT, Bolsas e Missões)
CREATE TABLE IF NOT EXISTS diagnostico_mobilidade (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    rede_id VARCHAR(64) NOT NULL REFERENCES painel_config(rede_id),
    instituicao_id VARCHAR(64) NOT NULL,
    continente VARCHAR(32) NOT NULL CHECK (continente IN ('AMERICA_NORTE', 'AMERICA_SUL', 'EUROPA', 'ASIA', 'AFRICA', 'OCEANIA')),
    tipo_fluxo VARCHAR(8) NOT NULL CHECK (tipo_fluxo IN ('IN', 'OUT')),
    modalidade VARCHAR(128) NOT NULL,
    qtd_bolsas INTEGER NOT NULL DEFAULT 0 CHECK (qtd_bolsas >= 0),
    ano_referencia INTEGER,
    criado_em TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    atualizado_em TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_diag_mob_rede_inst ON diagnostico_mobilidade (rede_id, instituicao_id);
CREATE INDEX IF NOT EXISTS idx_diag_mob_fluxo ON diagnostico_mobilidade (rede_id, tipo_fluxo, continente);

CREATE TABLE IF NOT EXISTS bolsas_mobilidade (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    rede_id VARCHAR(64) NOT NULL REFERENCES painel_config(rede_id),
    instituicao_id VARCHAR(64) NOT NULL,
    beneficiario_id VARCHAR(128),
    beneficiario_nome VARCHAR(255),
    modalidade VARCHAR(64) NOT NULL,
    duracao_meses NUMERIC(4, 1),
    duracao_dias INTEGER,
    tipo_fluxo VARCHAR(8) NOT NULL CHECK (tipo_fluxo IN ('IN', 'OUT')),
    pais_destino VARCHAR(128),
    data_inicio DATE,
    data_fim DATE,
    status VARCHAR(32) DEFAULT 'planejada',
    valor_mensal NUMERIC(12, 2),
    tema_id VARCHAR(128),
    projeto_id VARCHAR(128),
    origem_registro VARCHAR(32) NOT NULL DEFAULT 'MANUAL_EXTERNO' CHECK (origem_registro IN ('SISTEMA_PEDIDOS', 'MANUAL_EXTERNO')),
    criado_em TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    atualizado_em TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_bolsas_mob_rede ON bolsas_mobilidade (rede_id, modalidade);
CREATE INDEX IF NOT EXISTS idx_bolsas_mob_tema ON bolsas_mobilidade (rede_id, tema_id);
CREATE OR REPLACE VIEW bolsas AS SELECT * FROM bolsas_mobilidade;

CREATE TABLE IF NOT EXISTS missoes_trabalho (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    rede_id VARCHAR(64) NOT NULL REFERENCES painel_config(rede_id),
    titulo VARCHAR(255) NOT NULL,
    descricao TEXT,
    membro_nome VARCHAR(255),
    pais_destino VARCHAR(128) NOT NULL,
    duracao_dias INTEGER NOT NULL CHECK (duracao_dias >= 7 AND duracao_dias <= 20),
    auxilio_deslocamento BOOLEAN NOT NULL DEFAULT FALSE,
    seguro_viagem BOOLEAN NOT NULL DEFAULT FALSE,
    instituicao_id VARCHAR(64),
    tema_id VARCHAR(128),
    projeto_id VARCHAR(128),
    data_inicio DATE,
    data_fim DATE,
    valor_total NUMERIC(12, 2),
    origem_registro VARCHAR(32) NOT NULL DEFAULT 'MANUAL_EXTERNO' CHECK (origem_registro IN ('SISTEMA_PEDIDOS', 'MANUAL_EXTERNO')),
    criado_em TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    atualizado_em TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT ck_missoes_nivel_exclusivo CHECK (
        (CASE WHEN instituicao_id IS NOT NULL THEN 1 ELSE 0 END +
         CASE WHEN tema_id IS NOT NULL THEN 1 ELSE 0 END +
         CASE WHEN projeto_id IS NOT NULL THEN 1 ELSE 0 END) = 1
    )
);
CREATE INDEX IF NOT EXISTS idx_missoes_rede ON missoes_trabalho (rede_id, pais_destino);
CREATE INDEX IF NOT EXISTS idx_missoes_nivel ON missoes_trabalho (rede_id, instituicao_id, tema_id, projeto_id);
CREATE OR REPLACE VIEW missoes AS SELECT * FROM missoes_trabalho;

-- Dimensão 2: Cooperação e Visibilidade Internacional (Anexo III 6.2)
CREATE TABLE IF NOT EXISTS acordos_cooperacao (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    rede_id VARCHAR(64) NOT NULL REFERENCES painel_config(rede_id) ON DELETE CASCADE,
    instituicao_id VARCHAR(64) NOT NULL,
    nome_parceiro VARCHAR(255) NOT NULL,
    pais VARCHAR(128) NOT NULL,
    regiao_geografica VARCHAR(64) NOT NULL CHECK (regiao_geografica IN ('AFRICA', 'AMERICA_NORTE', 'AMERICA_LATINA_CARIBE', 'ASIA', 'EUROPA', 'OCEANIA', 'BRICS')),
    tipo_parceria VARCHAR(64) NOT NULL CHECK (tipo_parceria IN ('ACADEMICA_CIENTIFICA', 'MULTISSETORIAL_INOVACAO')),
    tema_id VARCHAR(128),
    data_inicio DATE,
    data_fim DATE,
    status VARCHAR(32) DEFAULT 'ativo' NOT NULL,
    descricao TEXT,
    criado_em TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    atualizado_em TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_acordos_cooperacao_rede ON acordos_cooperacao (rede_id, instituicao_id);
CREATE INDEX IF NOT EXISTS idx_acordos_cooperacao_tema ON acordos_cooperacao (rede_id, tema_id);
CREATE OR REPLACE VIEW parcerias AS SELECT * FROM acordos_cooperacao;

CREATE TABLE IF NOT EXISTS cotutelas_dupla_titulacao (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    rede_id VARCHAR(64) NOT NULL REFERENCES painel_config(rede_id) ON DELETE CASCADE,
    ppg_id VARCHAR(64) NOT NULL,
    instituicao_id VARCHAR(64),
    tipo_titulacao VARCHAR(32) NOT NULL CHECK (tipo_titulacao IN ('COTUTELA', 'DUPLA_TITULACAO')),
    ies_estrangeira VARCHAR(255) NOT NULL,
    qtd_alunos_beneficiados INTEGER DEFAULT 0 NOT NULL CHECK (qtd_alunos_beneficiados >= 0),
    ano_referencia INTEGER,
    descricao TEXT,
    criado_em TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    atualizado_em TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_cotutelas_rede ON cotutelas_dupla_titulacao (rede_id, ppg_id);
CREATE OR REPLACE VIEW cotutelas AS SELECT * FROM cotutelas_dupla_titulacao;

CREATE TABLE IF NOT EXISTS producoes_destaque (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    rede_id VARCHAR(64) NOT NULL REFERENCES painel_config(rede_id) ON DELETE CASCADE,
    tema_id VARCHAR(128) NOT NULL,
    instituicao_id VARCHAR(64),
    titulo VARCHAR(500) NOT NULL,
    tipo_producao VARCHAR(64) NOT NULL,
    ano INTEGER,
    doi VARCHAR(255),
    veiculo VARCHAR(255),
    autores TEXT,
    is_impacto_nao_academico BOOLEAN DEFAULT FALSE NOT NULL,
    detalhes_impacto TEXT,
    criado_em TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    atualizado_em TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_producoes_destaque_rede ON producoes_destaque (rede_id, tema_id);

-- Dimensão 6: Setor Não Acadêmico e Impacto Social/Tecnológico (Anexo III 6.2.6)
CREATE TABLE IF NOT EXISTS parceiros_nao_academicos (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    rede_id VARCHAR(64) NOT NULL REFERENCES painel_config(rede_id) ON DELETE CASCADE,
    instituicao_id VARCHAR(64) NOT NULL,
    tema_id VARCHAR(128) NOT NULL,
    nome_entidade VARCHAR(255) NOT NULL,
    tipo_entidade VARCHAR(64) NOT NULL CHECK (tipo_entidade IN ('EMPRESA', 'GOVERNO', 'TERCEIRO_SETOR', 'SOCIEDADE_CIVIL', 'POLO_INOVACAO')),
    justificativa TEXT NOT NULL,
    data_inicio DATE,
    data_fim DATE,
    status VARCHAR(32) DEFAULT 'ativo' NOT NULL,
    criado_em TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    atualizado_em TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_parceiros_nao_acad_rede ON parceiros_nao_academicos (rede_id, instituicao_id);
CREATE INDEX IF NOT EXISTS idx_parceiros_nao_acad_tema ON parceiros_nao_academicos (rede_id, tema_id);
CREATE OR REPLACE VIEW setor_nao_academico AS SELECT * FROM parceiros_nao_academicos;

CREATE TABLE IF NOT EXISTS producoes_impacto_sociedade (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    rede_id VARCHAR(64) NOT NULL REFERENCES painel_config(rede_id) ON DELETE CASCADE,
    instituicao_id VARCHAR(64) NOT NULL,
    tema_id VARCHAR(128),
    parceiro_id UUID REFERENCES parceiros_nao_academicos(id) ON DELETE SET NULL,
    nome_parceiro VARCHAR(255),
    parceiro_envolvido VARCHAR(255),
    titulo VARCHAR(500),
    titulo_producao VARCHAR(500),
    tipo_producao VARCHAR(64) DEFAULT 'tecnica',
    impacto_gerado TEXT,
    descricao_impacto TEXT,
    ano INTEGER,
    autores TEXT,
    detalhes TEXT,
    criado_em TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    atualizado_em TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_prod_impacto_rede_ies ON producoes_impacto_sociedade (rede_id, instituicao_id);
CREATE INDEX IF NOT EXISTS idx_prod_impacto_tema ON producoes_impacto_sociedade (rede_id, tema_id);

-- Produção Intelectual e Tecnológica (Acompanhamento e Gestão da Execução)
CREATE TABLE IF NOT EXISTS producoes_intelectuais (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    rede_id VARCHAR(64) NOT NULL REFERENCES painel_config(rede_id) ON DELETE CASCADE,
    instituicao_id VARCHAR(64) NOT NULL,
    tema_id VARCHAR(128) NOT NULL,
    fase_projeto VARCHAR(32) NOT NULL DEFAULT 'EXECUCAO_VIGENCIA' CHECK (fase_projeto IN ('DIAGNOSTICO_2017_2024', 'EXECUCAO_VIGENCIA')),
    categoria VARCHAR(32) NOT NULL DEFAULT 'CIENTIFICA' CHECK (categoria IN ('CIENTIFICA', 'TECNOLOGICA', 'IMPACTO_SOCIEDADE', 'DIVULGACAO')),
    subtipo VARCHAR(64),
    titulo VARCHAR(500) NOT NULL,
    is_destaque_impacto BOOLEAN NOT NULL DEFAULT FALSE,
    descricao TEXT,
    resultados_obtidos_esperados TEXT,
    impactos_obtidos_esperados TEXT,
    agencias_fomentadoras VARCHAR(255),
    possui_credito_capes BOOLEAN NOT NULL DEFAULT FALSE,
    registrado_lattes_inpi BOOLEAN NOT NULL DEFAULT FALSE,
    criado_em TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    atualizado_em TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_prod_intelectuais_rede ON producoes_intelectuais (rede_id, instituicao_id);
CREATE INDEX IF NOT EXISTS idx_prod_intelectuais_tema ON producoes_intelectuais (rede_id, tema_id);
CREATE INDEX IF NOT EXISTS idx_prod_intelectuais_fase ON producoes_intelectuais (rede_id, fase_projeto);
CREATE INDEX IF NOT EXISTS idx_prod_intelectuais_categoria ON producoes_intelectuais (rede_id, categoria);
CREATE OR REPLACE VIEW producao_cientifica AS SELECT * FROM producoes_intelectuais;

-- Governança e Gestão da Rede (Comitês, Instrumentos e Marcos de Entrega)
CREATE TABLE IF NOT EXISTS comites (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    rede_id VARCHAR(64) NOT NULL REFERENCES painel_config(rede_id) ON DELETE CASCADE,
    tipo_comite VARCHAR(32) NOT NULL CHECK (tipo_comite IN ('GESTOR', 'ADMINISTRATIVO')),
    descricao TEXT,
    criado_em TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    atualizado_em TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_comites_rede ON comites (rede_id);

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

CREATE TABLE IF NOT EXISTS acoes_comunicacao (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    rede_id VARCHAR(64) NOT NULL REFERENCES painel_config(rede_id) ON DELETE CASCADE,
    data_publicacao DATE NOT NULL,
    tipo_midia VARCHAR(32) NOT NULL CHECK (tipo_midia IN ('SITE_INSTITUCIONAL', 'REDE_SOCIAL', 'IMPRENSA', 'EVENTO', 'OUTRO')),
    idioma VARCHAR(32) NOT NULL CHECK (idioma IN ('PORTUGUES', 'INGLES', 'ESPANHOL', 'OUTRO')),
    titulo_acao VARCHAR(500) NOT NULL,
    url_comprovacao VARCHAR(500),
    criado_em TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    atualizado_em TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_acoes_comunicacao_rede ON acoes_comunicacao (rede_id);
CREATE INDEX IF NOT EXISTS idx_acoes_comunicacao_data ON acoes_comunicacao (rede_id, data_publicacao DESC);

-- Peças e Relatórios de Prestação de Contas (CAPES-Global.edu)
CREATE TABLE IF NOT EXISTS relatorios_prestacao_contas (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    rede_id VARCHAR(64) NOT NULL REFERENCES painel_config(rede_id) ON DELETE CASCADE,
    tipo_relatorio VARCHAR(64) NOT NULL CHECK (tipo_relatorio IN ('PRESTACAO_CONTAS_FINANCEIRA', 'RELATORIO_ANUAL_MONITORAMENTO', 'AVALIACAO_INTERMEDIARIA', 'AVALIACAO_FINAL', 'INDICADORES_EVOLUCAO')),
    ano_referencia INTEGER,
    titulo VARCHAR(255),
    prazo_limite DATE,
    status VARCHAR(32) NOT NULL DEFAULT 'PENDENTE' CHECK (status IN ('PENDENTE', 'EM_PREENCHIMENTO', 'CONCLUIDO', 'ENVIADO', 'APROVADO')),
    conteudo JSONB NOT NULL DEFAULT '{}'::jsonb,
    percentual_completude NUMERIC(5, 2) NOT NULL DEFAULT 0.0,
    campos_preenchidos INTEGER NOT NULL DEFAULT 0,
    campos_totais INTEGER NOT NULL DEFAULT 0,
    criado_em TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    atualizado_em TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_relatorios_rede_tipo ON relatorios_prestacao_contas (rede_id, tipo_relatorio);
CREATE INDEX IF NOT EXISTS idx_relatorios_rede_ano ON relatorios_prestacao_contas (rede_id, ano_referencia);

-- Gerenciamento de Arquivos (apenas metadados; binário armazenado em UPLOAD_DIR)
CREATE TABLE IF NOT EXISTS arquivos (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    nome_original VARCHAR(500) NOT NULL,
    caminho_relativo VARCHAR(500) NOT NULL UNIQUE,
    mime_type VARCHAR(255) NOT NULL DEFAULT 'application/octet-stream',
    tamanho_bytes BIGINT NOT NULL,
    data_upload TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_arquivos_data_upload ON arquivos (data_upload);



-- ------------------------------------------------------------------------------
-- 6. Seeds iniciais para desenvolvimento
-- ------------------------------------------------------------------------------
INSERT INTO redes (id, nome, ativa, config)
VALUES (
    'demo',
    'Rede Piloto',
    TRUE,
    '{"sigla": "PILOTO", "descricao": "Rede demonstrativa padrão", "ies_coordenadora": "UNIVERSIDADE"}'::jsonb
)
ON CONFLICT (id) DO NOTHING;

INSERT INTO painel_config (rede_id, rede_nome)
VALUES ('demo', 'Rede Piloto')
ON CONFLICT (rede_id) DO NOTHING;

-- ------------------------------------------------------------------------------
-- 7. Carimbo da revisão do Alembic (Evita Schema Drift em ambientes novos)
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS alembic_version (
    version_num VARCHAR(32) NOT NULL,
    CONSTRAINT alembic_version_pkc PRIMARY KEY (version_num)
);

INSERT INTO alembic_version (version_num)
VALUES ('8f4b9c21d10e')
ON CONFLICT (version_num) DO NOTHING;
