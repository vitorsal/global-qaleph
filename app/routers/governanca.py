# -*- coding: utf-8 -*-
"""
governanca.py — Router FastAPI para a Dimensão: Governança e Gestão da Rede.
Endpoints para Comitês (Gestor e Administrativo), Membros, Instrumentos de Gestão e Checklist de Marcos dos 5 anos.
"""

from uuid import UUID

from fastapi import APIRouter, Depends, Query, Response, status
from sqlalchemy.orm import Session

from app.core.config import settings
from app.core.database import get_db
from app.core.security import obter_usuario_logado, verificar_pertencimento_rede
from app.schemas.governanca import (
    AcaoComunicacaoCreate,
    AcaoComunicacaoResponse,
    AcaoComunicacaoUpdate,
    ComiteCreate,
    ComiteResponse,
    CompartilhamentoInfraestruturaCreate,
    CompartilhamentoInfraestruturaResponse,
    CompartilhamentoInfraestruturaUpdate,
    EstatisticasCompartilhamentoResponse,
    MarcoGovernancaCreate,
    MarcoGovernancaResponse,
    MarcoGovernancaUpdate,
    MembroComiteCreate,
    MembroComiteResponse,
    ParidadeComiteGestorResponse,
    PlanoGovernancaResponse,
    PlanoGovernancaUpdate,
)
from app.services import governanca_service


router = APIRouter(prefix="/api/governanca", tags=["Governança e Gestão da Rede"])


# ── 1. Comitês e Membros da Rede ────────────────────────────────────────────


@router.get(
    "/{rede_id}/comites",
    response_model=list[ComiteResponse],
    summary="Lista comitês e seus respectivos membros",
)
def listar_comites(
    rede_id: str,
    ies: str | None = Query(None, description="Filtrar por IES participante"),
    tema_id: str | None = Query(None, description="Filtrar por Tema Estratégico"),
    ano: int | None = Query(None, description="Filtrar por ano"),
    user: dict = Depends(obter_usuario_logado),
    db: Session = Depends(get_db),
) -> list[ComiteResponse]:
    comites = governanca_service.listar_comites(db=db, rede_id=rede_id)
    if ano is not None:
        comites = [
            c for c in comites if getattr(c, "criado_em", None) is None or c.criado_em.year == ano
        ]
    if ies and ies.strip() and ies.strip().lower() not in ("todos", "todas"):
        ies_low = ies.strip().lower()
        filtrados = []
        for c in comites:
            membros = [
                m
                for m in (getattr(c, "membros", None) or [])
                if str(getattr(m, "ies", "") or "").strip().lower() == ies_low
            ]
            if membros:
                filtrados.append(c)
        return filtrados
    return comites


@router.post(
    "/{rede_id}/comites",
    response_model=ComiteResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Cria um novo comitê (GESTOR ou ADMINISTRATIVO)",
)
def criar_comite(
    rede_id: str,
    dados: ComiteCreate,
    user: dict = Depends(obter_usuario_logado),
    db: Session = Depends(get_db),
) -> ComiteResponse:
    return governanca_service.criar_comite(db=db, rede_id=rede_id, dados=dados)


@router.get(
    "/{rede_id}/comites/paridade",
    response_model=ParidadeComiteGestorResponse,
    summary="Verifica paridade do Comitê Gestor (12 membros: 1 PRPG + 1 RI por IES)",
)
def obter_paridade_comite_gestor(
    rede_id: str,
    user: dict = Depends(obter_usuario_logado),
    db: Session = Depends(get_db),
) -> ParidadeComiteGestorResponse:
    return governanca_service.validar_paridade_comite_gestor(db=db, rede_id=rede_id)


@router.get(
    "/{rede_id}/comites/{comite_id}",
    response_model=ComiteResponse,
    summary="Obtém detalhes de um comitê específico",
)
def obter_comite(
    rede_id: str,
    comite_id: UUID,
    user: dict = Depends(obter_usuario_logado),
    db: Session = Depends(get_db),
) -> ComiteResponse:
    return governanca_service.obter_comite(db=db, comite_id=comite_id, rede_id=rede_id)


@router.post(
    "/{rede_id}/comites/{comite_id}/membros",
    response_model=MembroComiteResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Adiciona membro ao comitê (valida regra de presidência da IES Coordenadora)",
)
def adicionar_membro_comite_com_rede(
    rede_id: str,
    comite_id: UUID,
    dados: MembroComiteCreate,
    user: dict = Depends(obter_usuario_logado),
    db: Session = Depends(get_db),
) -> MembroComiteResponse:
    return governanca_service.adicionar_membro_comite(
        db=db,
        comite_id=comite_id,
        dados=dados,
        rede_id=rede_id,
    )


