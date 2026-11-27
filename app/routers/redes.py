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

    def _iso(d: Any) -> str | None:
        return d.isoformat() if d is not None and hasattr(d, "isoformat") else (str(d) if d else None)

    vigencia: dict[str, str] = {}
    if rede.periodo_inicio:
        vigencia["inicio"] = _iso(rede.periodo_inicio) or ""
    if rede.periodo_fim:
        vigencia["fim"] = _iso(rede.periodo_fim) or ""

    contrato: dict[str, str] = {}
    if rede.contrato_inicio:
        contrato["inicio"] = _iso(rede.contrato_inicio) or ""
    if rede.contrato_fim:
        contrato["fim"] = _iso(rede.contrato_fim) or ""

    modulos = rede.modulos if isinstance(rede.modulos, list) else []
    return RedeConfigResponse(
        id=rede.id,
        nome=rede.nome,
        ativa=rede.ativa is not False,
        sigla=rede.sigla or None,
        descricao=rede.descricao or None,
        ies_coordenadora=rede.ies_coordenadora or None,
        vigencia=vigencia,
        contrato=contrato,
        contrato_fim=_iso(rede.contrato_fim),
        plano=rede.plano or None,
        modulos=[str(m) for m in modulos if m not in (None, "")],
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
