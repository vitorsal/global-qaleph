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

import app.db.session  # noqa: F401 - registra listener de auditoria before_flush
from app.core.config import settings
from app.core.database import engine, get_db
from app.middleware.auditoria_acesso import AuditoriaAcessoDadosMiddleware
from app.middleware.contexto_auditoria import ContextoAuditoriaMiddleware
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
    ingestao,
    lgpd,
    membros,
    metadados,
    mobilidade,
    ocorrencias,
    orcamento,
    planejamento,
    producoes,
    redes,
    relatorios,
    requisitos,
    uploads,
)
from app.services.hooks.hooks_init import registrar_hooks
from app.tasks.scheduler import iniciar_scheduler, parar_scheduler


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Ciclo de vida da aplicação: startup e shutdown."""
    settings.validar_seguranca_producao()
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

        with engine.connect() as conn:
            conn.execute(
                text("""
                INSERT INTO redes (id, nome, ativa, sigla, descricao, ies_coordenadora, plano)
                VALUES ('demo', 'Rede Piloto', TRUE, 'PILOTO', 'Rede demonstrativa padrão', 'UNIVERSIDADE', 'completo')
                ON CONFLICT (id) DO NOTHING;
            """)
            )
            conn.commit()
        print(
            f"[{datetime.now(UTC).isoformat()}] [FastAPI] Tabelas do banco de dados verificadas/migradas com sucesso."
        )
    except Exception as e:
        print(f"[FastAPI] Aviso ao verificar tabelas: {e}")

    registrar_hooks()
    print(f"[{datetime.now(UTC).isoformat()}] [FastAPI] Event hooks registrados.")

    if settings.ENABLE_SCHEDULER:
        try:
            iniciar_scheduler()
        except Exception as e:
            print(f"[FastAPI] Aviso: Não foi possível iniciar o scheduler: {e}")

    yield

    if settings.ENABLE_SCHEDULER:
        with suppress(Exception):
            parar_scheduler()
    print(f"[{datetime.now(UTC).isoformat()}] [FastAPI] Finalizando serviços da aplicação.")


app = FastAPI(
    title=settings.PROJECT_NAME,
    version=settings.VERSION,
    description="API reestruturada do Qaleph Global — FastAPI, SQLAlchemy 2.0 e PostgreSQL.",
    lifespan=lifespan,
    docs_url="/docs" if settings.DEBUG else None,
    redoc_url="/redoc" if settings.DEBUG else None,
    openapi_url="/openapi.json" if settings.DEBUG else None,
)

app.add_middleware(GZipMiddleware, minimum_size=1000)
app.add_middleware(AuditoriaAcessoDadosMiddleware)
# O contexto de auditoria (4.3) envolve a aplicação e os middlewares internos.
app.add_middleware(ContextoAuditoriaMiddleware)
# Último a entrar = mais externo (Sonar python:S8414): garante cabeçalhos CORS em todas as respostas/erros.
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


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
app.include_router(ocorrencias.router)
app.include_router(impacto.router)
app.include_router(producoes.router)
app.include_router(governanca.router)
app.include_router(indicadores.router)
app.include_router(ingestao.router)
app.include_router(redes.router)
app.include_router(membros.router)
app.include_router(relatorios.router)
app.include_router(coletores.router)
app.include_router(functions.router)
app.include_router(metadados.router)
app.include_router(lgpd.router)

# Router relacional unificado (Onda 0)
app.include_router(colecoes_relacionais.router)

# Módulo de Revisão de Requisitos (isolado — apenas /api/requisitos/*)
app.include_router(requisitos.router)