@router.post(
    "/comites/{comite_id}/membros",
    response_model=MembroComiteResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Adiciona membro ao comitê direto por ID (DEPRECATED: use /{rede_id}/comites/{comite_id}/membros)",
    deprecated=True,
)
def adicionar_membro_comite_direto(
    comite_id: UUID,
    dados: MembroComiteCreate,
    response: Response,
    user: dict = Depends(obter_usuario_logado),
    db: Session = Depends(get_db),
) -> MembroComiteResponse:
    response.headers["Deprecation"] = "true"
    return governanca_service.adicionar_membro_comite(
        db=db,
        comite_id=comite_id,
        dados=dados,
    )


@router.delete(
    "/{rede_id}/comites/{comite_id}/membros/{membro_id}",
    status_code=status.HTTP_204_NO_CONTENT,
    summary="Remove membro do comitê",
)
def remover_membro_comite_com_rede(
    rede_id: str,
    comite_id: UUID,
    membro_id: UUID,
    user: dict = Depends(obter_usuario_logado),
    db: Session = Depends(get_db),
):
    governanca_service.remover_membro_comite(
        db=db,
        comite_id=comite_id,
        membro_id=membro_id,
        rede_id=rede_id,
    )


@router.delete(
    "/comites/{comite_id}/membros/{membro_id}",
    status_code=status.HTTP_204_NO_CONTENT,
    summary="Remove membro do comitê direto por ID (DEPRECATED: use /{rede_id}/comites/{comite_id}/membros/{membro_id})",
    deprecated=True,
)
def remover_membro_comite_direto(
    comite_id: UUID,
    membro_id: UUID,
    response: Response,
    user: dict = Depends(obter_usuario_logado),
    db: Session = Depends(get_db),
):
    response.headers["Deprecation"] = "true"
    governanca_service.remover_membro_comite(
        db=db,
        comite_id=comite_id,
        membro_id=membro_id,
    )


# ── 2. Instrumentos de Gestão (Plano de Governança 1:1) ─────────────────────


@router.get(
    "/{rede_id}/plano",
    response_model=PlanoGovernancaResponse,
    summary="Recupera o plano e instrumentos operacionais de gestão da Rede",
)
def obter_plano_governanca_com_rede(
    rede_id: str,
    user: dict = Depends(obter_usuario_logado),
    db: Session = Depends(get_db),
) -> PlanoGovernancaResponse:
    return governanca_service.obter_plano_governanca(db=db, rede_id=rede_id)


@router.get(
    "/plano",
    response_model=PlanoGovernancaResponse,
    summary="Recupera o plano de governança da rede padrão (DEPRECATED: use /{rede_id}/plano)",
    deprecated=True,
)
def obter_plano_governanca_padrao(
    response: Response,
    rede_id: str | None = Query(None, description="Identificador da Rede (padrão demo)"),
    user: dict = Depends(obter_usuario_logado),
    db: Session = Depends(get_db),
) -> PlanoGovernancaResponse:
    response.headers["Deprecation"] = "true"
    id_rede = rede_id or settings.CGT_REDE
    verificar_pertencimento_rede(db=db, user=user, rede_id=id_rede)
    return governanca_service.obter_plano_governanca(db=db, rede_id=id_rede)


@router.put(
    "/{rede_id}/plano",
    response_model=PlanoGovernancaResponse,
    summary="Atualiza instrumentos de governança da Rede",
)
def atualizar_plano_governanca_com_rede(
    rede_id: str,
    dados: PlanoGovernancaUpdate,
    user: dict = Depends(obter_usuario_logado),
    db: Session = Depends(get_db),
) -> PlanoGovernancaResponse:
    return governanca_service.atualizar_plano_governanca(db=db, rede_id=rede_id, dados=dados)


@router.post(
    "/{rede_id}/plano",
    response_model=PlanoGovernancaResponse,
    summary="Cria ou atualiza instrumentos de governança da Rede",
)
def criar_ou_atualizar_plano_governanca_com_rede(
    rede_id: str,
    dados: PlanoGovernancaUpdate,
    user: dict = Depends(obter_usuario_logado),
    db: Session = Depends(get_db),
) -> PlanoGovernancaResponse:
    return governanca_service.atualizar_plano_governanca(db=db, rede_id=rede_id, dados=dados)


