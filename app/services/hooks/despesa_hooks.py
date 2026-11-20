# -*- coding: utf-8 -*-
"""
despesa_hooks.py — Recalcula o executado no orçamento quando uma despesa muda.

Equivalente a onDespesaEscrita.ts. Registrado via core/events.on("despesas", ...).
"""

import logging
from decimal import ROUND_HALF_UP, Decimal

from sqlalchemy import text
from sqlalchemy.orm import Session


logger = logging.getLogger(__name__)


def _arredondar(v: float) -> float:
    return float(Decimal(str(v)).quantize(Decimal("0.01"), rounding=ROUND_HALF_UP))


def _conta_no_executado(d: dict) -> bool:
    if d.get("cancelada") is True:
        return False
    status = str(d.get("status", ""))
    return status not in ("cancelada", "rejeitada", "rascunho")


def _valor_assinado(d: dict) -> float:
    try:
        v = float(d.get("valor") or 0)
    except (TypeError, ValueError):
        v = 0.0
    tipo = str(d.get("tipo", "")).lower()
    tipo_desp = str(d.get("tipo_despesa", "")).lower()
    if tipo == "estorno" or tipo_desp == "devolucao":
        return -abs(v)
    return abs(v)


def _obter_orcamento_id(d: dict) -> str | None:
    if not d:
        return None
    oid = d.get("orcamento_id")
    if oid:
        return str(oid).strip()
    exercicio = d.get("exercicio")
    rubrica = d.get("tipo_despesa") or d.get("rubrica")
    if exercicio and rubrica:
        return f"{exercicio}-{rubrica}"
    return None


def _recalcular_linha(db: Session, rede: str, orcamento_id: str) -> None:
    from app.services.orcamento_service import listar_despesas

    total = 0.0
    contadas = 0
    pendentes = 0
    for dados in listar_despesas(db, rede):
        if _obter_orcamento_id(dados) != orcamento_id:
            continue
        if not _conta_no_executado(dados):
            continue
        contadas += 1
        total += _valor_assinado(dados)
        if (dados.get("analise") or {}).get("status") == "pendente":
            pendentes += 1

    total = _arredondar(total)

    # Atualiza o executado da linha na tabela relacional orcamento
    try:
        db.execute(
            text("UPDATE orcamento SET executado = :val WHERE rede_id = :r AND id = :oid"),
            {"r": rede, "oid": orcamento_id, "val": total},
        )
    except Exception as e:
        logger.debug("[despesa_hooks] update orcamento relacional: %s", e)

    db.commit()


def on_despesa_escrita(
    db: Session, rede: str, despesa_id: str, antes: dict | None, depois: dict | None
) -> None:
    chaves: set[str] = set()

    if antes:
        c = _obter_orcamento_id(antes)
        if c:
            chaves.add(c)
    if depois:
        c = _obter_orcamento_id(depois)
        if c:
            chaves.add(c)

    if not chaves:
        return

    for chave in chaves:
        try:
            _recalcular_linha(db, rede, chave)
        except Exception:
            logger.error(
                "[despesa] falha ao recalcular %s em %s",
                chave,
                rede,
                exc_info=True,
            )
            db.rollback()
