-- ==============================================================================
-- Inicialização do PostgreSQL 17 - Qaleph Global
--
-- O schema completo e migrações são gerenciados pelo Alembic via FastAPI:
--   alembic upgrade head
--
-- Este arquivo instala apenas as extensões necessárias antes das migrações.
-- ==============================================================================

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

