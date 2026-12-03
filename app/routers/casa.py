# -*- coding: utf-8 -*-
"""
casa.py — Router FastAPI para a Dimensão 4: Internacionalização em Casa (IaH).
Endpoints para Eventos Internacionais no Campus, Presença de Estrangeiros (Não-Mobilidade)
e Acolhimento Institucional em Casa.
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
from app.schemas.casa import (
    AcolhimentoIahCreate,
    AcolhimentoIahResponse,
    AcolhimentoIahUpdate,
    ContagemEstrangeirosResponse,
    EstatisticasEventosIaHResponse,
    EventoIaHCreate,
    EventoIaHResponse,
    EventoIaHUpdate,
    PresencaEstrangeiroCreate,
    PresencaEstrangeiroResponse,
    PresencaEstrangeiroUpdate,
)
from app.services import casa_service


router = APIRouter(prefix="/api/casa", tags=["Internacionalização em Casa (IaH)"])

PAPEIS_ESCRITA_CASA = (
    "comite_administrativo",
    "comite_gestor",
    "coord_tema",
    "representante_programa",
)


# ── 1. Eventos Internacionais no Campus ────────────────────────────────────────


@router.get(
    "/{rede_id}/eventos/estatisticas",
    response_model=EstatisticasEventosIaHResponse,
    summary="Estatísticas consolidadas de eventos no campus",
)
def obter_estatisticas_eventos(
    rede_id: str,
    ies: str | None = Query(None, description="Filtrar por IES"),
    tema_id: str | None = Query(None, description="Filtrar por Tema Estratégico"),
    ano: int | None = Query(None, description="Filtrar por ano"),
    user: dict = Depends(exigir_membro_da_rede),
    db: Session = Depends(get_db),
) -> EstatisticasEventosIaHResponse:
    """Retorna métricas de eventos no campus agrupadas por tipo e cortes temporais (2017-2024 vs >=2026)."""
    return casa_service.obter_estatisticas_eventos(
        db=db, rede_id=rede_id, ies=ies, tema_id=tema_id, ano=ano
    )


@router.get(
    "/{rede_id}/eventos",
    response_model=list[EventoIaHResponse],
    summary="Lista eventos internacionais no campus",
)
def listar_eventos(
    rede_id: str,
    instituicao_id: str | None = Query(None, description="Filtrar por sigla da IES"),
    tipo_evento: str | None = Query(None, description="Filtrar por tipo de evento"),
    ies: str | None = Query(None, description="Filtrar por IES (alias)"),
    tema_id: str | None = Query(None, description="Filtrar por Tema Estratégico"),
    ano: int | None = Query(None, description="Filtrar por ano"),
    user: dict = Depends(exigir_membro_da_rede),
    db: Session = Depends(get_db),
) -> list[EventoIaHResponse]:
    """Lista eventos internacionais sediados no campus da IES promotora."""
    return casa_service.listar_eventos(
        db=db,
        rede_id=rede_id,
        instituicao_id=instituicao_id,
        tipo_evento=tipo_evento,
        ies=ies,
        tema_id=tema_id,
        ano=ano,
    )


@router.post(
    "/{rede_id}/eventos",
    response_model=EventoIaHResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Cadastra novo evento internacional no campus",
)
def criar_evento(
    rede_id: str,
    dados: EventoIaHCreate,
    user: dict = Depends(exigir_papeis(*PAPEIS_ESCRITA_CASA)),
    db: Session = Depends(get_db),
) -> EventoIaHResponse:
    """Cadastra novo evento internacional no campus (estritamente local, sem campos de viagens)."""
    ctx = resolver_contexto_acesso(db, user, rede_id)
    exigir_escopo_ies(ctx, getattr(dados, "instituicao_id", None) or getattr(dados, "ies", None))
    return casa_service.criar_evento(db=db, rede_id=rede_id, dados=dados)


@router.get(
    "/{rede_id}/eventos/{evento_id}",
    response_model=EventoIaHResponse,
    summary="Obtém detalhes de um evento no campus",
)
def obter_evento(
    rede_id: str,
    evento_id: UUID,
    user: dict = Depends(exigir_membro_da_rede),
    db: Session = Depends(get_db),
) -> EventoIaHResponse:
    """Busca dados detalhados do evento informado."""
    evento = casa_service.obter_evento(db=db, rede_id=rede_id, evento_id=evento_id)
    return casa_service.formatar_evento_response(evento)


@router.put(
    "/{rede_id}/eventos/{evento_id}",
    response_model=EventoIaHResponse,
    summary="Atualiza dados de um evento no campus",
)
def atualizar_evento(
    rede_id: str,
    evento_id: UUID,
    dados: EventoIaHUpdate,
    user: dict = Depends(exigir_papeis(*PAPEIS_ESCRITA_CASA)),
    db: Session = Depends(get_db),
) -> EventoIaHResponse:
    """Atualização parcial de campos essenciais do evento no campus."""
    ctx = resolver_contexto_acesso(db, user, rede_id)
    atual = casa_service.obter_evento(db=db, rede_id=rede_id, evento_id=evento_id)
    exigir_escopo_ies(ctx, getattr(atual, "instituicao_id", None) or getattr(atual, "ies", None))
    exigir_escopo_ies(ctx, getattr(dados, "instituicao_id", None) or getattr(dados, "ies", None))
    return casa_service.atualizar_evento(
        db=db,
        rede_id=rede_id,
        evento_id=evento_id,
        dados=dados,
    )


@router.delete(
    "/{rede_id}/eventos/{evento_id}",
    summary="Exclui um evento do campus",
)
def remover_evento(
    rede_id: str,
    evento_id: UUID,
    user: dict = Depends(exigir_papeis(*PAPEIS_ESCRITA_CASA)),
    db: Session = Depends(get_db),
):
    """Remove o evento cadastrado."""
    ctx = resolver_contexto_acesso(db, user, rede_id)
    atual = casa_service.obter_evento(db=db, rede_id=rede_id, evento_id=evento_id)
    exigir_escopo_ies(ctx, getattr(atual, "instituicao_id", None) or getattr(atual, "ies", None))
    casa_service.remover_evento(db=db, rede_id=rede_id, evento_id=evento_id)
    return {"sucesso": True, "mensagem": "Evento removido com sucesso."}


# ── 2. Presença de Estrangeiros (Não-Mobilidade) ───────────────────────────────


@router.get(
    "/{rede_id}/estrangeiros/contagem",
    response_model=ContagemEstrangeirosResponse,
    summary="Contabilização oficial da presença de estrangeiros (exclui mobilidade formal)",
)
def obter_contagem_estrangeiros(
    rede_id: str,
    ies: str | None = Query(None, description="Filtrar por IES"),
    tema_id: str | None = Query(None, description="Filtrar por Tema Estratégico"),
    ano: int | None = Query(None, description="Filtrar por ano"),
    user: dict = Depends(exigir_membro_da_rede),
    db: Session = Depends(get_db),
) -> ContagemEstrangeirosResponse:
    """
    Retorna a contagem oficial para a Dimensão 4 (Anexo III 6.2.9):
    Aplica exclusão estrita de mobilidade formal e apura pessoas distintas.
    """
    return casa_service.contabilizar_estrangeiros(
        db=db, rede_id=rede_id, ies=ies, tema_id=tema_id, ano=ano
    )


@router.get(
    "/{rede_id}/estrangeiros",
    response_model=list[PresencaEstrangeiroResponse],
    summary="Lista registros de presença de estrangeiros",
)
def listar_presencas(
    rede_id: str,
    instituicao_id: str | None = Query(None, description="Filtrar por IES"),
    categoria: str | None = Query(
        None, description="Filtrar por categoria (docente, pesquisador, tecnico, pos_graduando)"
    ),
    apenas_nao_mobilidade: bool = Query(
        True, description="Se True, exclui registros de mobilidade formal (regra da IaH)"
    ),
    ies: str | None = Query(None, description="Filtrar por IES (alias)"),
    tema_id: str | None = Query(None, description="Filtrar por Tema Estratégico"),
    ano: int | None = Query(None, description="Filtrar por ano"),
    incluir_mobilidade_d5: bool = Query(
        True, description="Projeta automaticamente mobilidade IN (D5) como somente-leitura"
    ),
    user: dict = Depends(exigir_membro_da_rede),
    db: Session = Depends(get_db),
) -> list[PresencaEstrangeiroResponse]:
    """Lista presenças de estrangeiros cadastradas (com projeção automática D5 IN)."""
    ctx = resolver_contexto_acesso(db, user, rede_id)
    itens = casa_service.listar_presencas(
        db=db,
        rede_id=rede_id,
        instituicao_id=instituicao_id,
        categoria=categoria,
        apenas_nao_mobilidade=apenas_nao_mobilidade,
        ies=ies,
        tema_id=tema_id,
        ano=ano,
        incluir_mobilidade_d5=incluir_mobilidade_d5,
    )
    return casa_service.aplicar_mascara_presencas(ctx, itens, db=db, rede_id=rede_id)


@router.post(
    "/{rede_id}/estrangeiros",
    response_model=PresencaEstrangeiroResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Cadastra presença de estrangeiro na IES",
)
def criar_presenca(
    rede_id: str,
    dados: PresencaEstrangeiroCreate,
    user: dict = Depends(exigir_papeis(*PAPEIS_ESCRITA_CASA)),
    db: Session = Depends(get_db),
) -> PresencaEstrangeiroResponse:
    """Cadastra presença de estrangeiro (com data de início/fim e classificação de vínculo)."""
    ctx = resolver_contexto_acesso(db, user, rede_id)
    exigir_escopo_ies(ctx, getattr(dados, "instituicao_id", None) or getattr(dados, "ies", None))
    return casa_service.criar_presenca(db=db, rede_id=rede_id, dados=dados)


@router.get(
    "/{rede_id}/estrangeiros/{presenca_id}",
    response_model=PresencaEstrangeiroResponse,
    summary="Obtém detalhes de presença de estrangeiro",
)
def obter_presenca(
    rede_id: str,
    presenca_id: UUID,
    user: dict = Depends(exigir_membro_da_rede),
    db: Session = Depends(get_db),
) -> PresencaEstrangeiroResponse:
    """Busca registro de presença informado."""
    ctx = resolver_contexto_acesso(db, user, rede_id)
    presenca = casa_service.obter_presenca(db=db, rede_id=rede_id, presenca_id=presenca_id)
    return casa_service.aplicar_mascara_presencas(
        ctx,
        [casa_service.formatar_presenca_response(presenca)],
        db=db,
        rede_id=rede_id,
    )[0]


@router.put(
    "/{rede_id}/estrangeiros/{presenca_id}",
    response_model=PresencaEstrangeiroResponse,
    summary="Atualiza presença de estrangeiro",
)
def atualizar_presenca(
    rede_id: str,
    presenca_id: UUID,
    dados: PresencaEstrangeiroUpdate,
    user: dict = Depends(exigir_papeis(*PAPEIS_ESCRITA_CASA)),
    db: Session = Depends(get_db),
) -> PresencaEstrangeiroResponse:
    """Atualização parcial de registro de presença de estrangeiro."""
    ctx = resolver_contexto_acesso(db, user, rede_id)
    atual = casa_service.obter_presenca(db=db, rede_id=rede_id, presenca_id=presenca_id)
    exigir_escopo_ies(ctx, getattr(atual, "instituicao_id", None) or getattr(atual, "ies", None))
    exigir_escopo_ies(ctx, getattr(dados, "instituicao_id", None) or getattr(dados, "ies", None))
    return casa_service.atualizar_presenca(
        db=db,
        rede_id=rede_id,
        presenca_id=presenca_id,
        dados=dados,
    )


@router.delete(
    "/{rede_id}/estrangeiros/{presenca_id}",
    summary="Exclui registro de presença de estrangeiro",
)
def remover_presenca(
    rede_id: str,
    presenca_id: UUID,
    user: dict = Depends(exigir_papeis(*PAPEIS_ESCRITA_CASA)),
    db: Session = Depends(get_db),
):
    """Remove registro de presença."""
    ctx = resolver_contexto_acesso(db, user, rede_id)
    atual = casa_service.obter_presenca(db=db, rede_id=rede_id, presenca_id=presenca_id)
    exigir_escopo_ies(ctx, getattr(atual, "instituicao_id", None) or getattr(atual, "ies", None))
    casa_service.remover_presenca(db=db, rede_id=rede_id, presenca_id=presenca_id)
    return {"sucesso": True, "mensagem": "Registro de presença removido com sucesso."}


# ── 3. Acolhimento Institucional em Casa (acolhimento_iah) ─────────────────────


@router.get(
    "/{rede_id}/acolhimento",
    response_model=list[AcolhimentoIahResponse],
    summary="Lista ações de acolhimento institucional em casa",
)
def listar_acolhimento(
    rede_id: str,
    ies: str | None = Query(None, description="Filtrar por IES"),
    tema_id: str | None = Query(None, description="Filtrar por Tema Estratégico"),
    ano: int | None = Query(None, description="Filtrar por ano"),
    user: dict = Depends(exigir_membro_da_rede),
    db: Session = Depends(get_db),
) -> list[AcolhimentoIahResponse]:
    regs = casa_service.listar_acolhimento(
        db=db, rede_id=rede_id, ies=ies, tema_id=tema_id, ano=ano
    )
    return [AcolhimentoIahResponse.model_validate(r) for r in regs]


@router.post(
    "/{rede_id}/acolhimento",
    response_model=AcolhimentoIahResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Cadastra nova ação de acolhimento institucional em casa",
)
def criar_acolhimento(
    rede_id: str,
    dados: AcolhimentoIahCreate,
    user: dict = Depends(exigir_papeis(*PAPEIS_ESCRITA_CASA)),
    db: Session = Depends(get_db),
) -> AcolhimentoIahResponse:
    ctx = resolver_contexto_acesso(db, user, rede_id)
    exigir_escopo_ies(ctx, getattr(dados, "ies", None) or getattr(dados, "instituicao_id", None))
    reg = casa_service.criar_acolhimento(db=db, rede_id=rede_id, dados=dados)
    return AcolhimentoIahResponse.model_validate(reg)


@router.get(
    "/{rede_id}/acolhimento/{acolhimento_id}",
    response_model=AcolhimentoIahResponse,
    summary="Obtém detalhes de uma ação de acolhimento",
)
def obter_acolhimento(
    rede_id: str,
    acolhimento_id: UUID,
    user: dict = Depends(exigir_membro_da_rede),
    db: Session = Depends(get_db),
) -> AcolhimentoIahResponse:
    reg = casa_service.obter_acolhimento(db=db, rede_id=rede_id, acolhimento_id=acolhimento_id)
    return AcolhimentoIahResponse.model_validate(reg)


@router.put(
    "/{rede_id}/acolhimento/{acolhimento_id}",
    response_model=AcolhimentoIahResponse,
    summary="Atualiza uma ação de acolhimento institucional em casa",
)
def atualizar_acolhimento(
    rede_id: str,
    acolhimento_id: UUID,
    dados: AcolhimentoIahUpdate,
    user: dict = Depends(exigir_papeis(*PAPEIS_ESCRITA_CASA)),
    db: Session = Depends(get_db),
) -> AcolhimentoIahResponse:
    ctx = resolver_contexto_acesso(db, user, rede_id)
    atual = casa_service.obter_acolhimento(db=db, rede_id=rede_id, acolhimento_id=acolhimento_id)
    exigir_escopo_ies(ctx, getattr(atual, "ies", None) or getattr(atual, "instituicao_id", None))
    exigir_escopo_ies(ctx, getattr(dados, "ies", None) or getattr(dados, "instituicao_id", None))
    reg = casa_service.atualizar_acolhimento(
        db=db, rede_id=rede_id, acolhimento_id=acolhimento_id, dados=dados
    )
    return AcolhimentoIahResponse.model_validate(reg)


@router.delete(
    "/{rede_id}/acolhimento/{acolhimento_id}",
    status_code=status.HTTP_204_NO_CONTENT,
    summary="Remove uma ação de acolhimento",
)
def remover_acolhimento(
    rede_id: str,
    acolhimento_id: UUID,
    user: dict = Depends(exigir_papeis(*PAPEIS_ESCRITA_CASA)),
    db: Session = Depends(get_db),
) -> None:
    ctx = resolver_contexto_acesso(db, user, rede_id)
    atual = casa_service.obter_acolhimento(db=db, rede_id=rede_id, acolhimento_id=acolhimento_id)
    exigir_escopo_ies(ctx, getattr(atual, "ies", None) or getattr(atual, "instituicao_id", None))
    casa_service.remover_acolhimento(db=db, rede_id=rede_id, acolhimento_id=acolhimento_id)
