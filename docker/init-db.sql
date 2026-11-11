-- ==============================================================================
-- Inicialização do PostgreSQL 17 - Qaleph Global
--
-- Este arquivo NÃO gerencia o schema de tabelas.
-- O schema completo é gerenciado pelo Alembic:
--
--   alembic upgrade head
--
-- Este arquivo apenas:
--   1. Instala extensões (devem existir antes do alembic rodar)
--   2. Insere o seed mínimo de desenvolvimento
--   3. Carimba a versão do Alembic para evitar re-execução em ambientes novos
-- ==============================================================================

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ------------------------------------------------------------------------------
-- Seeds iniciais para desenvolvimento
-- (as tabelas são criadas pelo Alembic antes deste script ser executado)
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
-- Carimbo da revisão do Alembic
-- Evita que "alembic upgrade head" re-execute em ambientes novos onde este
-- script foi aplicado antes do Alembic (ex: docker entrypoint).
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS alembic_version (
    version_num VARCHAR(32) NOT NULL,
    CONSTRAINT alembic_version_pkc PRIMARY KEY (version_num)
);

INSERT INTO alembic_version (version_num)
VALUES ('c0ffee0001ab')
ON CONFLICT (version_num) DO NOTHING;
