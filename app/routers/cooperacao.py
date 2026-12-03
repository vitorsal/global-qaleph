# -*- coding: utf-8 -*-
"""
cooperacao.py — Router FastAPI para a Dimensão 2: Cooperação e Visibilidade Internacional.
Endpoints para:
1. Parcerias e Acordos de Cooperação (sem upload obrigatório de PDF).
2. Cotutela e Dupla Titulação (computados por PPG e com contagem de alunos).
3. Produção Intelectual Relevante com travas de Edital (máximo 3 por tema e teto da rede).
"""

from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.security import (
    exigir_escopo_ies,
    exigir_membro_da_rede,
    exigir_papeis,
    resolver_contexto_acesso,
)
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
    EstatisticasProjetosCooperacaoResponse,
    EstatisticasRedesInternacionaisResponse,
    EstatisticasVisibilidadeInternacionalResponse,
    ProjetoCooperacaoAcademicaCreate,
    ProjetoCooperacaoAcademicaResponse,
    ProjetoCooperacaoAcademicaUpdate,
    RedeInternacionalCreate,
    RedeInternacionalResponse,
    RedeInternacionalUpdate,
    ResumoCotutelasResponse,
    VisibilidadeInternacionalCreate,
    VisibilidadeInternacionalResponse,
    VisibilidadeInternacionalUpdate,
)
from app.services import cooperacao_service


router = APIRouter(prefix="/api/cooperacao", tags=["Cooperação e Visibilidade Internacional"])

PAPEIS_ESCRITA_COOPERACAO = (
    "comite_administrativo",
    "comite_gestor",
    "coord_tema",
    "representante_programa",
)


def _checar_escopo_ies_cooperacao(db: Session, user: dict, rede_id: str, alvo: object) -> None:
    ctx = resolver_contexto_acesso(db, user, rede_id)
    ies_val = getattr(alvo, "instituicao_id", None) or getattr(alvo, "ies", None)
    if ies_val:
        exigir_escopo_ies(ctx, str(ies_val))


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
    user: dict = Depends(exigir_membro_da_rede),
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
    user: dict = Depends(exigir_membro_da_rede),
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
    user: dict = Depends(exigir_membro_da_rede),
    db: Session = Depends(get_db),
) -> AcordoCooperacaoResponse:
    acordo = cooperacao_service.obter_acordo(db=db, rede_id=rede_id, acordo_id=acordo_id)
    return cooperacao_service.preencher_cotutela_do_acordo(db, rede_id, acordo)


@router.post(
    "/{rede_id}/acordos",
    response_model=AcordoCooperacaoResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Cadastra nova parceria ou acordo internacional",
)
def criar_acordo(
    rede_id: str,
    dados: AcordoCooperacaoCreate,
    user: dict = Depends(exigir_papeis(*PAPEIS_ESCRITA_COOPERACAO)),
    db: Session = Depends(get_db),
) -> AcordoCooperacaoResponse:
    """Cadastro inicial cadastral de acordo/parceria internacional, sem obrigatoriedade de anexos em PDF."""
    _checar_escopo_ies_cooperacao(db, user, rede_id, dados)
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
    user: dict = Depends(exigir_papeis(*PAPEIS_ESCRITA_COOPERACAO)),
    db: Session = Depends(get_db),
) -> AcordoCooperacaoResponse:
    _checar_escopo_ies_cooperacao(
        db,
        user,
        rede_id,
        cooperacao_service.obter_acordo(db=db, rede_id=rede_id, acordo_id=acordo_id),
    )
    _checar_escopo_ies_cooperacao(db, user, rede_id, dados)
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
    user: dict = Depends(exigir_papeis(*PAPEIS_ESCRITA_COOPERACAO)),
    db: Session = Depends(get_db),
) -> None:
    _checar_escopo_ies_cooperacao(
        db,
        user,
        rede_id,
        cooperacao_service.obter_acordo(db=db, rede_id=rede_id, acordo_id=acordo_id),
    )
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
    user: dict = Depends(exigir_membro_da_rede),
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
    user: dict = Depends(exigir_papeis(*PAPEIS_ESCRITA_COOPERACAO)),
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
    user: dict = Depends(exigir_membro_da_rede),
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
    user: dict = Depends(exigir_membro_da_rede),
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
    user: dict = Depends(exigir_membro_da_rede),
    db: Session = Depends(get_db),
) -> CotutelaDuplaTitulacaoResponse:
    return cooperacao_service.obter_cotutela(db=db, rede_id=rede_id, cotutela_id=cotutela_id)


