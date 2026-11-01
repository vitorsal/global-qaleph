# -*- coding: utf-8 -*-
"""
indicadores.py — Router para Indicadores de Dimensão e Baselines (Anexo III CAPES).
"""

from typing import Optional, List
from fastapi import APIRouter, Depends, Query, status
from sqlalchemy.orm import Session

from automacao.core.database import get_db
from automacao.core.security import obter_usuario_logado
from automacao.schemas.indicadores import (
    DimensaoIndicadorCreate,
    DimensaoIndicadorUpdate,
    DimensaoIndicadorResponse,
    DimensaoBaselineCreate,
    DimensaoBaselineUpdate,
    DimensaoBaselineResponse,
    DefinirMetaPayload,
)
from automacao.services import indicadores_service

router = APIRouter(prefix="/api/indicadores", tags=["Indicadores e Metas"])


# ── Dimensão Indicador ─────────────────────────────────────────────────────

@router.get("/{rede_id}", response_model=List[DimensaoIndicadorResponse], summary="Lista indicadores de dimensão")
def listar_indicadores(
    rede_id: str,
    dim: Optional[int] = Query(None, description="Filtrar por dimensão (1-7)"),
    ies: Optional[str] = Query(None, description="Filtrar por IES"),
    tipo: Optional[str] = Query(None, description="'quantitativo', 'qualitativo', 'binario'"),
    user: dict = Depends(obter_usuario_logado),
    db: Session = Depends(get_db),
) -> List[DimensaoIndicadorResponse]:
    """Retorna indicadores das dimensões CAPES da rede com filtros opcionais."""
    indicadores = indicadores_service.listar_indicadores(db=db, rede_id=rede_id, dim=dim, ies=ies, tipo=tipo)
    return [DimensaoIndicadorResponse.model_validate(i) for i in indicadores]


@router.get("/{rede_id}/alertas/metas-80", summary="Monitoramento de metas CAPES (limiar de 80% nos marcos de 2 e 5 anos)")
def obter_alertas_metas(
    rede_id: str,
    user: dict = Depends(obter_usuario_logado),
    db: Session = Depends(get_db),
):
    """Retorna o diagnóstico de conformidade com o limiar de 80% de cumprimento das metas."""
    return indicadores_service.obter_resumo_alertas_metas(db=db, rede_id=rede_id)


@router.get("/{rede_id}/{indicador_id}", response_model=DimensaoIndicadorResponse, summary="Obtém um indicador")
def obter_indicador(
    rede_id: str,
    indicador_id: str,
    user: dict = Depends(obter_usuario_logado),
    db: Session = Depends(get_db),
) -> DimensaoIndicadorResponse:
    """Recupera detalhes de um indicador específico."""
    ind = indicadores_service.obter_indicador(db=db, rede_id=rede_id, indicador_id=indicador_id)
    return DimensaoIndicadorResponse.model_validate(ind)


@router.post(
    "/{rede_id}",
    response_model=DimensaoIndicadorResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Cria indicador de dimensão",
)
def criar_indicador(
    rede_id: str,
    payload: DimensaoIndicadorCreate,
    user: dict = Depends(obter_usuario_logado),
    db: Session = Depends(get_db),
) -> DimensaoIndicadorResponse:
    """Cadastra um novo indicador de dimensão para a rede."""
    ind = indicadores_service.criar_indicador(db=db, rede_id=rede_id, dados=payload)
    return DimensaoIndicadorResponse.model_validate(ind)


@router.put("/{rede_id}/{indicador_id}", response_model=DimensaoIndicadorResponse, summary="Atualiza indicador")
def atualizar_indicador(
    rede_id: str,
    indicador_id: str,
    payload: DimensaoIndicadorUpdate,
    user: dict = Depends(obter_usuario_logado),
    db: Session = Depends(get_db),
) -> DimensaoIndicadorResponse:
    """Aplica alterações parciais em um indicador existente."""
    ind = indicadores_service.atualizar_indicador(db=db, rede_id=rede_id, indicador_id=indicador_id, dados=payload)
    return DimensaoIndicadorResponse.model_validate(ind)


