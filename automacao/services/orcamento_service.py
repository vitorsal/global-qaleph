# -*- coding: utf-8 -*-
"""
orcamento_service.py — Regras de negócio, cálculos e persistência de orçamentos e despesas.
"""

import re
from typing import Optional, List, Dict, Any
from fastapi import HTTPException
from sqlalchemy.orm import Session
from sqlalchemy import func

from automacao.models import Orcamento
from automacao.schemas.orcamento import (
    OrcamentoCreate,
    OrcamentoUpdate,
    OrcamentoResumo,
)


def sanitizar_chave(texto: Optional[str]) -> str:
    """Gera identificador canônico sem acentos ou caracteres especiais."""
    if not texto:
        return "geral"
    limpo = re.sub(r"[^\w\-]", "_", str(texto).strip().lower())
    return limpo or "geral"


def gerar_id_orcamento(dados: OrcamentoCreate) -> str:
    """
    Gera o ID canônico da linha orçamentária conforme convenção do SCHEMA.md:
    exercicio__fonte__nivel__rubrica__escopo__nome[__ies]
    """
    if dados.id:
        return dados.id

    partes = [
        str(dados.exercicio),
        sanitizar_chave(dados.fonte),
        sanitizar_chave(dados.nivel or "rede"),
        sanitizar_chave(dados.rubrica),
        sanitizar_chave(dados.escopo or "geral"),
        sanitizar_chave(dados.nome or dados.tema or dados.ies or "geral"),
    ]
    if dados.ies and dados.ies != dados.nome:
        partes.append(sanitizar_chave(dados.ies))

    return "__".join(partes)


def listar_orcamentos(
    db: Session,
    rede_id: str,
    exercicio: Optional[int] = None,
    rubrica: Optional[str] = None,
    escopo: Optional[str] = None,
    ies: Optional[str] = None,
    tema: Optional[str] = None,
) -> List[Orcamento]:
    """Lista linhas orçamentárias aplicando filtros opcionais."""
    query = db.query(Orcamento).filter(Orcamento.rede_id == rede_id)

    if exercicio:
        query = query.filter(Orcamento.exercicio == exercicio)
    if rubrica:
        query = query.filter(Orcamento.rubrica == rubrica)
    if escopo:
        query = query.filter(Orcamento.escopo == escopo)
    if ies:
        query = query.filter(Orcamento.ies == ies)
    if tema:
        query = query.filter(Orcamento.tema == tema)

    return query.order_by(Orcamento.exercicio.desc(), Orcamento.rubrica.asc()).all()


def obter_orcamento(db: Session, rede_id: str, orcamento_id: str) -> Orcamento:
    """Recupera uma linha orçamentária específica ou lança 404."""
    orcamento = db.query(Orcamento).filter(
        Orcamento.rede_id == rede_id,
        Orcamento.id == orcamento_id,
    ).first()

    if not orcamento:
        raise HTTPException(
            status_code=404,
            detail=f"Linha orçamentária '{orcamento_id}' não encontrada na rede '{rede_id}'."
        )
    return orcamento


def criar_orcamento(db: Session, rede_id: str, dados: OrcamentoCreate) -> Orcamento:
    """Cria ou atualiza (upsert) uma linha orçamentária mantendo a estabilidade da chave."""
    doc_id = gerar_id_orcamento(dados)

    orcamento = db.query(Orcamento).filter(
        Orcamento.rede_id == rede_id,
        Orcamento.id == doc_id,
    ).first()

    if not orcamento:
        orcamento = Orcamento(
            id=doc_id,
            rede_id=rede_id,
            exercicio=dados.exercicio,
            rubrica=dados.rubrica,
            fonte=dados.fonte,
            fonte_nome=dados.fonte_nome,
            escopo=dados.escopo,
            nome=dados.nome,
            coordenador=dados.coordenador,
            papel=dados.papel,
            aprovado=dados.aprovado,
            executado=dados.executado,
            solicitado=dados.solicitado,
            valor_empenhado=dados.valor_empenhado,
            instrumento_repasse=dados.instrumento_repasse,
            natureza_despesa=dados.natureza_despesa,
            nivel=dados.nivel,
            projeto_id=dados.projeto_id,
            tema=dados.tema,
            ies=dados.ies,
            missao_parametros=dados.missao_parametros,
        )
        db.add(orcamento)
    else:
        # Atualização idempotente dos valores
        orcamento.aprovado = dados.aprovado
        orcamento.executado = dados.executado
        orcamento.solicitado = dados.solicitado
        orcamento.valor_empenhado = dados.valor_empenhado
        if dados.fonte_nome:
            orcamento.fonte_nome = dados.fonte_nome
        if dados.instrumento_repasse:
            orcamento.instrumento_repasse = dados.instrumento_repasse
        if dados.missao_parametros:
            orcamento.missao_parametros = dados.missao_parametros

    db.commit()
    db.refresh(orcamento)
    return orcamento


