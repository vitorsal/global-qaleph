# -*- coding: utf-8 -*-
"""
orcamento.py — Router para gestão orçamentária, repasses, despesas e correções.
"""

from uuid import UUID

from fastapi import APIRouter, Depends, Query, Response, status
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.security import exigir_membro_da_rede, exigir_papeis, obter_usuario_logado
from app.schemas.orcamento import (
    BolsaCotaCreate,
    BolsaCotaResponse,
    BolsaCotaUpdate,
    CatalogoSubrubricaItem,
    CoberturaContrapartidasResponse,
    ContrapartidaCreate,
    ContrapartidaResponse,
    CorrigirDespesaPayload,
    CorrigirLancamentoPayload,
    CorrigirOrcamentoPayload,
    CorrigirRepassePayload,
    DespesaItemResponse,
    DevolucaoCreate,
    DevolucaoResponse,
    DevolucaoUpdate,
    ExecucaoFinanceiraIesItem,
    FapCreate,
    FapResponse,
    OrcamentoCreate,
    OrcamentoEnvelopeCreate,
    OrcamentoEnvelopeUpdate,
    OrcamentoResponse,
    OrcamentoResumo,
    OrcamentoUpdate,
    ParametrosOrcamentariosPayload,
    ParametrosOrcamentariosResponse,
    RegistrarDespesaPayload,
    RegistrarRepassePayload,
    RepasseItemResponse,
    TetoOrcamentarioResponse,
    UsoCartaoResumoResponse,
)
from app.schemas.pedidos import ParecerPrestacaoPayload
from app.services import orcamento_service
from app.services.aprovacao_pedidos import PAPEIS_DECISORES_PLENOS


router = APIRouter(prefix="/api/orcamento", tags=["Orçamento"])

PAPEIS_GESTAO_ORCAMENTO = ("comite_administrativo", "comite_gestor")


@router.get(
    "/catalogo-subrubricas",
    response_model=list[CatalogoSubrubricaItem],
    summary="Lista as 26 subrubricas oficiais do Manual AUXPE (FIN-004)",
)
def listar_catalogo_subrubricas_endpoint(
    db: Session = Depends(get_db),
    user: dict = Depends(obter_usuario_logado),
):
    return orcamento_service.listar_catalogo_subrubricas(db=db)


@router.get(
    "/{rede_id}/teto",
    response_model=TetoOrcamentarioResponse,
    summary="Calcula o teto orçamentário da rede conforme item 14.3 (FIN-002)",
)
def obter_teto_orcamento_endpoint(
    rede_id: str,
    db: Session = Depends(get_db),
    user: dict = Depends(exigir_membro_da_rede),
):
    return orcamento_service.obter_teto_rede(db=db, rede_id=rede_id)


@router.post(
    "/{rede_id}/parametros",
    response_model=ParametrosOrcamentariosResponse,
    summary="Salva parâmetros orçamentários e porte da rede (FIN-002)",
)
def salvar_parametros_orcamento_endpoint(
    rede_id: str,
    payload: ParametrosOrcamentariosPayload,
    db: Session = Depends(get_db),
    user: dict = Depends(exigir_papeis(*PAPEIS_GESTAO_ORCAMENTO)),
):
    return orcamento_service.salvar_parametros_orcamentarios(
        db=db, rede_id=rede_id, payload=payload
    )


@router.get(
    "/{rede_id}/contrapartidas/cobertura",
    response_model=CoberturaContrapartidasResponse,
    summary="Verifica cobertura de contrapartidas por IES (FIN-012)",
)
def obter_cobertura_contrapartidas_endpoint(
    rede_id: str,
    db: Session = Depends(get_db),
    user: dict = Depends(exigir_membro_da_rede),
):
    return orcamento_service.obter_cobertura_contrapartidas(db=db, rede_id=rede_id)


rede_router = APIRouter(prefix="/api/rede", tags=["Orçamento por Rede"])