@router.patch(
    "/{rede_id}/{indicador_id}/meta",
    response_model=DimensaoIndicadorResponse,
    summary="Define meta do indicador",
)
def definir_meta(
    rede_id: str,
    indicador_id: str,
    payload: DefinirMetaPayload,
    user: dict = Depends(obter_usuario_logado),
    db: Session = Depends(get_db),
) -> DimensaoIndicadorResponse:
    """Define a meta de um indicador específico (equivalente ao legado definirMetaDimensao)."""
    ind = indicadores_service.definir_meta(
        db=db,
        rede_id=rede_id,
        indicador_id=indicador_id,
        meta=payload.meta,
        justificativa=payload.justificativa,
        user=user,
    )
    return DimensaoIndicadorResponse.model_validate(ind)


@router.delete("/{rede_id}/{indicador_id}", summary="Exclui indicador")
def deletar_indicador(
    rede_id: str,
    indicador_id: str,
    user: dict = Depends(obter_usuario_logado),
    db: Session = Depends(get_db),
):
    """Exclui um indicador de dimensão."""
    indicadores_service.deletar_indicador(db=db, rede_id=rede_id, indicador_id=indicador_id)
    return {"ok": True, "mensagem": f"Indicador '{indicador_id}' excluído com sucesso."}


# ── Dimensão Baseline ──────────────────────────────────────────────────────

@router.get("/{rede_id}/baselines", response_model=List[DimensaoBaselineResponse], summary="Lista baselines")
def listar_baselines(
    rede_id: str,
    ies: Optional[str] = Query(None, description="Filtrar por IES"),
    user: dict = Depends(obter_usuario_logado),
    db: Session = Depends(get_db),
) -> List[DimensaoBaselineResponse]:
    """Retorna os baselines de diagnóstico (0-100) das IES da rede."""
    baselines = indicadores_service.listar_baselines(db=db, rede_id=rede_id, ies=ies)
    return [DimensaoBaselineResponse.model_validate(b) for b in baselines]


@router.get(
    "/{rede_id}/baselines/{baseline_id}",
    response_model=DimensaoBaselineResponse,
    summary="Obtém um baseline",
)
def obter_baseline(
    rede_id: str,
    baseline_id: str,
    user: dict = Depends(obter_usuario_logado),
    db: Session = Depends(get_db),
) -> DimensaoBaselineResponse:
    """Recupera detalhes de um baseline específico."""
    bl = indicadores_service.obter_baseline(db=db, rede_id=rede_id, baseline_id=baseline_id)
    return DimensaoBaselineResponse.model_validate(bl)


@router.post(
    "/{rede_id}/baselines",
    response_model=DimensaoBaselineResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Salva baseline",
)
def salvar_baseline(
    rede_id: str,
    payload: DimensaoBaselineCreate,
    user: dict = Depends(obter_usuario_logado),
    db: Session = Depends(get_db),
) -> DimensaoBaselineResponse:
    """Cria ou atualiza um registro de baseline por IES + label."""
    bl = indicadores_service.salvar_baseline(db=db, rede_id=rede_id, dados=payload)
    return DimensaoBaselineResponse.model_validate(bl)


@router.put(
    "/{rede_id}/baselines/{baseline_id}",
    response_model=DimensaoBaselineResponse,
    summary="Atualiza baseline",
)
def atualizar_baseline(
    rede_id: str,
    baseline_id: str,
    payload: DimensaoBaselineUpdate,
    user: dict = Depends(obter_usuario_logado),
    db: Session = Depends(get_db),
) -> DimensaoBaselineResponse:
    """Aplica alterações parciais em um baseline existente."""
    bl = indicadores_service.atualizar_baseline(db=db, rede_id=rede_id, baseline_id=baseline_id, dados=payload)
    return DimensaoBaselineResponse.model_validate(bl)


@router.delete("/{rede_id}/baselines/{baseline_id}", summary="Exclui baseline")
def deletar_baseline(
    rede_id: str,
    baseline_id: str,
    user: dict = Depends(obter_usuario_logado),
    db: Session = Depends(get_db),
):
    """Exclui um registro de baseline."""
    indicadores_service.deletar_baseline(db=db, rede_id=rede_id, baseline_id=baseline_id)
    return {"ok": True, "mensagem": f"Baseline '{baseline_id}' excluído com sucesso."}
