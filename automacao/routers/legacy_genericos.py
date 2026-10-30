# -*- coding: utf-8 -*-
"""
legacy_genericos.py — Rotas genéricas de retrocompatibilidade para consulta de coleções.

O frontend consome GET /api/{rede}/{colecao} e GET /api/{rede}/{colecao}/{doc_id}
para acessar dados semi-estruturados da tabela colecoes_documentos.
Estas rotas devem ser registradas POR ÚLTIMO no FastAPI para não conflitar
com os prefixos dos routers específicos.
"""

import json
import logging
import uuid
from fastapi import APIRouter, HTTPException, Query, Depends, status
from sqlalchemy import text
from sqlalchemy.orm import Session

from automacao.core.database import get_db
from automacao.core.security import obter_usuario_logado

logger = logging.getLogger(__name__)

router = APIRouter(tags=["Coleções Genéricas (Legado)"])


@router.get("/api/{rede}/{colecao}", summary="Lista documentos de uma coleção genérica")
def listar_documentos(
    rede: str,
    colecao: str,
    limite: int = Query(100, le=1000),
    db: Session = Depends(get_db),
):
    """Retorna documentos de uma coleção semi-estruturada do PostgreSQL (retrocompatibilidade)."""
    rows = db.execute(
        text("""
            SELECT doc_id, dados FROM colecoes_documentos
            WHERE rede_id = :r AND colecao = :c
            ORDER BY doc_id
            LIMIT :lim
        """),
        {"r": rede, "c": colecao, "lim": limite},
    ).fetchall()

    documentos = [{"id": r[0], "dados": r[1] if isinstance(r[1], dict) else {}} for r in rows]
    return {"rede": rede, "colecao": colecao, "total": len(documentos), "documentos": documentos}


@router.get("/api/{rede}/{colecao}/{doc_id}", summary="Obtém um documento específico por ID")
def obter_documento(
    rede: str,
    colecao: str,
    doc_id: str,
    db: Session = Depends(get_db),
):
    """Recupera um documento individual da coleção semi-estruturada."""
    row = db.execute(
        text("""
            SELECT doc_id, dados FROM colecoes_documentos
            WHERE rede_id = :r AND colecao = :c AND doc_id = :id
        """),
        {"r": rede, "c": colecao, "id": doc_id},
    ).fetchone()

    if not row:
        raise HTTPException(status_code=404, detail=f"Documento '{doc_id}' não encontrado.")

    return {"id": row[0], "dados": row[1] if isinstance(row[1], dict) else {}}


@router.post("/api/{rede}/{colecao}", status_code=status.HTTP_201_CREATED, summary="Cria novo documento na coleção genérica")
def criar_documento(
    rede: str,
    colecao: str,
    payload: dict,
    user: dict = Depends(obter_usuario_logado),
    db: Session = Depends(get_db),
):
    """Grava um novo documento na coleção semi-estruturada e dispara os hooks registrados."""
    doc_id = str(payload.get("id") or f"doc_{uuid.uuid4().hex[:12]}")
    depois = dict(payload)
    if "id" not in depois:
        depois["id"] = doc_id

    db.execute(
        text("""
            INSERT INTO colecoes_documentos (rede_id, colecao, doc_id, dados, criado_em, atualizado_em)
            VALUES (:r, :c, :id, CAST(:dados AS jsonb), NOW(), NOW())
            ON CONFLICT (rede_id, colecao, doc_id) DO UPDATE SET dados = CAST(:dados AS jsonb), atualizado_em = NOW();
        """),
        {"r": rede, "c": colecao, "id": doc_id, "dados": json.dumps(depois)},
    )
    db.commit()

    from automacao.core.events import dispatch, dispatch_global
    try:
        if rede and rede != "__global__":
            dispatch(db, rede, colecao, doc_id, None, depois)
        else:
            dispatch_global(db, colecao, doc_id, None, depois)
    except Exception as e:
        logger.error("[legacy_genericos] Erro no dispatch de %s: %s", colecao, e)

    return {"ok": True, "id": doc_id, "dados": depois}


@router.put("/api/{rede}/{colecao}/{doc_id}", summary="Grava ou atualiza documento na coleção genérica")
def gravar_documento(
    rede: str,
    colecao: str,
    doc_id: str,
    payload: dict,
    user: dict = Depends(obter_usuario_logado),
    db: Session = Depends(get_db),
):
    """Atualiza documento na coleção semi-estruturada e dispara os hooks pós-escrita."""
    row = db.execute(
        text("SELECT dados FROM colecoes_documentos WHERE rede_id = :r AND colecao = :c AND doc_id = :id"),
        {"r": rede, "c": colecao, "id": doc_id},
    ).fetchone()
    antes = row[0] if row and isinstance(row[0], dict) else {}

    depois = dict(antes)
    for k, v in payload.items():
        if v is None:
            depois.pop(k, None)
        else:
            depois[k] = v
    if "id" not in depois:
        depois["id"] = doc_id

    db.execute(
        text("""
            INSERT INTO colecoes_documentos (rede_id, colecao, doc_id, dados, criado_em, atualizado_em)
            VALUES (:r, :c, :id, CAST(:dados AS jsonb), NOW(), NOW())
            ON CONFLICT (rede_id, colecao, doc_id) DO UPDATE SET dados = CAST(:dados AS jsonb), atualizado_em = NOW();
        """),
        {"r": rede, "c": colecao, "id": doc_id, "dados": json.dumps(depois)},
    )
    db.commit()

    from automacao.core.events import dispatch, dispatch_global
    try:
        if rede and rede != "__global__":
            dispatch(db, rede, colecao, doc_id, antes, depois)
        else:
            dispatch_global(db, colecao, doc_id, antes, depois)
    except Exception as e:
        logger.error("[legacy_genericos] Erro no dispatch de %s: %s", colecao, e)

    return {"ok": True, "id": doc_id, "dados": depois}


@router.delete("/api/{rede}/{colecao}/{doc_id}", summary="Remove documento da coleção genérica")
def excluir_documento(
    rede: str,
    colecao: str,
    doc_id: str,
    user: dict = Depends(obter_usuario_logado),
    db: Session = Depends(get_db),
):
    """Remove documento e notifica os hooks da exclusão."""
    row = db.execute(
        text("SELECT dados FROM colecoes_documentos WHERE rede_id = :r AND colecao = :c AND doc_id = :id"),
        {"r": rede, "c": colecao, "id": doc_id},
    ).fetchone()
    antes = row[0] if row and isinstance(row[0], dict) else None

    db.execute(
        text("DELETE FROM colecoes_documentos WHERE rede_id = :r AND colecao = :c AND doc_id = :id"),
        {"r": rede, "c": colecao, "id": doc_id},
    )
    db.commit()

    from automacao.core.events import dispatch, dispatch_global
    try:
        if rede and rede != "__global__":
            dispatch(db, rede, colecao, doc_id, antes, None)
        else:
            dispatch_global(db, colecao, doc_id, antes, None)
    except Exception as e:
        logger.error("[legacy_genericos] Erro no dispatch de exclusão de %s: %s", colecao, e)

    return {"ok": True, "id": doc_id, "mensagem": f"Documento '{doc_id}' excluído com sucesso."}
