# -*- coding: utf-8 -*-
"""
scheduler.py — Configuração do APScheduler para agendamento de coletores e jobs em background.
"""

import sys
import subprocess
from datetime import datetime, timezone

from automacao.core.config import settings

try:
    from apscheduler.schedulers.background import BackgroundScheduler
    scheduler = BackgroundScheduler()
    _HAS_APSCHEDULER = True
except ImportError:
    scheduler = None
    _HAS_APSCHEDULER = False


def executar_ciclo_coletores(rede: str = None, so: str = None):
    """Executa o orquestrador diario de coletores."""
    cmd = [sys.executable, "-m", "automacao.jobs.diario"]
    if rede:
        cmd.extend(["--rede", rede])
    if so:
        cmd.extend(["--so", so])

    print(f"[{datetime.now(timezone.utc).isoformat()}] [Scheduler] Executando: {' '.join(cmd)}")
    try:
        resultado = subprocess.run(cmd, capture_output=True, text=True, check=False)
        print(f"[Scheduler] Saída (código {resultado.returncode}):\n{resultado.stdout}")
        if resultado.stderr:
            print(f"[Scheduler] Erros:\n{resultado.stderr}")
    except Exception as e:
        print(f"[Scheduler] Falha ao rodar subprocesso: {e}")


def iniciar_scheduler():
    """Registra os jobs e inicia o scheduler."""
    if not _HAS_APSCHEDULER:
        print("[Scheduler] APScheduler não instalado — agendamento desabilitado.")
        return

    hora = settings.SCHEDULE_HOUR
    scheduler.add_job(
        executar_ciclo_coletores,
        "cron",
        hour=hora,
        minute=0,
        id="ciclo_diario_coletores",
    )
    scheduler.start()
    print(f"[Scheduler] Agendador iniciado: ciclo diário programado para {hora:02d}:00 UTC.")


def parar_scheduler():
    """Desliga o scheduler de forma graciosa."""
    if not _HAS_APSCHEDULER or not scheduler:
        return
    scheduler.shutdown()
    print("[Scheduler] Agendador finalizado.")
