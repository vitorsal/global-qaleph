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
