# -*- coding: utf-8 -*-
"""
producoes.py — Router FastAPI para a dimensão: Produção Intelectual e Tecnológica.
Endpoints em modo de Gestão e Acompanhamento da Execução (registros ilimitados).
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
    verificar_pertencimento_rede,
)
from app.schemas.producoes import (
    ArtigosPaginadosResponse,
    ComparativoBasesResponse,
    ConsolidadoDiagnosticoResponse,
    CotasAnexoIIResponse,
    DistribuicaoProducaoResponse,
    EstatisticasProducoesResponse,
    EvolucaoAnualResponse,
    ProducaoIntelectualCreate,
    ProducaoIntelectualResponse,
    ProducaoIntelectualUpdate,
    PropriedadeIntelectualCreate,
    PropriedadeIntelectualResponse,
    PropriedadeIntelectualUpdate,
    TabelasScopusResponse,
)
from app.services import producoes_service


router = APIRouter(prefix="/api/producoes", tags=["Produção Intelectual e Tecnológica"])

PAPEIS_ESCRITA_PRODUCOES = (
    "comite_administrativo",
    "comite_gestor",
    "coord_tema",
    "representante_programa",
)


# ── 1. Estatísticas, Consolidado e Artigos da Linha de Base ──────────────────


@router.get(
    "/{rede_id}/consolidado-diagnostico",
    response_model=ConsolidadoDiagnosticoResponse,
    summary="Tabela consolidada de evidências da linha de base (2017 a 2026+)",
)
def obter_consolidado_diagnostico_endpoint(
    rede_id: str,
    ies: str | None = Query(None, description="Filtrar por IES"),
    tema_id: str | None = Query(None, description="Filtrar por Tema Estratégico"),
    ano: int | None = Query(None, description="Filtrar por ano"),
    user: dict = Depends(exigir_membro_da_rede),
    db: Session = Depends(get_db),
) -> ConsolidadoDiagnosticoResponse:
    """Retorna dados agregados das publicações Scopus por IES e totais gerais da rede."""
    verificar_pertencimento_rede(db=db, user=user, rede_id=rede_id)
    return producoes_service.obter_consolidado_diagnostico(
        db=db, rede_id=rede_id, ies=ies, tema_id=tema_id, ano=ano
    )


@router.get(
    "/{rede_id}/evolucao-anual",
    response_model=EvolucaoAnualResponse,
    summary="Série temporal de evolução anual (2017 a 2026+) da Rede e por IES",
)
def obter_evolucao_anual_endpoint(
    rede_id: str,
    ies: str | None = Query(None, description="Filtrar por IES"),
    tema_id: str | None = Query(None, description="Filtrar por Tema Estratégico"),
    ano: int | None = Query(None, description="Filtrar por ano"),
    user: dict = Depends(exigir_membro_da_rede),
    db: Session = Depends(get_db),
) -> EvolucaoAnualResponse:
    """Retorna a evolução ano a ano do volume, coautoria internacional e nota D6."""
    verificar_pertencimento_rede(db=db, user=user, rede_id=rede_id)
    return producoes_service.obter_evolucao_anual(
        db=db, rede_id=rede_id, ies=ies, tema_id=tema_id, ano=ano
    )


@router.get(
    "/{rede_id}/resumo-painel",
    summary="Resumo consolidado ultraleve para o Painel Geral (substitui download de 44MB)",
)
def obter_resumo_painel_endpoint(
    rede_id: str,
    ies: str | None = Query(None, description="Filtrar por IES"),
    tema_id: str | None = Query(None, description="Filtrar por Tema Estratégico"),
    ano: int | None = Query(None, description="Filtrar por ano"),
    user: dict = Depends(exigir_membro_da_rede),
    db: Session = Depends(get_db),
) -> dict:
    """Retorna métricas agregadas ultraleves (<1KB) para o card de Produção do Painel Geral."""
    verificar_pertencimento_rede(db=db, user=user, rede_id=rede_id)
    return producoes_service.obter_resumo_painel(
        db=db, rede_id=rede_id, ies=ies, tema_id=tema_id, ano=ano
    )


@router.get(
    "/{rede_id}/artigos",
    response_model=ArtigosPaginadosResponse,
    summary="Lista paginada e filtrada de artigos Scopus da linha de base",
)
def listar_artigos_endpoint(
    rede_id: str,
    pagina: int = Query(1, ge=1, description="Número da página (1-indexed)"),
    limite: int = Query(15, ge=1, le=100, description="Quantidade por página (padrão: 15)"),
    ies: str | None = Query(None, description="Filtrar por sigla da IES"),
    tema_id: str | None = Query(None, description="Filtrar por Tema Estratégico"),
    ano: str | None = Query(None, description="Filtrar por ano (2017 a 2026+)"),
    coautoria_int: bool | None = Query(None, description="Apenas com coautoria internacional"),
    busca: str | None = Query(None, description="Busca textual por título"),
    user: dict = Depends(exigir_membro_da_rede),
    db: Session = Depends(get_db),
) -> ArtigosPaginadosResponse:
    """Retorna artigos Scopus da linha de base de forma paginada para performance no frontend."""
    verificar_pertencimento_rede(db=db, user=user, rede_id=rede_id)
    return producoes_service.listar_artigos_scopus(
        db=db,
        rede_id=rede_id,
        pagina=pagina,
        limite=limite,
        ies=ies,
        tema_id=tema_id,
        ano=ano,
        coautoria_int=coautoria_int,
        busca=busca,
    )


@router.get(
    "/{rede_id}/cotas-anexo-ii",
    response_model=CotasAnexoIIResponse,
    summary="Cotas da amostra diagnóstico e destaques por Tema/IES (vw_cota_producao_intelectual — K-01)",
)
def obter_cotas_anexo_ii_endpoint(
    rede_id: str,
    ies: str | None = Query(None, description="Filtrar por IES"),
    tema_id: str | None = Query(None, description="Filtrar por Tema Estratégico"),
    user: dict = Depends(exigir_membro_da_rede),
    db: Session = Depends(get_db),
) -> CotasAnexoIIResponse:
    return producoes_service.obter_cotas_producao_intelectual(
        db=db, rede_id=rede_id, ies=ies, tema_id=tema_id
    )


@router.get(
    "/{rede_id}/tabelas-scopus",
    response_model=TabelasScopusResponse,
    summary="Tabelas analíticas de artigos Scopus (Totais gerais, Resumo por IES e Ano × IES)",
)
def obter_tabelas_scopus_endpoint(
    rede_id: str,
    ies: str | None = Query(None, description="Filtrar por IES"),
    ano: int | None = Query(None, description="Filtrar por ano"),
    user: dict = Depends(exigir_membro_da_rede),
    db: Session = Depends(get_db),
) -> TabelasScopusResponse:
    verificar_pertencimento_rede(db=db, user=user, rede_id=rede_id)
    return producoes_service.obter_tabelas_scopus(db=db, rede_id=rede_id, ies=ies, ano=ano)


@router.get(
    "/{rede_id}/comparativo-bases",
    response_model=ComparativoBasesResponse,
    summary="Comparação de totais gerais por base (Scopus, OpenAlex, Sucupira)",
)
def obter_comparativo_bases_endpoint(
    rede_id: str,
    user: dict = Depends(exigir_membro_da_rede),
    db: Session = Depends(get_db),
) -> ComparativoBasesResponse:
    verificar_pertencimento_rede(db=db, user=user, rede_id=rede_id)
    return producoes_service.obter_comparativo_bases(db=db, rede_id=rede_id)


@router.get(
    "/{rede_id}/distribuicao",
    response_model=DistribuicaoProducaoResponse,
    summary="Distribuição agregada de países e tipos de produção da D6",
)
def obter_distribuicao_endpoint(
    rede_id: str,
    ies: str | None = Query(None, description="Filtrar por IES"),
    tema_id: str | None = Query(None, description="Filtrar por Tema Estratégico"),
    ano: int | None = Query(None, description="Filtrar por ano"),
    user: dict = Depends(exigir_membro_da_rede),
    db: Session = Depends(get_db),
) -> DistribuicaoProducaoResponse:
    verificar_pertencimento_rede(db=db, user=user, rede_id=rede_id)
    return producoes_service.obter_distribuicao_producoes(
        db=db, rede_id=rede_id, ies=ies, tema_id=tema_id, ano=ano
    )


@router.get(
    "/{rede_id}/estatisticas",
    response_model=EstatisticasProducoesResponse,
    summary="Métricas consolidadas de produção e conformidade CAPES",
)
def obter_estatisticas(
    rede_id: str,
    ies: str | None = Query(None, description="Filtrar por IES"),
    tema_id: str | None = Query(None, description="Filtrar por Tema Estratégico"),
    ano: int | None = Query(None, description="Filtrar por ano"),
    user: dict = Depends(exigir_membro_da_rede),
    db: Session = Depends(get_db),
) -> EstatisticasProducoesResponse:
    """
    Retorna métricas agrupadas por fase do projeto, categoria, produções de destaque
    e percentual de cumprimento da menção obrigatória de crédito da CAPES na fase de execução.
    """
    return producoes_service.obter_estatisticas_producoes(
        db=db, rede_id=rede_id, ies=ies, tema_id=tema_id, ano=ano
    )


# ── 2. Gestão de Produções Intelectuais ──────────────────────────────────────


@router.get(
    "/{rede_id}",
    response_model=list[ProducaoIntelectualResponse],
    summary="Lista produções intelectuais e tecnológicas",
)
def listar_producoes(
    rede_id: str,
    fase_projeto: str | None = Query(
        None, description="Filtrar por fase: 'DIAGNOSTICO_2017_2024' ou 'EXECUCAO_VIGENCIA'"
    ),
    categoria: str | None = Query(
        None,
        description="Filtrar por categoria: 'CIENTIFICA', 'TECNOLOGICA', 'IMPACTO_SOCIEDADE', 'DIVULGACAO'",
    ),
    instituicao_id: str | None = Query(None, description="Filtrar por IES de origem"),
    tema_id: str | None = Query(None, description="Filtrar por Tema Estratégico"),
    is_destaque_impacto: bool | None = Query(
        None, description="Filtrar por destaque de impacto na sociedade"
    ),
    possui_credito_capes: bool | None = Query(
        None, description="Filtrar por menção de agradecimento à CAPES"
    ),
    ies: str | None = Query(None, description="Filtrar por IES (alias)"),
    ano: int | None = Query(None, description="Filtrar por ano"),
    fonte_dados: str | None = Query(None, description="Filtrar por origem: 'manual', 'scopus'"),
    limite: int | None = Query(None, ge=1, le=5000, description="Limite opcional de registros"),
    user: dict = Depends(exigir_membro_da_rede),
    db: Session = Depends(get_db),
) -> list[ProducaoIntelectualResponse]:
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
        ies=ies,
        ano=ano,
        fonte_dados=fonte_dados,
        limite=limite,
    )


# ── Propriedade Intelectual (propriedade_intelectual) ──────────────────────────


@router.get(
    "/{rede_id}/propriedade-intelectual",
    response_model=list[PropriedadeIntelectualResponse],
    summary="Lista ativos de propriedade intelectual da rede",
)
def listar_propriedade_intelectual(
    rede_id: str,
    ies: str | None = Query(None, description="Filtrar por IES"),
    tema_id: str | None = Query(None, description="Filtrar por Tema Estratégico"),
    ano: int | None = Query(None, description="Filtrar por ano"),
    user: dict = Depends(exigir_membro_da_rede),
    db: Session = Depends(get_db),
) -> list[PropriedadeIntelectualResponse]:
    regs = producoes_service.listar_propriedade_intelectual(
        db=db, rede_id=rede_id, ies=ies, tema_id=tema_id, ano=ano
    )
    return [PropriedadeIntelectualResponse.model_validate(r) for r in regs]


@router.post(
    "/{rede_id}/propriedade-intelectual",
    response_model=PropriedadeIntelectualResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Cadastra novo ativo de propriedade intelectual",
)
def criar_propriedade_intelectual(
    rede_id: str,
    dados: PropriedadeIntelectualCreate,
    user: dict = Depends(exigir_papeis(*PAPEIS_ESCRITA_PRODUCOES)),
    db: Session = Depends(get_db),
) -> PropriedadeIntelectualResponse:
    ctx = resolver_contexto_acesso(db, user, rede_id)
    exigir_escopo_ies(ctx, getattr(dados, "ies", None) or getattr(dados, "instituicao_id", None))
    reg = producoes_service.criar_propriedade_intelectual(db=db, rede_id=rede_id, dados=dados)
    return PropriedadeIntelectualResponse.model_validate(reg)


@router.get(
    "/{rede_id}/propriedade-intelectual/{pi_id}",
    response_model=PropriedadeIntelectualResponse,
    summary="Obtém detalhes de um ativo de propriedade intelectual",
)
def obter_propriedade_intelectual(
    rede_id: str,
    pi_id: UUID,
    user: dict = Depends(exigir_membro_da_rede),
    db: Session = Depends(get_db),
) -> PropriedadeIntelectualResponse:
    reg = producoes_service.obter_propriedade_intelectual(db=db, rede_id=rede_id, pi_id=pi_id)
    return PropriedadeIntelectualResponse.model_validate(reg)


@router.put(
    "/{rede_id}/propriedade-intelectual/{pi_id}",
    response_model=PropriedadeIntelectualResponse,
    summary="Atualiza um ativo de propriedade intelectual",
)
def atualizar_propriedade_intelectual(
    rede_id: str,
    pi_id: UUID,
    dados: PropriedadeIntelectualUpdate,
    user: dict = Depends(exigir_papeis(*PAPEIS_ESCRITA_PRODUCOES)),
    db: Session = Depends(get_db),
) -> PropriedadeIntelectualResponse:
    ctx = resolver_contexto_acesso(db, user, rede_id)
    atual = producoes_service.obter_propriedade_intelectual(db=db, rede_id=rede_id, pi_id=pi_id)
    exigir_escopo_ies(ctx, getattr(atual, "ies", None) or getattr(atual, "instituicao_id", None))
    exigir_escopo_ies(ctx, getattr(dados, "ies", None) or getattr(dados, "instituicao_id", None))
    reg = producoes_service.atualizar_propriedade_intelectual(
        db=db, rede_id=rede_id, pi_id=pi_id, dados=dados
    )
    return PropriedadeIntelectualResponse.model_validate(reg)


@router.delete(
    "/{rede_id}/propriedade-intelectual/{pi_id}",
    status_code=status.HTTP_204_NO_CONTENT,
    summary="Remove um ativo de propriedade intelectual",
)
def remover_propriedade_intelectual(
    rede_id: str,
    pi_id: UUID,
    user: dict = Depends(exigir_papeis(*PAPEIS_ESCRITA_PRODUCOES)),
    db: Session = Depends(get_db),
) -> None:
    ctx = resolver_contexto_acesso(db, user, rede_id)
    atual = producoes_service.obter_propriedade_intelectual(db=db, rede_id=rede_id, pi_id=pi_id)
    exigir_escopo_ies(ctx, getattr(atual, "ies", None) or getattr(atual, "instituicao_id", None))
    producoes_service.remover_propriedade_intelectual(db=db, rede_id=rede_id, pi_id=pi_id)


@router.get(
    "/{rede_id}/{producao_id}",
    response_model=ProducaoIntelectualResponse,
    summary="Obtém detalhes de uma produção intelectual específica",
)
def obter_producao(
    rede_id: str,
    producao_id: UUID,
    user: dict = Depends(exigir_membro_da_rede),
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
    user: dict = Depends(exigir_papeis(*PAPEIS_ESCRITA_PRODUCOES)),
    db: Session = Depends(get_db),
) -> ProducaoIntelectualResponse:
    """
    Cadastra produção intelectual/tecnológica exigindo dados mínimos obrigatórios,
    sem qualquer trava ou limite de quantidade para acompanhamento contínuo da execução.
    """
    ctx = resolver_contexto_acesso(db, user, rede_id)
    exigir_escopo_ies(ctx, getattr(dados, "ies", None) or getattr(dados, "instituicao_id", None))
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
    user: dict = Depends(exigir_papeis(*PAPEIS_ESCRITA_PRODUCOES)),
    db: Session = Depends(get_db),
) -> ProducaoIntelectualResponse:
    ctx = resolver_contexto_acesso(db, user, rede_id)
    atual = producoes_service.obter_producao(db=db, rede_id=rede_id, producao_id=producao_id)
    ies_atual = getattr(atual, "instituicao_id", None) or getattr(atual, "ies", None)
    exigir_escopo_ies(ctx, ies_atual)
    exigir_escopo_ies(ctx, getattr(dados, "ies", None) or getattr(dados, "instituicao_id", None))
    return producoes_service.atualizar_producao(
        db=db, rede_id=rede_id, producao_id=producao_id, dados=dados
    )


@router.delete(
    "/{rede_id}/{producao_id}",
    status_code=status.HTTP_204_NO_CONTENT,
    summary="Remove uma produção intelectual",
)
def deletar_producao(
    rede_id: str,
    producao_id: UUID,
    user: dict = Depends(exigir_papeis(*PAPEIS_ESCRITA_PRODUCOES)),
    db: Session = Depends(get_db),
) -> None:
    ctx = resolver_contexto_acesso(db, user, rede_id)
    atual = producoes_service.obter_producao(db=db, rede_id=rede_id, producao_id=producao_id)
    ies_atual = getattr(atual, "instituicao_id", None) or getattr(atual, "ies", None)
    exigir_escopo_ies(ctx, ies_atual)
    producoes_service.deletar_producao(db=db, rede_id=rede_id, producao_id=producao_id)
