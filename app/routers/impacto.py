# -*- coding: utf-8 -*-
"""
impacto.py — Router FastAPI para a Dimensão: Setor Não Acadêmico e Impacto Social/Tecnológico.
Endpoints para:
1. Parcerias Estratégicas Não Acadêmicas (empresas, governo, sociedade civil, polos de inovação).
2. Produção Intelectual de Impacto na Sociedade (com trava de no máximo 3 por IES).
3. Consulta Consolidada da Rede (teto global = total de IES ativas * 3).
"""

from uuid import UUID

from fastapi import APIRouter, Depends, Query, status
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.security import (
    exigir_escopo_ies,
    exigir_membro_da_rede,
    exigir_papeis,
    resolver_contexto_acesso,
)
from app.schemas.impacto import (
    ConsolidadoImpactoResponse,
    ParceiroNaoAcademicoCreate,
    ParceiroNaoAcademicoResponse,
    ParceiroNaoAcademicoUpdate,
    ProducaoImpactoSociedadeCreate,
    ProducaoImpactoSociedadeResponse,
    ProducaoImpactoSociedadeUpdate,
)
from app.services import impacto_service


router = APIRouter(prefix="/api/impacto", tags=["Setor Não Acadêmico e Impacto Social/Tecnológico"])

PAPEIS_ESCRITA_IMPACTO = (
    "comite_administrativo",
    "comite_gestor",
    "coord_tema",
    "representante_programa",
)


# ── 1. Visão Consolidada da Rede ─────────────────────────────────────────────


@router.get(
    "/{rede_id}/consolidado",
    response_model=ConsolidadoImpactoResponse,
    summary="Visão consolidada de impacto socioeconômico e teto global da rede",
)
def obter_consolidado_impacto(
    rede_id: str,
    ies: str | None = Query(None, description="Filtrar por IES"),
    tema_id: str | None = Query(None, description="Filtrar por Tema Estratégico"),
    ano: int | None = Query(None, description="Filtrar por ano"),
    user: dict = Depends(exigir_membro_da_rede),
    db: Session = Depends(get_db),
) -> ConsolidadoImpactoResponse:
    """Retorna o teto global da rede (total de IES ativas * 3), status de preenchimento por IES e parceiros."""
    return impacto_service.obter_consolidado_impacto(
        db=db, rede_id=rede_id, ies=ies, tema_id=tema_id, ano=ano
    )


# ── 2. Parcerias Estratégicas Não Acadêmicas ────────────────────────────────


@router.get(
    "/{rede_id}/parceiros",
    response_model=list[ParceiroNaoAcademicoResponse],
    summary="Lista parceiros não acadêmicos",
)
def listar_parceiros(
    rede_id: str,
    instituicao_id: str | None = Query(None, description="Filtrar por IES"),
    tema_id: str | None = Query(None, description="Filtrar por Tema Estratégico"),
    tipo_entidade: str | None = Query(
        None,
        description="Filtrar por classificação: EMPRESA, GOVERNO, TERCEIRO_SETOR, SOCIEDADE_CIVIL, POLO_INOVACAO",
    ),
    ies: str | None = Query(None, description="Filtrar por IES (alias)"),
    ano: int | None = Query(None, description="Filtrar por ano"),
    user: dict = Depends(exigir_membro_da_rede),
    db: Session = Depends(get_db),
) -> list[ParceiroNaoAcademicoResponse]:
    """Lista parcerias com o setor produtivo, governamental e sociedade civil."""
    return impacto_service.listar_parceiros(
        db=db,
        rede_id=rede_id,
        instituicao_id=instituicao_id,
        tema_id=tema_id,
        tipo_entidade=tipo_entidade,
        ies=ies,
        ano=ano,
    )


@router.get(
    "/{rede_id}/parceiros/{parceiro_id}",
    response_model=ParceiroNaoAcademicoResponse,
    summary="Obtém detalhes de um parceiro não acadêmico",
)
def obter_parceiro(
    rede_id: str,
    parceiro_id: UUID,
    user: dict = Depends(exigir_membro_da_rede),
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
    user: dict = Depends(exigir_papeis(*PAPEIS_ESCRITA_IMPACTO)),
    db: Session = Depends(get_db),
) -> ParceiroNaoAcademicoResponse:
    """Cadastro institucional de parceria não acadêmica (sem anexos ou contratos obrigatórios no cadastro inicial)."""
    ctx = resolver_contexto_acesso(db, user, rede_id)
    exigir_escopo_ies(ctx, getattr(dados, "instituicao_id", None) or getattr(dados, "ies", None))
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
    user: dict = Depends(exigir_papeis(*PAPEIS_ESCRITA_IMPACTO)),
    db: Session = Depends(get_db),
) -> ParceiroNaoAcademicoResponse:
    ctx = resolver_contexto_acesso(db, user, rede_id)
    atual = impacto_service.obter_parceiro(db=db, rede_id=rede_id, parceiro_id=parceiro_id)
    exigir_escopo_ies(ctx, getattr(atual, "instituicao_id", None) or getattr(atual, "ies", None))
    exigir_escopo_ies(ctx, getattr(dados, "instituicao_id", None) or getattr(dados, "ies", None))
    return impacto_service.atualizar_parceiro(
        db=db, rede_id=rede_id, parceiro_id=parceiro_id, dados=dados
    )