@router.get(
    "/{rede_id}", response_model=list[OrcamentoResponse], summary="Lista linhas orçamentárias"
)
def listar(
    rede_id: str,
    exercicio: int | None = Query(None, description="Filtrar por ano de exercício financeiro"),
    rubrica: str | None = Query(None, description="Filtrar por rubrica"),
    escopo: str | None = Query(None, description="'tema' ou 'ies'"),
    ies: str | None = Query(None, description="Sigla da IES"),
    tema: str | None = Query(None, description="Nome do tema"),
    tema_id: str | None = Query(None, description="Filtrar por Tema Estratégico (alias)"),
    ano: int | None = Query(None, description="Filtrar por ano (alias)"),
    user: dict = Depends(exigir_membro_da_rede),
    db: Session = Depends(get_db),
) -> list[OrcamentoResponse]:
    """Retorna todas as linhas orçamentárias da rede com filtros opcionais."""
    orcamentos = orcamento_service.listar_orcamentos(
        db=db,
        rede_id=rede_id,
        exercicio=exercicio,
        rubrica=rubrica,
        escopo=escopo,
        ies=ies,
        tema=tema,
        tema_id=tema_id,
        ano=ano,
    )
    return [OrcamentoResponse.model_validate(o) for o in orcamentos]


@router.get(
    "/{rede_id}/resumo", response_model=OrcamentoResumo, summary="Balanço consolidado da rede"
)
def obter_resumo(
    rede_id: str,
    exercicio: int | None = Query(None, description="Exercício financeiro (ou todos se omitido)"),
    ies: str | None = Query(None, description="Filtrar por IES"),
    tema_id: str | None = Query(None, description="Filtrar por Tema Estratégico"),
    ano: int | None = Query(None, description="Filtrar por ano (alias)"),
    user: dict = Depends(exigir_membro_da_rede),
    db: Session = Depends(get_db),
) -> OrcamentoResumo:
    """Calcula o total aprovado, empenhado, executado e saldo remanescente da rede."""
    return orcamento_service.obter_resumo_financeiro(
        db=db, rede_id=rede_id, exercicio=exercicio, ies=ies, tema_id=tema_id, ano=ano
    )


# ── Contrapartidas Institucionais e Aportes das FAPs ────────────────────────


@router.get(
    "/{rede_id}/contrapartidas",
    response_model=list[ContrapartidaResponse],
    summary="Lista contrapartidas institucionais da rede",
)
def listar_contrapartidas(
    rede_id: str,
    exercicio: int | None = Query(None, description="Filtrar por ano de exercício"),
    ies: str | None = Query(None, description="Filtrar por IES"),
    tema_id: str | None = Query(None, description="Filtrar por Tema Estratégico"),
    ano: int | None = Query(None, description="Filtrar por ano (alias)"),
    user: dict = Depends(exigir_membro_da_rede),
    db: Session = Depends(get_db),
) -> list[ContrapartidaResponse]:
    regs = orcamento_service.listar_contrapartidas(
        db=db, rede_id=rede_id, exercicio=exercicio, ies=ies, tema_id=tema_id, ano=ano
    )
    return [ContrapartidaResponse.model_validate(r) for r in regs]


@router.post(
    "/{rede_id}/contrapartidas",
    response_model=ContrapartidaResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Registra contrapartida institucional de uma IES",
)
def criar_contrapartida(
    rede_id: str,
    payload: ContrapartidaCreate,
    user: dict = Depends(exigir_papeis(*PAPEIS_GESTAO_ORCAMENTO)),
    db: Session = Depends(get_db),
) -> ContrapartidaResponse:
    reg = orcamento_service.criar_contrapartida(db=db, rede_id=rede_id, dados=payload)
    return ContrapartidaResponse.model_validate(reg)


@router.put(
    "/{rede_id}/contrapartidas/{contrapartida_id}",
    response_model=ContrapartidaResponse,
    summary="Atualiza uma contrapartida institucional",
)
def atualizar_contrapartida(
    rede_id: str,
    contrapartida_id: UUID,
    payload: ContrapartidaCreate,
    user: dict = Depends(exigir_papeis(*PAPEIS_GESTAO_ORCAMENTO)),
    db: Session = Depends(get_db),
) -> ContrapartidaResponse:
    reg = orcamento_service.atualizar_contrapartida(
        db=db, rede_id=rede_id, contrapartida_id=contrapartida_id, dados=payload
    )
    return ContrapartidaResponse.model_validate(reg)


