"""Janelas de Indicação de Bolsas (Formulário 10.10; 4.1 A — item 4).

Quando a Rede parametriza janelas para o exercício, a indicação (Formulário 9.4) precisa
estar vinculada a uma janela e só é aceita dentro do período vigente — ou até a data de
reabertura definida pelo Comitê Gestor/Administrativo.
"""

from __future__ import annotations

from datetime import date
from typing import Any

from fastapi import HTTPException, status
from sqlalchemy.orm import Session

from app.models.onda0_entidades import JanelaIndicacao


STATUS_ISENTOS = ("rascunho",)


def validar_janela_indicacao(
    db: Session, rede_id: str, bolsa: Any, *, hoje: date | None = None
) -> None:
    if (bolsa.status or "planejada") in STATUS_ISENTOS:
        return
    hoje = hoje or date.today()
    exercicio = bolsa.ano or (bolsa.data_inicio.year if bolsa.data_inicio else hoje.year)
    janelas = (
        db.query(JanelaIndicacao)
        .filter(JanelaIndicacao.rede_id == rede_id, JanelaIndicacao.exercicio == exercicio)
        .all()
    )
    if not janelas:
        return  # Rede ainda não parametrizou janelas para o exercício.
    if not bolsa.janela:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
            detail=f"Informe a janela de indicação (1ª ou 2ª) do exercício {exercicio}.",
        )
    alvo = next((j for j in janelas if j.janela == bolsa.janela), None)
    if alvo is None:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=f"A {bolsa.janela.replace('_', ' ')} não está parametrizada para {exercicio}.",
        )
    limite = max(d for d in (alvo.data_encerramento, alvo.reaberta_ate) if d is not None)
    if not (alvo.data_abertura <= hoje <= limite):
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=(
                f"Fora do período de submissão da {bolsa.janela.replace('_', ' ')} de {exercicio} "
                f"({alvo.data_abertura:%d/%m/%Y} a {limite:%d/%m/%Y}). "
                "Solicite a reabertura ao Comitê Gestor/Administrativo."
            ),
        )
    if bolsa.janela == "2_janela":
        _exigir_prioridade_cadastro_reserva(db, rede_id, bolsa, exercicio)


def reservas_nao_chamadas_1a_janela(db: Session, rede_id: str, exercicio: int) -> int:
    """Candidatos da 1ª janela ainda em `cadastro_reserva` (não chamados) no exercício."""
    from app.models.mobilidade import BolsaMobilidade

    return (
        db.query(BolsaMobilidade)
        .filter(
            BolsaMobilidade.rede_id == rede_id,
            BolsaMobilidade.ano == exercicio,
            BolsaMobilidade.janela == "1_janela",
            BolsaMobilidade.situacao_selecao == "cadastro_reserva",
            BolsaMobilidade.status.notin_(("rascunho", "cancelada", "desistencia")),
        )
        .count()
    )


def _exigir_prioridade_cadastro_reserva(
    db: Session, rede_id: str, bolsa: Any, exercicio: int
) -> None:
    """4.1 B.4 / Form. 10.10: o cadastro reserva da 1ª janela é chamado antes da 2ª janela.

    Com reserva não chamada no mesmo exercício, a indicação na 2ª janela só passa com
    justificativa registrada (`justificativa_preterir_reserva`).
    """
    pendentes = reservas_nao_chamadas_1a_janela(db, rede_id, exercicio)
    if not pendentes:
        return
    if str(getattr(bolsa, "justificativa_preterir_reserva", None) or "").strip():
        return
    raise HTTPException(
        status_code=status.HTTP_409_CONFLICT,
        detail=(
            f"Há {pendentes} candidato(s) da 1ª janela de {exercicio} em cadastro reserva ainda "
            "não chamado(s). Chame o cadastro reserva antes de indicar na 2ª janela ou registre "
            "a justificativa (4.1 B.4 / Form. 10.10)."
        ),
    )