@router.delete(
    "/{rede_id}/parceiros/{parceiro_id}",
    status_code=status.HTTP_204_NO_CONTENT,
    summary="Remove parceiro não acadêmico",
)
def deletar_parceiro(
    rede_id: str,
    parceiro_id: UUID,
    user: dict = Depends(exigir_papeis(*PAPEIS_ESCRITA_IMPACTO)),
    db: Session = Depends(get_db),
) -> None:
    ctx = resolver_contexto_acesso(db, user, rede_id)
    atual = impacto_service.obter_parceiro(db=db, rede_id=rede_id, parceiro_id=parceiro_id)
    exigir_escopo_ies(ctx, getattr(atual, "instituicao_id", None) or getattr(atual, "ies", None))
    impacto_service.deletar_parceiro(db=db, rede_id=rede_id, parceiro_id=parceiro_id)


# Alias para retrocompatibilidade com UI legada (/setor-nao-academico)
@router.get(
    "/{rede_id}/setor-nao-academico",
    response_model=list[ParceiroNaoAcademicoResponse],
    include_in_schema=False,
)
def listar_setor_nao_academico_alias(
    rede_id: str,
    instituicao_id: str | None = Query(None),
    tema_id: str | None = Query(None),
    tipo_entidade: str | None = Query(None),
    ies: str | None = Query(None),
    ano: int | None = Query(None),
    user: dict = Depends(exigir_membro_da_rede),
    db: Session = Depends(get_db),
):
    return listar_parceiros(rede_id, instituicao_id, tema_id, tipo_entidade, ies, ano, user, db)


# ── 3. Produção Intelectual e Tecnológica de Impacto (Registros Ilimitados) ──


@router.get(
    "/{rede_id}/producoes",
    response_model=list[ProducaoImpactoSociedadeResponse],
    summary="Lista produções de impacto na sociedade",
)
def listar_producoes_impacto(
    rede_id: str,
    instituicao_id: str | None = Query(None, description="Filtrar por IES participante"),
    tema_id: str | None = Query(None, description="Filtrar por Tema Estratégico"),
    ies: str | None = Query(None, description="Filtrar por IES (alias)"),
    ano: int | None = Query(None, description="Filtrar por ano"),
    user: dict = Depends(exigir_membro_da_rede),
    db: Session = Depends(get_db),
) -> list[ProducaoImpactoSociedadeResponse]:
    return impacto_service.listar_producoes_impacto(
        db=db,
        rede_id=rede_id,
        instituicao_id=instituicao_id,
        tema_id=tema_id,
        ies=ies,
        ano=ano,
    )


@router.get(
    "/{rede_id}/producoes/{producao_id}",
    response_model=ProducaoImpactoSociedadeResponse,
    summary="Obtém detalhes de uma produção de impacto",
)
def obter_producao_impacto(
    rede_id: str,
    producao_id: UUID,
    user: dict = Depends(exigir_membro_da_rede),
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
    user: dict = Depends(exigir_papeis(*PAPEIS_ESCRITA_IMPACTO)),
    db: Session = Depends(get_db),
) -> ProducaoImpactoSociedadeResponse:
    """
    Cadastra produção intelectual/tecnológica de impacto na sociedade em modo de Acompanhamento e Gestão.
    Permite o registro livre e ilimitado de todas as produções da rede, sem travas numéricas.
    """
    ctx = resolver_contexto_acesso(db, user, rede_id)
    exigir_escopo_ies(ctx, getattr(dados, "instituicao_id", None) or getattr(dados, "ies", None))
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
    user: dict = Depends(exigir_papeis(*PAPEIS_ESCRITA_IMPACTO)),
    db: Session = Depends(get_db),
) -> ProducaoImpactoSociedadeResponse:
    ctx = resolver_contexto_acesso(db, user, rede_id)
    atual = impacto_service.obter_producao_impacto(db=db, rede_id=rede_id, producao_id=producao_id)
    exigir_escopo_ies(ctx, getattr(atual, "instituicao_id", None) or getattr(atual, "ies", None))
    exigir_escopo_ies(ctx, getattr(dados, "instituicao_id", None) or getattr(dados, "ies", None))
    return impacto_service.atualizar_producao_impacto(
        db=db, rede_id=rede_id, producao_id=producao_id, dados=dados
    )


@router.delete(
    "/{rede_id}/producoes/{producao_id}",
    status_code=status.HTTP_204_NO_CONTENT,
    summary="Remove uma produção de impacto na sociedade",
)
def deletar_producao_impacto(
    rede_id: str,
    producao_id: UUID,
    user: dict = Depends(exigir_papeis(*PAPEIS_ESCRITA_IMPACTO)),
    db: Session = Depends(get_db),
) -> None:
    ctx = resolver_contexto_acesso(db, user, rede_id)
    atual = impacto_service.obter_producao_impacto(db=db, rede_id=rede_id, producao_id=producao_id)
    exigir_escopo_ies(ctx, getattr(atual, "instituicao_id", None) or getattr(atual, "ies", None))
    impacto_service.deletar_producao_impacto(db=db, rede_id=rede_id, producao_id=producao_id)
