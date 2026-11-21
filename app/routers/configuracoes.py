# -*- coding: utf-8 -*-
"""
configuracoes.py — Router para configuração do painel da rede (PainelConfig).
"""

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.security import exigir_membro_da_rede, exigir_papeis
from app.schemas.configuracao import PainelConfigResponse, PainelConfigUpdate
from app.services import configuracao_service


router = APIRouter(prefix="/api/configuracoes", tags=["Configurações"])

PAPEIS_GESTAO_CONFIG = ("comite_administrativo", "comite_gestor")


@router.get(
    "/{rede_id}", response_model=PainelConfigResponse, summary="Obtém configuração do painel"
)
def obter(
    rede_id: str,
    user: dict = Depends(exigir_membro_da_rede),
    db: Session = Depends(get_db),
) -> PainelConfigResponse:
    """Retorna a configuração da rede; cria defaults se necessário."""
    config = configuracao_service.obter_ou_criar(db=db, rede_id=rede_id)
    return PainelConfigResponse.model_validate(config)


@router.put(
    "/{rede_id}", response_model=PainelConfigResponse, summary="Atualiza configuração do painel"
)
def atualizar(
    rede_id: str,
    payload: PainelConfigUpdate,
    user: dict = Depends(exigir_papeis(*PAPEIS_GESTAO_CONFIG)),
    db: Session = Depends(get_db),
) -> PainelConfigResponse:
    """Aplica alterações parciais na configuração da rede."""
    config = configuracao_service.atualizar(db=db, rede_id=rede_id, dados=payload)
    return PainelConfigResponse.model_validate(config)
