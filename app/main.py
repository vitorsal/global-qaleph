# -*- coding: utf-8 -*-
"""
main.py — Entrypoint do Servidor FastAPI do Qaleph Global.
Arquitetura modularizada em camadas: core, models, schemas, routers, services e jobs.
"""

import os
from contextlib import asynccontextmanager, suppress
from datetime import UTC, datetime

from fastapi import Depends, FastAPI, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.middleware.gzip import GZipMiddleware
from fastapi.responses import JSONResponse
from sqlalchemy import text
from sqlalchemy.orm import Session

from app.core.config import settings
from app.core.database import engine, get_db
from app.models import Base
from app.routers import (
    auth,
    casa,
    colecoes_relacionais,
    coletores,
    configuracoes,
    cooperacao,
    curriculo,
    diagnostico,
    functions,
    governanca,
    impacto,
    indicadores,
    legacy_genericos,
    membros,
    mobilidade,
    orcamento,
    planejamento,
    producoes,
    redes,
    relatorios,
    uploads,
)
from app.services.hooks.hooks_init import registrar_hooks
from app.tasks.scheduler import iniciar_scheduler, parar_scheduler


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Ciclo de vida da aplicação: startup e shutdown."""
    print(
        f"[{datetime.now(UTC).isoformat()}] [FastAPI] Inicializando {settings.PROJECT_NAME} v{settings.VERSION}"
    )
    print(
        f"[{datetime.now(UTC).isoformat()}] [FastAPI] Ambiente: {settings.ENVIRONMENT} | Debug: {settings.DEBUG}"
    )

    # Garante existência da pasta dedicada local de uploads
    os.makedirs(settings.upload_path, exist_ok=True)

    # Garante migração e inicialização de todas as tabelas relacionais do banco
    try:
        # 1. Executa migrações do Alembic (fonte única da verdade para versionamento de esquema)
        try:
            from alembic import command
            from alembic.config import Config

            alembic_cfg = Config("alembic.ini")
            command.upgrade(alembic_cfg, "head")
            print(
                f"[{datetime.now(UTC).isoformat()}] [FastAPI] Migrações Alembic sincronizadas com sucesso (head)."
            )
        except Exception as e_alembic:
            print(
                f"[{datetime.now(UTC).isoformat()}] [FastAPI] Aviso ao sincronizar Alembic: {e_alembic}"
            )

        Base.metadata.create_all(bind=engine)
        with engine.connect() as conn:
            conn.execute(
                text("""
                ALTER TABLE diagnostico_ies ADD COLUMN IF NOT EXISTS is_coordenadora BOOLEAN DEFAULT FALSE NOT NULL;
                ALTER TABLE orcamento ADD COLUMN IF NOT EXISTS ano_exercicio INTEGER;
                ALTER TABLE orcamento ADD COLUMN IF NOT EXISTS instituicao_id VARCHAR;
                ALTER TABLE orcamento ADD COLUMN IF NOT EXISTS tema_id VARCHAR;
                ALTER TABLE tema ADD COLUMN IF NOT EXISTS coordenador_id VARCHAR;
                ALTER TABLE plano_acao ADD COLUMN IF NOT EXISTS justificativa TEXT;
                ALTER TABLE plano_acao ADD COLUMN IF NOT EXISTS objetivos TEXT;
                ALTER TABLE plano_acao ADD COLUMN IF NOT EXISTS alinhamento_ods JSONB;
                ALTER TABLE plano_acao ADD COLUMN IF NOT EXISTS acoes_inclusao TEXT;
                ALTER TABLE plano_acao ADD COLUMN IF NOT EXISTS indicadores_metas JSONB;
                ALTER TABLE plano_acao ADD COLUMN IF NOT EXISTS estrategias_comunicacao_externa TEXT;
                ALTER TABLE plano_acao ADD COLUMN IF NOT EXISTS mecanismos_transferencia_conhecimento TEXT;
                CREATE OR REPLACE VIEW planos_acao AS SELECT * FROM plano_acao;
                ALTER TABLE diagnostico_ies ADD COLUMN IF NOT EXISTS possui_centro_idiomas BOOLEAN DEFAULT FALSE NOT NULL;
                ALTER TABLE diagnostico_ies ADD COLUMN IF NOT EXISTS possui_unidade_relacoes_internacionais BOOLEAN DEFAULT FALSE NOT NULL;
                CREATE OR REPLACE VIEW instituicoes_rede AS SELECT * FROM diagnostico_ies;
                CREATE OR REPLACE VIEW projetos_cooperacao AS SELECT * FROM projetos_cooperacao_academica;
                ALTER TABLE bolsas_mobilidade ADD COLUMN IF NOT EXISTS origem_registro VARCHAR(32) DEFAULT 'MANUAL_EXTERNO' NOT NULL;
                ALTER TABLE missoes_trabalho ADD COLUMN IF NOT EXISTS origem_registro VARCHAR(32) DEFAULT 'MANUAL_EXTERNO' NOT NULL;
                CREATE OR REPLACE VIEW bolsas AS SELECT * FROM bolsas_mobilidade;
                CREATE OR REPLACE VIEW missoes AS SELECT * FROM missoes_trabalho;
                CREATE OR REPLACE VIEW parcerias AS SELECT * FROM acordos_cooperacao;
                CREATE OR REPLACE VIEW cotutelas AS SELECT * FROM cotutelas_dupla_titulacao;
                CREATE OR REPLACE VIEW setor_nao_academico AS SELECT * FROM parceiros_nao_academicos;
                ALTER TABLE producoes_impacto_sociedade ADD COLUMN IF NOT EXISTS titulo_producao VARCHAR(500);
                ALTER TABLE producoes_impacto_sociedade ADD COLUMN IF NOT EXISTS descricao_impacto TEXT;
                ALTER TABLE producoes_impacto_sociedade ADD COLUMN IF NOT EXISTS parceiro_envolvido VARCHAR(255);
                CREATE OR REPLACE VIEW producao_cientifica AS SELECT * FROM producoes_intelectuais;
                CREATE TABLE IF NOT EXISTS arquivos (
                    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
                    nome_original VARCHAR(500) NOT NULL,
                    caminho_relativo VARCHAR(500) NOT NULL UNIQUE,
                    mime_type VARCHAR(255) NOT NULL DEFAULT 'application/octet-stream',
                    tamanho_bytes BIGINT NOT NULL,
                    data_upload TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP
                );
                CREATE INDEX IF NOT EXISTS idx_arquivos_data_upload ON arquivos (data_upload);
            """)
            )
            conn.execute(
                text("""
                INSERT INTO redes (id, nome, ativa, config)
                VALUES ('demo', 'Rede Piloto', TRUE, CAST('{"sigla": "PILOTO", "descricao": "Rede demonstrativa padrão", "ies_coordenadora": "UNIVERSIDADE"}' AS jsonb))
                ON CONFLICT (id) DO NOTHING;
            """)
            )
            conn.execute(
                text(
                    "INSERT INTO painel_config (rede_id, rede_nome) VALUES ('demo', 'Rede Piloto') ON CONFLICT DO NOTHING;"
                )
            )
            conn.execute(
                text(
                    "INSERT INTO painel_config (rede_id, rede_nome) SELECT id, nome FROM redes ON CONFLICT (rede_id) DO NOTHING;"
                )
            )
            conn.commit()
        print(
            f"[{datetime.now(UTC).isoformat()}] [FastAPI] Tabelas do banco de dados verificadas/migradas com sucesso."
        )
    except Exception as e:
        print(f"[FastAPI] Aviso ao verificar tabelas: {e}")

    registrar_hooks()
    print(f"[{datetime.now(UTC).isoformat()}] [FastAPI] Event hooks registrados.")

    try:
        iniciar_scheduler()
    except Exception as e:
        print(f"[FastAPI] Aviso: Não foi possível iniciar o scheduler: {e}")

    yield

    with suppress(Exception):
        parar_scheduler()
    print(f"[{datetime.now(UTC).isoformat()}] [FastAPI] Finalizando serviços da aplicação.")


app = FastAPI(
    title=settings.PROJECT_NAME,
    version=settings.VERSION,
    description="API reestruturada do Qaleph Global — FastAPI, SQLAlchemy 2.0 e PostgreSQL.",
    lifespan=lifespan,
    docs_url="/docs",
    redoc_url="/redoc",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)
app.add_middleware(GZipMiddleware, minimum_size=1000)


@app.get("/health", tags=["Monitoramento"], summary="Health Check do Sistema e Banco de Dados")
def health_check(db: Session = Depends(get_db)):
    db_status = "desconectado"
    db_detalhe = None

    try:
        resultado = db.execute(text("SELECT 1")).scalar()
        if resultado == 1:
            db_status = "conectado"
    except Exception as erro:
        db_status = "indisponivel"
        db_detalhe = str(erro)

    conteudo = {
        "status": "ok" if db_status == "conectado" else "degradado",
        "timestamp": datetime.now(UTC).isoformat(),
        "ambiente": settings.ENVIRONMENT,
        "versao": settings.VERSION,
        "database": {
            "status": db_status,
            "detalhe": db_detalhe,
        },
    }

    codigo_http = (
        status.HTTP_200_OK if db_status == "conectado" else status.HTTP_503_SERVICE_UNAVAILABLE
    )
    return JSONResponse(status_code=codigo_http, content=conteudo)


@app.get("/", tags=["Geral"], summary="Informações Gerais da API")
def raiz():
    return {
        "sistema": settings.PROJECT_NAME,
        "versao": settings.VERSION,
        "ambiente": settings.ENVIRONMENT,
        "documentacao": "/docs",
        "healthcheck": "/health",
    }


# ==============================================================================
# Inclusão de Routers Modulares
# ==============================================================================
app.include_router(auth.router)
app.include_router(uploads.router)
app.include_router(uploads.legacy_router)
app.include_router(orcamento.router)
app.include_router(orcamento.rede_router)
app.include_router(planejamento.router)
app.include_router(planejamento.rede_router)
app.include_router(configuracoes.router)
app.include_router(diagnostico.router)
app.include_router(cooperacao.router)
app.include_router(curriculo.router)
app.include_router(casa.router)
app.include_router(mobilidade.router)
app.include_router(impacto.router)
app.include_router(producoes.router)
app.include_router(governanca.router)
app.include_router(indicadores.router)
app.include_router(redes.router)
app.include_router(membros.router)
app.include_router(relatorios.router)
app.include_router(coletores.router)
app.include_router(functions.router)

# Router relacional Onda 0 (antes de legacy_genericos para interceptar coleções migradas)
app.include_router(colecoes_relacionais.router)

# Registrado por último para que os wildcards {rede}/{colecao} não capturem rotas específicas
app.include_router(legacy_genericos.router)
