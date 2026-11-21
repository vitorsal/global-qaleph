# -*- coding: utf-8 -*-
"""
curriculo.py — Router FastAPI para a Dimensão 3: Currículo Internacional (IoC).
Endpoints de Disciplinas em Língua Estrangeira, Iniciativas de Multilinguismo/Capacitação
e cálculo da média de matriculados nos últimos 4 períodos letivos (CAPES FAQ Q26).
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
from app.schemas.curriculo import (
    DisciplinaIocCreate,
    DisciplinaIocResponse,
    DisciplinaIocUpdate,
    EstatisticasIniciativasResponse,
    IniciativaIocCreate,
    IniciativaIocResponse,
    IniciativaIocUpdate,
    MediaMatriculadosResponse,
)
from app.services import curriculo_service


router = APIRouter(prefix="/api/curriculo", tags=["Currículo Internacional (IoC)"])

PAPEIS_ESCRITA_CURRICULO = (
    "comite_administrativo",
    "comite_gestor",
    "coord_tema",
    "representante_programa",
)


# ── 1. Disciplinas em Língua Estrangeira ───────────────────────────────────────


@router.get(
    "/{rede_id}/disciplinas/media-matriculados",
    response_model=MediaMatriculadosResponse,
    summary="Média de discentes matriculados nos últimos 4 períodos/anos letivos",
)
def obter_media_matriculados(
    rede_id: str,
    agrupar_por: str = Query(
        "periodo_letivo",
        description="Critério de apuração: 'periodo_letivo' (semestral, FAQ Q26) ou 'ano_letivo' (anual)",
    ),
    ies: str | None = Query(None, description="Filtrar por IES"),
    tema_id: str | None = Query(None, description="Filtrar por Tema Estratégico"),
    ano: int | None = Query(None, description="Filtrar por ano letivo"),
    user: dict = Depends(exigir_membro_da_rede),
    db: Session = Depends(get_db),
) -> MediaMatriculadosResponse:
    """
    Retorna a média oficial de matriculados nos 4 períodos letivos mais recentes
    conforme as regras da CAPES (FAQ Q26), com detalhamento período a período e divisor fixo 4.0.
    """
    return curriculo_service.calcular_media_matriculados(
        db=db,
        rede_id=rede_id,
        agrupar_por=agrupar_por,
        ies=ies,
        tema_id=tema_id,
        ano=ano,
    )


@router.get(
    "/{rede_id}/disciplinas",
    response_model=list[DisciplinaIocResponse],
    summary="Lista disciplinas em língua estrangeira da rede",
)
def listar_disciplinas(
    rede_id: str,
    ppg_id: str | None = Query(None, description="Filtrar por ID do PPG"),
    ano_letivo: int | None = Query(None, description="Filtrar por ano letivo"),
    ies: str | None = Query(None, description="Filtrar por IES"),
    tema_id: str | None = Query(None, description="Filtrar por Tema Estratégico"),
    ano: int | None = Query(None, description="Filtrar por ano letivo (alias)"),
    user: dict = Depends(exigir_membro_da_rede),
    db: Session = Depends(get_db),
) -> list[DisciplinaIocResponse]:
    """Lista todas as disciplinas ministradas em língua estrangeira da rede."""
    disciplinas = curriculo_service.listar_disciplinas(
        db=db,
        rede_id=rede_id,
        ppg_id=ppg_id,
        ano_letivo=ano_letivo,
        ies=ies,
        tema_id=tema_id,
        ano=ano,
    )
    return [DisciplinaIocResponse.model_validate(d) for d in disciplinas]


@router.post(
    "/{rede_id}/disciplinas",
    response_model=DisciplinaIocResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Cadastra nova disciplina em língua estrangeira",
)
def criar_disciplina(
    rede_id: str,
    dados: DisciplinaIocCreate,
    user: dict = Depends(exigir_papeis(*PAPEIS_ESCRITA_CURRICULO)),
    db: Session = Depends(get_db),
) -> DisciplinaIocResponse:
    """Cadastra nova disciplina ministrada em língua estrangeira no âmbito do PPG."""
    ctx = resolver_contexto_acesso(db, user, rede_id)
    exigir_escopo_ies(ctx, getattr(dados, "instituicao_id", None) or getattr(dados, "ies", None))
    nova = curriculo_service.criar_disciplina(db=db, rede_id=rede_id, dados=dados)
    return DisciplinaIocResponse.model_validate(nova)


@router.get(
    "/{rede_id}/disciplinas/{disciplina_id}",
    response_model=DisciplinaIocResponse,
    summary="Obtém detalhes de uma disciplina",
)
def obter_disciplina(
    rede_id: str,
    disciplina_id: UUID,
    user: dict = Depends(exigir_membro_da_rede),
    db: Session = Depends(get_db),
) -> DisciplinaIocResponse:
    """Retorna os dados cadastrais da disciplina informada."""
    disciplina = curriculo_service.obter_disciplina(
        db=db, rede_id=rede_id, disciplina_id=disciplina_id
    )
    return DisciplinaIocResponse.model_validate(disciplina)


@router.put(
    "/{rede_id}/disciplinas/{disciplina_id}",
    response_model=DisciplinaIocResponse,
    summary="Atualiza dados de uma disciplina",
)
def atualizar_disciplina(
    rede_id: str,
    disciplina_id: UUID,
    dados: DisciplinaIocUpdate,
    user: dict = Depends(exigir_papeis(*PAPEIS_ESCRITA_CURRICULO)),
    db: Session = Depends(get_db),
) -> DisciplinaIocResponse:
    """Atualização parcial de campos essenciais da disciplina."""
    ctx = resolver_contexto_acesso(db, user, rede_id)
    atual = curriculo_service.obter_disciplina(db=db, rede_id=rede_id, disciplina_id=disciplina_id)
    exigir_escopo_ies(ctx, getattr(atual, "instituicao_id", None) or getattr(atual, "ies", None))
    exigir_escopo_ies(ctx, getattr(dados, "instituicao_id", None) or getattr(dados, "ies", None))
    disciplina = curriculo_service.atualizar_disciplina(
        db=db,
        rede_id=rede_id,
        disciplina_id=disciplina_id,
        dados=dados,
    )
    return DisciplinaIocResponse.model_validate(disciplina)


@router.delete(
    "/{rede_id}/disciplinas/{disciplina_id}",
    summary="Exclui uma disciplina cadastrada",
)
def remover_disciplina(
    rede_id: str,
    disciplina_id: UUID,
    user: dict = Depends(exigir_papeis(*PAPEIS_ESCRITA_CURRICULO)),
    db: Session = Depends(get_db),
):
    """Remove a disciplina informada."""
    ctx = resolver_contexto_acesso(db, user, rede_id)
    atual = curriculo_service.obter_disciplina(db=db, rede_id=rede_id, disciplina_id=disciplina_id)
    exigir_escopo_ies(ctx, getattr(atual, "instituicao_id", None) or getattr(atual, "ies", None))
    curriculo_service.remover_disciplina(db=db, rede_id=rede_id, disciplina_id=disciplina_id)
    return {"sucesso": True, "mensagem": "Disciplina removida com sucesso."}


# ── 2. Iniciativas de Multilinguismo e Capacitação ────────────────────────────


@router.get(
    "/{rede_id}/iniciativas/estatisticas",
    response_model=EstatisticasIniciativasResponse,
    summary="Estatísticas consolidadas de iniciativas e público alcançado",
)
def obter_estatisticas_iniciativas(
    rede_id: str,
    ies: str | None = Query(None, description="Filtrar por IES"),
    tema_id: str | None = Query(None, description="Filtrar por Tema Estratégico"),
    ano: int | None = Query(None, description="Filtrar por ano"),
    user: dict = Depends(exigir_membro_da_rede),
    db: Session = Depends(get_db),
) -> EstatisticasIniciativasResponse:
    """
    Retorna estatísticas agrupadas por tipo, contagem exata de participantes
    (docentes, discentes, técnicos) e corte temporal histórico (2017-2024 vs >=2026).
    """
    return curriculo_service.obter_estatisticas_iniciativas(
        db=db, rede_id=rede_id, ies=ies, tema_id=tema_id, ano=ano
    )


@router.get(
    "/{rede_id}/iniciativas",
    response_model=list[IniciativaIocResponse],
    summary="Lista iniciativas de multilinguismo e capacitação da rede",
)
def listar_iniciativas(
    rede_id: str,
    instituicao_id: str | None = Query(None, description="Filtrar por sigla/ID da instituição"),
    tipo: str | None = Query(
        None,
        description="Filtrar por tipo ('diversificacao_curricular' ou 'capacitacao_linguistica')",
    ),
    ies: str | None = Query(None, description="Filtrar por IES (alias)"),
    tema_id: str | None = Query(None, description="Filtrar por Tema Estratégico"),
    ano: int | None = Query(None, description="Filtrar por ano"),
    user: dict = Depends(exigir_membro_da_rede),
    db: Session = Depends(get_db),
) -> list[IniciativaIocResponse]:
    """Lista as iniciativas cadastradas com total de participantes e verificação temporal."""
    return curriculo_service.listar_iniciativas(
        db=db,
        rede_id=rede_id,
        instituicao_id=instituicao_id,
        tipo=tipo,
        ies=ies,
        tema_id=tema_id,
        ano=ano,
    )


@router.post(
    "/{rede_id}/iniciativas",
    response_model=IniciativaIocResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Cadastra nova iniciativa de multilinguismo/capacitação",
)
def criar_iniciativa(
    rede_id: str,
    dados: IniciativaIocCreate,
    user: dict = Depends(exigir_papeis(*PAPEIS_ESCRITA_CURRICULO)),
    db: Session = Depends(get_db),
) -> IniciativaIocResponse:
    """Cadastra nova iniciativa com contagem precisa de docentes, discentes e técnicos."""
    ctx = resolver_contexto_acesso(db, user, rede_id)
    exigir_escopo_ies(ctx, getattr(dados, "instituicao_id", None) or getattr(dados, "ies", None))
    return curriculo_service.criar_iniciativa(db=db, rede_id=rede_id, dados=dados)


@router.get(
    "/{rede_id}/iniciativas/{iniciativa_id}",
    response_model=IniciativaIocResponse,
    summary="Obtém detalhes de uma iniciativa",
)
def obter_iniciativa(
    rede_id: str,
    iniciativa_id: UUID,
    user: dict = Depends(exigir_membro_da_rede),
    db: Session = Depends(get_db),
) -> IniciativaIocResponse:
    """Retorna os dados cadastrais da iniciativa informada."""
    iniciativa = curriculo_service.obter_iniciativa(
        db=db, rede_id=rede_id, iniciativa_id=iniciativa_id
    )
    return curriculo_service.formatar_iniciativa_response(iniciativa)


@router.put(
    "/{rede_id}/iniciativas/{iniciativa_id}",
    response_model=IniciativaIocResponse,
    summary="Atualiza iniciativa existente",
)
def atualizar_iniciativa(
    rede_id: str,
    iniciativa_id: UUID,
    dados: IniciativaIocUpdate,
    user: dict = Depends(exigir_papeis(*PAPEIS_ESCRITA_CURRICULO)),
    db: Session = Depends(get_db),
) -> IniciativaIocResponse:
    """Atualização parcial de dados da iniciativa."""
    ctx = resolver_contexto_acesso(db, user, rede_id)
    atual = curriculo_service.obter_iniciativa(db=db, rede_id=rede_id, iniciativa_id=iniciativa_id)
    exigir_escopo_ies(ctx, getattr(atual, "instituicao_id", None) or getattr(atual, "ies", None))
    exigir_escopo_ies(ctx, getattr(dados, "instituicao_id", None) or getattr(dados, "ies", None))
    return curriculo_service.atualizar_iniciativa(
        db=db,
        rede_id=rede_id,
        iniciativa_id=iniciativa_id,
        dados=dados,
    )


@router.delete(
    "/{rede_id}/iniciativas/{iniciativa_id}",
    summary="Exclui iniciativa cadastrada",
)
def remover_iniciativa(
    rede_id: str,
    iniciativa_id: UUID,
    user: dict = Depends(exigir_papeis(*PAPEIS_ESCRITA_CURRICULO)),
    db: Session = Depends(get_db),
):
    """Remove a iniciativa informada."""
    ctx = resolver_contexto_acesso(db, user, rede_id)
    atual = curriculo_service.obter_iniciativa(db=db, rede_id=rede_id, iniciativa_id=iniciativa_id)
    exigir_escopo_ies(ctx, getattr(atual, "instituicao_id", None) or getattr(atual, "ies", None))
    curriculo_service.remover_iniciativa(db=db, rede_id=rede_id, iniciativa_id=iniciativa_id)
    return {"sucesso": True, "mensagem": "Iniciativa removida com sucesso."}