@router.delete(
    "/{rede_id}/contrapartidas/{contrapartida_id}",
    status_code=status.HTTP_204_NO_CONTENT,
    summary="Remove uma contrapartida institucional",
)
def deletar_contrapartida(
    rede_id: str,
    contrapartida_id: UUID,
    user: dict = Depends(exigir_papeis(*PAPEIS_GESTAO_ORCAMENTO)),
    db: Session = Depends(get_db),
) -> None:
    orcamento_service.deletar_contrapartida(
        db=db, rede_id=rede_id, contrapartida_id=contrapartida_id
    )


@router.post(
    "/{rede_id}/contrapartidas/pre-carregar",
    summary="Pré-carrega as 5 contrapartidas obrigatórias por IES (30 na Rede GAIA)",
)
def pre_carregar_contrapartidas(
    rede_id: str,
    exercicio: int = Query(2026, ge=2000, le=2100, description="Ano de exercício"),
    user: dict = Depends(exigir_papeis(*PAPEIS_GESTAO_ORCAMENTO)),
    db: Session = Depends(get_db),
):
    return orcamento_service.pre_carregar_contrapartidas_gaia(
        db=db, rede_id=rede_id, exercicio=exercicio
    )


@router.get(
    "/{rede_id}/contrapartidas/resumo-gaia",
    summary="Audita cobertura das 30 contrapartidas obrigatórias da Rede GAIA",
)
def obter_resumo_contrapartidas(
    rede_id: str,
    exercicio: int | None = Query(None, description="Filtrar por ano de exercício"),
    user: dict = Depends(exigir_membro_da_rede),
    db: Session = Depends(get_db),
):
    return orcamento_service.obter_resumo_contrapartidas_gaia(
        db=db, rede_id=rede_id, exercicio=exercicio
    )


@router.get(
    "/{rede_id}/contrapartidas/{contrapartida_id}",
    response_model=ContrapartidaResponse,
    summary="Obtém uma contrapartida institucional",
)
def obter_contrapartida(
    rede_id: str,
    contrapartida_id: UUID,
    user: dict = Depends(exigir_membro_da_rede),
    db: Session = Depends(get_db),
) -> ContrapartidaResponse:
    reg = orcamento_service.obter_contrapartida(
        db=db, rede_id=rede_id, contrapartida_id=contrapartida_id
    )
    return ContrapartidaResponse.model_validate(reg)


@router.get(
    "/{rede_id}/faps",
    response_model=list[FapResponse],
    summary="Lista aportes das FAPs vinculados à rede",
)
def listar_faps(
    rede_id: str,
    exercicio: int | None = Query(None, description="Filtrar por ano de exercício"),
    ies: str | None = Query(None, description="Filtrar por IES"),
    tema_id: str | None = Query(None, description="Filtrar por Tema Estratégico"),
    ano: int | None = Query(None, description="Filtrar por ano (alias)"),
    user: dict = Depends(exigir_membro_da_rede),
    db: Session = Depends(get_db),
) -> list[FapResponse]:
    regs = orcamento_service.listar_faps(
        db=db, rede_id=rede_id, exercicio=exercicio, ies=ies, tema_id=tema_id, ano=ano
    )
    return [FapResponse.model_validate(r) for r in regs]


@router.post(
    "/{rede_id}/faps",
    response_model=FapResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Registra aporte financeiro de uma FAP",
)
def criar_fap(
    rede_id: str,
    payload: FapCreate,
    user: dict = Depends(exigir_papeis(*PAPEIS_GESTAO_ORCAMENTO)),
    db: Session = Depends(get_db),
) -> FapResponse:
    reg = orcamento_service.criar_fap(db=db, rede_id=rede_id, dados=payload)
    return FapResponse.model_validate(reg)


@router.get(
    "/{rede_id}/faps/{fap_id}",
    response_model=FapResponse,
    summary="Obtém aporte de FAP por ID",
)
def obter_fap(
    rede_id: str,
    fap_id: UUID,
    user: dict = Depends(exigir_membro_da_rede),
    db: Session = Depends(get_db),
) -> FapResponse:
    reg = orcamento_service.obter_fap(db=db, rede_id=rede_id, fap_id=fap_id)
    return FapResponse.model_validate(reg)