@router.post(
    "/{rede_id}/cotutelas",
    response_model=CotutelaDuplaTitulacaoResponse,
    status_code=status.HTTP_201_CREATED,
    summary="[Legado 2.6] Criação manual desabilitada — use o Form 2.1 (acordos)",
    deprecated=True,
)
def criar_cotutela(
    rede_id: str,
    dados: CotutelaDuplaTitulacaoCreate,
    user: dict = Depends(exigir_papeis(*PAPEIS_ESCRITA_COOPERACAO)),
    db: Session = Depends(get_db),
) -> CotutelaDuplaTitulacaoResponse:
    raise HTTPException(
        status_code=status.HTTP_410_GONE,
        detail=(
            "Criação manual isolada de cotutela/dupla titulação (Form 2.6) foi desabilitada: "
            "cadastre no Form 2.1 (acordo com instrumento COTUTELA_DUPLA)."
        ),
    )


@router.put(
    "/{rede_id}/cotutelas/{cotutela_id}",
    response_model=CotutelaDuplaTitulacaoResponse,
    summary="Atualiza registro de cotutela ou dupla titulação",
)
def atualizar_cotutela(
    rede_id: str,
    cotutela_id: UUID,
    dados: CotutelaDuplaTitulacaoUpdate,
    user: dict = Depends(exigir_papeis(*PAPEIS_ESCRITA_COOPERACAO)),
    db: Session = Depends(get_db),
) -> CotutelaDuplaTitulacaoResponse:
    _checar_escopo_ies_cooperacao(
        db,
        user,
        rede_id,
        cooperacao_service.obter_cotutela(db=db, rede_id=rede_id, cotutela_id=cotutela_id),
    )
    _checar_escopo_ies_cooperacao(db, user, rede_id, dados)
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
    user: dict = Depends(exigir_papeis(*PAPEIS_ESCRITA_COOPERACAO)),
    db: Session = Depends(get_db),
) -> None:
    _checar_escopo_ies_cooperacao(
        db,
        user,
        rede_id,
        cooperacao_service.obter_cotutela(db=db, rede_id=rede_id, cotutela_id=cotutela_id),
    )
    cooperacao_service.deletar_cotutela(db=db, rede_id=rede_id, cotutela_id=cotutela_id)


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
    user: dict = Depends(exigir_membro_da_rede),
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
    user: dict = Depends(exigir_papeis(*PAPEIS_ESCRITA_COOPERACAO)),
    db: Session = Depends(get_db),
) -> BancaInternacionalResponse:
    _checar_escopo_ies_cooperacao(db, user, rede_id, dados)
    return cooperacao_service.criar_banca(db=db, rede_id=rede_id, dados=dados)


@router.get(
    "/{rede_id}/bancas/{banca_id}",
    response_model=BancaInternacionalResponse,
    summary="Obtém uma banca internacional (usada pela edição)",
)
def obter_banca(
    rede_id: str,
    banca_id: UUID,
    user: dict = Depends(exigir_membro_da_rede),
    db: Session = Depends(get_db),
) -> BancaInternacionalResponse:
    return cooperacao_service.obter_banca(db=db, rede_id=rede_id, banca_id=banca_id)


@router.put(
    "/{rede_id}/bancas/{banca_id}",
    response_model=BancaInternacionalResponse,
    summary="Atualiza registro de banca internacional",
)
def atualizar_banca(
    rede_id: str,
    banca_id: UUID,
    dados: BancaInternacionalUpdate,
    user: dict = Depends(exigir_papeis(*PAPEIS_ESCRITA_COOPERACAO)),
    db: Session = Depends(get_db),
) -> BancaInternacionalResponse:
    _checar_escopo_ies_cooperacao(db, user, rede_id, dados)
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
    user: dict = Depends(exigir_papeis(*PAPEIS_ESCRITA_COOPERACAO)),
    db: Session = Depends(get_db),
) -> None:
    cooperacao_service.deletar_banca(db=db, rede_id=rede_id, banca_id=banca_id)


# ── 6. Projetos de Cooperação Acadêmica (Anexo III 6.2.4) ───────────────────


