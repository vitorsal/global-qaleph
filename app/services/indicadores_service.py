# -*- coding: utf-8 -*-
"""
indicadores_service.py — Regras de negócio para Indicadores de Dimensão e Baselines CAPES.
"""

import uuid
from datetime import date
from typing import Any

from fastapi import HTTPException
from sqlalchemy.orm import Session

from app.models import DimensaoBaseline, DimensaoIndicador
from app.schemas.indicadores import (
    DimensaoBaselineCreate,
    DimensaoBaselineUpdate,
    DimensaoIndicadorCreate,
    DimensaoIndicadorUpdate,
)
from app.services.filtros_service import aplicar_filtros_cruzados


# ── Dimensão Indicador ─────────────────────────────────────────────────────


def listar_indicadores(
    db: Session,
    rede_id: str,
    dim: int | None = None,
    ies: str | None = None,
    tipo: str | None = None,
    tema_id: str | None = None,
    ano: int | None = None,
) -> list[DimensaoIndicador]:
    """Lista indicadores das dimensões com filtros opcionais."""
    query = db.query(DimensaoIndicador).filter(DimensaoIndicador.rede_id == rede_id)
    if dim is not None:
        query = query.filter(DimensaoIndicador.dim == dim)
    if tipo:
        query = query.filter(DimensaoIndicador.tipo == tipo)
    query = aplicar_filtros_cruzados(
        query, db, rede_id, DimensaoIndicador, ies=ies, tema_id=tema_id, ano=ano
    )
    return query.order_by(DimensaoIndicador.dim, DimensaoIndicador.nome).all()


def obter_indicador(db: Session, rede_id: str, indicador_id: str) -> DimensaoIndicador:
    """Recupera um indicador específico por UUID, label ou nome."""
    query = db.query(DimensaoIndicador).filter(DimensaoIndicador.rede_id == rede_id)
    try:
        u = uuid.UUID(str(indicador_id))
        ind = query.filter(DimensaoIndicador.id == u).first()
    except (ValueError, AttributeError):
        ind = query.filter(
            (DimensaoIndicador.label == indicador_id) | (DimensaoIndicador.nome == indicador_id)
        ).first()

    if not ind:
        raise HTTPException(
            status_code=404,
            detail=f"Indicador '{indicador_id}' não encontrado na rede '{rede_id}'.",
        )
    return ind


def criar_indicador(db: Session, rede_id: str, dados: DimensaoIndicadorCreate) -> DimensaoIndicador:
    """Cria um novo indicador de dimensão."""
    ind = DimensaoIndicador(
        id=uuid.uuid4(),
        rede_id=rede_id,
        atualizado_em=date.today(),
    )
    for campo, valor in dados.model_dump(exclude_unset=True).items():
        if hasattr(ind, campo):
            setattr(ind, campo, valor)

    db.add(ind)
    db.commit()
    db.refresh(ind)
    return ind


def atualizar_indicador(
    db: Session,
    rede_id: str,
    indicador_id: str,
    dados: DimensaoIndicadorUpdate,
) -> DimensaoIndicador:
    """Atualização parcial de um indicador existente."""
    ind = obter_indicador(db, rede_id, indicador_id)
    update_dict = dados.model_dump(exclude_unset=True)
    for campo, valor in update_dict.items():
        if hasattr(ind, campo):
            setattr(ind, campo, valor)
    ind.atualizado_em = date.today()
    db.commit()
    db.refresh(ind)
    return ind


def definir_meta(
    db: Session,
    rede_id: str,
    indicador_id: str,
    meta: float,
    justificativa: str,
    user: dict,
) -> DimensaoIndicador:
    """Define a meta de um indicador com validação de perfil e auditoria (equivalente ao legado definirMetaDimensao)."""
    from app.services.redes_service import exigir_pode_gerir_rede

    exigir_pode_gerir_rede(db, user, rede_id)

    if not justificativa or len(justificativa.strip()) < 10:
        raise HTTPException(
            status_code=400,
            detail="Justificativa fundamentada é obrigatória (mínimo de 10 caracteres).",
        )
    if meta < 0 or meta > 1_000_000_000:
        raise HTTPException(
            status_code=400, detail="Meta fora dos limites permitidos (0 a 1.000.000.000)."
        )

    ind = obter_indicador(db, rede_id, indicador_id)
    anterior = float(ind.meta or 0)
    ind.meta = meta
    ind.atualizado_em = date.today()
    autor = user.get("email") or user.get("sub") or "desconhecido"
    ind.atualizado_por = autor

    registro_auditoria = f"[{date.today().isoformat()}] Meta alterada de {anterior} para {meta} por {autor}: {justificativa.strip()}"
    if ind.observacao:
        ind.observacao = f"{registro_auditoria}\n{ind.observacao}"
    else:
        ind.observacao = registro_auditoria

    db.commit()
    db.refresh(ind)
    return ind


