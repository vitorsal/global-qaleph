# -*- coding: utf-8 -*-
"""
impacto.py — Router FastAPI para a Dimensão: Setor Não Acadêmico e Impacto Social/Tecnológico.
Endpoints para:
1. Parcerias Estratégicas Não Acadêmicas (empresas, governo, sociedade civil, polos de inovação).
2. Produção Intelectual de Impacto na Sociedade (com trava de no máximo 3 por IES).
3. Consulta Consolidada da Rede (teto global = total de IES ativas * 3).
"""

from typing import Optional, List
from uuid import UUID
from fastapi import APIRouter, Depends, Query, status
from sqlalchemy.orm import Session

from automacao.core.database import get_db
from automacao.core.security import obter_usuario_logado
from automacao.schemas.impacto import (
    ParceiroNaoAcademicoCreate,
    ParceiroNaoAcademicoUpdate,
    ParceiroNaoAcademicoResponse,
    ProducaoImpactoSociedadeCreate,
    ProducaoImpactoSociedadeUpdate,
    ProducaoImpactoSociedadeResponse,
    ConsolidadoImpactoResponse,
)
from automacao.services import impacto_service

router = APIRouter(prefix="/api/impacto", tags=["Setor Não Acadêmico e Impacto Social/Tecnológico"])


# ── 1. Visão Consolidada da Rede ─────────────────────────────────────────────

@router.get(
    "/{rede_id}/consolidado",
    response_model=ConsolidadoImpactoResponse,
    summary="Visão consolidada de impacto socioeconômico e teto global da rede",
)
def obter_consolidado_impacto(
    rede_id: str,
    user: dict = Depends(obter_usuario_logado),
    db: Session = Depends(get_db),
) -> ConsolidadoImpactoResponse:
    """Retorna o teto global da rede (total de IES ativas * 3), status de preenchimento por IES e parceiros."""
    return impacto_service.obter_consolidado_impacto(db=db, rede_id=rede_id)


# ── 2. Parcerias Estratégicas Não Acadêmicas ────────────────────────────────

@router.get(
    "/{rede_id}/parceiros",
    response_model=List[ParceiroNaoAcademicoResponse],
    summary="Lista parceiros não acadêmicos",
)
def listar_parceiros(
    rede_id: str,
    instituicao_id: Optional[str] = Query(None, description="Filtrar por IES"),
    tema_id: Optional[str] = Query(None, description="Filtrar por Tema Estratégico"),
    tipo_entidade: Optional[str] = Query(None, description="Filtrar por classificação: EMPRESA, GOVERNO, TERCEIRO_SETOR, SOCIEDADE_CIVIL, POLO_INOVACAO"),
    user: dict = Depends(obter_usuario_logado),
    db: Session = Depends(get_db),
) -> List[ParceiroNaoAcademicoResponse]:
    """Lista parcerias com o setor produtivo, governamental e sociedade civil."""
    return impacto_service.listar_parceiros(
        db=db,
        rede_id=rede_id,
        instituicao_id=instituicao_id,
        tema_id=tema_id,
        tipo_entidade=tipo_entidade,
    )


@router.get(
    "/{rede_id}/parceiros/{parceiro_id}",
    response_model=ParceiroNaoAcademicoResponse,
    summary="Obtém detalhes de um parceiro não acadêmico",
)
def obter_parceiro(
    rede_id: str,
    parceiro_id: UUID,
    user: dict = Depends(obter_usuario_logado),
    db: Session = Depends(get_db),
) -> ParceiroNaoAcademicoResponse:
    return impacto_service.obter_parceiro(db=db, rede_id=rede_id, parceiro_id=parceiro_id)


@router.post(
    "/{rede_id}/parceiros",
    response_model=ParceiroNaoAcademicoResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Cadastra parceiro não acadêmico",
)
def criar_parceiro(
    rede_id: str,
    dados: ParceiroNaoAcademicoCreate,
    user: dict = Depends(obter_usuario_logado),
    db: Session = Depends(get_db),
) -> ParceiroNaoAcademicoResponse:
    """Cadastro institucional de parceria não acadêmica (sem anexos ou contratos obrigatórios no cadastro inicial)."""
    return impacto_service.criar_parceiro(db=db, rede_id=rede_id, dados=dados)


@router.put(
    "/{rede_id}/parceiros/{parceiro_id}",
    response_model=ParceiroNaoAcademicoResponse,
    summary="Atualiza dados de um parceiro não acadêmico",
)
def atualizar_parceiro(
    rede_id: str,
    parceiro_id: UUID,
    dados: ParceiroNaoAcademicoUpdate,
    user: dict = Depends(obter_usuario_logado),
    db: Session = Depends(get_db),
) -> ParceiroNaoAcademicoResponse:
    return impacto_service.atualizar_parceiro(db=db, rede_id=rede_id, parceiro_id=parceiro_id, dados=dados)


