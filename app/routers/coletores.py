# -*- coding: utf-8 -*-
"""
coletores.py — Router para disparo manual de coletores em background.
"""

from fastapi import APIRouter, BackgroundTasks, Depends, HTTPException, Query

from app.core.security import obter_usuario_logado, usuario_eh_plataforma
from app.tasks.scheduler import executar_ciclo_coletores


router = APIRouter(prefix="/api/coletores", tags=["Coletores e Jobs"])


@router.post("/executar", summary="Dispara execução dos coletores em background")
def disparar_coletores(
    background_tasks: BackgroundTasks,
    rede: str = Query(..., min_length=1, description="Rede específica para executar"),
    so: str = Query(None, description="Nome de coletor específico (ex: cambio_ptax.py)"),
    user: dict = Depends(obter_usuario_logado),
):
    """Dispara a execução dos coletores assincronamente em background."""
    if not usuario_eh_plataforma(user):
        raise HTTPException(
            status_code=403,
            detail="Acesso negado: execução de coletores é restrita à administração da plataforma.",
        )
    rede_norm = rede.strip()
    if not rede_norm:
        raise HTTPException(status_code=422, detail="Parâmetro 'rede' é obrigatório.")
    background_tasks.add_task(executar_ciclo_coletores, rede=rede_norm, so=so)
    return {
        "ok": True,
        "mensagem": "Ciclo de coletores iniciado em segundo plano.",
        "parametros": {"rede": rede_norm, "so": so},
    }