@router.put(
    "/{rede_id}/faps/{fap_id}",
    response_model=FapResponse,
    summary="Atualiza um aporte de FAP",
)
def atualizar_fap(
    rede_id: str,
    fap_id: UUID,
    payload: FapCreate,
    user: dict = Depends(exigir_papeis(*PAPEIS_GESTAO_ORCAMENTO)),
    db: Session = Depends(get_db),
) -> FapResponse:
    reg = orcamento_service.atualizar_fap(db=db, rede_id=rede_id, fap_id=fap_id, dados=payload)
    return FapResponse.model_validate(reg)


@router.delete(
    "/{rede_id}/faps/{fap_id}",
    status_code=status.HTTP_204_NO_CONTENT,
    summary="Remove um aporte de FAP",
)
def deletar_fap(
    rede_id: str,
    fap_id: UUID,
    user: dict = Depends(exigir_papeis(*PAPEIS_GESTAO_ORCAMENTO)),
    db: Session = Depends(get_db),
) -> None:
    orcamento_service.deletar_fap(db=db, rede_id=rede_id, fap_id=fap_id)


# ── Cotas de Bolsas (bolsas_cotas) ─────────────────────────────────────────────


@router.get(
    "/{rede_id}/bolsas-cotas",
    response_model=list[BolsaCotaResponse],
    summary="Lista cotas planejadas de bolsas de mobilidade",
)
def listar_bolsas_cotas(
    rede_id: str,
    ies: str | None = Query(None, description="Filtrar por IES"),
    tema: str | None = Query(None, description="Filtrar por tema"),
    tema_id: str | None = Query(None, description="Filtrar por Tema Estratégico (alias)"),
    ano: int | None = Query(None, description="Filtrar por ano"),
    user: dict = Depends(exigir_membro_da_rede),
    db: Session = Depends(get_db),
) -> list[BolsaCotaResponse]:
    regs = orcamento_service.listar_bolsas_cotas(
        db=db, rede_id=rede_id, ies=ies, tema=tema_id or tema, ano=ano
    )
    return [BolsaCotaResponse.model_validate(r) for r in regs]


@router.post(
    "/{rede_id}/bolsas-cotas",
    response_model=BolsaCotaResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Cadastra nova cota de bolsa",
)
def criar_bolsa_cota(
    rede_id: str,
    payload: BolsaCotaCreate,
    user: dict = Depends(exigir_papeis(*PAPEIS_GESTAO_ORCAMENTO)),
    db: Session = Depends(get_db),
) -> BolsaCotaResponse:
    reg = orcamento_service.criar_bolsa_cota(db=db, rede_id=rede_id, dados=payload)
    return BolsaCotaResponse.model_validate(reg)


@router.get(
    "/{rede_id}/bolsas-cotas/{cota_id}",
    response_model=BolsaCotaResponse,
    summary="Obtém detalhes de uma cota de bolsa",
)
def obter_bolsa_cota(
    rede_id: str,
    cota_id: UUID,
    user: dict = Depends(exigir_membro_da_rede),
    db: Session = Depends(get_db),
) -> BolsaCotaResponse:
    reg = orcamento_service.obter_bolsa_cota(db=db, rede_id=rede_id, cota_id=cota_id)
    return BolsaCotaResponse.model_validate(reg)


@router.put(
    "/{rede_id}/bolsas-cotas/{cota_id}",
    response_model=BolsaCotaResponse,
    summary="Atualiza uma cota de bolsa",
)
def atualizar_bolsa_cota(
    rede_id: str,
    cota_id: UUID,
    payload: BolsaCotaUpdate,
    user: dict = Depends(exigir_papeis(*PAPEIS_GESTAO_ORCAMENTO)),
    db: Session = Depends(get_db),
) -> BolsaCotaResponse:
    reg = orcamento_service.atualizar_bolsa_cota(
        db=db, rede_id=rede_id, cota_id=cota_id, dados=payload
    )
    return BolsaCotaResponse.model_validate(reg)


