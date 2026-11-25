# -*- coding: utf-8 -*-
"""
events.py — Dispatcher de eventos pós-escrita, substituindo Firestore triggers.

Cada serviço que grava dados chama `dispatch` após o commit, e os hooks
registrados executam a lógica que antes vivia em onDocumentWritten/onDocumentUpdated.
Os hooks rodam em background (FastAPI BackgroundTasks) para não bloquear a resposta.
"""

import logging
from collections import defaultdict
from collections.abc import Callable
from typing import Any

from sqlalchemy.orm import Session


logger = logging.getLogger(__name__)

EventHandler = Callable[[Session, str, str, dict | None, dict | None], None]

_handlers: dict[str, list[EventHandler]] = defaultdict(list)


def on(colecao: str, handler: EventHandler) -> None:
    """Registra um handler para escritas numa coleção."""
    if handler not in _handlers[colecao]:
        _handlers[colecao].append(handler)


def dispatch(
    db: Session,
    rede: str,
    colecao: str,
    doc_id: str,
    antes: dict[str, Any] | None,
    depois: dict[str, Any] | None,
) -> None:
    """Executa todos os handlers da coleção. Falha de um não derruba os outros."""
    for handler in _handlers.get(colecao, []):
        try:
            handler(db, rede, doc_id, antes, depois)
        except Exception:
            logger.error(
                "[events] handler %s falhou para %s/%s/%s",
                handler.__name__,
                rede,
                colecao,
                doc_id,
                exc_info=True,
            )


def dispatch_global(
    db: Session,
    colecao: str,
    doc_id: str,
    antes: dict[str, Any] | None,
    depois: dict[str, Any] | None,
) -> None:
    """Dispatch para coleções globais (sem rede), como 'chamados' e 'usuarios'."""
    for handler in _handlers.get(colecao, []):
        try:
            handler(db, "", doc_id, antes, depois)
        except Exception:
            logger.error(
                "[events] handler %s falhou para %s/%s",
                handler.__name__,
                colecao,
                doc_id,
                exc_info=True,
            )
