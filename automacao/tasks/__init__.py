# -*- coding: utf-8 -*-
"""
Pacote tasks — Tarefas em segundo plano, monitoramentos, agendador e coletores de dados.
"""

from automacao.tasks.scheduler import (
    iniciar_scheduler,
    parar_scheduler,
    executar_ciclo_coletores,
)
from automacao.tasks.monitoring.monitoramento_prazos import (
    verificar_prazos_relatorios,
    executar_monitoramento_diario,
    JANELAS_DIAS_ALERTA,
)
from automacao.tasks.monitoring import monitoramento_prazos

__all__ = [
    "iniciar_scheduler",
    "parar_scheduler",
    "executar_ciclo_coletores",
    "verificar_prazos_relatorios",
    "executar_monitoramento_diario",
    "JANELAS_DIAS_ALERTA",
    "monitoramento_prazos",
]