@router.delete(
    "/{rede_id}/bolsas-cotas/{cota_id}",
    status_code=status.HTTP_204_NO_CONTENT,
    summary="Remove uma cota de bolsa",
)
def remover_bolsa_cota(
    rede_id: str,
    cota_id: UUID,
    user: dict = Depends(exigir_papeis(*PAPEIS_GESTAO_ORCAMENTO)),
    db: Session = Depends(get_db),
) -> None:
    orcamento_service.remover_bolsa_cota(db=db, rede_id=rede_id, cota_id=cota_id)


@router.get(
    "/{rede_id}/despesas",
    response_model=list[DespesaItemResponse],
    summary="Lista despesas da rede com filtros globais",
)
def listar_despesas(
    rede_id: str,
    ies: str | None = Query(None, description="Filtrar por IES"),
    tema_id: str | None = Query(None, description="Filtrar por Tema Estratégico"),
    ano: int | None = Query(None, description="Filtrar por ano/exercício"),
    user: dict = Depends(exigir_membro_da_rede),
    db: Session = Depends(get_db),
) -> list[dict]:
    return orcamento_service.listar_despesas_rede(
        db=db, rede_id=rede_id, ies=ies, tema_id=tema_id, ano=ano
    )


@router.get(
    "/{rede_id}/despesas/{despesa_id}",
    response_model=DespesaItemResponse,
    summary="Obtém despesa da rede por ID",
)
def obter_despesa(
    rede_id: str,
    despesa_id: UUID,
    user: dict = Depends(exigir_membro_da_rede),
    db: Session = Depends(get_db),
) -> dict:
    return orcamento_service.obter_despesa_rede(db=db, rede_id=rede_id, despesa_id=despesa_id)


@router.get(
    "/{rede_id}/repasses",
    response_model=list[RepasseItemResponse],
    summary="Lista repasses da rede com filtros globais",
)
def listar_repasses(
    rede_id: str,
    ies: str | None = Query(None, description="Filtrar por IES"),
    tema_id: str | None = Query(None, description="Filtrar por Tema Estratégico"),
    ano: int | None = Query(None, description="Filtrar por ano"),
    user: dict = Depends(exigir_membro_da_rede),
    db: Session = Depends(get_db),
) -> list[dict]:
    return orcamento_service.listar_repasses_rede(
        db=db, rede_id=rede_id, ies=ies, tema_id=tema_id, ano=ano
    )


@router.get(
    "/{rede_id}/uso-cartao",
    response_model=UsoCartaoResumoResponse,
    summary="Monitora limites diários e mensais do Cartão BB Pesquisa/CAPES (vw_uso_cartao_dia_mes — F-07)",
)
def obter_uso_cartao_endpoint(
    rede_id: str,
    repasse_id: str | None = Query(None, description="Filtrar por UUID do repasse"),
    mes: str | None = Query(None, description="Filtrar por mês de referência (YYYY-MM)"),
    user: dict = Depends(exigir_membro_da_rede),
    db: Session = Depends(get_db),
) -> UsoCartaoResumoResponse:
    return orcamento_service.obter_uso_cartao(
        db=db, rede_id=rede_id, repasse_id=repasse_id, mes=mes
    )


@router.get(
    "/{rede_id}/execucao-financeira-ies",
    response_model=list[ExecucaoFinanceiraIesItem],
    summary="Analítico de execução financeira, contrapartidas e FAPs por IES (vw_analitico_execucao_financeira_ies — K-03)",
)
def obter_execucao_financeira_ies_endpoint(
    rede_id: str,
    ies: str | None = Query(None, description="Filtrar por IES"),
    user: dict = Depends(exigir_membro_da_rede),
    db: Session = Depends(get_db),
) -> list[ExecucaoFinanceiraIesItem]:
    return orcamento_service.obter_execucao_financeira_ies(db=db, rede_id=rede_id, ies=ies)


# ── Devoluções via GRU (Form 9.11) ───────────────────────────────────────────