@router.put(
    "/{rede_id}/plano/{plano_id}",
    response_model=PlanoGovernancaResponse,
    summary="Atualiza instrumentos de governança da Rede por ID",
)
def atualizar_plano_governanca_por_id(
    rede_id: str,
    plano_id: UUID,
    dados: PlanoGovernancaUpdate,
    user: dict = Depends(obter_usuario_logado),
    db: Session = Depends(get_db),
) -> PlanoGovernancaResponse:
    return governanca_service.atualizar_plano_governanca(db=db, rede_id=rede_id, dados=dados)


@router.put(
    "/plano",
    response_model=PlanoGovernancaResponse,
    summary="Atualiza instrumentos de governança da rede padrão (DEPRECATED: use /{rede_id}/plano)",
    deprecated=True,
)
def atualizar_plano_governanca_padrao(
    dados: PlanoGovernancaUpdate,
    response: Response,
    rede_id: str | None = Query(None, description="Identificador da Rede (padrão demo)"),
    user: dict = Depends(obter_usuario_logado),
    db: Session = Depends(get_db),
) -> PlanoGovernancaResponse:
    response.headers["Deprecation"] = "true"
    id_rede = rede_id or settings.CGT_REDE
    verificar_pertencimento_rede(db=db, user=user, rede_id=id_rede)
    return governanca_service.atualizar_plano_governanca(db=db, rede_id=id_rede, dados=dados)


# ── 3. Marcos e Entregas (Acompanhamento dos 5 Anos) ─────────────────────────


def _filtrar_marcos(
    marcos: list,
    ies: str | None = None,
    tema_id: str | None = None,
    ano: int | None = None,
) -> list:
    if ies and ies.strip() and ies.strip().lower() not in ("todos", "todas"):
        ies_low = ies.strip().lower()
        marcos = [m for m in marcos if str(getattr(m, "ies", "") or "").strip().lower() == ies_low]
    if tema_id and tema_id.strip() and tema_id.strip().lower() not in ("todos", "todas"):
        tema_low = tema_id.strip().lower()
        marcos = [
            m for m in marcos if str(getattr(m, "tema_id", "") or "").strip().lower() == tema_low
        ]
    if ano is not None:
        filtrados = []
        for m in marcos:
            dt = getattr(m, "data_limite_capes", None) or getattr(m, "data_limite", None)
            if dt is not None and dt.year == ano:
                filtrados.append(m)
        marcos = filtrados
    return marcos


@router.get(
    "/{rede_id}/marcos",
    response_model=list[MarcoGovernancaResponse],
    summary="Lista marcos e entregas obrigatórias dos 5 anos com checklist e prazos",
)
def listar_marcos_com_rede(
    rede_id: str,
    ies: str | None = Query(None, description="Filtrar por IES"),
    tema_id: str | None = Query(None, description="Filtrar por Tema Estratégico"),
    ano: int | None = Query(None, description="Filtrar por ano"),
    user: dict = Depends(obter_usuario_logado),
    db: Session = Depends(get_db),
) -> list[MarcoGovernancaResponse]:
    marcos = governanca_service.listar_marcos(db=db, rede_id=rede_id)
    return _filtrar_marcos(marcos, ies=ies, tema_id=tema_id, ano=ano)


@router.get(
    "/marcos",
    response_model=list[MarcoGovernancaResponse],
    summary="Lista marcos da rede padrão (DEPRECATED: use /{rede_id}/marcos)",
    deprecated=True,
)
def listar_marcos_padrao(
    response: Response,
    rede_id: str | None = Query(None, description="Identificador da Rede (padrão demo)"),
    ies: str | None = Query(None, description="Filtrar por IES"),
    tema_id: str | None = Query(None, description="Filtrar por Tema Estratégico"),
    ano: int | None = Query(None, description="Filtrar por ano"),
    user: dict = Depends(obter_usuario_logado),
    db: Session = Depends(get_db),
) -> list[MarcoGovernancaResponse]:
    response.headers["Deprecation"] = "true"
    id_rede = rede_id or settings.CGT_REDE
    verificar_pertencimento_rede(db=db, user=user, rede_id=id_rede)
    marcos = governanca_service.listar_marcos(db=db, rede_id=id_rede)
    return _filtrar_marcos(marcos, ies=ies, tema_id=tema_id, ano=ano)


