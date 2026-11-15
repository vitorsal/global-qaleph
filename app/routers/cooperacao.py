# -*- coding: utf-8 -*-
"""
cooperacao.py — Router FastAPI para a Dimensão 2: Cooperação e Visibilidade Internacional.
Endpoints para:
1. Parcerias e Acordos de Cooperação (sem upload obrigatório de PDF).
2. Cotutela e Dupla Titulação (computados por PPG e com contagem de alunos).
3. Produção Intelectual Relevante com travas de Edital (máximo 3 por tema e teto da rede).
"""

from uuid import UUID

from fastapi import APIRouter, Depends, Query, status
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.security import obter_usuario_logado
from app.schemas.cooperacao import (
    AcordoCooperacaoCreate,
    AcordoCooperacaoResponse,
    AcordoCooperacaoUpdate,
    BancaInternacionalCreate,
    BancaInternacionalResponse,
    BancaInternacionalUpdate,
    CotutelaDuplaTitulacaoCreate,
    CotutelaDuplaTitulacaoResponse,
    CotutelaDuplaTitulacaoUpdate,
    EstatisticasAcordosResponse,
    EstatisticasProducoesDestaqueResponse,
    ProducaoDestaqueCreate,
    ProducaoDestaqueResponse,
    ProducaoDestaqueUpdate,
    ResumoCotutelasResponse,
)
from app.services import cooperacao_service


router = APIRouter(prefix="/api/cooperacao", tags=["Cooperação e Visibilidade Internacional"])


# ── 1. Parcerias e Acordos de Cooperação ────────────────────────────────────


@router.get(
    "/{rede_id}/acordos/estatisticas",
    response_model=EstatisticasAcordosResponse,
    summary="Estatísticas consolidadas de parcerias e acordos",
)
def obter_estatisticas_acordos(
    rede_id: str,
    ies: str | None = Query(None, description="Filtrar por IES"),
    tema_id: str | None = Query(None, description="Filtrar por Tema Estratégico"),
    ano: int | None = Query(None, description="Filtrar por ano"),
    user: dict = Depends(obter_usuario_logado),
    db: Session = Depends(get_db),
) -> EstatisticasAcordosResponse:
    """Retorna totais de acordos por região geográfica, tipo de parceria e IES."""
    return cooperacao_service.obter_estatisticas_acordos(
        db=db, rede_id=rede_id, ies=ies, tema_id=tema_id, ano=ano
    )


@router.get(
    "/{rede_id}/acordos",
    response_model=list[AcordoCooperacaoResponse],
    summary="Lista acordos e parcerias internacionais",
)
def listar_acordos(
    rede_id: str,
    instituicao_id: str | None = Query(None, description="Filtrar por IES"),
    regiao_geografica: str | None = Query(
        None, description="Filtrar por região (AFRICA, AMERICA_NORTE, etc.)"
    ),
    tipo_parceria: str | None = Query(
        None, description="Filtrar por tipo (ACADEMICA_CIENTIFICA, MULTISSETORIAL_INOVACAO)"
    ),
    tema_id: str | None = Query(None, description="Filtrar por Tema Estratégico"),
    ies: str | None = Query(None, description="Filtrar por IES (alias)"),
    ano: int | None = Query(None, description="Filtrar por ano"),
    user: dict = Depends(obter_usuario_logado),
    db: Session = Depends(get_db),
) -> list[AcordoCooperacaoResponse]:
    """Lista instrumentos de cooperação cadastrados institucionalmente (sem exigência de PDF)."""
    return cooperacao_service.listar_acordos(
        db=db,
        rede_id=rede_id,
        instituicao_id=instituicao_id,
        regiao_geografica=regiao_geografica,
        tipo_parceria=tipo_parceria,
        tema_id=tema_id,
        ies=ies,
        ano=ano,
    )


@router.get(
    "/{rede_id}/acordos/{acordo_id}",
    response_model=AcordoCooperacaoResponse,
    summary="Obtém detalhes de um acordo específico",
)
def obter_acordo(
    rede_id: str,
    acordo_id: UUID,
    user: dict = Depends(obter_usuario_logado),
    db: Session = Depends(get_db),
) -> AcordoCooperacaoResponse:
    return cooperacao_service.obter_acordo(db=db, rede_id=rede_id, acordo_id=acordo_id)


@router.post(
    "/{rede_id}/acordos",
    response_model=AcordoCooperacaoResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Cadastra nova parceria ou acordo internacional",
)
def criar_acordo(
    rede_id: str,
    dados: AcordoCooperacaoCreate,
    user: dict = Depends(obter_usuario_logado),
    db: Session = Depends(get_db),
) -> AcordoCooperacaoResponse:
    """Cadastro inicial cadastral de acordo/parceria internacional, sem obrigatoriedade de anexos em PDF."""
    return cooperacao_service.criar_acordo(db=db, rede_id=rede_id, dados=dados)


