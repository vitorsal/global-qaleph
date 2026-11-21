# -*- coding: utf-8 -*-
"""
Pacote tasks — Tarefas em segundo plano, monitoramentos, agendador e coletores de dados.
"""

from app.tasks.monitoring import monitoramento_prazos
from app.tasks.monitoring.monitoramento_prazos import (
    JANELAS_DIAS_ALERTA,
    executar_monitoramento_diario,
    verificar_prazos_relatorios,
)
from app.tasks.scheduler import (
    executar_ciclo_coletores,
    iniciar_scheduler,
    parar_scheduler,
)


__all__ = [
    "iniciar_scheduler",
    "parar_scheduler",
    "executar_ciclo_coletores",
    "verificar_prazos_relatorios",
    "executar_monitoramento_diario",
    "JANELAS_DIAS_ALERTA",
    "monitoramento_prazos",
]