@router.post(
    "/{rede_id}/marcos/inicializar",
    response_model=list[MarcoGovernancaResponse],
    summary="Inicializa automaticamente os 6 marcos obrigatórios do Edital CAPES",
)
def inicializar_marcos_com_rede(
    rede_id: str,
    user: dict = Depends(obter_usuario_logado),
    db: Session = Depends(get_db),
) -> list[MarcoGovernancaResponse]:
    return governanca_service.inicializar_marcos_padrao(db=db, rede_id=rede_id)


@router.post(
    "/marcos/inicializar",
    response_model=list[MarcoGovernancaResponse],
    summary="Inicializa os 6 marcos da rede padrão (DEPRECATED: use /{rede_id}/marcos/inicializar)",
    deprecated=True,
)
def inicializar_marcos_padrao_rota(
    response: Response,
    rede_id: str | None = Query(None, description="Identificador da Rede (padrão demo)"),
    user: dict = Depends(obter_usuario_logado),
    db: Session = Depends(get_db),
) -> list[MarcoGovernancaResponse]:
    response.headers["Deprecation"] = "true"
    id_rede = rede_id or settings.CGT_REDE
    verificar_pertencimento_rede(db=db, user=user, rede_id=id_rede)
    return governanca_service.inicializar_marcos_padrao(db=db, rede_id=id_rede)


@router.post(
    "/{rede_id}/marcos",
    response_model=MarcoGovernancaResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Cadastra um marco individual",
)
def criar_marco_com_rede(
    rede_id: str,
    dados: MarcoGovernancaCreate,
    user: dict = Depends(obter_usuario_logado),
    db: Session = Depends(get_db),
) -> MarcoGovernancaResponse:
    return governanca_service.criar_marco(db=db, rede_id=rede_id, dados=dados)


@router.post(
    "/marcos",
    response_model=MarcoGovernancaResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Cadastra um marco na rede padrão (DEPRECATED: use /{rede_id}/marcos)",
    deprecated=True,
)
def criar_marco_padrao(
    dados: MarcoGovernancaCreate,
    response: Response,
    rede_id: str | None = Query(None, description="Identificador da Rede (padrão demo)"),
    user: dict = Depends(obter_usuario_logado),
    db: Session = Depends(get_db),
) -> MarcoGovernancaResponse:
    response.headers["Deprecation"] = "true"
    id_rede = rede_id or settings.CGT_REDE
    verificar_pertencimento_rede(db=db, user=user, rede_id=id_rede)
    return governanca_service.criar_marco(db=db, rede_id=id_rede, dados=dados)


@router.put(
    "/{rede_id}/marcos/{marco_id}",
    response_model=MarcoGovernancaResponse,
    summary="Atualiza status de entrega e percentual de metas (valida >= 80% nos anos 2 e 5)",
)
def atualizar_marco_com_rede(
    rede_id: str,
    marco_id: UUID,
    dados: MarcoGovernancaUpdate,
    user: dict = Depends(obter_usuario_logado),
    db: Session = Depends(get_db),
) -> MarcoGovernancaResponse:
    return governanca_service.atualizar_marco(
        db=db,
        marco_id=marco_id,
        dados=dados,
        rede_id=rede_id,
    )


@router.put(
    "/marcos/{marco_id}",
    response_model=MarcoGovernancaResponse,
    summary="Atualiza status de entrega e percentual de metas direto por ID (DEPRECATED: use /{rede_id}/marcos/{marco_id})",
    deprecated=True,
)
def atualizar_marco_direto(
    marco_id: UUID,
    dados: MarcoGovernancaUpdate,
    response: Response,
    user: dict = Depends(obter_usuario_logado),
    db: Session = Depends(get_db),
) -> MarcoGovernancaResponse:
    response.headers["Deprecation"] = "true"
    return governanca_service.atualizar_marco(
        db=db,
        marco_id=marco_id,
        dados=dados,
    )


# ── 4. Ações de Comunicação (Subdomínio de Governança) ──────────────────────


@router.get(
    "/{rede_id}/comunicacao",
    response_model=list[AcaoComunicacaoResponse],
    summary="Lista ações de comunicação ordenadas por data descrescente (Histórico de Comunicação)",
)
def listar_acoes_comunicacao_com_rede(
    rede_id: str,
    ies: str | None = Query(None, description="Filtrar por IES"),
    tema_id: str | None = Query(None, description="Filtrar por Tema Estratégico"),
    ano: int | None = Query(None, description="Filtrar por ano"),
    user: dict = Depends(obter_usuario_logado),
    db: Session = Depends(get_db),
) -> list[AcaoComunicacaoResponse]:
    """Lista todas as ações de comunicação da rede ordenadas por data decrescente."""
    return governanca_service.listar_acoes_comunicacao(
        db=db, rede_id=rede_id, ies=ies, tema_id=tema_id, ano=ano
    )