def deletar_indicador(db: Session, rede_id: str, indicador_id: str) -> bool:
    """Exclui um indicador de dimensão."""
    ind = obter_indicador(db, rede_id, indicador_id)
    db.delete(ind)
    db.commit()
    return True


def obter_resumo_alertas_metas(
    db: Session,
    rede_id: str,
    ies: str | None = None,
    tema_id: str | None = None,
    ano: int | None = None,
) -> dict[str, Any]:
    """
    Monitoramento de metas CAPES: verifica quais indicadores estão abaixo do
    limiar crítico de 80% de execução exigido nos marcos de 2 anos e 5 anos.
    """
    query = db.query(DimensaoIndicador).filter(DimensaoIndicador.rede_id == rede_id)
    query = aplicar_filtros_cruzados(
        query, db, rede_id, DimensaoIndicador, ies=ies, tema_id=tema_id, ano=ano
    )
    indicadores = query.all()
    total_com_meta = 0
    total_abaixo_80 = 0
    alertas = []

    for ind in indicadores:
        if ind.meta is not None and float(ind.meta) > 0:
            total_com_meta += 1
            val = float(ind.valor or 0.0)
            meta = float(ind.meta)
            pct = round((val / meta) * 100.0, 2)
            if pct < 80.0:
                total_abaixo_80 += 1
                alertas.append(
                    {
                        "id": str(ind.id),
                        "dim": ind.dim,
                        "nome": ind.nome,
                        "label": ind.label,
                        "valor": val,
                        "meta": meta,
                        "percentual_atingimento": pct,
                        "alerta_abaixo_80_porcento": True,
                        "alerta_marco_anos": (
                            f"Alerta: Indicador '{ind.nome}' está em {pct}% da meta, "
                            f"abaixo do limiar de 80% exigido nos marcos de 2 anos e 5 anos."
                        ),
                    }
                )

    conformidade = (
        round(((total_com_meta - total_abaixo_80) / total_com_meta * 100.0), 2)
        if total_com_meta > 0
        else 100.0
    )

    return {
        "rede_id": rede_id,
        "total_indicadores": len(indicadores),
        "total_com_meta": total_com_meta,
        "total_abaixo_80": total_abaixo_80,
        "percentual_conformidade": conformidade,
        "indicadores_em_alerta": alertas,
    }


# ── Dimensão Baseline ──────────────────────────────────────────────────────


def listar_baselines(
    db: Session,
    rede_id: str,
    ies: str | None = None,
) -> list[DimensaoBaseline]:
    """Lista os baselines da rede com filtro opcional por IES."""
    query = db.query(DimensaoBaseline).filter(DimensaoBaseline.rede_id == rede_id)
    if ies:
        query = query.filter(DimensaoBaseline.ies == ies)
    return query.order_by(DimensaoBaseline.ies, DimensaoBaseline.ordem).all()


def obter_baseline(db: Session, rede_id: str, baseline_id: str) -> DimensaoBaseline:
    """Recupera um baseline específico ou lança 404."""
    bl = (
        db.query(DimensaoBaseline)
        .filter(
            DimensaoBaseline.rede_id == rede_id,
            DimensaoBaseline.id == baseline_id,
        )
        .first()
    )
    if not bl:
        raise HTTPException(
            status_code=404, detail=f"Baseline '{baseline_id}' não encontrado na rede '{rede_id}'."
        )
    return bl


def salvar_baseline(db: Session, rede_id: str, dados: DimensaoBaselineCreate) -> DimensaoBaseline:
    """Cria ou atualiza (upsert) um registro de baseline por IES + label."""
    existente = (
        db.query(DimensaoBaseline)
        .filter(
            DimensaoBaseline.rede_id == rede_id,
            DimensaoBaseline.ies == dados.ies,
            DimensaoBaseline.label == dados.label,
        )
        .first()
    )

    if existente:
        if dados.vals is not None:
            existente.vals = dados.vals
        if dados.ordem is not None:
            existente.ordem = dados.ordem
        db.commit()
        db.refresh(existente)
        return existente

    bl = DimensaoBaseline(
        id=uuid.uuid4(),
        rede_id=rede_id,
        ies=dados.ies,
        label=dados.label,
        vals=dados.vals,
        ordem=dados.ordem,
    )
    db.add(bl)
    db.commit()
    db.refresh(bl)
    return bl


def atualizar_baseline(
    db: Session, rede_id: str, baseline_id: str, dados: DimensaoBaselineUpdate
) -> DimensaoBaseline:
    """Atualização parcial de um baseline existente."""
    bl = obter_baseline(db, rede_id, baseline_id)
    update_dict = dados.model_dump(exclude_unset=True)
    for campo, valor in update_dict.items():
        if hasattr(bl, campo):
            setattr(bl, campo, valor)
    db.commit()
    db.refresh(bl)
    return bl


def deletar_baseline(db: Session, rede_id: str, baseline_id: str) -> bool:
    """Exclui um registro de baseline."""
    bl = obter_baseline(db, rede_id, baseline_id)
    db.delete(bl)
    db.commit()
    return True
