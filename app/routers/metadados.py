# -*- coding: utf-8 -*-
"""
metadados.py — Router para fonte única de domínios (enums) e catálogos oficiais CAPES.
"""

from enum import Enum

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

import app.schemas as schemas_pkg
from app.core.database import get_db
from app.core.security import obter_usuario_logado
from app.models import CatalogoGrandeAreaCapes, CatalogoPoliticaPublica


router = APIRouter(prefix="/api/metadados", tags=["Metadados e Catálogos"])


@router.get(
    "/enums",
    summary="Exporta os 17 enums canônicos de domínio para o frontend (ARQ-005)",
)
def listar_enums_canonicos(user: dict = Depends(obter_usuario_logado)):
    enums_out: dict[str, list[dict[str, str]]] = {}
    for nome in getattr(schemas_pkg, "__all__", []):
        obj = getattr(schemas_pkg, nome, None)
        if isinstance(obj, type) and issubclass(obj, Enum):
            enums_out[nome] = [{"nome": m.name, "valor": str(m.value)} for m in obj]
    return {"total_enums": len(enums_out), "enums": enums_out}


@router.get(
    "/politicas-publicas",
    summary="Lista as políticas públicas oficiais do Anexo IV (MET-020)",
)
def listar_politicas_publicas(
    db: Session = Depends(get_db),
    user: dict = Depends(obter_usuario_logado),
):
    rows = (
        db.query(CatalogoPoliticaPublica)
        .filter(CatalogoPoliticaPublica.ativo.is_(True))
        .order_by(CatalogoPoliticaPublica.codigo)
        .all()
    )
    return [{"codigo": r.codigo, "nome": r.nome, "ativo": r.ativo} for r in rows]


@router.get(
    "/grandes-areas",
    summary="Lista as Grandes Áreas do Conhecimento CAPES (MET-020)",
)
def listar_grandes_areas(
    db: Session = Depends(get_db),
    user: dict = Depends(obter_usuario_logado),
):
    rows = db.query(CatalogoGrandeAreaCapes).order_by(CatalogoGrandeAreaCapes.codigo).all()
    return [{"codigo": r.codigo, "nome": r.nome} for r in rows]
