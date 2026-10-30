# -*- coding: utf-8 -*-
"""
despesa_hooks.py — Recalcula o executado no orçamento quando uma despesa muda.

Equivalente a onDespesaEscrita.ts. Registrado via core/events.on("despesas", ...).
"""

import json
import logging
from decimal import Decimal, ROUND_HALF_UP
from typing import Optional

from sqlalchemy import text
from sqlalchemy.orm import Session

logger = logging.getLogger(__name__)


def _arredondar(v: float) -> float:
    return float(Decimal(str(v)).quantize(Decimal("0.01"), rounding=ROUND_HALF_UP))


def _conta_no_executado(d: dict) -> bool:
    status = str(d.get("status", ""))
    return status not in ("cancelada", "rejeitada", "rascunho")


def _valor_assinado(d: dict) -> float:
    try:
        v = float(d.get("valor") or 0)
    except (TypeError, ValueError):
        v = 0.0
    if str(d.get("tipo", "")) == "estorno":
        return -abs(v)
    return abs(v)


def _chave_orcamento(d: dict) -> Optional[str]:
    exercicio = d.get("exercicio")
    rubrica = d.get("tipo_despesa") or d.get("rubrica")
    if not exercicio or not rubrica:
        return None
    return f"{exercicio}-{rubrica}"


def _recalcular_linha(db: Session, rede: str, chave: str) -> None:
    rows = db.execute(
        text(
            "SELECT doc_id, dados FROM colecoes_documentos "
            "WHERE rede_id = :r AND colecao = 'despesas'"
        ),
        {"r": rede},
    ).fetchall()

    total = 0.0
    for _, dados in rows:
        if not isinstance(dados, dict):
            continue
        dk = _chave_orcamento(dados)
        if dk != chave:
            continue
        if not _conta_no_executado(dados):
            continue
        total += _valor_assinado(dados)

    total = _arredondar(total)

    db.execute(
        text(
            "UPDATE colecoes_documentos SET dados = jsonb_set(dados, '{executado}', :val::jsonb), "
            "atualizado_em = NOW() "
            "WHERE rede_id = :r AND colecao = 'orcamento' AND doc_id = :chave"
        ),
        {"r": rede, "chave": chave, "val": json.dumps(total)},
    )
    db.commit()


def on_despesa_escrita(db: Session, rede: str, despesa_id: str,
                       antes: Optional[dict], depois: Optional[dict]) -> None:
    chaves: set[str] = set()

    if antes:
        c = _chave_orcamento(antes)
        if c:
            chaves.add(c)
    if depois:
        c = _chave_orcamento(depois)
        if c:
            chaves.add(c)

    if not chaves:
        return

    for chave in chaves:
        try:
            _recalcular_linha(db, rede, chave)
        except Exception:
            logger.error(
                "[despesa] falha ao recalcular %s em %s", chave, rede, exc_info=True,
            )
            db.rollback()