@router.put(
    "/{rede_id}/acordos/{acordo_id}",
    response_model=AcordoCooperacaoResponse,
    summary="Atualiza dados de um acordo existente",
)
def atualizar_acordo(
    rede_id: str,
    acordo_id: UUID,
    dados: AcordoCooperacaoUpdate,
    user: dict = Depends(obter_usuario_logado),
    db: Session = Depends(get_db),
) -> AcordoCooperacaoResponse:
    return cooperacao_service.atualizar_acordo(
        db=db, rede_id=rede_id, acordo_id=acordo_id, dados=dados
    )


@router.delete(
    "/{rede_id}/acordos/{acordo_id}",
    status_code=status.HTTP_204_NO_CONTENT,
    summary="Remove uma parceria/acordo",
)
def deletar_acordo(
    rede_id: str,
    acordo_id: UUID,
    user: dict = Depends(obter_usuario_logado),
    db: Session = Depends(get_db),
) -> None:
    cooperacao_service.deletar_acordo(db=db, rede_id=rede_id, acordo_id=acordo_id)


# Aliases para retrocompatibilidade com frontend (/parcerias)
@router.get(
    "/{rede_id}/parcerias", response_model=list[AcordoCooperacaoResponse], include_in_schema=False
)
def listar_parcerias_alias(
    rede_id: str,
    instituicao_id: str | None = Query(None),
    regiao_geografica: str | None = Query(None),
    tipo_parceria: str | None = Query(None),
    tema_id: str | None = Query(None),
    ies: str | None = Query(None),
    ano: int | None = Query(None),
    user: dict = Depends(obter_usuario_logado),
    db: Session = Depends(get_db),
):
    return listar_acordos(
        rede_id, instituicao_id, regiao_geografica, tipo_parceria, tema_id, ies, ano, user, db
    )


@router.post(
    "/{rede_id}/parcerias",
    response_model=AcordoCooperacaoResponse,
    status_code=status.HTTP_201_CREATED,
    include_in_schema=False,
)
def criar_parceria_alias(
    rede_id: str,
    dados: AcordoCooperacaoCreate,
    user: dict = Depends(obter_usuario_logado),
    db: Session = Depends(get_db),
):
    return criar_acordo(rede_id, dados, user, db)


# ── 2. Cotutela e Dupla Titulação ───────────────────────────────────────────


@router.get(
    "/{rede_id}/cotutelas/resumo-ppg",
    response_model=ResumoCotutelasResponse,
    summary="Resumo consolidado de cotutelas e dupla titulação por PPG",
)
def obter_resumo_cotutelas(
    rede_id: str,
    ies: str | None = Query(None, description="Filtrar por IES"),
    tema_id: str | None = Query(None, description="Filtrar por Tema Estratégico"),
    ano: int | None = Query(None, description="Filtrar por ano"),
    user: dict = Depends(obter_usuario_logado),
    db: Session = Depends(get_db),
) -> ResumoCotutelasResponse:
    """Calcula e agrega programas e discentes beneficiados por PPG (linha de base 2017-2024 vs execução >=2026)."""
    return cooperacao_service.obter_resumo_cotutelas(
        db=db, rede_id=rede_id, ies=ies, tema_id=tema_id, ano=ano
    )


@router.get(
    "/{rede_id}/cotutelas",
    response_model=list[CotutelaDuplaTitulacaoResponse],
    summary="Lista registros de cotutela e dupla titulação",
)
def listar_cotutelas(
    rede_id: str,
    ppg_id: str | None = Query(None, description="Filtrar por PPG"),
    tipo_titulacao: str | None = Query(
        None, description="Filtrar por 'COTUTELA' ou 'DUPLA_TITULACAO'"
    ),
    ano_referencia: int | None = Query(None, description="Filtrar por ano"),
    ies: str | None = Query(None, description="Filtrar por IES"),
    tema_id: str | None = Query(None, description="Filtrar por Tema Estratégico"),
    ano: int | None = Query(None, description="Filtrar por ano (alias)"),
    user: dict = Depends(obter_usuario_logado),
    db: Session = Depends(get_db),
) -> list[CotutelaDuplaTitulacaoResponse]:
    return cooperacao_service.listar_cotutelas(
        db=db,
        rede_id=rede_id,
        ppg_id=ppg_id,
        tipo_titulacao=tipo_titulacao,
        ano_referencia=ano_referencia,
        ies=ies,
        tema_id=tema_id,
        ano=ano,
    )


