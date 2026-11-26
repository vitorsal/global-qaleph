# -*- coding: utf-8 -*-
"""
filtros_service.py — Motor compartilhado de filtros cruzados no backend.
Aplica filtros opcionais padronizados (`ies`, `tema_id`, `ano`) sobre queries
SQLAlchemy de qualquer dimensão, Plano de Ação, Orçamento e Relatórios,
resolvendo joins implícitos com `Tema`, `TemaPpg` e colunas de data/exercício.
"""

import uuid
from typing import Any

from fastapi import HTTPException
from sqlalchemy import extract, func, or_
from sqlalchemy.orm import Session

from app.models.rede import Tema, TemaPpg


def _norm(val: Any) -> str | None:
    if val is None:
        return None
    s = str(val).strip()
    if not s or s.lower() in ("todos", "todas", "all", "null", "undefined"):
        return None
    return s


def parse_uuid(val: Any) -> uuid.UUID | None:
    """Converte UUID ou string UUID válida para `uuid.UUID`; retorna None caso contrário."""
    if val is None:
        return None
    if isinstance(val, uuid.UUID):
        return val
    s = str(val).strip()
    if not s:
        return None
    try:
        return uuid.UUID(s)
    except (ValueError, TypeError, AttributeError):
        return None


def buscar_tema_por_ref(db: Session, rede_id: str, ref: Any) -> Tema | None:
    """Busca um Tema na rede pelo UUID (`tema.id`) ou pelo nome (case-insensitive)."""
    s = _norm(ref)
    if not s:
        return None
    uid = parse_uuid(s)
    if uid is not None:
        return db.query(Tema).filter(Tema.rede_id == rede_id, Tema.id == uid).first()
    return (
        db.query(Tema)
        .filter(Tema.rede_id == rede_id, func.lower(func.trim(Tema.nome)) == s.lower())
        .first()
    )


def resolver_tema(db: Session, rede_id: str, ref: Any, *, obrigatorio: bool = False) -> Tema | None:
    """Resolve `ref` (UUID ou nome) para o objeto `Tema` da rede, levantando HTTP 422 se inválido."""
    s = _norm(ref)
    if not s:
        if obrigatorio:
            raise HTTPException(
                status_code=422,
                detail="É obrigatório informar o Tema Estratégico vinculado.",
            )
        return None
    tema = buscar_tema_por_ref(db, rede_id, s)
    if not tema:
        raise HTTPException(
            status_code=422,
            detail=f"Tema estratégico '{s}' não encontrado na rede '{rede_id}'.",
        )
    return tema


def resolver_tema_id(
    db: Session, rede_id: str, ref: Any, *, obrigatorio: bool = False
) -> uuid.UUID | None:
    """Resolve `ref` (UUID ou nome) para `tema.id` (`UUID`)."""
    tema = resolver_tema(db, rede_id, ref, obrigatorio=obrigatorio)
    return tema.id if tema else None


def mapa_temas_rede(db: Session, rede_id: str) -> dict[uuid.UUID, str]:
    """Retorna mapa `{tema.id: tema.nome}` da rede para serialização rápida."""
    return dict(db.query(Tema.id, Tema.nome).filter(Tema.rede_id == rede_id).all())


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
        tema_obj = buscar_tema_por_ref(db, rede_id, tema_n)
        if not tema_obj:
            return set()
        q = q.filter(TemaPpg.tema_id == tema_obj.id)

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
    tema = buscar_tema_por_ref(db, rede_id, tema_n)
    if not tema:
        return set()
    if tema.ies_participantes:
        for item in tema.ies_participantes:
            if item and str(item).strip():
                ies_set.add(str(item).strip().lower())
    ppgs = (
        db.query(TemaPpg.ies).filter(TemaPpg.rede_id == rede_id, TemaPpg.tema_id == tema.id).all()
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
        tema_obj = buscar_tema_por_ref(db, rede_id, tema_n)
        if col_tema is not None:
            if col_tema.key == "tema_id":
                query = query.filter(col_tema == tema_obj.id) if tema_obj else query.filter(False)
            else:
                alvo_nome = tema_obj.nome if tema_obj else tema_n
                query = query.filter(func.lower(func.trim(col_tema)) == alvo_nome.lower())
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
        for attr in ("ano", "ano_referencia", "ano_letivo", "exercicio"):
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
