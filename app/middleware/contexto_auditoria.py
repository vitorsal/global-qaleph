# -*- coding: utf-8 -*-
"""
contexto_auditoria.py — Abre o contexto de auditoria de cada requisição HTTP (4.3).

Middleware ASGI puro (sem `BaseHTTPMiddleware`) para o `ContextVar` valer em toda a
execução da requisição: identifica o usuário pelo JWT (header Bearer ou cookie de
sessão), o IP de origem e o papel que o token já declara (plataforma ou papel simulado
em dev). O papel efetivo na rede é completado por `resolver_contexto_acesso`.
"""

from typing import Any

from starlette.requests import Request
from starlette.types import ASGIApp, Receive, Scope, Send

from app.core import contexto_auditoria
from app.core.security import _extrair_token_requisicao, decodificar_jwt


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


class ContextoAuditoriaMiddleware:
    def __init__(self, app: ASGIApp) -> None:
        self.app = app

    async def __call__(self, scope: Scope, receive: Receive, send: Send) -> None:
        if scope["type"] != "http":
            await self.app(scope, receive, send)
            return
        request = Request(scope)
        user = _usuario(request)
        papel = user.get("dev_papel_simulado") or ("plataforma" if user.get("plataforma") else None)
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
