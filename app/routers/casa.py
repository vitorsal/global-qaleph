# -*- coding: utf-8 -*-
"""
casa.py — Router FastAPI para a Dimensão 4: Internacionalização em Casa (IaH).
Endpoints para Eventos Internacionais no Campus, Presença de Estrangeiros (Não-Mobilidade)
e Projetos de Cooperação Internacional na Pós-Graduação (Anexo III 6.2.4).
"""

from uuid import UUID

from fastapi import APIRouter, Depends, Query, status
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.security import obter_usuario_logado
from app.schemas.casa import (
    ContagemEstrangeirosResponse,
    EstatisticasEventosIaHResponse,
    EstatisticasProjetosCooperacaoResponse,
    EventoIaHCreate,
    EventoIaHResponse,
    EventoIaHUpdate,
    PresencaEstrangeiroCreate,
    PresencaEstrangeiroResponse,
    PresencaEstrangeiroUpdate,
    ProjetoCooperacaoAcademicaCreate,
    ProjetoCooperacaoAcademicaResponse,
    ProjetoCooperacaoAcademicaUpdate,
)
from app.services import casa_service


router = APIRouter(prefix="/api/casa", tags=["Internacionalização em Casa (IaH)"])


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
    user: dict = Depends(obter_usuario_logado),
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
    user: dict = Depends(obter_usuario_logado),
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
    user: dict = Depends(obter_usuario_logado),
    db: Session = Depends(get_db),
) -> EventoIaHResponse:
    """Cadastra novo evento internacional no campus (estritamente local, sem campos de viagens)."""
    return casa_service.criar_evento(db=db, rede_id=rede_id, dados=dados)


@router.get(
    "/{rede_id}/eventos/{evento_id}",
    response_model=EventoIaHResponse,
    summary="Obtém detalhes de um evento no campus",
)
def obter_evento(
    rede_id: str,
    evento_id: UUID,
    user: dict = Depends(obter_usuario_logado),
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
    user: dict = Depends(obter_usuario_logado),
    db: Session = Depends(get_db),
) -> EventoIaHResponse:
    """Atualização parcial de campos essenciais do evento no campus."""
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
    user: dict = Depends(obter_usuario_logado),
    db: Session = Depends(get_db),
):
    """Remove o evento cadastrado."""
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
    user: dict = Depends(obter_usuario_logado),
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
    user: dict = Depends(obter_usuario_logado),
    db: Session = Depends(get_db),
) -> list[PresencaEstrangeiroResponse]:
    """Lista presenças de estrangeiros cadastradas."""
    return casa_service.listar_presencas(
        db=db,
        rede_id=rede_id,
        instituicao_id=instituicao_id,
        categoria=categoria,
        apenas_nao_mobilidade=apenas_nao_mobilidade,
        ies=ies,
        tema_id=tema_id,
        ano=ano,
    )


@router.post(
    "/{rede_id}/estrangeiros",
    response_model=PresencaEstrangeiroResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Cadastra presença de estrangeiro na IES",
)
def criar_presenca(
    rede_id: str,
    dados: PresencaEstrangeiroCreate,
    user: dict = Depends(obter_usuario_logado),
    db: Session = Depends(get_db),
) -> PresencaEstrangeiroResponse:
    """Cadastra presença de estrangeiro (com data de início/fim e classificação de vínculo)."""
    return casa_service.criar_presenca(db=db, rede_id=rede_id, dados=dados)


@router.get(
    "/{rede_id}/estrangeiros/{presenca_id}",
    response_model=PresencaEstrangeiroResponse,
    summary="Obtém detalhes de presença de estrangeiro",
)
def obter_presenca(
    rede_id: str,
    presenca_id: UUID,
    user: dict = Depends(obter_usuario_logado),
    db: Session = Depends(get_db),
) -> PresencaEstrangeiroResponse:
    """Busca registro de presença informado."""
    presenca = casa_service.obter_presenca(db=db, rede_id=rede_id, presenca_id=presenca_id)
    return casa_service.formatar_presenca_response(presenca)


@router.put(
    "/{rede_id}/estrangeiros/{presenca_id}",
    response_model=PresencaEstrangeiroResponse,
    summary="Atualiza presença de estrangeiro",
)
def atualizar_presenca(
    rede_id: str,
    presenca_id: UUID,
    dados: PresencaEstrangeiroUpdate,
    user: dict = Depends(obter_usuario_logado),
    db: Session = Depends(get_db),
) -> PresencaEstrangeiroResponse:
    """Atualização parcial de registro de presença de estrangeiro."""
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
    user: dict = Depends(obter_usuario_logado),
    db: Session = Depends(get_db),
):
    """Remove registro de presença."""
    casa_service.remover_presenca(db=db, rede_id=rede_id, presenca_id=presenca_id)
    return {"sucesso": True, "mensagem": "Registro de presença removido com sucesso."}


# ── 3. Projetos de Cooperação na Pós-Graduação (Anexo III 6.2.4) ──────────────


