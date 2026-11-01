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
CREATE OR REPLACE VIEW instituicoes_rede AS SELECT * FROM diagnostico_ies;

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