@router.get(
    "/{rede_id}/cotutelas/{cotutela_id}",
    response_model=CotutelaDuplaTitulacaoResponse,
    summary="Obtém detalhes de uma titulação conjunta",
)
def obter_cotutela(
    rede_id: str,
    cotutela_id: UUID,
    user: dict = Depends(obter_usuario_logado),
    db: Session = Depends(get_db),
) -> CotutelaDuplaTitulacaoResponse:
    return cooperacao_service.obter_cotutela(db=db, rede_id=rede_id, cotutela_id=cotutela_id)


@router.post(
    "/{rede_id}/cotutelas",
    response_model=CotutelaDuplaTitulacaoResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Cadastra registro de cotutela ou dupla titulação por PPG",
)
def criar_cotutela(
    rede_id: str,
    dados: CotutelaDuplaTitulacaoCreate,
    user: dict = Depends(obter_usuario_logado),
    db: Session = Depends(get_db),
) -> CotutelaDuplaTitulacaoResponse:
    return cooperacao_service.criar_cotutela(db=db, rede_id=rede_id, dados=dados)


@router.put(
    "/{rede_id}/cotutelas/{cotutela_id}",
    response_model=CotutelaDuplaTitulacaoResponse,
    summary="Atualiza registro de cotutela ou dupla titulação",
)
def atualizar_cotutela(
    rede_id: str,
    cotutela_id: UUID,
    dados: CotutelaDuplaTitulacaoUpdate,
    user: dict = Depends(obter_usuario_logado),
    db: Session = Depends(get_db),
) -> CotutelaDuplaTitulacaoResponse:
    return cooperacao_service.atualizar_cotutela(
        db=db, rede_id=rede_id, cotutela_id=cotutela_id, dados=dados
    )


@router.delete(
    "/{rede_id}/cotutelas/{cotutela_id}",
    status_code=status.HTTP_204_NO_CONTENT,
    summary="Remove registro de cotutela ou dupla titulação",
)
def deletar_cotutela(
    rede_id: str,
    cotutela_id: UUID,
    user: dict = Depends(obter_usuario_logado),
    db: Session = Depends(get_db),
) -> None:
    cooperacao_service.deletar_cotutela(db=db, rede_id=rede_id, cotutela_id=cotutela_id)


# ── 3. Produção Intelectual Relevante (Com Travas de Edital) ────────────────


@router.get(
    "/{rede_id}/producoes-destaque/estatisticas",
    response_model=EstatisticasProducoesDestaqueResponse,
    summary="Verifica o teto global da rede e distribuição das produções por tema",
)
def obter_estatisticas_producoes(
    rede_id: str,
    ies: str | None = Query(None, description="Filtrar por IES"),
    tema_id: str | None = Query(None, description="Filtrar por Tema Estratégico"),
    ano: int | None = Query(None, description="Filtrar por ano"),
    user: dict = Depends(obter_usuario_logado),
    db: Session = Depends(get_db),
) -> EstatisticasProducoesDestaqueResponse:
    """Retorna os limites calculados (60 + qtd_associadas * 6, faixa 60-90) e o uso atual."""
    return cooperacao_service.obter_estatisticas_producoes(
        db=db, rede_id=rede_id, ies=ies, tema_id=tema_id, ano=ano
    )


@router.get(
    "/{rede_id}/producoes-destaque",
    response_model=list[ProducaoDestaqueResponse],
    summary="Lista produções intelectuais em destaque",
)
def listar_producoes(
    rede_id: str,
    tema_id: str | None = Query(None, description="Filtrar por Tema Estratégico"),
    instituicao_id: str | None = Query(None, description="Filtrar por IES indicante"),
    is_impacto_nao_academico: bool | None = Query(
        None, description="Filtrar por impacto multissetorial"
    ),
    ies: str | None = Query(None, description="Filtrar por IES (alias)"),
    ano: int | None = Query(None, description="Filtrar por ano"),
    user: dict = Depends(obter_usuario_logado),
    db: Session = Depends(get_db),
) -> list[ProducaoDestaqueResponse]:
    return cooperacao_service.listar_producoes(
        db=db,
        rede_id=rede_id,
        tema_id=tema_id,
        instituicao_id=instituicao_id,
        is_impacto_nao_academico=is_impacto_nao_academico,
        ies=ies,
        ano=ano,
    )