@router.get(
    "/{rede_id}/projetos-cooperacao/estatisticas",
    response_model=EstatisticasProjetosCooperacaoResponse,
    summary="Estatísticas de projetos de cooperação da pós-graduação",
)
def obter_estatisticas_projetos_cooperacao(
    rede_id: str,
    ies: str | None = Query(None, description="Filtrar por IES"),
    tema_id: str | None = Query(None, description="Filtrar por Tema Estratégico"),
    ano: int | None = Query(None, description="Filtrar por ano"),
    user: dict = Depends(obter_usuario_logado),
    db: Session = Depends(get_db),
) -> EstatisticasProjetosCooperacaoResponse:
    """Retorna consolidação de projetos de cooperação por fomento e corte temporal."""
    return casa_service.obter_estatisticas_projetos_cooperacao(
        db=db, rede_id=rede_id, ies=ies, tema_id=tema_id, ano=ano
    )


@router.get(
    "/{rede_id}/projetos-cooperacao",
    response_model=list[ProjetoCooperacaoAcademicaResponse],
    summary="Lista projetos de cooperação internacional na pós-graduação",
)
def listar_projetos_cooperacao(
    rede_id: str,
    instituicao_id: str | None = Query(None, description="Filtrar por IES executora"),
    fomento: str | None = Query(
        None, description="Filtrar por fomento: 'nacional', 'internacional', 'ambos'"
    ),
    ies: str | None = Query(None, description="Filtrar por IES (alias)"),
    tema_id: str | None = Query(None, description="Filtrar por Tema Estratégico"),
    ano: int | None = Query(None, description="Filtrar por ano"),
    user: dict = Depends(obter_usuario_logado),
    db: Session = Depends(get_db),
) -> list[ProjetoCooperacaoAcademicaResponse]:
    """Lista projetos acadêmicos de cooperação vinculados à pós-graduação com membro estrangeiro."""
    return casa_service.listar_projetos_cooperacao(
        db=db,
        rede_id=rede_id,
        instituicao_id=instituicao_id,
        fomento=fomento,
        ies=ies,
        tema_id=tema_id,
        ano=ano,
    )


@router.post(
    "/{rede_id}/projetos-cooperacao",
    response_model=ProjetoCooperacaoAcademicaResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Cadastra projeto de cooperação acadêmica da pós-graduação",
)
def criar_projeto_cooperacao(
    rede_id: str,
    dados: ProjetoCooperacaoAcademicaCreate,
    user: dict = Depends(obter_usuario_logado),
    db: Session = Depends(get_db),
) -> ProjetoCooperacaoAcademicaResponse:
    """Cadastra projeto de cooperação internacional da pós-graduação com membro em IES estrangeira."""
    return casa_service.criar_projeto_cooperacao(db=db, rede_id=rede_id, dados=dados)


@router.get(
    "/{rede_id}/projetos-cooperacao/{projeto_id}",
    response_model=ProjetoCooperacaoAcademicaResponse,
    summary="Obtém detalhes do projeto de cooperação acadêmica",
)
def obter_projeto_cooperacao(
    rede_id: str,
    projeto_id: UUID,
    user: dict = Depends(obter_usuario_logado),
    db: Session = Depends(get_db),
) -> ProjetoCooperacaoAcademicaResponse:
    """Busca detalhes do projeto de cooperação informado."""
    projeto = casa_service.obter_projeto_cooperacao(db=db, rede_id=rede_id, projeto_id=projeto_id)
    return casa_service.formatar_projeto_cooperacao_response(projeto)


@router.put(
    "/{rede_id}/projetos-cooperacao/{projeto_id}",
    response_model=ProjetoCooperacaoAcademicaResponse,
    summary="Atualiza projeto de cooperação acadêmica",
)
def atualizar_projeto_cooperacao(
    rede_id: str,
    projeto_id: UUID,
    dados: ProjetoCooperacaoAcademicaUpdate,
    user: dict = Depends(obter_usuario_logado),
    db: Session = Depends(get_db),
) -> ProjetoCooperacaoAcademicaResponse:
    """Atualização parcial de campos do projeto de cooperação acadêmica."""
    return casa_service.atualizar_projeto_cooperacao(
        db=db,
        rede_id=rede_id,
        projeto_id=projeto_id,
        dados=dados,
    )


@router.delete(
    "/{rede_id}/projetos-cooperacao/{projeto_id}",
    summary="Exclui projeto de cooperação acadêmica",
)
def remover_projeto_cooperacao(
    rede_id: str,
    projeto_id: UUID,
    user: dict = Depends(obter_usuario_logado),
    db: Session = Depends(get_db),
):
    """Remove o projeto de cooperação informado."""
    casa_service.remover_projeto_cooperacao(db=db, rede_id=rede_id, projeto_id=projeto_id)
    return {"sucesso": True, "mensagem": "Projeto de cooperação acadêmica removido com sucesso."}
