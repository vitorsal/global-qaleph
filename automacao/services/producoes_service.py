# -*- coding: utf-8 -*-
"""
producoes_service.py — Serviço e regras de negócio da dimensão Produção Intelectual e Tecnológica.
Modo de Acompanhamento e Gestão da Execução da Rede Aprovada (registros ilimitados).
"""

import uuid
from typing import Optional, List, Dict, Any
from datetime import datetime, timezone
from fastapi import HTTPException
from sqlalchemy.orm import Session

from automacao.models import ProducaoIntelectual
from automacao.schemas.producoes import (
    ProducaoIntelectualCreate,
    ProducaoIntelectualUpdate,
    EstatisticasProducoesResponse,
)


def listar_producoes(
    db: Session,
    rede_id: str,
    fase_projeto: Optional[str] = None,
    categoria: Optional[str] = None,
    instituicao_id: Optional[str] = None,
    tema_id: Optional[str] = None,
    is_destaque_impacto: Optional[bool] = None,
    possui_credito_capes: Optional[bool] = None,
) -> List[ProducaoIntelectual]:
    """Lista produções intelectuais da rede com filtros opcionais."""
    query = db.query(ProducaoIntelectual).filter(ProducaoIntelectual.rede_id == rede_id)
    if fase_projeto:
        query = query.filter(ProducaoIntelectual.fase_projeto == fase_projeto.upper())
    if categoria:
        query = query.filter(ProducaoIntelectual.categoria == categoria.upper())
    if instituicao_id:
        query = query.filter(ProducaoIntelectual.instituicao_id == instituicao_id)
    if tema_id:
        query = query.filter(ProducaoIntelectual.tema_id == tema_id)
    if is_destaque_impacto is not None:
        query = query.filter(ProducaoIntelectual.is_destaque_impacto == is_destaque_impacto)
    if possui_credito_capes is not None:
        query = query.filter(ProducaoIntelectual.possui_credito_capes == possui_credito_capes)

    return query.order_by(ProducaoIntelectual.fase_projeto, ProducaoIntelectual.criado_em.desc()).all()


def obter_producao(db: Session, rede_id: str, producao_id: uuid.UUID) -> ProducaoIntelectual:
    """Recupera uma produção intelectual pelo UUID."""
    p = db.query(ProducaoIntelectual).filter(
        ProducaoIntelectual.id == producao_id,
        ProducaoIntelectual.rede_id == rede_id,
    ).first()
    if not p:
        raise HTTPException(
            status_code=404,
            detail=f"Produção intelectual '{producao_id}' não encontrada na rede '{rede_id}'.",
        )
    return p


def criar_producao(
    db: Session,
    rede_id: str,
    dados: ProducaoIntelectualCreate,
) -> ProducaoIntelectual:
    """
    Cadastra uma nova produção intelectual/tecnológica.
    Registros 100% livres e ilimitados por IES e Tema em modo de Acompanhamento e Gestão.
    """
    fase = dados.fase_projeto.value if hasattr(dados.fase_projeto, "value") else str(dados.fase_projeto).upper()
    categoria = dados.categoria.value if hasattr(dados.categoria, "value") else str(dados.categoria).upper()

    producao = ProducaoIntelectual(
        id=uuid.uuid4(),
        rede_id=rede_id,
        instituicao_id=dados.instituicao_id,
        tema_id=dados.tema_id,
        fase_projeto=fase,
        categoria=categoria,
        subtipo=dados.subtipo,
        titulo=dados.titulo,
        is_destaque_impacto=bool(dados.is_destaque_impacto),
        descricao=dados.descricao,
        resultados_obtidos_esperados=dados.resultados_obtidos_esperados,
        impactos_obtidos_esperados=dados.impactos_obtidos_esperados,
        agencias_fomentadoras=dados.agencias_fomentadoras,
        possui_credito_capes=bool(dados.possui_credito_capes),
        registrado_lattes_inpi=bool(dados.registrado_lattes_inpi),
        criado_em=datetime.now(timezone.utc),
        atualizado_em=datetime.now(timezone.utc),
    )
    db.add(producao)
    db.commit()
    db.refresh(producao)
    return producao


def atualizar_producao(
    db: Session,
    rede_id: str,
    producao_id: uuid.UUID,
    dados: ProducaoIntelectualUpdate,
) -> ProducaoIntelectual:
    """Atualização cadastral de uma produção intelectual existente."""
    p = obter_producao(db, rede_id, producao_id)
    update_data = dados.model_dump(exclude_unset=True)

    for campo, valor in update_data.items():
        if hasattr(p, campo):
            if campo == "fase_projeto" and valor is not None:
                valor = valor.value if hasattr(valor, "value") else str(valor).upper()
            elif campo == "categoria" and valor is not None:
                valor = valor.value if hasattr(valor, "value") else str(valor).upper()
            setattr(p, campo, valor)

    p.atualizado_em = datetime.now(timezone.utc)
    db.commit()
    db.refresh(p)
    return p


def deletar_producao(db: Session, rede_id: str, producao_id: uuid.UUID) -> None:
    """Exclui uma produção intelectual."""
    p = obter_producao(db, rede_id, producao_id)
    db.delete(p)
    db.commit()


def obter_estatisticas_producoes(db: Session, rede_id: str) -> EstatisticasProducoesResponse:
    """
    Retorna métricas consolidadas agrupadas por fase do projeto, categoria,
    destaques de impacto e percentual de conformidade de crédito da CAPES.
    """
    producoes = db.query(ProducaoIntelectual).filter(ProducaoIntelectual.rede_id == rede_id).all()

    por_fase: Dict[str, int] = {
        "DIAGNOSTICO_2017_2024": 0,
        "EXECUCAO_VIGENCIA": 0,
    }
    por_categoria: Dict[str, int] = {
        "CIENTIFICA": 0,
        "TECNOLOGICA": 0,
        "IMPACTO_SOCIEDADE": 0,
        "DIVULGACAO": 0,
    }

    total_destaque_impacto = 0
    total_execucao = 0
    execucao_com_credito_capes = 0
    total_registrado_lattes_inpi = 0

    for p in producoes:
        # Contagem por fase
        por_fase[p.fase_projeto] = por_fase.get(p.fase_projeto, 0) + 1

        # Contagem por categoria
        por_categoria[p.categoria] = por_categoria.get(p.categoria, 0) + 1

        # Destaque de impacto
        if p.is_destaque_impacto:
            total_destaque_impacto += 1

        # Conformidade Lattes / INPI
        if p.registrado_lattes_inpi:
            total_registrado_lattes_inpi += 1

        # Auditoria da fase de execução
        if p.fase_projeto == "EXECUCAO_VIGENCIA":
            total_execucao += 1
            if p.possui_credito_capes:
                execucao_com_credito_capes += 1

    percentual_credito = (
        round((execucao_com_credito_capes / total_execucao * 100.0), 2)
        if total_execucao > 0
        else 0.0
    )

    return EstatisticasProducoesResponse(
        rede_id=rede_id,
        total_producoes=len(producoes),
        por_fase=por_fase,
        por_categoria=por_categoria,
        total_destaque_impacto=total_destaque_impacto,
        total_execucao=total_execucao,
        execucao_com_credito_capes=execucao_com_credito_capes,
        percentual_credito_capes_execucao=percentual_credito,
        total_registrado_lattes_inpi=total_registrado_lattes_inpi,
    )

