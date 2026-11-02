# -*- coding: utf-8 -*-
"""
coletores.py — Router para disparo manual de coletores em background.
"""

from fastapi import APIRouter, BackgroundTasks, Query, Depends

from automacao.core.security import obter_usuario_logado
from automacao.tasks.scheduler import executar_ciclo_coletores

router = APIRouter(prefix="/api/coletores", tags=["Coletores e Jobs"])


@router.post("/executar", summary="Dispara execução dos coletores em background")
def disparar_coletores(
    background_tasks: BackgroundTasks,
    rede: str = Query(None, description="Rede específica para executar"),
    so: str = Query(None, description="Nome de coletor específico (ex: cambio_ptax.py)"),
    user: dict = Depends(obter_usuario_logado),
):
    """Dispara a execução dos coletores assincronamente em background."""
    background_tasks.add_task(executar_ciclo_coletores, rede=rede, so=so)
    return {
        "ok": True,
        "mensagem": "Ciclo de coletores iniciado em segundo plano.",
        "parametros": {"rede": rede, "so": so},
    }
