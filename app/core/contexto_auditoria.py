# -*- coding: utf-8 -*-
"""
contexto_auditoria.py — Quem está agindo na requisição atual (4.3, metadados de auditoria).

O middleware `ContextoAuditoriaMiddleware` abre um contexto por requisição com o usuário
do JWT e o IP; `resolver_contexto_acesso` completa o perfil ativo quando o resolve.
O listener de `app.db.session` lê daqui para gravar `auditoria_mutacao`.

O contexto guarda um dicionário MUTÁVEL de propósito: o FastAPI roda dependências e
endpoints síncronos em threads com cópias do `ContextVar`. Uma cópia enxerga o mesmo
objeto, então o papel resolvido numa dependência chega ao flush feito no endpoint.
"""

import uuid
from contextvars import ContextVar, Token
from typing import Any


_contexto_requisicao: ContextVar[dict[str, Any] | None] = ContextVar(
    "contexto_auditoria_requisicao", default=None
)


def _uuid_ou_none(v: Any) -> uuid.UUID | None:
    if isinstance(v, uuid.UUID):
        return v
    try:
        return uuid.UUID(str(v).strip()) if v else None
    except (ValueError, TypeError):
        return None


def iniciar(
    usuario_id: Any = None,
    usuario_label: str | None = None,
    ip: str | None = None,
    papel: str | None = None,
) -> Token:
    return _contexto_requisicao.set(
        {
            "usuario_id": _uuid_ou_none(usuario_id),
            "usuario_label": usuario_label,
            "ip": ip,
            "papel": papel,
        }
    )


def encerrar(token: Token) -> None:
    _contexto_requisicao.reset(token)


def registrar_papel(papel: str | None) -> None:
    """Grava o perfil ativo resolvido para a requisição em curso (sem efeito fora dela)."""
    ctx = _contexto_requisicao.get()
    if ctx is not None and papel:
        ctx["papel"] = str(papel)[:64]


def obter() -> dict[str, Any]:
    return _contexto_requisicao.get() or {}
