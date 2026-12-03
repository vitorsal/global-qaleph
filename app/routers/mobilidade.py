# -*- coding: utf-8 -*-
"""
mobilidade.py — Router FastAPI para a Dimensão 5: Mobilidade Acadêmica Internacional (IN/OUT).
Endpoints para Linha de Base Agregada (2017-2024), Execução e Planejamento de Bolsas Futuras
e Missões de Trabalho Internacionais (7 a 20 dias).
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
from app.schemas.mobilidade import (
    BolsaMobilidadeCreate,
    BolsaMobilidadeResponse,
    BolsaMobilidadeUpdate,
    DiagnosticoMobilidadeCreate,
    DiagnosticoMobilidadeResponse,
    DiagnosticoMobilidadeUpdate,
    EditalInternoCreate,
    EditalInternoResponse,
    EditalInternoUpdate,
    EstatisticasBolsasResponse,
    EstatisticasMissoesResponse,
    ItemExecucaoMobilidadeResponse,
    MissaoTrabalhoCreate,
    MissaoTrabalhoResponse,
    MissaoTrabalhoUpdate,
    PainelExecucaoMobilidadeResponse,
    ResumoDiagnosticoMobilidadeResponse,
)
from app.schemas.pedidos import PedidoGenericoPayload, SolicitacaoBolsaPayload
from app.services import fluxo_bolsa, mobilidade_service


router = APIRouter(prefix="/api/mobilidade", tags=["Mobilidade Acadêmica Internacional (IN/OUT)"])

PAPEIS_ESCRITA_MOBILIDADE = (
    "comite_administrativo",
    "comite_gestor",
    "coord_tema",
    "representante_programa",
)


# ── 1. Diagnóstico de Mobilidade (Linha de Base 2017-2024) ──────────────────────


@router.get(
    "/{rede_id}/diagnostico/resumo",
    response_model=ResumoDiagnosticoMobilidadeResponse,
    summary="Resumo consolidado da linha de base de mobilidade (2017-2024)",
)
def obter_resumo_diagnostico(
    rede_id: str,
    ies: str | None = Query(None, description="Filtrar por IES"),
    tema_id: str | None = Query(None, description="Filtrar por Tema Estratégico"),
    ano: int | None = Query(None, description="Filtrar por ano"),
    user: dict = Depends(exigir_membro_da_rede),
    db: Session = Depends(get_db),
) -> ResumoDiagnosticoMobilidadeResponse:
    """Retorna os totais agregados por continente, sentido (IN/OUT) e modalidade."""
    return mobilidade_service.obter_resumo_diagnostico(
        db=db, rede_id=rede_id, ies=ies, tema_id=tema_id, ano=ano
    )


@router.get(
    "/{rede_id}/diagnostico",
    response_model=list[DiagnosticoMobilidadeResponse],
    summary="Lista registros agregados do diagnóstico de mobilidade",
)
def listar_diagnosticos(
    rede_id: str,
    instituicao_id: str | None = Query(None, description="Filtrar por IES"),
    tipo_fluxo: str | None = Query(None, description="Filtrar por sentido ('IN' ou 'OUT')"),
    continente: str | None = Query(None, description="Filtrar por continente"),
    ies: str | None = Query(None, description="Filtrar por IES (alias)"),
    tema_id: str | None = Query(None, description="Filtrar por Tema Estratégico"),
    ano: int | None = Query(None, description="Filtrar por ano"),
    user: dict = Depends(exigir_membro_da_rede),
    db: Session = Depends(get_db),
) -> list[DiagnosticoMobilidadeResponse]:
    """Lista linhas agregadas da linha de base (sem dados nominais)."""
    diagnosticos = mobilidade_service.listar_diagnosticos(
        db=db,
        rede_id=rede_id,
        instituicao_id=instituicao_id,
        tipo_fluxo=tipo_fluxo,
        continente=continente,
        ies=ies,
        tema_id=tema_id,
        ano=ano,
    )
    return [DiagnosticoMobilidadeResponse.model_validate(d) for d in diagnosticos]


@router.post(
    "/{rede_id}/diagnostico",
    response_model=DiagnosticoMobilidadeResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Cadastra linha agregada no diagnóstico de mobilidade",
)
def criar_diagnostico(
    rede_id: str,
    dados: DiagnosticoMobilidadeCreate,
    user: dict = Depends(exigir_membro_da_rede),
    db: Session = Depends(get_db),
) -> DiagnosticoMobilidadeResponse:
    """Registra linha agregada de mobilidade da linha de base (estritamente sem dados nominais)."""
    novo = mobilidade_service.criar_diagnostico(db=db, rede_id=rede_id, dados=dados)
    return DiagnosticoMobilidadeResponse.model_validate(novo)


@router.get(
    "/{rede_id}/diagnostico/{diag_id}",
    response_model=DiagnosticoMobilidadeResponse,
    summary="Obtém linha de diagnóstico de mobilidade",
)
def obter_diagnostico(
    rede_id: str,
    diag_id: UUID,
    user: dict = Depends(exigir_membro_da_rede),
    db: Session = Depends(get_db),
) -> DiagnosticoMobilidadeResponse:
    """Busca registro de diagnóstico informado."""
    diag = mobilidade_service.obter_diagnostico(db=db, rede_id=rede_id, diag_id=diag_id)
    return DiagnosticoMobilidadeResponse.model_validate(diag)


@router.put(
    "/{rede_id}/diagnostico/{diag_id}",
    response_model=DiagnosticoMobilidadeResponse,
    summary="Atualiza linha do diagnóstico de mobilidade",
)
def atualizar_diagnostico(
    rede_id: str,
    diag_id: UUID,
    dados: DiagnosticoMobilidadeUpdate,
    user: dict = Depends(exigir_membro_da_rede),
    db: Session = Depends(get_db),
) -> DiagnosticoMobilidadeResponse:
    """Atualização parcial de dados da linha agregada."""
    diag = mobilidade_service.atualizar_diagnostico(
        db=db,
        rede_id=rede_id,
        diag_id=diag_id,
        dados=dados,
    )
    return DiagnosticoMobilidadeResponse.model_validate(diag)


@router.delete(
    "/{rede_id}/diagnostico/{diag_id}",
    summary="Exclui linha do diagnóstico de mobilidade",
)
def remover_diagnostico(
    rede_id: str,
    diag_id: UUID,
    user: dict = Depends(exigir_membro_da_rede),
    db: Session = Depends(get_db),
):
    """Remove o registro de diagnóstico informado."""
    mobilidade_service.remover_diagnostico(db=db, rede_id=rede_id, diag_id=diag_id)
    return {
        "sucesso": True,
        "mensagem": "Registro de diagnóstico de mobilidade removido com sucesso.",
    }


# ── 2. Execução de Mobilidade (Painel de Acompanhamento via Pedidos) ───────────


@router.get(
    "/{rede_id}/execucao",
    response_model=PainelExecucaoMobilidadeResponse,
    summary="Painel de Acompanhamento da Execução de Mobilidade (Módulo de Pedidos)",
)
def obter_painel_execucao(
    rede_id: str,
    ies: str | None = Query(None, description="Filtrar por IES"),
    tema_id: str | None = Query(None, description="Filtrar por Tema Estratégico"),
    ano: int | None = Query(None, description="Filtrar por ano"),
    user: dict = Depends(exigir_membro_da_rede),
    db: Session = Depends(get_db),
) -> PainelExecucaoMobilidadeResponse:
    """Retorna o painel consolidado de bolsas e missões em execução consultando o Módulo de Pedidos."""
    return mobilidade_service.obter_painel_execucao(
        db=db, rede_id=rede_id, ies=ies, tema_id=tema_id, ano=ano
    )


@router.get(
    "/{rede_id}/bolsas/estatisticas",
    response_model=EstatisticasBolsasResponse,
    summary="Estatísticas consolidadas de bolsas de mobilidade",
)
def obter_estatisticas_bolsas(
    rede_id: str,
    ies: str | None = Query(None, description="Filtrar por IES"),
    tema_id: str | None = Query(None, description="Filtrar por Tema Estratégico"),
    ano: int | None = Query(None, description="Filtrar por ano"),
    user: dict = Depends(exigir_membro_da_rede),
    db: Session = Depends(get_db),
) -> EstatisticasBolsasResponse:
    """Retorna consolidação de bolsas por modalidade, sentido (IN/OUT) e situação via Módulo de Pedidos."""
    return mobilidade_service.obter_estatisticas_bolsas(
        db=db, rede_id=rede_id, ies=ies, tema_id=tema_id, ano=ano
    )


@router.get(
    "/{rede_id}/bolsas",
    response_model=list[ItemExecucaoMobilidadeResponse],
    summary="Lista bolsas de mobilidade em execução (Modelo Híbrido: Pedidos e Manuais Externos)",
)
def listar_bolsas(
    rede_id: str,
    instituicao_id: str | None = Query(None, description="Filtrar por IES"),
    modalidade: str | None = Query(None, description="Filtrar por modalidade"),
    tipo_fluxo: str | None = Query(None, description="Filtrar por fluxo ('IN' ou 'OUT')"),
    status_bolsa: str | None = Query(None, description="Filtrar por situação da bolsa"),
    origem_registro: str | None = Query(
        None, description="Filtrar por origem: 'SISTEMA_PEDIDOS' ou 'MANUAL_EXTERNO'"
    ),
    ies: str | None = Query(None, description="Filtrar por IES (alias)"),
    tema_id: str | None = Query(None, description="Filtrar por Tema Estratégico"),
    ano: int | None = Query(None, description="Filtrar por ano"),
    user: dict = Depends(exigir_membro_da_rede),
    db: Session = Depends(get_db),
) -> list[ItemExecucaoMobilidadeResponse]:
    """Lista bolsas de mobilidade (pedidos automáticos + lançamentos manuais excepcionais)."""
    return mobilidade_service.listar_bolsas(
        db=db,
        rede_id=rede_id,
        instituicao_id=instituicao_id,
        modalidade=modalidade,
        tipo_fluxo=tipo_fluxo,
        status_bolsa=status_bolsa,
        origem_registro=origem_registro,
        ies=ies,
        tema_id=tema_id,
        ano=ano,
    )


@router.post(
    "/{rede_id}/bolsas",
    response_model=BolsaMobilidadeResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Cadastra bolsa de mobilidade na execução (Lançamento Manual Excepcional)",
)
def criar_bolsa(
    rede_id: str,
    dados: BolsaMobilidadeCreate,
    user: dict = Depends(exigir_papeis(*PAPEIS_ESCRITA_MOBILIDADE)),
    db: Session = Depends(get_db),
) -> BolsaMobilidadeResponse:
    """Cadastra bolsa externa manual com dados nominais mínimos e travas rigorosas de vigência CAPES."""
    ctx = resolver_contexto_acesso(db, user, rede_id)
    exigir_escopo_ies(
        ctx, getattr(dados, "instituicao_id", None) or getattr(dados, "ies_anfitria", None)
    )
    # 4.2 A: a indicação nasce antes da decisão; quem indica fica registrado.
    fluxo_bolsa.exigir_status_inicial_da_indicacao(dados.status, dados.fonte_recurso)
    nova = mobilidade_service.criar_bolsa(
        db=db, rede_id=rede_id, dados=dados, indicado_por=ctx.get("email") or user.get("email")
    )
    return BolsaMobilidadeResponse.model_validate(nova)


@router.get(
    "/{rede_id}/bolsas/{bolsa_id}/duracao-acumulada",
    summary="Recalcula duração acumulada de bolsa pela cadeia de renovações (F-23)",
)
def obter_duracao_acumulada_bolsa(
    rede_id: str,
    bolsa_id: UUID,
    user: dict = Depends(exigir_membro_da_rede),
    db: Session = Depends(get_db),
):
    mobilidade_service.obter_bolsa(db=db, rede_id=rede_id, bolsa_id=bolsa_id)
    return mobilidade_service.recalcular_duracao_acumulada(db=db, bolsa_id=bolsa_id)


@router.get(
    "/{rede_id}/bolsas/{bolsa_id}",
    response_model=BolsaMobilidadeResponse,
    summary="Obtém detalhes de uma bolsa de mobilidade",
)
def obter_bolsa(
    rede_id: str,
    bolsa_id: UUID,
    user: dict = Depends(exigir_membro_da_rede),
    db: Session = Depends(get_db),
) -> BolsaMobilidadeResponse:
    """Busca dados da bolsa informada."""
    bolsa = mobilidade_service.obter_bolsa(db=db, rede_id=rede_id, bolsa_id=bolsa_id)
    return BolsaMobilidadeResponse.model_validate(bolsa)


@router.put(
    "/{rede_id}/bolsas/{bolsa_id}",
    response_model=BolsaMobilidadeResponse,
    summary="Atualiza dados de uma bolsa de mobilidade",
)
def atualizar_bolsa(
    rede_id: str,
    bolsa_id: UUID,
    dados: BolsaMobilidadeUpdate,
    user: dict = Depends(exigir_papeis(*PAPEIS_ESCRITA_MOBILIDADE)),
    db: Session = Depends(get_db),
) -> BolsaMobilidadeResponse:
    """Atualização de dados da bolsa com validação de duração por modalidade."""
    ctx = resolver_contexto_acesso(db, user, rede_id)
    atual = mobilidade_service.obter_bolsa(db=db, rede_id=rede_id, bolsa_id=bolsa_id)
    exigir_escopo_ies(
        ctx, getattr(atual, "instituicao_id", None) or getattr(atual, "ies_anfitria", None)
    )
    exigir_escopo_ies(
        ctx, getattr(dados, "instituicao_id", None) or getattr(dados, "ies_anfitria", None)
    )
    # 4.2 A: mudança de situação segue a máquina de estados, com aprovador e segregação.
    fluxo_bolsa.validar_transicao(db, rede_id, ctx, user, atual, dados.status)
    bolsa = mobilidade_service.atualizar_bolsa(
        db=db,
        rede_id=rede_id,
        bolsa_id=bolsa_id,
        dados=dados,
    )
    return BolsaMobilidadeResponse.model_validate(bolsa)


@router.delete(
    "/{rede_id}/bolsas/{bolsa_id}",
    summary="Exclui bolsa de mobilidade cadastrada",
)
def remover_bolsa(
    rede_id: str,
    bolsa_id: UUID,
    user: dict = Depends(exigir_papeis(*PAPEIS_ESCRITA_MOBILIDADE)),
    db: Session = Depends(get_db),
):
    """Remove a bolsa informada."""
    ctx = resolver_contexto_acesso(db, user, rede_id)
    atual = mobilidade_service.obter_bolsa(db=db, rede_id=rede_id, bolsa_id=bolsa_id)
    exigir_escopo_ies(
        ctx, getattr(atual, "instituicao_id", None) or getattr(atual, "ies_anfitria", None)
    )
    mobilidade_service.remover_bolsa(db=db, rede_id=rede_id, bolsa_id=bolsa_id)
    return {"sucesso": True, "mensagem": "Bolsa de mobilidade removida com sucesso."}


# ── 3. Missões de Trabalho Internacionais ─────────────────────────────────────


@router.get(
    "/{rede_id}/missoes/estatisticas",
    response_model=EstatisticasMissoesResponse,
    summary="Estatísticas consolidadas de missões de trabalho",
)
def obter_estatisticas_missoes(
    rede_id: str,
    ies: str | None = Query(None, description="Filtrar por IES"),
    tema_id: str | None = Query(None, description="Filtrar por Tema Estratégico"),
    ano: int | None = Query(None, description="Filtrar por ano"),
    user: dict = Depends(exigir_membro_da_rede),
    db: Session = Depends(get_db),
) -> EstatisticasMissoesResponse:
    """Retorna métricas de missões, dias acumulados, auxílios e distribuição por nível."""
    return mobilidade_service.obter_estatisticas_missoes(
        db=db, rede_id=rede_id, ies=ies, tema_id=tema_id, ano=ano
    )


@router.get(
    "/{rede_id}/missoes",
    response_model=list[MissaoTrabalhoResponse],
    summary="Lista missões de trabalho internacionais da rede",
)
def listar_missoes(
    rede_id: str,
    instituicao_id: str | None = Query(None, description="Filtrar por IES/Comitê Gestor"),
    tema_id: str | None = Query(None, description="Filtrar por Tema Estratégico"),
    projeto_id: str | None = Query(None, description="Filtrar por Projeto de Cooperação"),
    ies: str | None = Query(None, description="Filtrar por IES (alias)"),
    ano: int | None = Query(None, description="Filtrar por ano"),
    user: dict = Depends(exigir_membro_da_rede),
    db: Session = Depends(get_db),
) -> list[MissaoTrabalhoResponse]:
    """Lista missões internacionais (duração estrita de 7 a 20 dias)."""
    return mobilidade_service.listar_missoes(
        db=db,
        rede_id=rede_id,
        instituicao_id=instituicao_id,
        tema_id=tema_id,
        projeto_id=projeto_id,
        ies=ies,
        ano=ano,
    )


@router.post(
    "/{rede_id}/missoes",
    response_model=MissaoTrabalhoResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Cadastra missão de trabalho internacional",
)
def criar_missao(
    rede_id: str,
    dados: MissaoTrabalhoCreate,
    user: dict = Depends(exigir_papeis(*PAPEIS_ESCRITA_MOBILIDADE)),
    db: Session = Depends(get_db),
) -> MissaoTrabalhoResponse:
    """Cadastra missão internacional com validação de 7 a 20 dias e nível exclusivo."""
    ctx = resolver_contexto_acesso(db, user, rede_id)
    exigir_escopo_ies(ctx, getattr(dados, "instituicao_id", None))
    return mobilidade_service.criar_missao(db=db, rede_id=rede_id, dados=dados)


@router.get(
    "/{rede_id}/missoes/{missao_id}",
    response_model=MissaoTrabalhoResponse,
    summary="Obtém detalhes de uma missão de trabalho",
)
def obter_missao(
    rede_id: str,
    missao_id: UUID,
    user: dict = Depends(exigir_membro_da_rede),
    db: Session = Depends(get_db),
) -> MissaoTrabalhoResponse:
    """Busca detalhes da missão informada."""
    missao = mobilidade_service.obter_missao(db=db, rede_id=rede_id, missao_id=missao_id)
    return mobilidade_service.formatar_missao_response(missao)


@router.put(
    "/{rede_id}/missoes/{missao_id}",
    response_model=MissaoTrabalhoResponse,
    summary="Atualiza missão de trabalho",
)
def atualizar_missao(
    rede_id: str,
    missao_id: UUID,
    dados: MissaoTrabalhoUpdate,
    user: dict = Depends(exigir_papeis(*PAPEIS_ESCRITA_MOBILIDADE)),
    db: Session = Depends(get_db),
) -> MissaoTrabalhoResponse:
    """Atualização de missão com revalidação de duração (7 a 20 dias) e nível exclusivo."""
    ctx = resolver_contexto_acesso(db, user, rede_id)
    atual = mobilidade_service.obter_missao(db=db, rede_id=rede_id, missao_id=missao_id)
    exigir_escopo_ies(ctx, getattr(atual, "instituicao_id", None))
    exigir_escopo_ies(ctx, getattr(dados, "instituicao_id", None))
    return mobilidade_service.atualizar_missao(
        db=db,
        rede_id=rede_id,
        missao_id=missao_id,
        dados=dados,
    )


@router.delete(
    "/{rede_id}/missoes/{missao_id}",
    summary="Exclui missão de trabalho",
)
def remover_missao(
    rede_id: str,
    missao_id: UUID,
    user: dict = Depends(exigir_papeis(*PAPEIS_ESCRITA_MOBILIDADE)),
    db: Session = Depends(get_db),
):
    """Remove a missão informada."""
    ctx = resolver_contexto_acesso(db, user, rede_id)
    atual = mobilidade_service.obter_missao(db=db, rede_id=rede_id, missao_id=missao_id)
    exigir_escopo_ies(ctx, getattr(atual, "instituicao_id", None))
    mobilidade_service.remover_missao(db=db, rede_id=rede_id, missao_id=missao_id)
    return {"sucesso": True, "mensagem": "Missão de trabalho removida com sucesso."}


# ── 4. Editais Internos de Mobilidade (editais_internos) ──────────────────────


@router.get(
    "/{rede_id}/editais-internos",
    response_model=list[EditalInternoResponse],
    summary="Lista editais internos de seleção de mobilidade",
)
def listar_editais_internos(
    rede_id: str,
    ies: str | None = Query(None, description="Filtrar por IES emissora"),
    tema_id: str | None = Query(None, description="Filtrar por Tema Estratégico"),
    ano: int | None = Query(None, description="Filtrar por ano de publicação"),
    tipo_fluxo: str | None = Query(None, description="Filtrar por fluxo (IN/OUT)"),
    user: dict = Depends(exigir_membro_da_rede),
    db: Session = Depends(get_db),
) -> list[EditalInternoResponse]:
    regs = mobilidade_service.listar_editais_internos(
        db=db, rede_id=rede_id, ies=ies, tema_id=tema_id, ano=ano, tipo_fluxo=tipo_fluxo
    )
    return [EditalInternoResponse.model_validate(r) for r in regs]


@router.post(
    "/{rede_id}/editais-internos",
    response_model=EditalInternoResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Cadastra novo edital interno de mobilidade",
)
def criar_edital_interno(
    rede_id: str,
    dados: EditalInternoCreate,
    user: dict = Depends(exigir_membro_da_rede),
    db: Session = Depends(get_db),
) -> EditalInternoResponse:
    reg = mobilidade_service.criar_edital_interno(db=db, rede_id=rede_id, dados=dados)
    return EditalInternoResponse.model_validate(reg)


@router.get(
    "/{rede_id}/editais-internos/{edital_id}",
    response_model=EditalInternoResponse,
    summary="Obtém detalhes de um edital interno",
)
def obter_edital_interno(
    rede_id: str,
    edital_id: UUID,
    user: dict = Depends(exigir_membro_da_rede),
    db: Session = Depends(get_db),
) -> EditalInternoResponse:
    reg = mobilidade_service.obter_edital_interno(db=db, rede_id=rede_id, edital_id=edital_id)
    return EditalInternoResponse.model_validate(reg)


@router.put(
    "/{rede_id}/editais-internos/{edital_id}",
    response_model=EditalInternoResponse,
    summary="Atualiza um edital interno de mobilidade",
)
def atualizar_edital_interno(
    rede_id: str,
    edital_id: UUID,
    dados: EditalInternoUpdate,
    user: dict = Depends(exigir_membro_da_rede),
    db: Session = Depends(get_db),
) -> EditalInternoResponse:
    reg = mobilidade_service.atualizar_edital_interno(
        db=db, rede_id=rede_id, edital_id=edital_id, dados=dados
    )
    return EditalInternoResponse.model_validate(reg)


@router.delete(
    "/{rede_id}/editais-internos/{edital_id}",
    status_code=status.HTTP_204_NO_CONTENT,
    summary="Remove um edital interno de mobilidade",
)
def remover_edital_interno(
    rede_id: str,
    edital_id: UUID,
    user: dict = Depends(exigir_membro_da_rede),
    db: Session = Depends(get_db),
) -> None:
    mobilidade_service.remover_edital_interno(db=db, rede_id=rede_id, edital_id=edital_id)


@router.post(
    "/{rede_id}/pedidos-bolsa",
    status_code=status.HTTP_201_CREATED,
    summary="Solicita bolsa pelo fluxo estruturado de pedidos (O-01 / CAPES)",
)
def criar_pedido_bolsa(
    rede_id: str,
    dados: SolicitacaoBolsaPayload,
    user: dict = Depends(exigir_papeis(*PAPEIS_ESCRITA_MOBILIDADE)),
    db: Session = Depends(get_db),
) -> dict:
    return mobilidade_service.criar_pedido_bolsa(db=db, rede_id=rede_id, dados=dados, user=user)


@router.post(
    "/{rede_id}/pedidos/validar",
    summary="Valida payload genérico de pedido conforme rubrica e duração CAPES (O-01)",
)
def validar_pedido_generico(
    rede_id: str,
    dados: PedidoGenericoPayload,
    user: dict = Depends(exigir_membro_da_rede),
) -> dict:
    return {
        "rede_id": rede_id,
        "valido": True,
        "rubrica": dados.rubrica,
        "item": dados.item,
    }
