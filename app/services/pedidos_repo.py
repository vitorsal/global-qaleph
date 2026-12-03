# -*- coding: utf-8 -*-
"""
pedidos_repo.py — Acesso à tabela `pedidos` para hooks, crons e painéis.

Os pedidos são expostos como dict "achatado": colunas tipadas + os campos
variáveis do formulário guardados em `dados_extras`, no mesmo formato que o
frontend já consome pelas rotas genéricas `/api/{rede}/pedidos`.
"""

import uuid
from typing import Any

from sqlalchemy.orm import Session

from app.models.acesso import Pedido


def _uuid(pedido_id: Any) -> uuid.UUID:
    try:
        return uuid.UUID(str(pedido_id))
    except ValueError:
        return uuid.uuid5(uuid.NAMESPACE_DNS, str(pedido_id))


def para_dict(p: Pedido) -> dict[str, Any]:
    from app.services.colecoes_relacionais_service import _serializar_linha

    return _serializar_linha(p)


def obter(db: Session, rede: str, pedido_id: Any) -> Pedido | None:
    return db.query(Pedido).filter(Pedido.rede_id == rede, Pedido.id == _uuid(pedido_id)).first()


def listar_dicts(db: Session, rede: str, *, status: str | None = None) -> list[dict[str, Any]]:
    q = db.query(Pedido).filter(Pedido.rede_id == rede)
    if status is not None:
        q = q.filter(Pedido.status == status)
    return [para_dict(p) for p in q.order_by(Pedido.criado_em.desc()).all()]


def atualizar(db: Session, rede: str, pedido_id: Any, patch: dict[str, Any]) -> Pedido | None:
    """Aplica um patch parcial (colunas e/ou campos extras) e grava."""
    from app.services.colecoes_relacionais_service import _aplicar_payload

    p = obter(db, rede, pedido_id)
    if p is None:
        return None
    _aplicar_payload(p, Pedido, patch)
    db.commit()
    return p


__all__ = ["para_dict", "obter", "listar_dicts", "atualizar"]
