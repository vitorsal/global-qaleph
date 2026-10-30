# -*- coding: utf-8 -*-
"""
relatorios.py — Router para cronograma e ciclo de vida dos relatórios à CAPES.
"""

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from automacao.core.database import get_db
from automacao.core.security import obter_usuario_logado
from automacao.schemas.relatorios import (
    GerarCronogramaPayload,
    GerarCronogramaResponse,
    EnvioRelatorioPayload,
    ParecerRelatorioPayload,
    DevolucaoRelatorioPayload,
)
from automacao.services import relatorios_service

router = APIRouter(prefix="/api/relatorios", tags=["Relatórios e Prestação de Contas"])


@router.post("/cronograma", response_model=GerarCronogramaResponse, summary="Gera cronograma de relatórios")
def gerar_cronograma(
    payload: GerarCronogramaPayload,
    user: dict = Depends(obter_usuario_logado),
    db: Session = Depends(get_db),
) -> GerarCronogramaResponse:
    """Monta o calendário obrigatório de 5 relatórios anuais à CAPES."""
    rede = payload.rede.strip().lower()
    resultado = relatorios_service.gerar_cronograma_relatorios(db=db, rede=rede, user=user)
    return GerarCronogramaResponse(**resultado)


@router.post("/envio", summary="Registra envio de relatório à CAPES")
def registrar_envio(
    payload: EnvioRelatorioPayload,
    user: dict = Depends(obter_usuario_logado),
    db: Session = Depends(get_db),
):
    """Transição: pendente|com_pendência → enviado. Regra dos 80%."""
    rede = payload.rede.strip().lower()
    return relatorios_service.registrar_envio_relatorio(
        db=db, rede=rede, rel_id=payload.relatorio_id.strip(),
        payload=payload.model_dump(), user=user,
    )


@router.post("/parecer", summary="Registra parecer da CAPES sobre relatório")
def registrar_parecer(
    payload: ParecerRelatorioPayload,
    user: dict = Depends(obter_usuario_logado),
    db: Session = Depends(get_db),
):
    """Transição: enviado|em_análise → aprovado|com_pendência|reprovado."""
    rede = payload.rede.strip().lower()
    return relatorios_service.registrar_parecer_relatorio(
        db=db, rede=rede, rel_id=payload.relatorio_id.strip(),
        payload=payload.model_dump(), user=user,
    )


@router.post("/devolucao", summary="Registra devolução de recurso ao erário")
def registrar_devolucao(
    payload: DevolucaoRelatorioPayload,
    user: dict = Depends(obter_usuario_logado),
    db: Session = Depends(get_db),
):
    """Devolução de recurso (saldo não aplicado, glosa). Append-only em devolucoes[]."""
    rede = payload.rede.strip().lower()
    return relatorios_service.registrar_devolucao_relatorio(
        db=db, rede=rede, rel_id=payload.relatorio_id.strip(),
        payload=payload.model_dump(), user=user,
    )