@router.get(
    "/comunicacao",
    response_model=list[AcaoComunicacaoResponse],
    summary="Lista ações de comunicação da rede padrão (DEPRECATED: use /{rede_id}/comunicacao)",
    deprecated=True,
)
def listar_acoes_comunicacao_padrao(
    response: Response,
    rede_id: str | None = Query(None, description="Identificador da Rede (padrão demo)"),
    ies: str | None = Query(None, description="Filtrar por IES"),
    tema_id: str | None = Query(None, description="Filtrar por Tema Estratégico"),
    ano: int | None = Query(None, description="Filtrar por ano"),
    user: dict = Depends(obter_usuario_logado),
    db: Session = Depends(get_db),
) -> list[AcaoComunicacaoResponse]:
    response.headers["Deprecation"] = "true"
    id_rede = rede_id or settings.CGT_REDE
    verificar_pertencimento_rede(db=db, user=user, rede_id=id_rede)
    return governanca_service.listar_acoes_comunicacao(
        db=db, rede_id=id_rede, ies=ies, tema_id=tema_id, ano=ano
    )


@router.post(
    "/{rede_id}/comunicacao",
    response_model=AcaoComunicacaoResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Registra nova ação de comunicação da Rede",
)
def criar_acao_comunicacao_com_rede(
    rede_id: str,
    dados: AcaoComunicacaoCreate,
    user: dict = Depends(obter_usuario_logado),
    db: Session = Depends(get_db),
) -> AcaoComunicacaoResponse:
    """Registra uma nova ação de comunicação ou divulgação científica."""
    return governanca_service.criar_acao_comunicacao(db=db, rede_id=rede_id, dados=dados)


@router.post(
    "/comunicacao",
    response_model=AcaoComunicacaoResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Registra nova ação de comunicação na rede padrão (DEPRECATED: use /{rede_id}/comunicacao)",
    deprecated=True,
)
def criar_acao_comunicacao_padrao(
    dados: AcaoComunicacaoCreate,
    response: Response,
    rede_id: str | None = Query(None, description="Identificador da Rede (padrão demo)"),
    user: dict = Depends(obter_usuario_logado),
    db: Session = Depends(get_db),
) -> AcaoComunicacaoResponse:
    response.headers["Deprecation"] = "true"
    id_rede = rede_id or settings.CGT_REDE
    verificar_pertencimento_rede(db=db, user=user, rede_id=id_rede)
    return governanca_service.criar_acao_comunicacao(db=db, rede_id=id_rede, dados=dados)


@router.get(
    "/{rede_id}/comunicacao/{acao_id}",
    response_model=AcaoComunicacaoResponse,
    summary="Obtém ação de comunicação por ID",
)
def obter_acao_comunicacao_com_rede(
    rede_id: str,
    acao_id: UUID,
    user: dict = Depends(obter_usuario_logado),
    db: Session = Depends(get_db),
) -> AcaoComunicacaoResponse:
    return governanca_service.obter_acao_comunicacao(db=db, rede_id=rede_id, acao_id=acao_id)


@router.put(
    "/{rede_id}/comunicacao/{acao_id}",
    response_model=AcaoComunicacaoResponse,
    summary="Atualiza registro de ação de comunicação",
)
def atualizar_acao_comunicacao_com_rede(
    rede_id: str,
    acao_id: UUID,
    dados: AcaoComunicacaoUpdate,
    user: dict = Depends(obter_usuario_logado),
    db: Session = Depends(get_db),
) -> AcaoComunicacaoResponse:
    return governanca_service.atualizar_acao_comunicacao(
        db=db, rede_id=rede_id, acao_id=acao_id, dados=dados
    )


@router.delete(
    "/{rede_id}/comunicacao/{acao_id}",
    status_code=status.HTTP_204_NO_CONTENT,
    summary="Remove registro de ação de comunicação",
)
def deletar_acao_comunicacao_com_rede(
    rede_id: str,
    acao_id: UUID,
    user: dict = Depends(obter_usuario_logado),
    db: Session = Depends(get_db),
):
    governanca_service.deletar_acao_comunicacao(db=db, rede_id=rede_id, acao_id=acao_id)


