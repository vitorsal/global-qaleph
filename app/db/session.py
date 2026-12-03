# -*- coding: utf-8 -*-
"""
session.py — Gerenciamento de sessão SQLAlchemy e trilha de auditoria automática (SEG-002).

Registra o listener `@event.listens_for(Session, "before_flush")` para gravar
mutações (INSERT, UPDATE, DELETE) na tabela `auditoria_mutacao` e preencher
`criado_por` / `atualizado_por` quando o contexto de usuário estiver definido.
"""

import uuid
from contextvars import ContextVar
from datetime import date, datetime
from decimal import Decimal
from enum import Enum
from typing import Any

from sqlalchemy import event, inspect
from sqlalchemy.orm import Session

from app.core import contexto_auditoria
from app.core.database import SessionLocal, get_db
from app.models.auditoria import AuditoriaMutacao


_audit_context: ContextVar[dict[str, Any] | None] = ContextVar("audit_context", default=None)


def set_audit_context(
    usuario_id: uuid.UUID | str | None = None,
    usuario_label: str | None = None,
    motivo: str | None = None,
) -> None:
    """Define o contexto de auditoria da requisição/operação atual."""
    parsed_uuid: uuid.UUID | None = None
    if isinstance(usuario_id, uuid.UUID):
        parsed_uuid = usuario_id
    elif isinstance(usuario_id, str) and usuario_id.strip():
        try:
            parsed_uuid = uuid.UUID(usuario_id.strip())
        except ValueError:
            parsed_uuid = None

    _audit_context.set(
        {
            "usuario_id": parsed_uuid,
            "usuario_label": usuario_label,
            "motivo": motivo,
        }
    )


def clear_audit_context() -> None:
    """Limpa o contexto de auditoria da requisição/operação atual."""
    _audit_context.set(None)


def get_audit_context() -> dict[str, Any]:
    """Contexto de auditoria atual: o explícito (`set_audit_context`) sobre o da requisição.

    O da requisição vem do `ContextoAuditoriaMiddleware` (usuário do JWT, IP) e de
    `resolver_contexto_acesso` (perfil ativo) — 4.3, metadados obrigatórios.
    """
    req = contexto_auditoria.obter()
    explicito = _audit_context.get() or {}
    return {
        "usuario_id": explicito.get("usuario_id") or req.get("usuario_id"),
        "usuario_label": explicito.get("usuario_label") or req.get("usuario_label"),
        "motivo": explicito.get("motivo"),
        "ip": req.get("ip"),
        "papel": req.get("papel"),
    }


def serializar_valor(valor: Any) -> Any:
    """Serializa tipos Python/SQLAlchemy (UUID, datas, Decimal, Enum) para JSON."""
    if valor is None:
        return None
    if isinstance(valor, uuid.UUID):
        return str(valor)
    if isinstance(valor, datetime | date):
        return valor.isoformat()
    if isinstance(valor, Decimal):
        return float(valor)
    if isinstance(valor, Enum):
        return valor.value
    if isinstance(valor, list | tuple):
        return [serializar_valor(v) for v in valor]
    if isinstance(valor, dict):
        return {str(k): serializar_valor(v) for k, v in valor.items()}
    return valor


def _extrair_pk(obj: Any) -> str | None:
    mapper = inspect(type(obj))
    pks = [getattr(obj, col.key, None) for col in mapper.primary_key]
    valores = [str(v).strip() for v in pks if v is not None and str(v).strip()]
    if len(valores) != 1:
        return None
    try:
        return str(uuid.UUID(valores[0]))
    except (ValueError, TypeError):
        return valores[0]


def _snapshot_colunas(obj: Any) -> dict[str, Any]:
    mapper = inspect(type(obj))
    return {col.key: serializar_valor(getattr(obj, col.key, None)) for col in mapper.column_attrs}


def _registrar_auditoria(
    session: Session,
    obj: Any,
    operacao: str,
    estado_anterior: dict[str, Any] | None,
    estado_novo: dict[str, Any] | None,
    ctx: dict[str, Any],
) -> None:
    rede_id = getattr(obj, "rede_id", None)
    if rede_id is not None:
        rede_id = str(rede_id)
    if obj.__tablename__ == "redes" or rede_id == "__global__":
        rede_id = None

    session.add(
        AuditoriaMutacao(
            rede_id=rede_id,
            tabela=obj.__tablename__,
            registro_id=_extrair_pk(obj),
            operacao=operacao,
            estado_anterior=estado_anterior,
            estado_novo=estado_novo,
            motivo=ctx.get("motivo") or session.info.get("audit_motivo"),
            usuario_id=ctx.get("usuario_id") or session.info.get("audit_usuario_id"),
            papel=ctx.get("papel") or session.info.get("audit_papel"),
            ip=ctx.get("ip"),
        )
    )


@event.listens_for(Session, "before_flush")
def registrar_auditoria_before_flush(session: Session, flush_context: Any, instances: Any) -> None:
    """Captura INSERT, UPDATE e DELETE antes do flush e grava em `auditoria_mutacao`."""
    ctx = get_audit_context()
    usuario_label = ctx.get("usuario_label") or session.info.get("audit_usuario_label")

    for obj in list(session.new):
        if isinstance(obj, AuditoriaMutacao) or not hasattr(obj, "__tablename__"):
            continue
        if usuario_label:
            if hasattr(obj, "criado_por") and getattr(obj, "criado_por", None) is None:
                obj.criado_por = usuario_label
            if hasattr(obj, "atualizado_por") and getattr(obj, "atualizado_por", None) is None:
                obj.atualizado_por = usuario_label
        _registrar_auditoria(
            session=session,
            obj=obj,
            operacao="INSERT",
            estado_anterior=None,
            estado_novo=_snapshot_colunas(obj),
            ctx=ctx,
        )

    for obj in list(session.dirty):
        if isinstance(obj, AuditoriaMutacao) or not hasattr(obj, "__tablename__"):
            continue
        if not session.is_modified(obj, include_collections=False):
            continue

        state = inspect(obj)
        anterior: dict[str, Any] = {}
        novo: dict[str, Any] = {}
        for attr in state.attrs:
            if attr.key not in state.mapper.column_attrs:
                continue
            hist = attr.history
            if hist.has_changes():
                anterior[attr.key] = serializar_valor(hist.deleted[0]) if hist.deleted else None
                novo[attr.key] = (
                    serializar_valor(hist.added[0])
                    if hist.added
                    else serializar_valor(getattr(obj, attr.key, None))
                )

        if not anterior and not novo:
            continue

        if usuario_label and hasattr(obj, "atualizado_por"):
            obj.atualizado_por = usuario_label
            novo["atualizado_por"] = usuario_label

        _registrar_auditoria(
            session=session,
            obj=obj,
            operacao="UPDATE",
            estado_anterior=anterior,
            estado_novo=novo,
            ctx=ctx,
        )

    for obj in list(session.deleted):
        if isinstance(obj, AuditoriaMutacao) or not hasattr(obj, "__tablename__"):
            continue
        _registrar_auditoria(
            session=session,
            obj=obj,
            operacao="DELETE",
            estado_anterior=_snapshot_colunas(obj),
            estado_novo=None,
            ctx=ctx,
        )


__all__ = [
    "SessionLocal",
    "get_db",
    "set_audit_context",
    "clear_audit_context",
    "get_audit_context",
    "registrar_auditoria_before_flush",
]
