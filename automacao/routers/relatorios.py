# -*- coding: utf-8 -*-
"""
relatorios.py — Router para cronograma de relatórios obrigatórios à CAPES.
"""

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from automacao.core.database import get_db
from automacao.core.security import obter_usuario_logado
from automacao.schemas.relatorios import GerarCronogramaPayload, GerarCronogramaResponse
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
