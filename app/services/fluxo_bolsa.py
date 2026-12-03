# -*- coding: utf-8 -*-
"""
fluxo_bolsa.py — Máquina de estados da indicação de bolsa (4.2 A).

    rascunho → aguardando_beneficiario → planejada/em_analise (enviada)
        → devolvido (volta ao solicitante) | rejeitado (encerra) | concedida (aprovada)
    concedida → implementada/em_andamento → ... (execução, interstício, conclusão)

Decidir a indicação (`concedida`, `rejeitado`, `devolvido`) e levá-la à execução cabe ao
aprovador da instância da cota — Coordenação de Tema para cota em Tema/Projeto; Comitê
Administrativo/Gestor nos demais casos (4.2 A.3) — com a mesma segregação de funções dos
pedidos: quem indicou, o beneficiário e seus parentes até o 3º grau não decidem.
"""

from typing import Any

from fastapi import HTTPException
from sqlalchemy.orm import Session

from app.services.aprovacao_pedidos import validar_decisao_pedido


STATUS_PRE_DECISAO = frozenset(
    {"rascunho", "aguardando_beneficiario", "planejada", "em_analise", "devolvido"}
)
STATUS_DECISAO = frozenset({"concedida", "rejeitado", "devolvido"})
STATUS_EXECUCAO = frozenset({"implementada", "em_andamento", "em_curso"})
STATUS_TERMINAIS = frozenset({"rejeitado"})


def _norm(v: Any) -> str:
    return str(v or "").strip().lower()


def exigir_status_inicial_da_indicacao(status: str | None, fonte_recurso: str | None) -> None:
    """Indicação CAPES-Global nasce antes da decisão; concessão e execução vêm do aprovador.

    O lançamento de bolsa de outras fontes (Form. 5.3: FAP, IES, internacional) registra
    concessão já decidida fora do sistema e não passa por aqui.
    """
    st = _norm(status) or "planejada"
    if _norm(fonte_recurso) not in ("", "capes"):
        return
    if st in STATUS_DECISAO | STATUS_EXECUCAO:
        raise HTTPException(
            status_code=422,
            detail=(
                "A indicação de bolsa CAPES-Global é registrada como rascunho ou enviada "
                "(planejada) e só é concedida pelo aprovador da cota (4.2 A)."
            ),
        )


def validar_transicao(
    db: Session,
    rede_id: str,
    ctx: dict[str, Any],
    user: dict[str, Any],
    bolsa: Any,
    status_novo: str | None,
    beneficiario_email: str | None = None,
) -> None:
    """Confere a mudança de status da bolsa (ordem dos estados, aprovador e segregação)."""
    novo = _norm(status_novo)
    antigo = _norm(getattr(bolsa, "status", None)) or "planejada"
    if not novo or novo == antigo:
        return
    if antigo in STATUS_TERMINAIS:
        raise HTTPException(
            422, "Indicação rejeitada é definitiva e não muda de situação (4.2 A.5)."
        )
    if antigo in STATUS_PRE_DECISAO and novo in STATUS_EXECUCAO:
        raise HTTPException(
            422,
            "A bolsa precisa ser concedida pelo aprovador antes de ser implementada (4.2 A.6).",
        )
    if novo in STATUS_DECISAO | STATUS_EXECUCAO:
        if beneficiario_email is None and getattr(bolsa, "beneficiario_id", None):
            from app.models.onda0_entidades import BeneficiarioRede

            ben = (
                db.query(BeneficiarioRede)
                .filter(BeneficiarioRede.id == bolsa.beneficiario_id)
                .first()
            )
            beneficiario_email = getattr(ben, "email", None)
        validar_decisao_pedido(
            db,
            rede_id,
            ctx,
            user,
            {
                "rubrica": "bolsas",
                "tema_id": str(bolsa.tema_id) if getattr(bolsa, "tema_id", None) else None,
                "projeto_id": getattr(bolsa, "projeto_id", None),
                "solicitante_email": getattr(bolsa, "indicado_por", None),
                "beneficiario_email": beneficiario_email,
            },
        )
