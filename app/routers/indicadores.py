# -*- coding: utf-8 -*-
"""
indicadores.py — Router para Indicadores de Dimensão e Baselines (Anexo III CAPES).
"""

from uuid import UUID

from fastapi import APIRouter, Depends, Query, status
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.security import exigir_membro_da_rede
from app.schemas.indicadores import (
    AgregadoOdsPoliticaResponse,
    AssimetriaRegionalItem,
    CoberturaDistribuicaoEquitativaResponse,
    ConsolidadoTemaItem,
    CumprimentoMetasMarcoResponse,
    DefinirMetaPayload,
    DimensaoBaselineCreate,
    DimensaoBaselineItemCreate,
    DimensaoBaselineItemResponse,
    DimensaoBaselineItemUpdate,
    DimensaoBaselineResponse,
    DimensaoBaselineUpdate,
    DimensaoIndicadorCreate,
    DimensaoIndicadorResponse,
    DimensaoIndicadorUpdate,
    PainelConsolidadoResponse,
    ResumoAlertasMetasResponse,
    ResumoDimensoesResponse,
)
from app.services import indicadores_service


router = APIRouter(prefix="/api/indicadores", tags=["Indicadores e Metas"])


@router.get(
    "/{rede_id}/equidade-ppg",
    summary="Retorna distribuição equitativa ponderada por PPGs por IES (MET-13)",
)
def obter_equidade_ppg_ies_endpoint(
    rede_id: str,
    db: Session = Depends(get_db),
    user: dict = Depends(exigir_membro_da_rede),
):
    return indicadores_service.obter_equidade_ppg_ies(db=db, rede_id=rede_id)


@router.get(
    "/{rede_id}/cobertura-item-14-5",
    response_model=CoberturaDistribuicaoEquitativaResponse,
    summary="Verifica cobertura equitativa por IES em missões e bolsas (FIN-009 / vw_cobertura_beneficiarios_ies)",
)
def obter_cobertura_item_14_5_endpoint(
    rede_id: str,
    db: Session = Depends(get_db),
    user: dict = Depends(exigir_membro_da_rede),
):
    return indicadores_service.obter_cobertura_item_14_5(db=db, rede_id=rede_id)


@router.get(
    "/{rede_id}/cobertura-beneficiarios-ies",
    summary="Cobertura analítica de beneficiários por IES e Tema (vw_cobertura_beneficiarios_ies — K-02)",
)
def obter_cobertura_beneficiarios_ies_endpoint(
    rede_id: str,
    ies: str | None = Query(None, description="Filtrar por IES"),
    tema_id: str | None = Query(None, description="Filtrar por Tema Estratégico"),
    db: Session = Depends(get_db),
    user: dict = Depends(exigir_membro_da_rede),
):
    return indicadores_service.obter_cobertura_beneficiarios_ies(
        db=db, rede_id=rede_id, ies=ies, tema_id=tema_id
    )


@router.get(
    "/{rede_id}/cumprimento-metas/{marco}",
    response_model=CumprimentoMetasMarcoResponse,
    summary="Retorna cumprimento de metas no marco avaliativo com recorte opcional por tema (MET-001 / M-01)",
)
def obter_cumprimento_metas_marco_endpoint(
    rede_id: str,
    marco: str,
    tema_id: str | None = Query(None, description="Filtrar por Tema Estratégico (M-01)"),
    db: Session = Depends(get_db),
    user: dict = Depends(exigir_membro_da_rede),
):
    return indicadores_service.obter_cumprimento_metas_marco(
        db=db, rede_id=rede_id, marco=marco, tema_id=tema_id
    )


@router.get(
    "/{rede_id}/por-ods",
    response_model=AgregadoOdsPoliticaResponse,
    summary="Agrega temas e ações por ODS (MET-001)",
)
def agregar_por_ods_endpoint(
    rede_id: str,
    db: Session = Depends(get_db),
    user: dict = Depends(exigir_membro_da_rede),
):
    return indicadores_service.agregar_por_ods(db=db, rede_id=rede_id)


