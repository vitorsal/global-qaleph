# -*- coding: utf-8 -*-
"""
redes.py — Router para governança de redes e vigência.
"""

from typing import Any

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.security import exigir_membro_da_rede, obter_usuario_logado
from app.models.rede import Rede
from app.schemas.redes import (
    CriarRedePayload,
    CriarRedeResponse,
    DefinirVigenciaPayload,
    DefinirVigenciaResponse,
    RedeConfigResponse,
    RedePublicaResponse,
)
from app.services import redes_service


router = APIRouter(prefix="/api/redes", tags=["Redes e Plataforma"])


@router.get(
    "/",
    response_model=list[dict[str, Any]],
    summary="Lista todas as redes provisionadas (somente plataforma)",
)
def listar_redes_plataforma(
    user: dict = Depends(obter_usuario_logado),
    db: Session = Depends(get_db),
) -> list[dict[str, Any]]:
    """Lista todas as redes provisionadas e seus dados de coordenação."""
    return redes_service.listar_redes(db=db, user=user)


def _buscar_rede(db: Session, rede_id: str) -> Rede:
    """Carrega a rede pelo slug normalizado ou devolve 404."""
    rede = db.get(Rede, (rede_id or "").strip().lower())
    if rede is None:
        raise HTTPException(status_code=404, detail=f"Rede '{rede_id}' não encontrada.")
    return rede


@router.get(
    "/{rede_id}/publica",
    response_model=RedePublicaResponse,
    summary="Verifica a existência de uma rede (allowlist pública)",
)
def obter_rede_publica(
    rede_id: str,
    db: Session = Depends(get_db),
) -> RedePublicaResponse:
    """
    Retorna apenas `{id, nome, ativa}` — sem autenticação.

    Existe para o portão de entrada distinguir "rede inexistente" (404) de
    "sessão ausente" antes do login. Onda 1.1 / ID T-01: a configuração da
    rede saiu daqui e só é servida a membros, por `GET /api/redes/{rede_id}`.
    """
    rede = _buscar_rede(db, rede_id)
    return RedePublicaResponse(id=rede.id, nome=rede.nome, ativa=rede.ativa is not False)


@router.get(
    "/{rede_id}",
    response_model=RedeConfigResponse,
    summary="Obtém os dados de configuração de uma rede (exige pertencimento)",
)
def obter_rede(
    rede_id: str,
    user: dict = Depends(exigir_membro_da_rede),
    db: Session = Depends(get_db),
) -> RedeConfigResponse:
    """
    Retorna os dados cadastrais e de configuração da rede ao membro da rede.

    Onda 1.1 / ID T-01: antes aceitava acesso anônimo (`obter_usuario_opcional`)
    e devolvia `**config` cru. Agora exige autenticação e pertencimento ativo
    (`exigir_membro_da_rede`) e serializa por allowlist tipada
    (`RedeConfigResponse`), em conformidade com o art. 30.3 do Edital e a LGPD.
    """
    rede = _buscar_rede(db, rede_id)
    config = rede.config if isinstance(rede.config, dict) else {}

    def _texto(chave: str) -> str | None:
        valor = config.get(chave)
        return str(valor) if valor not in (None, "") else None

    def _mapa(chave: str) -> dict[str, str]:
        valor = config.get(chave)
        if not isinstance(valor, dict):
            return {}
        return {str(k): str(v) for k, v in valor.items() if v not in (None, "")}

    modulos = config.get("modulos")
    return RedeConfigResponse(
        id=rede.id,
        nome=rede.nome,
        ativa=rede.ativa is not False,
        sigla=_texto("sigla"),
        descricao=_texto("descricao"),
        ies_coordenadora=_texto("ies_coordenadora"),
        vigencia=_mapa("vigencia"),
        contrato=_mapa("contrato"),
        contrato_fim=_texto("contrato_fim"),
        plano=_texto("plano"),
        modulos=[str(m) for m in modulos if m not in (None, "")]
        if isinstance(modulos, list)
        else [],
    )


@router.post(
    "/",
    response_model=CriarRedeResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Cria uma nova rede",
)
def criar_rede(
    payload: CriarRedePayload,
    user: dict = Depends(obter_usuario_logado),
    db: Session = Depends(get_db),
) -> CriarRedeResponse:
    """Cria uma nova rede cliente e seu primeiro administrador (somente plataforma)."""
    resultado = redes_service.criar_rede(db=db, dados=payload, user=user)
    return CriarRedeResponse(**resultado)


@router.put(
    "/{rede_id}/vigencia",
    response_model=DefinirVigenciaResponse,
    summary="Define a vigência da rede",
)
def definir_vigencia(
    rede_id: str,
    payload: DefinirVigenciaPayload,
    user: dict = Depends(obter_usuario_logado),
    db: Session = Depends(get_db),
) -> DefinirVigenciaResponse:
    """Define as datas de vigência do edital da rede."""
    resultado = redes_service.definir_vigencia(db=db, rede_id=rede_id, dados=payload, user=user)
    return DefinirVigenciaResponse(**resultado)
