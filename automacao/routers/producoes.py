# -*- coding: utf-8 -*-
"""
producoes.py — Router FastAPI para a dimensão: Produção Intelectual e Tecnológica.
Endpoints em modo de Gestão e Acompanhamento da Execução (registros ilimitados).
"""

from typing import Optional, List
from uuid import UUID
from fastapi import APIRouter, Depends, Query, status
from sqlalchemy.orm import Session

from automacao.core.database import get_db
from automacao.core.security import obter_usuario_logado
from automacao.schemas.producoes import (
    ProducaoIntelectualCreate,
    ProducaoIntelectualUpdate,
    ProducaoIntelectualResponse,
    EstatisticasProducoesResponse,
)
from automacao.services import producoes_service

router = APIRouter(prefix="/api/producoes", tags=["Produção Intelectual e Tecnológica"])


# ── 1. Estatísticas e Auditoria de Conformidade ──────────────────────────────

@router.get(
    "/{rede_id}/estatisticas",
    response_model=EstatisticasProducoesResponse,
    summary="Métricas consolidadas de produção e conformidade CAPES",
)
def obter_estatisticas(
    rede_id: str,
    user: dict = Depends(obter_usuario_logado),
    db: Session = Depends(get_db),
) -> EstatisticasProducoesResponse:
    """
    Retorna métricas agrupadas por fase do projeto, categoria, produções de destaque
    e percentual de cumprimento da menção obrigatória de crédito da CAPES na fase de execução.
    """
    return producoes_service.obter_estatisticas_producoes(db=db, rede_id=rede_id)


# ── 2. Gestão de Produções Intelectuais ──────────────────────────────────────

@router.get(
    "/{rede_id}",
    response_model=List[ProducaoIntelectualResponse],
    summary="Lista produções intelectuais e tecnológicas",
)
def listar_producoes(
    rede_id: str,
    fase_projeto: Optional[str] = Query(None, description="Filtrar por fase: 'DIAGNOSTICO_2017_2024' ou 'EXECUCAO_VIGENCIA'"),
    categoria: Optional[str] = Query(None, description="Filtrar por categoria: 'CIENTIFICA', 'TECNOLOGICA', 'IMPACTO_SOCIEDADE', 'DIVULGACAO'"),
    instituicao_id: Optional[str] = Query(None, description="Filtrar por IES de origem"),
    tema_id: Optional[str] = Query(None, description="Filtrar por Tema Estratégico"),
    is_destaque_impacto: Optional[bool] = Query(None, description="Filtrar por destaque de impacto na sociedade"),
    possui_credito_capes: Optional[bool] = Query(None, description="Filtrar por menção de agradecimento à CAPES"),
    user: dict = Depends(obter_usuario_logado),
    db: Session = Depends(get_db),
) -> List[ProducaoIntelectualResponse]:
    """Lista produções intelectuais da rede com filtros opcionais."""
    return producoes_service.listar_producoes(
        db=db,
        rede_id=rede_id,
        fase_projeto=fase_projeto,
        categoria=categoria,
        instituicao_id=instituicao_id,
        tema_id=tema_id,
        is_destaque_impacto=is_destaque_impacto,
        possui_credito_capes=possui_credito_capes,
    )


@router.get(
    "/{rede_id}/{producao_id}",
    response_model=ProducaoIntelectualResponse,
    summary="Obtém detalhes de uma produção intelectual específica",
)
def obter_producao(
    rede_id: str,
    producao_id: UUID,
    user: dict = Depends(obter_usuario_logado),
    db: Session = Depends(get_db),
) -> ProducaoIntelectualResponse:
    return producoes_service.obter_producao(db=db, rede_id=rede_id, producao_id=producao_id)


@router.post(
    "/{rede_id}",
    response_model=ProducaoIntelectualResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Cadastra nova produção intelectual ou tecnológica (sem travas de teto)",
)
def criar_producao(
    rede_id: str,
    dados: ProducaoIntelectualCreate,
    user: dict = Depends(obter_usuario_logado),
    db: Session = Depends(get_db),
) -> ProducaoIntelectualResponse:
    """
    Cadastra produção intelectual/tecnológica exigindo dados mínimos obrigatórios,
    sem qualquer trava ou limite de quantidade para acompanhamento contínuo da execução.
    """
    return producoes_service.criar_producao(db=db, rede_id=rede_id, dados=dados)


@router.put(
    "/{rede_id}/{producao_id}",
    response_model=ProducaoIntelectualResponse,
    summary="Atualiza dados de uma produção intelectual",
)
def atualizar_producao(
    rede_id: str,
    producao_id: UUID,
    dados: ProducaoIntelectualUpdate,
    user: dict = Depends(obter_usuario_logado),
    db: Session = Depends(get_db),
) -> ProducaoIntelectualResponse:
    return producoes_service.atualizar_producao(db=db, rede_id=rede_id, producao_id=producao_id, dados=dados)


@router.delete(
    "/{rede_id}/{producao_id}",
    status_code=status.HTTP_204_NO_CONTENT,
    summary="Remove uma produção intelectual",
)
def deletar_producao(
    rede_id: str,
    producao_id: UUID,
    user: dict = Depends(obter_usuario_logado),
    db: Session = Depends(get_db),
) -> None:
    producoes_service.deletar_producao(db=db, rede_id=rede_id, producao_id=producao_id)

