# -*- coding: utf-8 -*-
"""
Pacote monitoring — Monitoramento proativo de prazos, marcos e relatórios.
"""

from automacao.tasks.monitoring.monitoramento_prazos import (
    verificar_prazos_relatorios,
    executar_monitoramento_diario,
    JANELAS_DIAS_ALERTA,
)

__all__ = [
    "verificar_prazos_relatorios",
    "executar_monitoramento_diario",
    "JANELAS_DIAS_ALERTA",
]

