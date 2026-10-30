# -*- coding: utf-8 -*-
"""
configuracoes.py — Router para configuração do painel da rede (PainelConfig).
"""

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from automacao.core.database import get_db
from automacao.core.security import obter_usuario_logado
from automacao.schemas.configuracao import PainelConfigUpdate, PainelConfigResponse
from automacao.services import configuracao_service

router = APIRouter(prefix="/api/configuracoes", tags=["Configurações"])


@router.get("/{rede_id}", response_model=PainelConfigResponse, summary="Obtém configuração do painel")
def obter(
    rede_id: str,
    user: dict = Depends(obter_usuario_logado),
    db: Session = Depends(get_db),
) -> PainelConfigResponse:
    """Retorna a configuração da rede; cria defaults se necessário."""
    config = configuracao_service.obter_ou_criar(db=db, rede_id=rede_id)
    return PainelConfigResponse.model_validate(config)


@router.put("/{rede_id}", response_model=PainelConfigResponse, summary="Atualiza configuração do painel")
def atualizar(
    rede_id: str,
    payload: PainelConfigUpdate,
    user: dict = Depends(obter_usuario_logado),
    db: Session = Depends(get_db),
) -> PainelConfigResponse:
    """Aplica alterações parciais na configuração da rede."""
    config = configuracao_service.atualizar(db=db, rede_id=rede_id, dados=payload)
    return PainelConfigResponse.model_validate(config)