@router.get(
    "/{rede_id}/devolucoes",
    response_model=list[DevolucaoResponse],
    summary="Lista devoluções GRU (Form 9.11)",
)
def listar_devolucoes(
    rede_id: str,
    orcamento_id: str | None = Query(None),
    repasse_id: UUID | None = Query(None),
    exercicio: int | None = Query(None),
    user: dict = Depends(exigir_membro_da_rede),
    db: Session = Depends(get_db),
):
    return orcamento_service.listar_devolucoes(db, rede_id, orcamento_id, repasse_id, exercicio)


@router.post(
    "/{rede_id}/devolucoes",
    response_model=DevolucaoResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Registra devolução GRU (Form 9.11)",
)
def criar_devolucao(
    rede_id: str,
    dados: DevolucaoCreate,
    user: dict = Depends(exigir_papeis(*PAPEIS_GESTAO_ORCAMENTO)),
    db: Session = Depends(get_db),
):
    return orcamento_service.criar_devolucao(db, rede_id, dados, user)


@router.put(
    "/{rede_id}/devolucoes/{devolucao_id}",
    response_model=DevolucaoResponse,
    summary="Atualiza devolução GRU (Form 9.11)",
)
def atualizar_devolucao(
    rede_id: str,
    devolucao_id: UUID,
    dados: DevolucaoUpdate,
    user: dict = Depends(exigir_papeis(*PAPEIS_GESTAO_ORCAMENTO)),
    db: Session = Depends(get_db),
):
    return orcamento_service.atualizar_devolucao(db, rede_id, devolucao_id, dados, user)


@router.get(
    "/{rede_id}/{orcamento_id}",
    response_model=OrcamentoResponse,
    summary="Obtém linha orçamentária",
)
def obter(
    rede_id: str,
    orcamento_id: str,
    user: dict = Depends(exigir_membro_da_rede),
    db: Session = Depends(get_db),
) -> OrcamentoResponse:
    """Recupera detalhes de uma linha orçamentária específica."""
    orcamento = orcamento_service.obter_orcamento(db=db, rede_id=rede_id, orcamento_id=orcamento_id)
    return OrcamentoResponse.model_validate(orcamento)


@router.post(
    "/{rede_id}",
    response_model=OrcamentoResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Cria ou atualiza linha orçamentária",
)
def criar(
    rede_id: str,
    payload: OrcamentoCreate,
    user: dict = Depends(exigir_papeis(*PAPEIS_GESTAO_ORCAMENTO)),
    db: Session = Depends(get_db),
) -> OrcamentoResponse:
    """Cadastra uma nova dotação orçamentária com chave canônica estável."""
    orcamento = orcamento_service.criar_orcamento(db=db, rede_id=rede_id, dados=payload, user=user)
    return OrcamentoResponse.model_validate(orcamento)


@router.put(
    "/{rede_id}/{orcamento_id}",
    response_model=OrcamentoResponse,
    summary="Atualiza linha orçamentária",
)
def atualizar(
    rede_id: str,
    orcamento_id: str,
    payload: OrcamentoUpdate,
    user: dict = Depends(exigir_papeis(*PAPEIS_GESTAO_ORCAMENTO)),
    db: Session = Depends(get_db),
) -> OrcamentoResponse:
    """Aplica alterações parciais nos valores ou metadados da linha orçamentária."""
    orcamento = orcamento_service.atualizar_orcamento(
        db=db,
        rede_id=rede_id,
        orcamento_id=orcamento_id,
        dados=payload,
        user=user,
    )
    return OrcamentoResponse.model_validate(orcamento)


@router.delete("/{rede_id}/{orcamento_id}", summary="Exclui linha orçamentária")
def deletar(
    rede_id: str,
    orcamento_id: str,
    user: dict = Depends(exigir_papeis(*PAPEIS_GESTAO_ORCAMENTO)),
    db: Session = Depends(get_db),
):
    """Exclui uma linha orçamentária da rede."""
    orcamento_service.deletar_orcamento(
        db=db, rede_id=rede_id, orcamento_id=orcamento_id, user=user
    )
    return {"ok": True, "mensagem": f"Linha orçamentária '{orcamento_id}' excluída com sucesso."}