@router.get(
    "/{rede_id}/por-politica",
    response_model=AgregadoOdsPoliticaResponse,
    summary="Agrega temas e ações por política pública (MET-001)",
)
def agregar_por_politica_endpoint(
    rede_id: str,
    db: Session = Depends(get_db),
    user: dict = Depends(exigir_membro_da_rede),
):
    return indicadores_service.agregar_por_politica(db=db, rede_id=rede_id)


# ── Dimensão Indicador ─────────────────────────────────────────────────────


@router.get(
    "/{rede_id}",
    response_model=list[DimensaoIndicadorResponse],
    summary="Lista indicadores de dimensão",
)
def listar_indicadores(
    rede_id: str,
    dim: int | None = Query(None, description="Filtrar por dimensão (1-7)"),
    ies: str | None = Query(None, description="Filtrar por IES"),
    tipo: str | None = Query(None, description="'quantitativo', 'qualitativo', 'binario'"),
    tema_id: str | None = Query(None, description="Filtrar por Tema Estratégico"),
    ano: int | None = Query(None, description="Filtrar por ano"),
    user: dict = Depends(exigir_membro_da_rede),
    db: Session = Depends(get_db),
) -> list[DimensaoIndicadorResponse]:
    """Retorna indicadores das dimensões CAPES da rede com filtros opcionais."""
    indicadores = indicadores_service.listar_indicadores(
        db=db, rede_id=rede_id, dim=dim, ies=ies, tipo=tipo, tema_id=tema_id, ano=ano
    )
    return [DimensaoIndicadorResponse.model_validate(i) for i in indicadores]


@router.get(
    "/{rede_id}/alertas/metas-80",
    response_model=ResumoAlertasMetasResponse,
    summary="Monitoramento de metas CAPES (limiar de 80% nos marcos de 2 e 5 anos)",
)
def obter_alertas_metas(
    rede_id: str,
    ies: str | None = Query(None, description="Filtrar por IES"),
    tema_id: str | None = Query(None, description="Filtrar por Tema Estratégico"),
    ano: int | None = Query(None, description="Filtrar por ano"),
    user: dict = Depends(exigir_membro_da_rede),
    db: Session = Depends(get_db),
):
    """Retorna o diagnóstico de conformidade com o limiar de 80% de cumprimento das metas."""
    return indicadores_service.obter_resumo_alertas_metas(
        db=db, rede_id=rede_id, ies=ies, tema_id=tema_id, ano=ano
    )


@router.get(
    "/{rede_id}/painel-consolidado",
    response_model=PainelConsolidadoResponse,
    summary="Painel analítico consolidado (Onda 4 — SSOT relacional)",
)
def obter_painel_consolidado(
    rede_id: str,
    ies: str | None = Query(None, description="Filtrar por IES"),
    tema_id: str | None = Query(None, description="Filtrar por Tema Estratégico"),
    ano: int | None = Query(None, description="Filtrar por ano"),
    brics_excludente: bool = Query(
        False, description="Quando true, exclui países BRICS dos blocos geográficos padrão (DIM-06)"
    ),
    user: dict = Depends(exigir_membro_da_rede),
    db: Session = Depends(get_db),
):
    return indicadores_service.obter_painel_consolidado(
        db=db,
        rede_id=rede_id,
        ies=ies,
        tema_id=tema_id,
        ano=ano,
        brics_excludente=brics_excludente,
    )


@router.get(
    "/{rede_id}/assimetrias-regionais",
    response_model=list[AssimetriaRegionalItem],
    summary="Redução de assimetrias regionais por IES (Baseline 2017-2024 vs Execução)",
)
def obter_assimetrias_regionais(
    rede_id: str,
    ies: str | None = Query(None, description="Filtrar por IES"),
    user: dict = Depends(exigir_membro_da_rede),
    db: Session = Depends(get_db),
):
    return indicadores_service.obter_assimetrias_regionais(db=db, rede_id=rede_id, ies=ies)


