# -*- coding: utf-8 -*-
"""
inadimplencia_service.py — Prestação de contas individual vencida bloqueia novas concessões
(matriz 4.4, "Prestação de contas individual": efeito "bloqueia novas concessões ao
inadimplente"; 4.2 B).

Inadimplente é quem tem, na rede:
  - pedido (custeio ou indicação) cujo `prazo_prestacao` já passou sem que a prestação
    tenha sido enviada (status ainda em execução ou em pendência); ou
  - ficha de beneficiário marcada `situacao_prestacao_contas = 'inadimplente'`.
"""

import uuid
from collections.abc import Iterable
from datetime import date
from typing import Any

from fastapi import HTTPException
from sqlalchemy import func, or_
from sqlalchemy.orm import Session

from app.models.acesso import Pedido
from app.models.onda0_entidades import BeneficiarioRede


# Prestação ainda não enviada (`prest_em_analise` e `prest_aprovada` já foram).
STATUS_PRESTACAO_EM_ABERTO = (
    "aprovado",
    "em_execucao",
    "executado",
    "prest_pendente",
    "prest_pendencia",
)


def _emails(valores: Iterable[Any]) -> set[str]:
    return {str(v).strip().lower() for v in valores if v and str(v).strip()}


def _uuids(valores: Iterable[Any]) -> set[uuid.UUID]:
    out: set[uuid.UUID] = set()
    for v in valores:
        try:
            if v:
                out.add(v if isinstance(v, uuid.UUID) else uuid.UUID(str(v)))
        except (TypeError, ValueError):
            continue
    return out


def pendencias_de_prestacao(
    db: Session,
    rede_id: str,
    *,
    emails: Iterable[Any] = (),
    beneficiario_ids: Iterable[Any] = (),
    hoje: date | None = None,
    excluir_pedido_id: Any = None,
) -> list[str]:
    """Descrição de cada prestação vencida das pessoas informadas (vazio = adimplentes)."""
    mails = _emails(emails)
    ids = _uuids(beneficiario_ids)
    if not mails and not ids:
        return []
    hoje = hoje or date.today()
    achados: list[str] = []

    cond_ben = []
    if ids:
        cond_ben.append(BeneficiarioRede.id.in_(ids))
    if mails:
        cond_ben.append(func.lower(BeneficiarioRede.email).in_(mails))
    for ben in (
        db.query(BeneficiarioRede)
        .filter(
            BeneficiarioRede.rede_id == rede_id,
            BeneficiarioRede.situacao_prestacao_contas == "inadimplente",
            or_(*cond_ben),
        )
        .all()
    ):
        achados.append(f"{ben.nome or ben.email}: situação de prestação de contas inadimplente")

    cond_ped = []
    if mails:
        cond_ped.append(func.lower(Pedido.solicitante_email).in_(mails))
        cond_ped.append(func.lower(Pedido.beneficiario_email).in_(mails))
    if ids:
        cond_ped.append(Pedido.beneficiario_id.in_(ids))
    q = db.query(Pedido).filter(
        Pedido.rede_id == rede_id,
        Pedido.status.in_(STATUS_PRESTACAO_EM_ABERTO),
        Pedido.prazo_prestacao.isnot(None),
        Pedido.prazo_prestacao < hoje,
        or_(*cond_ped),
    )
    excluir = _uuids([excluir_pedido_id])
    if excluir:
        q = q.filter(Pedido.id.notin_(excluir))
    for p in q.order_by(Pedido.prazo_prestacao).limit(5).all():
        quem = p.beneficiario or p.solicitante_nome or p.solicitante_email or "solicitante"
        achados.append(
            f"{quem}: prestação do pedido {str(p.id)[:8]} vencida em "
            f"{p.prazo_prestacao.strftime('%d/%m/%Y')}"
        )
    return achados


def exigir_adimplencia(
    db: Session,
    rede_id: str,
    *,
    emails: Iterable[Any] = (),
    beneficiario_ids: Iterable[Any] = (),
    excluir_pedido_id: Any = None,
    acao: str = "nova concessão",
) -> None:
    """422 quando alguém envolvido na concessão tem prestação de contas vencida (4.4)."""
    achados = pendencias_de_prestacao(
        db,
        rede_id,
        emails=emails,
        beneficiario_ids=beneficiario_ids,
        excluir_pedido_id=excluir_pedido_id,
    )
    if achados:
        raise HTTPException(
            status_code=422,
            detail=(
                f"Prestação de contas individual em atraso bloqueia {acao} (4.4 / 4.2 B): "
                + "; ".join(achados)
                + ". Regularize a prestação (Forms. 9.10/9.11) antes de prosseguir."
            ),
        )
