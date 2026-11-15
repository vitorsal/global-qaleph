# -*- coding: utf-8 -*-
"""
filtros_service.py — Motor compartilhado de filtros cruzados no backend.
Aplica filtros opcionais padronizados (`ies`, `tema_id`, `ano`) sobre queries
SQLAlchemy de qualquer dimensão, Plano de Ação, Orçamento e Relatórios,
resolvendo joins implícitos com `Tema`, `TemaPpg` e colunas de data/exercício.
"""

from sqlalchemy import extract, func, or_
from sqlalchemy.orm import Session

from app.models.rede import Tema, TemaPpg


def _norm(val: str | None) -> str | None:
    if val is None:
        return None
    s = str(val).strip()
    if not s or s.lower() in ("todos", "todas", "all", "null", "undefined"):
        return None
    return s


def resolver_ppg_keys(
    db: Session,
    rede_id: str,
    ies: str | None = None,
    tema_id: str | None = None,
) -> set[str]:
    """Retorna chaves de PPG (codigo_ppg, id, nome_ppg) que atendem aos filtros de IES/Tema."""
    q = db.query(TemaPpg).filter(TemaPpg.rede_id == rede_id)
    ies_n = _norm(ies)
    tema_n = _norm(tema_id)
    if ies_n:
        q = q.filter(func.lower(func.trim(TemaPpg.ies)) == ies_n.lower())
    if tema_n:
        q = q.filter(func.lower(func.trim(TemaPpg.tema_nome)) == tema_n.lower())

    keys: set[str] = set()
    for p in q.all():
        if p.codigo_ppg:
            keys.add(p.codigo_ppg.strip())
        if p.id:
            keys.add(str(p.id))
        if p.nome_ppg:
            keys.add(p.nome_ppg.strip())
    return keys


def resolver_ies_do_tema(
    db: Session,
    rede_id: str,
    tema_id: str,
) -> set[str]:
    """Retorna siglas de IES vinculadas a um Tema Estratégico (via Tema.ies_participantes ou TemaPpg)."""
    tema_n = _norm(tema_id)
    if not tema_n:
        return set()
    ies_set: set[str] = set()
    tema = (
        db.query(Tema)
        .filter(Tema.rede_id == rede_id, func.lower(func.trim(Tema.nome)) == tema_n.lower())
        .first()
    )
    if tema and tema.ies_participantes:
        for item in tema.ies_participantes:
            if item and str(item).strip():
                ies_set.add(str(item).strip().lower())
    ppgs = (
        db.query(TemaPpg.ies)
        .filter(
            TemaPpg.rede_id == rede_id, func.lower(func.trim(TemaPpg.tema_nome)) == tema_n.lower()
        )
        .all()
    )
    for (ies_val,) in ppgs:
        if ies_val and str(ies_val).strip():
            ies_set.add(str(ies_val).strip().lower())
    return ies_set


def _coluna_ies(model):
    for attr in ("ies", "instituicao_id", "ies_beneficiaria", "ies_executora"):
        if hasattr(model, attr):
            return getattr(model, attr)
    return None


def _coluna_tema(model):
    for attr in ("tema_id", "tema_nome", "tema"):
        if hasattr(model, attr):
            return getattr(model, attr)
    return None


def aplicar_filtros_cruzados(
    query,
    db: Session,
    rede_id: str,
    model,
    ies: str | None = None,
    tema_id: str | None = None,
    ano: int | None = None,
):
    """
    Aplica filtros opcionais consistentes (`ies`, `tema_id`, `ano`) sobre uma query SQLAlchemy.
    """
    ies_n = _norm(ies)
    tema_n = _norm(tema_id)

    if ies_n:
        col_ies = _coluna_ies(model)
        if col_ies is not None:
            query = query.filter(func.lower(func.trim(col_ies)) == ies_n.lower())
        elif hasattr(model, "ppg_id"):
            ppg_keys = resolver_ppg_keys(db, rede_id, ies=ies_n)
            if ppg_keys:
                query = query.filter(model.ppg_id.in_(list(ppg_keys)))
            else:
                query = query.filter(False)

    if tema_n:
        col_tema = _coluna_tema(model)
        if col_tema is not None:
            query = query.filter(func.lower(func.trim(col_tema)) == tema_n.lower())
        elif hasattr(model, "ppg_id"):
            ppg_keys = resolver_ppg_keys(db, rede_id, tema_id=tema_n)
            if ppg_keys:
                query = query.filter(model.ppg_id.in_(list(ppg_keys)))
            else:
                query = query.filter(False)
        else:
            col_ies = _coluna_ies(model)
            if col_ies is not None:
                ies_tema = resolver_ies_do_tema(db, rede_id, tema_n)
                if ies_tema:
                    query = query.filter(func.lower(func.trim(col_ies)).in_(list(ies_tema)))
                else:
                    query = query.filter(False)

    if ano is not None:
        ano_int = int(ano)
        conds = []
        for attr in ("ano", "ano_referencia", "ano_letivo", "exercicio", "ano_exercicio"):
            if hasattr(model, attr):
                conds.append(getattr(model, attr) == ano_int)
                break
        if not conds:
            for attr in (
                "data_inicio",
                "data_realizacao",
                "data_defesa",
                "data_publicacao",
                "data_envio",
                "data_assinatura",
            ):
                if hasattr(model, attr):
                    col = getattr(model, attr)
                    conds.append(extract("year", col) == ano_int)
                    break
        if conds:
            query = query.filter(or_(*conds))

    return query