@router.get(
    "/{rede_id}/producoes-destaque/{producao_id}",
    response_model=ProducaoDestaqueResponse,
    summary="Obtém detalhes de uma produção em destaque",
)
def obter_producao(
    rede_id: str,
    producao_id: UUID,
    user: dict = Depends(obter_usuario_logado),
    db: Session = Depends(get_db),
) -> ProducaoDestaqueResponse:
    return cooperacao_service.obter_producao(db=db, rede_id=rede_id, producao_id=producao_id)


@router.post(
    "/{rede_id}/producoes-destaque",
    response_model=ProducaoDestaqueResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Cadastra produção intelectual em destaque com travas de edital",
)
def criar_producao(
    rede_id: str,
    dados: ProducaoDestaqueCreate,
    user: dict = Depends(obter_usuario_logado),
    db: Session = Depends(get_db),
) -> ProducaoDestaqueResponse:
    """
    Cadastra uma produção em destaque respeitando:
    - Máximo de 3 produções por Tema Estratégico.
    - Teto global da Rede calculado por 60 + (qtd_associadas * 6), faixa de 60 a 90.
    """
    return cooperacao_service.criar_producao(db=db, rede_id=rede_id, dados=dados)


@router.put(
    "/{rede_id}/producoes-destaque/{producao_id}",
    response_model=ProducaoDestaqueResponse,
    summary="Atualiza uma produção em destaque existente",
)
def atualizar_producao(
    rede_id: str,
    producao_id: UUID,
    dados: ProducaoDestaqueUpdate,
    user: dict = Depends(obter_usuario_logado),
    db: Session = Depends(get_db),
) -> ProducaoDestaqueResponse:
    return cooperacao_service.atualizar_producao(
        db=db, rede_id=rede_id, producao_id=producao_id, dados=dados
    )


@router.delete(
    "/{rede_id}/producoes-destaque/{producao_id}",
    status_code=status.HTTP_204_NO_CONTENT,
    summary="Remove uma produção em destaque",
)
def deletar_producao(
    rede_id: str,
    producao_id: UUID,
    user: dict = Depends(obter_usuario_logado),
    db: Session = Depends(get_db),
) -> None:
    cooperacao_service.deletar_producao(db=db, rede_id=rede_id, producao_id=producao_id)


# ── 4. Bancas com Participação Internacional ────────────────────────────────


@router.get(
    "/{rede_id}/bancas",
    response_model=list[BancaInternacionalResponse],
    summary="Lista bancas com participação internacional",
)
def listar_bancas(
    rede_id: str,
    ppg_id: str | None = Query(None, description="Filtrar por PPG"),
    nivel: str | None = Query(None, description="Filtrar por nível ('Mestrado' ou 'Doutorado')"),
    ies: str | None = Query(None, description="Filtrar por IES"),
    tema_id: str | None = Query(None, description="Filtrar por Tema Estratégico"),
    ano: int | None = Query(None, description="Filtrar por ano"),
    user: dict = Depends(obter_usuario_logado),
    db: Session = Depends(get_db),
) -> list[BancaInternacionalResponse]:
    return cooperacao_service.listar_bancas(
        db=db, rede_id=rede_id, ppg_id=ppg_id, nivel=nivel, ies=ies, tema_id=tema_id, ano=ano
    )


@router.post(
    "/{rede_id}/bancas",
    response_model=BancaInternacionalResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Registra banca com participação de membro estrangeiro",
)
def criar_banca(
    rede_id: str,
    dados: BancaInternacionalCreate,
    user: dict = Depends(obter_usuario_logado),
    db: Session = Depends(get_db),
) -> BancaInternacionalResponse:
    return cooperacao_service.criar_banca(db=db, rede_id=rede_id, dados=dados)


@router.put(
    "/{rede_id}/bancas/{banca_id}",
    response_model=BancaInternacionalResponse,
    summary="Atualiza registro de banca internacional",
)
def atualizar_banca(
    rede_id: str,
    banca_id: UUID,
    dados: BancaInternacionalUpdate,
    user: dict = Depends(obter_usuario_logado),
    db: Session = Depends(get_db),
) -> BancaInternacionalResponse:
    return cooperacao_service.atualizar_banca(
        db=db, rede_id=rede_id, banca_id=banca_id, dados=dados
    )


@router.delete(
    "/{rede_id}/bancas/{banca_id}",
    status_code=status.HTTP_204_NO_CONTENT,
    summary="Remove registro de banca internacional",
)
def deletar_banca(
    rede_id: str,
    banca_id: UUID,
    user: dict = Depends(obter_usuario_logado),
    db: Session = Depends(get_db),
) -> None:
    cooperacao_service.deletar_banca(db=db, rede_id=rede_id, banca_id=banca_id)