@router.delete(
    "/comunicacao/{acao_id}",
    status_code=status.HTTP_204_NO_CONTENT,
    summary="Remove registro de ação de comunicação direto por ID (DEPRECATED: use /{rede_id}/comunicacao/{acao_id})",
    deprecated=True,
)
def deletar_acao_comunicacao_direto(
    acao_id: UUID,
    response: Response,
    rede_id: str | None = Query(None, description="Identificador da Rede (padrão demo)"),
    user: dict = Depends(obter_usuario_logado),
    db: Session = Depends(get_db),
):
    response.headers["Deprecation"] = "true"
    id_rede = rede_id or settings.CGT_REDE
    verificar_pertencimento_rede(db=db, user=user, rede_id=id_rede)
    governanca_service.deletar_acao_comunicacao(db=db, rede_id=id_rede, acao_id=acao_id)


# ── 6. Compartilhamento de Infraestrutura entre IES (Edital 7.2.II) ──────────


@router.get(
    "/{rede_id}/compartilhamentos/estatisticas",
    response_model=EstatisticasCompartilhamentoResponse,
    summary="Estatísticas de compartilhamento de infraestrutura entre IES",
)
def obter_estatisticas_compartilhamentos(
    rede_id: str,
    ies: str | None = Query(None, description="Filtrar por IES (cedente ou beneficiária)"),
    tema_id: str | None = Query(None, description="Filtrar por Tema Estratégico"),
    ano: int | None = Query(None, description="Filtrar por ano"),
    user: dict = Depends(obter_usuario_logado),
    db: Session = Depends(get_db),
) -> EstatisticasCompartilhamentoResponse:
    return governanca_service.obter_estatisticas_compartilhamentos(
        db=db, rede_id=rede_id, ies=ies, tema_id=tema_id, ano=ano
    )


@router.get(
    "/{rede_id}/compartilhamentos",
    response_model=list[CompartilhamentoInfraestruturaResponse],
    summary="Lista registros de compartilhamento de infraestrutura entre IES",
)
def listar_compartilhamentos(
    rede_id: str,
    ies: str | None = Query(None, description="Filtrar por IES (cedente ou beneficiária)"),
    tema_id: str | None = Query(None, description="Filtrar por Tema Estratégico"),
    ano: int | None = Query(None, description="Filtrar por ano"),
    user: dict = Depends(obter_usuario_logado),
    db: Session = Depends(get_db),
) -> list[CompartilhamentoInfraestruturaResponse]:
    return governanca_service.listar_compartilhamentos(
        db=db, rede_id=rede_id, ies=ies, tema_id=tema_id, ano=ano
    )


@router.post(
    "/{rede_id}/compartilhamentos",
    response_model=CompartilhamentoInfraestruturaResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Registra compartilhamento de infraestrutura entre IES cedente e beneficiária",
)
def criar_compartilhamento(
    rede_id: str,
    dados: CompartilhamentoInfraestruturaCreate,
    user: dict = Depends(obter_usuario_logado),
    db: Session = Depends(get_db),
) -> CompartilhamentoInfraestruturaResponse:
    return governanca_service.criar_compartilhamento(db=db, rede_id=rede_id, dados=dados)


@router.put(
    "/{rede_id}/compartilhamentos/{item_id}",
    response_model=CompartilhamentoInfraestruturaResponse,
    summary="Atualiza registro de compartilhamento de infraestrutura",
)
def atualizar_compartilhamento(
    rede_id: str,
    item_id: UUID,
    dados: CompartilhamentoInfraestruturaUpdate,
    user: dict = Depends(obter_usuario_logado),
    db: Session = Depends(get_db),
) -> CompartilhamentoInfraestruturaResponse:
    return governanca_service.atualizar_compartilhamento(
        db=db, rede_id=rede_id, item_id=item_id, dados=dados
    )


@router.delete(
    "/{rede_id}/compartilhamentos/{item_id}",
    status_code=status.HTTP_204_NO_CONTENT,
    summary="Remove registro de compartilhamento de infraestrutura",
)
def remover_compartilhamento(
    rede_id: str,
    item_id: UUID,
    user: dict = Depends(obter_usuario_logado),
    db: Session = Depends(get_db),
):
    governanca_service.remover_compartilhamento(db=db, rede_id=rede_id, item_id=item_id)
