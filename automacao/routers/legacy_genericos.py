# -*- coding: utf-8 -*-
"""
legacy_genericos.py — Rotas genéricas de retrocompatibilidade para consulta de coleções.

O frontend consome GET /api/{rede}/{colecao} e GET /api/{rede}/{colecao}/{doc_id}
para acessar dados semi-estruturados da tabela colecoes_documentos.
Estas rotas devem ser registradas POR ÚLTIMO no FastAPI para não conflitar
com os prefixos dos routers específicos.
"""

from fastapi import APIRouter, HTTPException, Query
from sqlalchemy import text
from sqlalchemy.orm import Session
from fastapi import Depends

from automacao.core.database import get_db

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