def atualizar_orcamento(
    db: Session,
    rede_id: str,
    orcamento_id: str,
    dados: OrcamentoUpdate,
) -> Orcamento:
    """Aplica atualizações parciais nos campos de uma linha orçamentária existente."""
    orcamento = obter_orcamento(db, rede_id, orcamento_id)

    update_dict = dados.model_dump(exclude_unset=True)
    for campo, valor in update_dict.items():
        if hasattr(orcamento, campo):
            setattr(orcamento, campo, valor)

    db.commit()
    db.refresh(orcamento)
    return orcamento


def deletar_orcamento(db: Session, rede_id: str, orcamento_id: str) -> bool:
    """Exclui permanentemente uma linha orçamentária."""
    orcamento = obter_orcamento(db, rede_id, orcamento_id)
    db.delete(orcamento)
    db.commit()
    return True


def obter_resumo_financeiro(
    db: Session,
    rede_id: str,
    exercicio: Optional[int] = None,
) -> OrcamentoResumo:
    """Calcula a soma de orçamentos, execução, saldos e detalhamento por rubrica."""
    orcamentos = listar_orcamentos(db, rede_id, exercicio=exercicio)

    total_solicitado = 0.0
    total_aprovado = 0.0
    total_empenhado = 0.0
    total_executado = 0.0

    por_rubrica: Dict[str, Dict[str, float]] = {}
    por_exercicio: Dict[str, Dict[str, float]] = {}

    for o in orcamentos:
        sol = float(o.solicitado or 0.0)
        apr = float(o.aprovado or 0.0)
        emp = float(o.valor_empenhado or 0.0)
        exe = float(o.executado or 0.0)

        total_solicitado += sol
        total_aprovado += apr
        total_empenhado += emp
        total_executado += exe

        # Agrupamento por rubrica
        rub = o.rubrica or "outros"
        if rub not in por_rubrica:
            por_rubrica[rub] = {"aprovado": 0.0, "executado": 0.0, "empenhado": 0.0}
        por_rubrica[rub]["aprovado"] += apr
        por_rubrica[rub]["executado"] += exe
        por_rubrica[rub]["empenhado"] += emp

        # Agrupamento por exercício
        ex = str(o.exercicio)
        if ex not in por_exercicio:
            por_exercicio[ex] = {"aprovado": 0.0, "executado": 0.0, "empenhado": 0.0}
        por_exercicio[ex]["aprovado"] += apr
        por_exercicio[ex]["executado"] += exe
        por_exercicio[ex]["empenhado"] += emp

    saldo_remanescente = total_aprovado - total_executado
    percentual_executado = (total_executado / total_aprovado * 100) if total_aprovado > 0 else 0.0

    return OrcamentoResumo(
        total_solicitado=round(total_solicitado, 2),
        total_aprovado=round(total_aprovado, 2),
        total_empenhado=round(total_empenhado, 2),
        total_executado=round(total_executado, 2),
        saldo_remanescente=round(saldo_remanescente, 2),
        percentual_executado=round(percentual_executado, 1),
        por_rubrica=por_rubrica,
        por_exercicio=por_exercicio,
    )