@router.post(
    "/{rede_id}/pedidos/{pedido_id}/parecer-prestacao",
    summary="Parecer da prestação de contas (Form 9.10): consolida executado e baixa a reserva",
)
def parecer_prestacao(
    rede_id: str,
    pedido_id: str,
    payload: ParecerPrestacaoPayload,
    user: dict = Depends(exigir_papeis(*PAPEIS_DECISORES_PLENOS)),
    db: Session = Depends(get_db),
):
    return orcamento_service.registrar_parecer_prestacao(db, rede_id, pedido_id, payload, user)


# ── Execução Financeira (registrarRepasse, registrarDespesa, corrigirLancamento) ──


@router.post("/{rede_id}/registrar-repasse", summary="Registra repasse AUXPE/TED")
def registrar_repasse(
    rede_id: str,
    payload: RegistrarRepassePayload,
    user: dict = Depends(exigir_papeis(*PAPEIS_GESTAO_ORCAMENTO)),
    db: Session = Depends(get_db),
):
    """Registra instrumento de repasse com vigência, parcelas e cronograma de desembolso."""
    return orcamento_service.registrar_repasse(
        db=db, rede=rede_id, payload=payload.model_dump(), user=user
    )


@router.post("/{rede_id}/registrar-despesa", summary="Registra despesa realizada")
def registrar_despesa(
    rede_id: str,
    payload: RegistrarDespesaPayload,
    user: dict = Depends(
        exigir_papeis(*PAPEIS_GESTAO_ORCAMENTO, "coord_tema", "responsavel_plano_acao")
    ),
    db: Session = Depends(get_db),
):
    """Registra gasto com validação completa: vigência, saldo, pendências."""
    dados = payload.model_dump()
    dados["rede"] = dados.get("rede") or rede_id
    return orcamento_service.registrar_despesa(db=db, rede=rede_id, payload=dados, user=user)


@router.post(
    "/{rede_id}/orcamentos/{orcamento_id}/corrigir", summary="Corrige dotação orçamentária (tipado)"
)
def corrigir_orcamento(
    rede_id: str,
    orcamento_id: str,
    payload: CorrigirOrcamentoPayload,
    user: dict = Depends(exigir_membro_da_rede),
    db: Session = Depends(get_db),
):
    """Endpoint tipado para correção auditável de linha orçamentária."""
    campos = payload.model_dump(exclude_unset=True, exclude={"motivo"})
    return orcamento_service.corrigir_lancamento(
        db=db,
        rede=rede_id,
        payload={
            "rede": rede_id,
            "colecao": "orcamento",
            "id": orcamento_id,
            "motivo": payload.motivo,
            "campos": campos,
        },
        user=user,
    )


@router.post(
    "/{rede_id}/repasses/{repasse_id}/corrigir", summary="Corrige repasse financeiro (tipado)"
)
def corrigir_repasse(
    rede_id: str,
    repasse_id: str,
    payload: CorrigirRepassePayload,
    user: dict = Depends(exigir_membro_da_rede),
    db: Session = Depends(get_db),
):
    """Endpoint tipado para correção auditável de repasse financeiro."""
    campos = payload.model_dump(exclude_unset=True, exclude={"motivo"})
    return orcamento_service.corrigir_lancamento(
        db=db,
        rede=rede_id,
        payload={
            "rede": rede_id,
            "colecao": "repasses",
            "id": repasse_id,
            "motivo": payload.motivo,
            "campos": campos,
        },
        user=user,
    )


@router.post(
    "/{rede_id}/despesas/{despesa_id}/corrigir", summary="Corrige ou cancela despesa (tipado)"
)
def corrigir_despesa(
    rede_id: str,
    despesa_id: str,
    payload: CorrigirDespesaPayload,
    user: dict = Depends(exigir_membro_da_rede),
    db: Session = Depends(get_db),
):
    """Endpoint tipado para correção ou cancelamento auditável de despesa."""
    campos = payload.model_dump(
        exclude_unset=True, exclude={"motivo", "cancelar", "permitir_estouro"}
    )
    return orcamento_service.corrigir_lancamento(
        db=db,
        rede=rede_id,
        payload={
            "rede": rede_id,
            "colecao": "despesas",
            "id": despesa_id,
            "motivo": payload.motivo,
            "cancelar": payload.cancelar,
            "permitir_estouro": payload.permitir_estouro,
            "campos": campos,
        },
        user=user,
    )


