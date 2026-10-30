# -*- coding: utf-8 -*-
"""
planejamento.py — Router para Temas Estratégicos, Planos de Ação e PEI institucional.
"""

from typing import Optional, List
from uuid import UUID
from fastapi import APIRouter, Depends, Query, status
from sqlalchemy.orm import Session

from automacao.core.database import get_db
from automacao.core.security import obter_usuario_logado
from automacao.schemas.planejamento import (
    TemaCreate,
    TemaUpdate,
    TemaResponse,
    TemaComPlanosResponse,
    PlanoAcaoCreate,
    PlanoAcaoUpdate,
    PlanoAcaoResponse,
    PlanoAcaoPeiCreate,
    PlanoAcaoPeiResponse,
)
from automacao.services import planejamento_service

router = APIRouter(prefix="/api/planejamento", tags=["Planejamento Estratégico"])


# ── 1. Endpoints de Temas Estratégicos ──────────────────────────────────────
@router.get("/{rede_id}/temas", response_model=List[TemaResponse], summary="Lista temas estratégicos")
def listar_temas(
    rede_id: str,
    user: dict = Depends(obter_usuario_logado),
    db: Session = Depends(get_db),
) -> List[TemaResponse]:
    """Lista todos os temas estratégicos cadastrados na rede com métricas de progresso médio."""
    temas = planejamento_service.listar_temas(db=db, rede_id=rede_id)
    return [TemaResponse(**t) for t in temas]


@router.get("/{rede_id}/temas/{tema_nome}", response_model=TemaComPlanosResponse, summary="Obtém tema com ações")
def obter_tema(
    rede_id: str,
    tema_nome: str,
    user: dict = Depends(obter_usuario_logado),
    db: Session = Depends(get_db),
) -> TemaComPlanosResponse:
    """Recupera um tema estratégico acompanhado de toda a lista hierárquica de planos de ação."""
    dados = planejamento_service.obter_tema(db=db, rede_id=rede_id, tema_nome=tema_nome)
    return TemaComPlanosResponse(**dados)


@router.post(
    "/{rede_id}/temas",
    response_model=TemaResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Cadastra novo tema estratégico",
)
def criar_tema(
    rede_id: str,
    payload: TemaCreate,
    user: dict = Depends(obter_usuario_logado),
    db: Session = Depends(get_db),
) -> TemaResponse:
    """Cria um tema estratégico na rede garantindo a unicidade de seu nome."""
    novo_tema = planejamento_service.criar_tema(db=db, rede_id=rede_id, dados=payload)
    return TemaResponse(**novo_tema)


@router.put("/{rede_id}/temas/{tema_nome}", response_model=TemaResponse, summary="Atualiza tema estratégico")
def atualizar_tema(
    rede_id: str,
    tema_nome: str,
    payload: TemaUpdate,
    user: dict = Depends(obter_usuario_logado),
    db: Session = Depends(get_db),
) -> TemaResponse:
    """Atualiza as diretrizes, justificativa e ODS de um tema existente."""
    tema = planejamento_service.atualizar_tema(
        db=db,
        rede_id=rede_id,
        tema_nome=tema_nome,
        dados=payload,
    )
    return TemaResponse(**tema)


@router.delete("/{rede_id}/temas/{tema_nome}", summary="Exclui tema e ações vinculadas")
def deletar_tema(
    rede_id: str,
    tema_nome: str,
    user: dict = Depends(obter_usuario_logado),
    db: Session = Depends(get_db),
):
    """Exclui o tema e todos os planos de ação associados."""
    planejamento_service.deletar_tema(db=db, rede_id=rede_id, tema_nome=tema_nome)
    return {"ok": True, "mensagem": f"Tema '{tema_nome}' e suas ações foram excluídos com sucesso."}


# ── 2. Endpoints de Planos de Ação ──────────────────────────────────────────
@router.get("/{rede_id}/planos", response_model=List[PlanoAcaoResponse], summary="Lista planos de ação")
def listar_planos(
    rede_id: str,
    tema_nome: Optional[str] = Query(None, description="Filtrar por nome do tema"),
    ies: Optional[str] = Query(None, description="Filtrar por sigla da IES executora"),
    status_filtro: Optional[str] = Query(None, alias="status", description="Filtrar por status"),
    user: dict = Depends(obter_usuario_logado),
    db: Session = Depends(get_db),
) -> List[PlanoAcaoResponse]:
    """Lista as ações planejadas e em execução da rede."""
    planos = planejamento_service.listar_planos_acao(
        db=db,
        rede_id=rede_id,
        tema_nome=tema_nome,
        ies=ies,
        status=status_filtro,
    )
    return [PlanoAcaoResponse(**p) for p in planos]