@router.get(
    "/{rede_id}/por-tema",
    response_model=list[ConsolidadoTemaItem],
    summary="Consolidado analítico por Tema Estratégico",
)
def obter_consolidado_temas(
    rede_id: str,
    tema_id: str | None = Query(None, description="Filtrar por Tema Estratégico"),
    user: dict = Depends(exigir_membro_da_rede),
    db: Session = Depends(get_db),
):
    return indicadores_service.obter_consolidado_temas(db=db, rede_id=rede_id, tema_id=tema_id)


@router.get(
    "/{rede_id}/resumo-dimensoes",
    response_model=ResumoDimensoesResponse,
    summary="Resumo analítico agregado das 7 Dimensões (D1-D7) e Regra 80%",
)
def obter_resumo_dimensoes(
    rede_id: str,
    ies: str | None = Query(None, description="Filtrar por IES"),
    tema_id: str | None = Query(None, description="Filtrar por Tema Estratégico"),
    ano: int | None = Query(None, description="Filtrar por ano"),
    user: dict = Depends(exigir_membro_da_rede),
    db: Session = Depends(get_db),
):
    return indicadores_service.obter_resumo_dimensoes(
        db=db, rede_id=rede_id, ies=ies, tema_id=tema_id, ano=ano
    )


# ── Dimensão Baseline ──────────────────────────────────────────────────────


@router.get(
    "/{rede_id}/baseline-items",
    summary="Lista itens normalizados de linha de base (dimensao_baseline_item, DIM-008)",
)
def listar_baseline_items(
    rede_id: str,
    ies: str | None = Query(None, description="Filtrar por IES"),
    dimensao: int | None = Query(None, ge=1, le=7, description="Filtrar por dimensão 1–7"),
    user: dict = Depends(exigir_membro_da_rede),
    db: Session = Depends(get_db),
) -> list[dict]:
    from app.models.indicadores import DimensaoBaselineItem

    query = db.query(DimensaoBaselineItem).filter(DimensaoBaselineItem.rede_id == rede_id)
    if ies:
        query = query.filter(DimensaoBaselineItem.ies == ies)
    if dimensao is not None:
        query = query.filter(DimensaoBaselineItem.dimensao == dimensao)
    itens = query.order_by(
        DimensaoBaselineItem.ies,
        DimensaoBaselineItem.dimensao,
        DimensaoBaselineItem.ano_referencia,
    ).all()
    return [indicadores_service._serializar_baseline_item(it) for it in itens]


@router.get(
    "/{rede_id}/baseline-items/{item_id}",
    response_model=DimensaoBaselineItemResponse,
    summary="Obtém um item normalizado de linha de base (S-06)",
)
def obter_baseline_item(
    rede_id: str,
    item_id: UUID,
    user: dict = Depends(exigir_membro_da_rede),
    db: Session = Depends(get_db),
):
    return indicadores_service.obter_baseline_item(db=db, rede_id=rede_id, item_id=item_id)


@router.post(
    "/{rede_id}/baseline-items",
    response_model=DimensaoBaselineItemResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Cadastra item normalizado de linha de base (S-06)",
)
def criar_baseline_item(
    rede_id: str,
    payload: DimensaoBaselineItemCreate,
    user: dict = Depends(exigir_membro_da_rede),
    db: Session = Depends(get_db),
):
    return indicadores_service.criar_baseline_item(db=db, rede_id=rede_id, dados=payload)


@router.put(
    "/{rede_id}/baseline-items/{item_id}",
    response_model=DimensaoBaselineItemResponse,
    summary="Atualiza item normalizado de linha de base (S-06)",
)
def atualizar_baseline_item(
    rede_id: str,
    item_id: UUID,
    payload: DimensaoBaselineItemUpdate,
    user: dict = Depends(exigir_membro_da_rede),
    db: Session = Depends(get_db),
):
    return indicadores_service.atualizar_baseline_item(
        db=db, rede_id=rede_id, item_id=item_id, dados=payload
    )