@router.post(
    "/{rede_id}/corrigir-lancamento",
    summary="Corrige lançamento com motivo (DEPRECATED: use /{rede_id}/orcamentos|repasses|despesas/{id}/corrigir)",
    deprecated=True,
)
def corrigir_lancamento(
    rede_id: str,
    payload: CorrigirLancamentoPayload,
    response: Response,
    user: dict = Depends(exigir_membro_da_rede),
    db: Session = Depends(get_db),
):
    """Correção auditável: campos corrigíveis por coleção, motivo obrigatório, trilha preservada."""
    response.headers["Deprecation"] = "true"
    return orcamento_service.corrigir_lancamento(
        db=db, rede=rede_id, payload=payload.model_dump(), user=user
    )


# ── Envelopes orçamentários por rede ──────────────────────────────────────────


@rede_router.get("/{rede_id}/orcamentos", summary="Lista envelopes orçamentários da rede")
def listar_envelopes(
    rede_id: str,
    ies: str | None = Query(None, description="Filtrar por IES"),
    tema_id: str | None = Query(None, description="Filtrar por Tema Estratégico"),
    ano: int | None = Query(None, description="Filtrar por ano"),
    db: Session = Depends(get_db),
    user: dict = Depends(exigir_membro_da_rede),
):
    itens = orcamento_service.listar_orcamentos_envelope(db=db, rede_id=rede_id)
    if ies and ies.strip() and ies.strip().lower() not in ("todos", "todas"):
        ies_low = ies.strip().lower()
        itens = [i for i in itens if str(i.get("ies") or "").strip().lower() == ies_low]
    if tema_id and tema_id.strip() and tema_id.strip().lower() not in ("todos", "todas"):
        from app.services.filtros_service import buscar_tema_por_ref

        tema_obj = buscar_tema_por_ref(db, rede_id, tema_id)
        if not tema_obj:
            return []
        uuid_str = str(tema_obj.id).lower()
        nome_low = tema_obj.nome.strip().lower()
        itens = [
            i
            for i in itens
            if str(i.get("tema_id") or "").strip().lower() == uuid_str
            or str(i.get("tema") or "").strip().lower() == nome_low
        ]
    if ano is not None:
        itens = [i for i in itens if i.get("exercicio") == ano or i.get("ano") == ano]
    return itens


@rede_router.post(
    "/{rede_id}/orcamentos",
    status_code=status.HTTP_201_CREATED,
    summary="Cria envelope orçamentário",
)
def criar_envelope(
    rede_id: str,
    payload: OrcamentoEnvelopeCreate,
    db: Session = Depends(get_db),
    user: dict = Depends(exigir_papeis(*PAPEIS_GESTAO_ORCAMENTO)),
):
    return orcamento_service.criar_orcamento_envelope(
        db=db, rede_id=rede_id, dados=payload, user=user
    )


@rede_router.put("/{rede_id}/orcamentos/{orcamento_id}", summary="Atualiza envelope orçamentário")
def atualizar_envelope(
    rede_id: str,
    orcamento_id: str,
    payload: OrcamentoEnvelopeUpdate,
    db: Session = Depends(get_db),
    user: dict = Depends(exigir_papeis(*PAPEIS_GESTAO_ORCAMENTO)),
):
    return orcamento_service.atualizar_orcamento_envelope(
        db=db, rede_id=rede_id, envelope_id=orcamento_id, dados=payload, user=user
    )


@rede_router.delete(
    "/{rede_id}/orcamentos/{orcamento_id}",
    status_code=status.HTTP_204_NO_CONTENT,
    summary="Remove envelope orçamentário",
)
def excluir_envelope(
    rede_id: str,
    orcamento_id: str,
    db: Session = Depends(get_db),
    user: dict = Depends(exigir_papeis(*PAPEIS_GESTAO_ORCAMENTO)),
):
    orcamento_service.excluir_orcamento_envelope(db=db, rede_id=rede_id, envelope_id=orcamento_id)