@router.get("/{rede_id}/planos/{plano_id}", response_model=PlanoAcaoResponse, summary="Obtém ação específica")
def obter_plano(
    rede_id: str,
    plano_id: UUID,
    user: dict = Depends(obter_usuario_logado),
    db: Session = Depends(get_db),
) -> PlanoAcaoResponse:
    """Recupera detalhes de uma ação pelo seu UUID."""
    plano = planejamento_service.obter_plano_acao(db=db, rede_id=rede_id, plano_id=plano_id)
    return PlanoAcaoResponse(**plano)


@router.post(
    "/{rede_id}/planos",
    response_model=PlanoAcaoResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Cria nova ação de plano",
)
def criar_plano(
    rede_id: str,
    payload: PlanoAcaoCreate,
    user: dict = Depends(obter_usuario_logado),
    db: Session = Depends(get_db),
) -> PlanoAcaoResponse:
    """Adiciona uma ação vinculada a um tema estratégico."""
    novo_plano = planejamento_service.criar_plano_acao(db=db, rede_id=rede_id, dados=payload)
    return PlanoAcaoResponse(**novo_plano)


@router.put("/{rede_id}/planos/{plano_id}", response_model=PlanoAcaoResponse, summary="Atualiza ação do plano")
def atualizar_plano(
    rede_id: str,
    plano_id: UUID,
    payload: PlanoAcaoUpdate,
    user: dict = Depends(obter_usuario_logado),
    db: Session = Depends(get_db),
) -> PlanoAcaoResponse:
    """Atualiza progresso, prazos ou indicadores da ação."""
    plano = planejamento_service.atualizar_plano_acao(
        db=db,
        rede_id=rede_id,
        plano_id=plano_id,
        dados=payload,
    )
    return PlanoAcaoResponse(**plano)


@router.delete("/{rede_id}/planos/{plano_id}", summary="Exclui ação do plano")
def deletar_plano(
    rede_id: str,
    plano_id: UUID,
    user: dict = Depends(obter_usuario_logado),
    db: Session = Depends(get_db),
):
    """Exclui uma ação específica."""
    planejamento_service.deletar_plano_acao(db=db, rede_id=rede_id, plano_id=plano_id)
    return {"ok": True, "mensagem": f"Ação '{plano_id}' excluída com sucesso."}


# ── 3. Endpoints de Plano Estratégico de Internacionalização (PEI) ─────────
@router.get("/{rede_id}/pei", response_model=List[PlanoAcaoPeiResponse], summary="Lista PEIs das IES")
def listar_peis(
    rede_id: str,
    user: dict = Depends(obter_usuario_logado),
    db: Session = Depends(get_db),
) -> List[PlanoAcaoPeiResponse]:
    """Lista a situação de entrega do PEI de cada instituição associada e coordenadora."""
    peis = planejamento_service.listar_peis(db=db, rede_id=rede_id)
    return [PlanoAcaoPeiResponse(**p) for p in peis]


@router.get("/{rede_id}/pei/{ies}", response_model=PlanoAcaoPeiResponse, summary="Obtém PEI por IES")
def obter_pei(
    rede_id: str,
    ies: str,
    user: dict = Depends(obter_usuario_logado),
    db: Session = Depends(get_db),
) -> PlanoAcaoPeiResponse:
    """Recupera o PEI da IES solicitada."""
    pei = planejamento_service.obter_pei(db=db, rede_id=rede_id, ies=ies)
    return PlanoAcaoPeiResponse(**pei)


@router.post("/{rede_id}/pei", response_model=PlanoAcaoPeiResponse, summary="Salva comprovação do PEI")
def salvar_pei(
    rede_id: str,
    payload: PlanoAcaoPeiCreate,
    user: dict = Depends(obter_usuario_logado),
    db: Session = Depends(get_db),
) -> PlanoAcaoPeiResponse:
    """Registra ou atualiza o status de homologação do PEI da IES."""
    pei = planejamento_service.salvar_pei(db=db, rede_id=rede_id, dados=payload)
    return PlanoAcaoPeiResponse(**pei)