@router.get(
    "/{rede_id}/projetos-cooperacao/estatisticas",
    response_model=EstatisticasProjetosCooperacaoResponse,
    summary="Estatísticas de projetos de cooperação internacional na pós-graduação",
)
def obter_estatisticas_projetos_cooperacao(
    rede_id: str,
    ies: str | None = Query(None, description="Filtrar por IES"),
    tema_id: str | None = Query(None, description="Filtrar por Tema Estratégico"),
    ano: int | None = Query(None, description="Filtrar por ano"),
    user: dict = Depends(exigir_membro_da_rede),
    db: Session = Depends(get_db),
) -> EstatisticasProjetosCooperacaoResponse:
    return cooperacao_service.obter_estatisticas_projetos_cooperacao(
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
        None, description="Filtrar por fomento: nacional, internacional, ambos"
    ),
    ies: str | None = Query(None, description="Filtrar por IES (alias)"),
    tema_id: str | None = Query(None, description="Filtrar por Tema Estratégico"),
    ano: int | None = Query(None, description="Filtrar por ano"),
    user: dict = Depends(exigir_membro_da_rede),
    db: Session = Depends(get_db),
) -> list[ProjetoCooperacaoAcademicaResponse]:
    return cooperacao_service.listar_projetos_cooperacao(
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
    summary="Cadastra projeto de cooperação acadêmica internacional",
)
def criar_projeto_cooperacao(
    rede_id: str,
    dados: ProjetoCooperacaoAcademicaCreate,
    user: dict = Depends(exigir_papeis(*PAPEIS_ESCRITA_COOPERACAO)),
    db: Session = Depends(get_db),
) -> ProjetoCooperacaoAcademicaResponse:
    _checar_escopo_ies_cooperacao(db, user, rede_id, dados)
    return cooperacao_service.criar_projeto_cooperacao(db=db, rede_id=rede_id, dados=dados)


@router.get(
    "/{rede_id}/projetos-cooperacao/{projeto_id}",
    response_model=ProjetoCooperacaoAcademicaResponse,
    summary="Obtém detalhes de projeto de cooperação acadêmica",
)
def obter_projeto_cooperacao(
    rede_id: str,
    projeto_id: UUID,
    user: dict = Depends(exigir_membro_da_rede),
    db: Session = Depends(get_db),
) -> ProjetoCooperacaoAcademicaResponse:
    projeto = cooperacao_service.obter_projeto_cooperacao(
        db=db, rede_id=rede_id, projeto_id=projeto_id
    )
    return cooperacao_service.formatar_projeto_cooperacao_response(projeto)


@router.put(
    "/{rede_id}/projetos-cooperacao/{projeto_id}",
    response_model=ProjetoCooperacaoAcademicaResponse,
    summary="Atualiza projeto de cooperação acadêmica",
)
def atualizar_projeto_cooperacao(
    rede_id: str,
    projeto_id: UUID,
    dados: ProjetoCooperacaoAcademicaUpdate,
    user: dict = Depends(exigir_papeis(*PAPEIS_ESCRITA_COOPERACAO)),
    db: Session = Depends(get_db),
) -> ProjetoCooperacaoAcademicaResponse:
    _checar_escopo_ies_cooperacao(
        db,
        user,
        rede_id,
        cooperacao_service.obter_projeto_cooperacao(db=db, rede_id=rede_id, projeto_id=projeto_id),
    )
    _checar_escopo_ies_cooperacao(db, user, rede_id, dados)
    return cooperacao_service.atualizar_projeto_cooperacao(
        db=db, rede_id=rede_id, projeto_id=projeto_id, dados=dados
    )


@router.delete(
    "/{rede_id}/projetos-cooperacao/{projeto_id}",
    status_code=status.HTTP_204_NO_CONTENT,
    summary="Remove projeto de cooperação acadêmica",
)
def remover_projeto_cooperacao(
    rede_id: str,
    projeto_id: UUID,
    user: dict = Depends(exigir_papeis(*PAPEIS_ESCRITA_COOPERACAO)),
    db: Session = Depends(get_db),
) -> None:
    _checar_escopo_ies_cooperacao(
        db,
        user,
        rede_id,
        cooperacao_service.obter_projeto_cooperacao(db=db, rede_id=rede_id, projeto_id=projeto_id),
    )
    cooperacao_service.remover_projeto_cooperacao(db=db, rede_id=rede_id, projeto_id=projeto_id)


# ── 7. Redes e Consórcios Internacionais (Dimensão 2) ───────────────────────


