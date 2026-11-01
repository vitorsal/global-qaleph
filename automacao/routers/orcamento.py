# -*- coding: utf-8 -*-
"""
orcamento.py — Router para gestão orçamentária, repasses, despesas e correções.
"""

from typing import Optional, List
from fastapi import APIRouter, Depends, Query, status
from sqlalchemy.orm import Session

from automacao.core.database import get_db
from automacao.core.security import obter_usuario_logado
from automacao.schemas.orcamento import (
    OrcamentoCreate,
    OrcamentoUpdate,
    OrcamentoResponse,
    OrcamentoResumo,
    RegistrarRepassePayload,
    RegistrarDespesaPayload,
    CorrigirLancamentoPayload,
)
from automacao.services import orcamento_service

router = APIRouter(prefix="/api/orcamento", tags=["Orçamento"])


@router.get("/{rede_id}", response_model=List[OrcamentoResponse], summary="Lista linhas orçamentárias")
def listar(
    rede_id: str,
    exercicio: Optional[int] = Query(None, description="Filtrar por ano de exercício financeiro"),
    rubrica: Optional[str] = Query(None, description="Filtrar por rubrica"),
    escopo: Optional[str] = Query(None, description="'tema' ou 'ies'"),
    ies: Optional[str] = Query(None, description="Sigla da IES"),
    tema: Optional[str] = Query(None, description="Nome do tema"),
    user: dict = Depends(obter_usuario_logado),
    db: Session = Depends(get_db),
) -> List[OrcamentoResponse]:
    """Retorna todas as linhas orçamentárias da rede com filtros opcionais."""
    orcamentos = orcamento_service.listar_orcamentos(
        db=db,
        rede_id=rede_id,
        exercicio=exercicio,
        rubrica=rubrica,
        escopo=escopo,
        ies=ies,
        tema=tema,
    )
    return [OrcamentoResponse.model_validate(o) for o in orcamentos]


@router.get("/{rede_id}/resumo", response_model=OrcamentoResumo, summary="Balanço consolidado da rede")
def obter_resumo(
    rede_id: str,
    exercicio: Optional[int] = Query(None, description="Exercício financeiro (ou todos se omitido)"),
    user: dict = Depends(obter_usuario_logado),
    db: Session = Depends(get_db),
) -> OrcamentoResumo:
    """Calcula o total aprovado, empenhado, executado e saldo remanescente da rede."""
    return orcamento_service.obter_resumo_financeiro(db=db, rede_id=rede_id, exercicio=exercicio)


@router.get("/{rede_id}/{orcamento_id}", response_model=OrcamentoResponse, summary="Obtém linha orçamentária")
def obter(
    rede_id: str,
    orcamento_id: str,
    user: dict = Depends(obter_usuario_logado),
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
    user: dict = Depends(obter_usuario_logado),
    db: Session = Depends(get_db),
) -> OrcamentoResponse:
    """Cadastra uma nova dotação orçamentária com chave canônica estável."""
    orcamento = orcamento_service.criar_orcamento(db=db, rede_id=rede_id, dados=payload, user=user)
    return OrcamentoResponse.model_validate(orcamento)


@router.put("/{rede_id}/{orcamento_id}", response_model=OrcamentoResponse, summary="Atualiza linha orçamentária")
def atualizar(
    rede_id: str,
    orcamento_id: str,
    payload: OrcamentoUpdate,
    user: dict = Depends(obter_usuario_logado),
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
    user: dict = Depends(obter_usuario_logado),
    db: Session = Depends(get_db),
):
    """Exclui uma linha orçamentária da rede."""
    orcamento_service.deletar_orcamento(db=db, rede_id=rede_id, orcamento_id=orcamento_id, user=user)
    return {"ok": True, "mensagem": f"Linha orçamentária '{orcamento_id}' excluída com sucesso."}


# ── Execução Financeira (registrarRepasse, registrarDespesa, corrigirLancamento) ──

@router.post("/{rede_id}/registrar-repasse", summary="Registra repasse AUXPE/TED")
def registrar_repasse(
    rede_id: str,
    payload: RegistrarRepassePayload,
    user: dict = Depends(obter_usuario_logado),
    db: Session = Depends(get_db),
):
    """Registra instrumento de repasse com vigência, parcelas e cronograma de desembolso."""
    return orcamento_service.registrar_repasse(db=db, rede=rede_id, payload=payload.model_dump(), user=user)


@router.post("/{rede_id}/registrar-despesa", summary="Registra despesa realizada")
def registrar_despesa(
    rede_id: str,
    payload: RegistrarDespesaPayload,
    user: dict = Depends(obter_usuario_logado),
    db: Session = Depends(get_db),
):
    """Registra gasto com validação completa: vigência, saldo, pendências."""
    return orcamento_service.registrar_despesa(db=db, rede=rede_id, payload=payload.model_dump(), user=user)


@router.post("/{rede_id}/corrigir-lancamento", summary="Corrige lançamento com motivo")
def corrigir_lancamento(
    rede_id: str,
    payload: CorrigirLancamentoPayload,
    user: dict = Depends(obter_usuario_logado),
    db: Session = Depends(get_db),
):
    """Correção auditável: campos corrigíveis por coleção, motivo obrigatório, trilha preservada."""
    return orcamento_service.corrigir_lancamento(db=db, rede=rede_id, payload=payload.model_dump(), user=user)
