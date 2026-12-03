# -*- coding: utf-8 -*-
"""
contexto_auditoria.py — Abre o contexto de auditoria de cada requisição HTTP (4.3).

Middleware ASGI puro (sem `BaseHTTPMiddleware`) para o `ContextVar` valer em toda a
execução da requisição: identifica o usuário pelo JWT (header Bearer ou cookie de
sessão), o IP de origem e o papel que o token já declara (plataforma ou papel simulado
em dev). O papel efetivo na rede é completado por `resolver_contexto_acesso`.
"""

import uuid
from typing import Any

from sqlalchemy import bindparam, text as sa_text
from starlette.requests import Request
from starlette.types import ASGIApp, Receive, Scope, Send

from app.core import contexto_auditoria
from app.core.database import SessionLocal
from app.core.security import (
    _extrair_token_requisicao,
    decodificar_jwt,
    simulacao_dev_ativa,
    usuario_eh_plataforma,
)


def extrair_ip(request: Request) -> str | None:
    """IP de origem. `X-Real-IP` vem do nginx (`$remote_addr`) e não aceita valor do cliente;
    o 1º item de `X-Forwarded-For` aceita (o nginx só acrescenta), então fica como reserva."""
    real = (request.headers.get("x-real-ip") or "").strip()
    if real:
        return real[:45]
    if request.client and request.client.host:
        return request.client.host[:45]
    forwarded = request.headers.get("x-forwarded-for")
    if forwarded:
        return forwarded.split(",")[-1].strip()[:45] or None
    return None


def _usuario(request: Request) -> dict[str, Any]:
    token = _extrair_token_requisicao(request, request.headers.get("authorization"))
    if not token:
        return {}
    try:
        return decodificar_jwt(token)
    except Exception:
        return {}


def _resolver_papel_requisicao(request: Request, user: dict[str, Any]) -> str | None:
    """Resolve o perfil inicial do usuário (JWT, simulação, plataforma ou `membros_rede`)."""
    if not user:
        return None
    if simulacao_dev_ativa(user):
        return str(user.get("dev_papel_simulado") or "").strip()[:64] or None
    if usuario_eh_plataforma(user):
        return "plataforma"
    if user.get("papel"):
        return str(user.get("papel")).strip()[:64] or None

    email = str(user.get("email") or "").strip().lower()
    if not email:
        return None

    contexto_ativo = (request.headers.get("x-contexto-ativo") or "").strip()
    rede_cand = (
        (
            request.query_params.get("rede")
            or request.query_params.get("rede_id")
            or user.get("rede")
            or ""
        )
        .strip()
        .lower()
    )
    candidatos_rede: list[str] = [rede_cand] if rede_cand else []
    partes = [p for p in request.url.path.split("/") if p]
    if len(partes) >= 3 and partes[0] == "api":
        for seg in partes[1:3]:
            s = seg.strip().lower()
            if s and s not in candidatos_rede:
                candidatos_rede.append(s)

    try:
        with SessionLocal() as db:
            if contexto_ativo:
                try:
                    ctx_uuid = uuid.UUID(contexto_ativo)
                    papel_ctx = db.execute(
                        sa_text(
                            "SELECT papel FROM membros_rede "
                            "WHERE id = :cid AND email = :email AND ativo IS NOT FALSE"
                        ),
                        {"cid": ctx_uuid, "email": email},
                    ).scalar()
                    if papel_ctx:
                        return str(papel_ctx)[:64]
                except ValueError:
                    pass
            if candidatos_rede:
                papel_rede = db.execute(
                    sa_text(
                        "SELECT papel FROM membros_rede "
                        "WHERE rede_id IN :redes AND email = :email AND ativo IS NOT FALSE "
                        "ORDER BY criado_em ASC, id ASC LIMIT 1"
                    ).bindparams(bindparam("redes", expanding=True)),
                    {"redes": candidatos_rede, "email": email},
                ).scalar()
                if papel_rede:
                    return str(papel_rede)[:64]
            papel_geral = db.execute(
                sa_text(
                    "SELECT papel FROM membros_rede "
                    "WHERE email = :email AND ativo IS NOT FALSE "
                    "ORDER BY criado_em ASC, id ASC LIMIT 1"
                ),
                {"email": email},
            ).scalar()
            if papel_geral:
                return str(papel_geral)[:64]
    except Exception:
        return None
    return None


class ContextoAuditoriaMiddleware:
    def __init__(self, app: ASGIApp) -> None:
        self.app = app

    async def __call__(self, scope: Scope, receive: Receive, send: Send) -> None:
        if scope["type"] != "http":
            await self.app(scope, receive, send)
            return
        request = Request(scope)
        user = _usuario(request)
        papel = _resolver_papel_requisicao(request, user)
        token = contexto_auditoria.iniciar(
            usuario_id=user.get("sub"),
            usuario_label=user.get("email"),
            ip=extrair_ip(request),
            papel=papel,
        )
        try:
            await self.app(scope, receive, send)
        finally:
            contexto_auditoria.encerrar(token)
