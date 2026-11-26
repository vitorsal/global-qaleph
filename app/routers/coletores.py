# -*- coding: utf-8 -*-
"""
coletores.py — Router para enfileiramento manual de coletores (consumido pelo worker `qaleph_coletores`).
"""

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.security import obter_usuario_logado, usuario_eh_plataforma
from app.tasks.lib.ingestao import enfileirar_coleta


router = APIRouter(prefix="/api/coletores", tags=["Coletores e Jobs"])


@router.post("/executar", summary="Enfileira execução dos coletores para o worker")
def disparar_coletores(
    rede: str = Query(..., min_length=1, description="Rede específica para executar"),
    so: str = Query(None, description="Nome de coletor específico (ex: ppgs_divulgacao)"),
    user: dict = Depends(obter_usuario_logado),
    db: Session = Depends(get_db),
):
    """Registra execução assíncrona na fila PostgreSQL para o contêiner de coletores."""
    if not usuario_eh_plataforma(user):
        raise HTTPException(
            status_code=403,
            detail="Acesso negado: execução de coletores é restrita à administração da plataforma.",
        )
    rede_norm = rede.strip()
    if not rede_norm:
        raise HTTPException(status_code=422, detail="Parâmetro 'rede' é obrigatório.")

    modulo = so.strip() if so and so.strip() else "ciclo"
    job = enfileirar_coleta(
        db,
        rede_id=rede_norm,
        modulo=modulo,
        solicitado_por=str(user.get("email") or user.get("sub") or "admin"),
    )
    db.commit()
    return {
        "ok": True,
        "job_id": str(job.id),
        "mensagem": "Execução enfileirada para o contêiner de coletores.",
        "parametros": {"rede": rede_norm, "modulo": modulo},
    }
