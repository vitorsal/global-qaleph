# -*- coding: utf-8 -*-
"""
Pacote tasks — Tarefas assíncronas e agendadas em segundo plano.
"""

from automacao.tasks.monitoramento_prazos import (
    verificar_prazos_relatorios,
    executar_monitoramento_diario,
)

__all__ = [
    "verificar_prazos_relatorios",
    "executar_monitoramento_diario",
]