@router.delete(
    "/{rede_id}/baseline-items/{item_id}",
    status_code=status.HTTP_204_NO_CONTENT,
    summary="Remove item normalizado de linha de base (S-06)",
)
def deletar_baseline_item(
    rede_id: str,
    item_id: UUID,
    user: dict = Depends(exigir_membro_da_rede),
    db: Session = Depends(get_db),
):
    indicadores_service.deletar_baseline_item(db=db, rede_id=rede_id, item_id=item_id)


@router.get(
    "/{rede_id}/baselines", response_model=list[DimensaoBaselineResponse], summary="Lista baselines"
)
def listar_baselines(
    rede_id: str,
    ies: str | None = Query(None, description="Filtrar por IES"),
    user: dict = Depends(exigir_membro_da_rede),
    db: Session = Depends(get_db),
) -> list[DimensaoBaselineResponse]:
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
    user: dict = Depends(exigir_membro_da_rede),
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
    user: dict = Depends(exigir_membro_da_rede),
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
    user: dict = Depends(exigir_membro_da_rede),
    db: Session = Depends(get_db),
) -> DimensaoBaselineResponse:
    """Aplica alterações parciais em um baseline existente."""
    bl = indicadores_service.atualizar_baseline(
        db=db, rede_id=rede_id, baseline_id=baseline_id, dados=payload
    )
    return DimensaoBaselineResponse.model_validate(bl)


@router.delete("/{rede_id}/baselines/{baseline_id}", summary="Exclui baseline")
def deletar_baseline(
    rede_id: str,
    baseline_id: str,
    user: dict = Depends(exigir_membro_da_rede),
    db: Session = Depends(get_db),
):
    """Exclui um registro de baseline."""
    indicadores_service.deletar_baseline(db=db, rede_id=rede_id, baseline_id=baseline_id)
    return {"ok": True, "mensagem": f"Baseline '{baseline_id}' excluído com sucesso."}


@router.get(
    "/{rede_id}/{indicador_id}",
    response_model=DimensaoIndicadorResponse,
    summary="Obtém um indicador",
)
def obter_indicador(
    rede_id: str,
    indicador_id: str,
    user: dict = Depends(exigir_membro_da_rede),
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
    user: dict = Depends(exigir_membro_da_rede),
    db: Session = Depends(get_db),
) -> DimensaoIndicadorResponse:
    """Cadastra um novo indicador de dimensão para a rede."""
    ind = indicadores_service.criar_indicador(db=db, rede_id=rede_id, dados=payload)
    return DimensaoIndicadorResponse.model_validate(ind)


@router.put(
    "/{rede_id}/{indicador_id}",
    response_model=DimensaoIndicadorResponse,
    summary="Atualiza indicador",
)
def atualizar_indicador(
    rede_id: str,
    indicador_id: str,
    payload: DimensaoIndicadorUpdate,
    user: dict = Depends(exigir_membro_da_rede),
    db: Session = Depends(get_db),
) -> DimensaoIndicadorResponse:
    """Aplica alterações parciais em um indicador existente."""
    ind = indicadores_service.atualizar_indicador(
        db=db, rede_id=rede_id, indicador_id=indicador_id, dados=payload
    )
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
    user: dict = Depends(exigir_membro_da_rede),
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
    user: dict = Depends(exigir_membro_da_rede),
    db: Session = Depends(get_db),
):
    """Exclui um indicador de dimensão."""
    indicadores_service.deletar_indicador(db=db, rede_id=rede_id, indicador_id=indicador_id)
    return {"ok": True, "mensagem": f"Indicador '{indicador_id}' excluído com sucesso."}