@router.get(
    "/{rede_id}/redes-internacionais/estatisticas",
    response_model=EstatisticasRedesInternacionaisResponse,
    summary="Estatísticas de redes e consórcios internacionais",
)
def obter_estatisticas_redes_internacionais(
    rede_id: str,
    ies: str | None = Query(None, description="Filtrar por IES"),
    tema_id: str | None = Query(None, description="Filtrar por Tema Estratégico"),
    ano: int | None = Query(None, description="Filtrar por ano"),
    user: dict = Depends(exigir_membro_da_rede),
    db: Session = Depends(get_db),
) -> EstatisticasRedesInternacionaisResponse:
    return cooperacao_service.obter_estatisticas_redes_internacionais(
        db=db, rede_id=rede_id, ies=ies, tema_id=tema_id, ano=ano
    )


@router.get(
    "/{rede_id}/redes-internacionais",
    response_model=list[RedeInternacionalResponse],
    summary="Lista participação em redes e consórcios internacionais",
)
def listar_redes_internacionais(
    rede_id: str,
    ies: str | None = Query(None, description="Filtrar por IES"),
    tema_id: str | None = Query(None, description="Filtrar por Tema Estratégico"),
    ano: int | None = Query(None, description="Filtrar por ano"),
    user: dict = Depends(exigir_membro_da_rede),
    db: Session = Depends(get_db),
) -> list[RedeInternacionalResponse]:
    return cooperacao_service.listar_redes_internacionais(
        db=db, rede_id=rede_id, ies=ies, tema_id=tema_id, ano=ano
    )


@router.post(
    "/{rede_id}/redes-internacionais",
    response_model=RedeInternacionalResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Cadastra participação em rede ou consórcio internacional",
)
def criar_rede_internacional(
    rede_id: str,
    dados: RedeInternacionalCreate,
    user: dict = Depends(exigir_papeis(*PAPEIS_ESCRITA_COOPERACAO)),
    db: Session = Depends(get_db),
) -> RedeInternacionalResponse:
    _checar_escopo_ies_cooperacao(db, user, rede_id, dados)
    return cooperacao_service.criar_rede_internacional(db=db, rede_id=rede_id, dados=dados)


@router.get(
    "/{rede_id}/redes-internacionais/{item_id}",
    response_model=RedeInternacionalResponse,
    summary="Obtém uma participação em rede internacional (usada pela edição)",
)
def obter_rede_internacional(
    rede_id: str,
    item_id: UUID,
    user: dict = Depends(exigir_membro_da_rede),
    db: Session = Depends(get_db),
) -> RedeInternacionalResponse:
    return cooperacao_service.obter_rede_internacional(db=db, rede_id=rede_id, item_id=item_id)


@router.put(
    "/{rede_id}/redes-internacionais/{item_id}",
    response_model=RedeInternacionalResponse,
    summary="Atualiza participação em rede internacional",
)
def atualizar_rede_internacional(
    rede_id: str,
    item_id: UUID,
    dados: RedeInternacionalUpdate,
    user: dict = Depends(exigir_papeis(*PAPEIS_ESCRITA_COOPERACAO)),
    db: Session = Depends(get_db),
) -> RedeInternacionalResponse:
    _checar_escopo_ies_cooperacao(
        db,
        user,
        rede_id,
        cooperacao_service.obter_rede_internacional(db=db, rede_id=rede_id, item_id=item_id),
    )
    _checar_escopo_ies_cooperacao(db, user, rede_id, dados)
    return cooperacao_service.atualizar_rede_internacional(
        db=db, rede_id=rede_id, item_id=item_id, dados=dados
    )


@router.delete(
    "/{rede_id}/redes-internacionais/{item_id}",
    status_code=status.HTTP_204_NO_CONTENT,
    summary="Remove participação em rede internacional",
)
def remover_rede_internacional(
    rede_id: str,
    item_id: UUID,
    user: dict = Depends(exigir_papeis(*PAPEIS_ESCRITA_COOPERACAO)),
    db: Session = Depends(get_db),
) -> None:
    _checar_escopo_ies_cooperacao(
        db,
        user,
        rede_id,
        cooperacao_service.obter_rede_internacional(db=db, rede_id=rede_id, item_id=item_id),
    )
    cooperacao_service.remover_rede_internacional(db=db, rede_id=rede_id, item_id=item_id)


# ── 8. Eventos no Exterior & Visibilidade Internacional (Dimensão 2) ─────────