@router.delete(
    "/{rede_id}/parceiros/{parceiro_id}",
    status_code=status.HTTP_204_NO_CONTENT,
    summary="Remove parceiro não acadêmico",
)
def deletar_parceiro(
    rede_id: str,
    parceiro_id: UUID,
    user: dict = Depends(obter_usuario_logado),
    db: Session = Depends(get_db),
) -> None:
    impacto_service.deletar_parceiro(db=db, rede_id=rede_id, parceiro_id=parceiro_id)


# Alias para retrocompatibilidade com UI legada (/setor-nao-academico)
@router.get("/{rede_id}/setor-nao-academico", response_model=List[ParceiroNaoAcademicoResponse], include_in_schema=False)
def listar_setor_nao_academico_alias(
    rede_id: str,
    instituicao_id: Optional[str] = Query(None),
    tema_id: Optional[str] = Query(None),
    tipo_entidade: Optional[str] = Query(None),
    user: dict = Depends(obter_usuario_logado),
    db: Session = Depends(get_db),
):
    return listar_parceiros(rede_id, instituicao_id, tema_id, tipo_entidade, user, db)


# ── 3. Produção Intelectual e Tecnológica de Impacto (Registros Ilimitados) ──

@router.get(
    "/{rede_id}/producoes",
    response_model=List[ProducaoImpactoSociedadeResponse],
    summary="Lista produções de impacto na sociedade",
)
def listar_producoes_impacto(
    rede_id: str,
    instituicao_id: Optional[str] = Query(None, description="Filtrar por IES participante"),
    tema_id: Optional[str] = Query(None, description="Filtrar por Tema Estratégico"),
    user: dict = Depends(obter_usuario_logado),
    db: Session = Depends(get_db),
) -> List[ProducaoImpactoSociedadeResponse]:
    return impacto_service.listar_producoes_impacto(
        db=db,
        rede_id=rede_id,
        instituicao_id=instituicao_id,
        tema_id=tema_id,
    )


@router.get(
    "/{rede_id}/producoes/{producao_id}",
    response_model=ProducaoImpactoSociedadeResponse,
    summary="Obtém detalhes de uma produção de impacto",
)
def obter_producao_impacto(
    rede_id: str,
    producao_id: UUID,
    user: dict = Depends(obter_usuario_logado),
    db: Session = Depends(get_db),
) -> ProducaoImpactoSociedadeResponse:
    return impacto_service.obter_producao_impacto(db=db, rede_id=rede_id, producao_id=producao_id)


@router.post(
    "/{rede_id}/producoes",
    response_model=ProducaoImpactoSociedadeResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Cadastra produção de impacto na sociedade (registros ilimitados por IES/Tema)",
)
def criar_producao_impacto(
    rede_id: str,
    dados: ProducaoImpactoSociedadeCreate,
    user: dict = Depends(obter_usuario_logado),
    db: Session = Depends(get_db),
) -> ProducaoImpactoSociedadeResponse:
    """
    Cadastra produção intelectual/tecnológica de impacto na sociedade em modo de Acompanhamento e Gestão.
    Permite o registro livre e ilimitado de todas as produções da rede, sem travas numéricas.
    """
    return impacto_service.criar_producao_impacto(db=db, rede_id=rede_id, dados=dados)


@router.put(
    "/{rede_id}/producoes/{producao_id}",
    response_model=ProducaoImpactoSociedadeResponse,
    summary="Atualiza uma produção de impacto na sociedade",
)
def atualizar_producao_impacto(
    rede_id: str,
    producao_id: UUID,
    dados: ProducaoImpactoSociedadeUpdate,
    user: dict = Depends(obter_usuario_logado),
    db: Session = Depends(get_db),
) -> ProducaoImpactoSociedadeResponse:
    return impacto_service.atualizar_producao_impacto(db=db, rede_id=rede_id, producao_id=producao_id, dados=dados)


@router.delete(
    "/{rede_id}/producoes/{producao_id}",
    status_code=status.HTTP_204_NO_CONTENT,
    summary="Remove uma produção de impacto na sociedade",
)
def deletar_producao_impacto(
    rede_id: str,
    producao_id: UUID,
    user: dict = Depends(obter_usuario_logado),
    db: Session = Depends(get_db),
) -> None:
    impacto_service.deletar_producao_impacto(db=db, rede_id=rede_id, producao_id=producao_id)

