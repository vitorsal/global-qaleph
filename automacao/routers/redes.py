# -*- coding: utf-8 -*-
"""
redes.py — Router para governança de redes e vigência.
"""

from typing import List, Dict, Any
from fastapi import APIRouter, Depends, status, HTTPException
from sqlalchemy import text
from sqlalchemy.orm import Session

from automacao.core.database import get_db
from automacao.core.security import obter_usuario_logado, obter_usuario_opcional
from automacao.schemas.redes import (
    CriarRedePayload,
    CriarRedeResponse,
    DefinirVigenciaPayload,
    DefinirVigenciaResponse,
)
from automacao.services import redes_service

router = APIRouter(prefix="/api/redes", tags=["Redes e Plataforma"])


@router.get(
    "/",
    response_model=List[Dict[str, Any]],
    summary="Lista todas as redes provisionadas (somente plataforma)",
)
def listar_redes_plataforma(
    user: dict = Depends(obter_usuario_logado),
    db: Session = Depends(get_db),
) -> List[Dict[str, Any]]:
    """Lista todas as redes provisionadas e seus dados de coordenação."""
    return redes_service.listar_redes(db=db, user=user)


@router.get("/{rede_id}", summary="Obtém os dados de configuração de uma rede")
def obter_rede(
    rede_id: str,
    user: dict = Depends(obter_usuario_opcional),
    db: Session = Depends(get_db),
) -> Dict[str, Any]:
    """Retorna os dados cadastrais e de configuração da rede."""
    row = db.execute(
        text("SELECT id, nome, ativa, config FROM redes WHERE id = :r"),
        {"r": rede_id.strip().lower()},
    ).fetchone()
    if not row:
        raise HTTPException(status_code=404, detail=f"Rede '{rede_id}' não encontrada.")
    config = row[3] if isinstance(row[3], dict) else {}
    return {
        "id": row[0],
        "nome": row[1],
        "ativa": bool(row[2]),
        **config,
    }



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


@router.put("/{rede_id}/vigencia", response_model=DefinirVigenciaResponse, summary="Define a vigência da rede")
def definir_vigencia(
    rede_id: str,
    payload: DefinirVigenciaPayload,
    user: dict = Depends(obter_usuario_logado),
    db: Session = Depends(get_db),
) -> DefinirVigenciaResponse:
    """Define as datas de vigência do edital da rede."""
    resultado = redes_service.definir_vigencia(db=db, rede_id=rede_id, dados=payload, user=user)
    return DefinirVigenciaResponse(**resultado)