@router.get(
    "/{rede_id}/visibilidade-internacional/estatisticas",
    response_model=EstatisticasVisibilidadeInternacionalResponse,
    summary="Estatísticas de eventos no exterior e marcos de visibilidade internacional",
)
def obter_estatisticas_visibilidade_internacional(
    rede_id: str,
    ies: str | None = Query(None, description="Filtrar por IES"),
    tema_id: str | None = Query(None, description="Filtrar por Tema Estratégico"),
    ano: int | None = Query(None, description="Filtrar por ano"),
    user: dict = Depends(exigir_membro_da_rede),
    db: Session = Depends(get_db),
) -> EstatisticasVisibilidadeInternacionalResponse:
    return cooperacao_service.obter_estatisticas_visibilidade_internacional(
        db=db, rede_id=rede_id, ies=ies, tema_id=tema_id, ano=ano
    )


@router.get(
    "/{rede_id}/visibilidade-internacional",
    response_model=list[VisibilidadeInternacionalResponse],
    summary="Lista eventos no exterior e marcos de visibilidade internacional",
)
def listar_visibilidade_internacional(
    rede_id: str,
    ies: str | None = Query(None, description="Filtrar por IES"),
    tema_id: str | None = Query(None, description="Filtrar por Tema Estratégico"),
    ano: int | None = Query(None, description="Filtrar por ano"),
    tipo_registro: str | None = Query(None, description="Filtrar por tipo de registro"),
    user: dict = Depends(exigir_membro_da_rede),
    db: Session = Depends(get_db),
) -> list[VisibilidadeInternacionalResponse]:
    return cooperacao_service.listar_visibilidade_internacional(
        db=db, rede_id=rede_id, ies=ies, tema_id=tema_id, ano=ano, tipo_registro=tipo_registro
    )


@router.post(
    "/{rede_id}/visibilidade-internacional",
    response_model=VisibilidadeInternacionalResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Cadastra evento no exterior ou marco de visibilidade internacional",
)
def criar_visibilidade_internacional(
    rede_id: str,
    dados: VisibilidadeInternacionalCreate,
    user: dict = Depends(exigir_papeis(*PAPEIS_ESCRITA_COOPERACAO)),
    db: Session = Depends(get_db),
) -> VisibilidadeInternacionalResponse:
    _checar_escopo_ies_cooperacao(db, user, rede_id, dados)
    return cooperacao_service.criar_visibilidade_internacional(db=db, rede_id=rede_id, dados=dados)


@router.get(
    "/{rede_id}/visibilidade-internacional/{item_id}",
    response_model=VisibilidadeInternacionalResponse,
    summary="Obtém evento no exterior ou marco de visibilidade (usado pela edição)",
)
def obter_visibilidade_internacional(
    rede_id: str,
    item_id: UUID,
    user: dict = Depends(exigir_membro_da_rede),
    db: Session = Depends(get_db),
) -> VisibilidadeInternacionalResponse:
    return cooperacao_service.obter_visibilidade_internacional(
        db=db, rede_id=rede_id, item_id=item_id
    )


@router.put(
    "/{rede_id}/visibilidade-internacional/{item_id}",
    response_model=VisibilidadeInternacionalResponse,
    summary="Atualiza evento no exterior ou marco de visibilidade internacional",
)
def atualizar_visibilidade_internacional(
    rede_id: str,
    item_id: UUID,
    dados: VisibilidadeInternacionalUpdate,
    user: dict = Depends(exigir_papeis(*PAPEIS_ESCRITA_COOPERACAO)),
    db: Session = Depends(get_db),
) -> VisibilidadeInternacionalResponse:
    _checar_escopo_ies_cooperacao(
        db,
        user,
        rede_id,
        cooperacao_service.obter_visibilidade_internacional(
            db=db, rede_id=rede_id, item_id=item_id
        ),
    )
    _checar_escopo_ies_cooperacao(db, user, rede_id, dados)
    return cooperacao_service.atualizar_visibilidade_internacional(
        db=db, rede_id=rede_id, item_id=item_id, dados=dados
    )


@router.delete(
    "/{rede_id}/visibilidade-internacional/{item_id}",
    status_code=status.HTTP_204_NO_CONTENT,
    summary="Remove evento no exterior ou marco de visibilidade internacional",
)
def remover_visibilidade_internacional(
    rede_id: str,
    item_id: UUID,
    user: dict = Depends(exigir_papeis(*PAPEIS_ESCRITA_COOPERACAO)),
    db: Session = Depends(get_db),
) -> None:
    _checar_escopo_ies_cooperacao(
        db,
        user,
        rede_id,
        cooperacao_service.obter_visibilidade_internacional(
            db=db, rede_id=rede_id, item_id=item_id
        ),
    )
    cooperacao_service.remover_visibilidade_internacional(db=db, rede_id=rede_id, item_id=item_id)
