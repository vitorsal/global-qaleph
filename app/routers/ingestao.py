# -*- coding: utf-8 -*-
"""
ingestao.py — Router FastAPI para triagem, aprovação e descarte de dados
coletados em `ingestao_institucional` (Sucupira, CAPES Dados Abertos, OpenAlex).
"""

from fastapi import APIRouter, Depends, File, Query, UploadFile
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.security import (
    exigir_escopo_ies,
    exigir_membro_da_rede,
    exigir_papeis,
    resolver_contexto_acesso,
    verificar_pertencimento_rede,
)
from app.schemas.ingestao import (
    AprovarItensRequest,
    AprovarLoteRequest,
    DescartarItensRequest,
    DimensaoIngestao,
    IngestaoListaResponse,
    IngestaoResumoResponse,
    ResultadoTriagemResponse,
)
from app.services import importacao_planilha_service, ingestao_service


router = APIRouter(prefix="/api/ingestao", tags=["Triagem de Ingestão"])

PAPEIS_APROVACAO = (
    "comite_administrativo",
    "comite_gestor",
    "coord_tema",
    "representante_programa",
)


@router.get(
    "/{rede_id}/resumo",
    response_model=IngestaoResumoResponse,
    summary="Resumo por dimensão dos dados coletados aguardando aprovação",
)
def obter_resumo_ingestao_endpoint(
    rede_id: str,
    ies: str | None = Query(None, description="Filtrar por sigla da IES"),
    user: dict = Depends(exigir_membro_da_rede),
    db: Session = Depends(get_db),
) -> IngestaoResumoResponse:
    verificar_pertencimento_rede(db=db, user=user, rede_id=rede_id)
    ctx = resolver_contexto_acesso(db, user, rede_id)
    ies_efetiva = exigir_escopo_ies(ctx, ies)
    return ingestao_service.obter_resumo(db=db, rede_id=rede_id, ies=ies_efetiva)


@router.get(
    "/{rede_id}/itens",
    response_model=IngestaoListaResponse,
    summary="Lista paginada de registros coletados por dimensão",
)
def listar_itens_ingestao_endpoint(
    rede_id: str,
    dimensao: DimensaoIngestao = Query(..., description="Slug da dimensão"),
    status_triagem: str = Query(
        "pendentes",
        description="pendentes | auto_rede | geral_ies | promovido | descartado | todos",
    ),
    ies: str | None = Query(None, description="Filtrar por sigla da IES"),
    categoria: str | None = Query(None, description="Filtrar por categoria da coleta"),
    ano: int | None = Query(None, description="Filtrar por ano de referência"),
    q: str | None = Query(None, description="Busca por título ou PPG"),
    pagina: int = Query(1, ge=1),
    limite: int = Query(25, ge=1, le=100),
    user: dict = Depends(exigir_membro_da_rede),
    db: Session = Depends(get_db),
) -> IngestaoListaResponse:
    verificar_pertencimento_rede(db=db, user=user, rede_id=rede_id)
    ctx = resolver_contexto_acesso(db, user, rede_id)
    ies_efetiva = exigir_escopo_ies(ctx, ies)
    return ingestao_service.listar_itens(
        db=db,
        rede_id=rede_id,
        dimensao=dimensao,
        status_triagem=status_triagem,
        ies=ies_efetiva,
        categoria=categoria,
        ano=ano,
        busca=q,
        pagina=pagina,
        limite=limite,
    )


@router.post(
    "/{rede_id}/aprovar",
    response_model=ResultadoTriagemResponse,
    summary="Aprova e promove registros selecionados para a tabela oficial da dimensão",
)
def aprovar_itens_ingestao_endpoint(
    rede_id: str,
    dados: AprovarItensRequest,
    user: dict = Depends(exigir_papeis(*PAPEIS_APROVACAO)),
    db: Session = Depends(get_db),
) -> ResultadoTriagemResponse:
    ctx = resolver_contexto_acesso(db, user, rede_id)
    ies_escopo = None if ctx.get("ve_tudo") else ctx.get("ies_origem")
    return ingestao_service.aprovar_itens(
        db=db, rede_id=rede_id, dados=dados, escopo_ies=ies_escopo
    )


@router.post(
    "/{rede_id}/aprovar-lote",
    response_model=ResultadoTriagemResponse,
    summary="Aprova em lote (ex.: todos os itens auto_rede da dimensão)",
)
def aprovar_lote_ingestao_endpoint(
    rede_id: str,
    dados: AprovarLoteRequest,
    user: dict = Depends(exigir_papeis(*PAPEIS_APROVACAO)),
    db: Session = Depends(get_db),
) -> ResultadoTriagemResponse:
    ctx = resolver_contexto_acesso(db, user, rede_id)
    ies_escopo = None if ctx.get("ve_tudo") else ctx.get("ies_origem")
    return ingestao_service.aprovar_lote(db=db, rede_id=rede_id, dados=dados, escopo_ies=ies_escopo)


@router.post(
    "/{rede_id}/descartar",
    response_model=ResultadoTriagemResponse,
    summary="Descarta registros coletados que não pertencem à rede",
)
def descartar_itens_ingestao_endpoint(
    rede_id: str,
    dados: DescartarItensRequest,
    user: dict = Depends(exigir_papeis(*PAPEIS_APROVACAO)),
    db: Session = Depends(get_db),
) -> ResultadoTriagemResponse:
    ctx = resolver_contexto_acesso(db, user, rede_id)
    ies_escopo = None if ctx.get("ve_tudo") else ctx.get("ies_origem")
    return ingestao_service.descartar_itens(
        db=db, rede_id=rede_id, ids=dados.ids, escopo_ies=ies_escopo
    )


@router.post(
    "/{rede_id}/importar/{tipo}",
    summary="Importação assistida de planilha CSV/XLSX (linha de base, PPGs ou produções)",
)
async def importar_planilha_endpoint(
    rede_id: str,
    tipo: str,
    arquivo: UploadFile = File(..., description="Planilha .csv ou .xlsx com cabeçalho"),
    somente_validar: bool = Query(
        False, description="Valida todas as linhas sem gravar (pré-visualização)"
    ),
    user: dict = Depends(exigir_papeis(*PAPEIS_APROVACAO)),
    db: Session = Depends(get_db),
) -> dict:
    """Relatório por linha: `importados`, `com_erro` e `erros[{linha, erro}]` (linha 1 = cabeçalho)."""
    ctx = resolver_contexto_acesso(db, user, rede_id)
    ies_escopo = None if ctx.get("ve_tudo") else ctx.get("ies_origem")
    conteudo = await arquivo.read(importacao_planilha_service.TAMANHO_MAX_BYTES + 1)
    linhas = importacao_planilha_service.ler_planilha(arquivo.filename or "", conteudo)
    return importacao_planilha_service.importar(
        db, rede_id, tipo, linhas, ies_escopo=ies_escopo, somente_validar=somente_validar
    )
