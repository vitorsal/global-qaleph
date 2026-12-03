# -*- coding: utf-8 -*-
"""
scheduler.py — Configuração do APScheduler para agendamento de coletores e jobs.

Todos os horários em UTC. O fuso de referência é America/Sao_Paulo (UTC-3,
sem horário de verão desde 2019).
"""

import subprocess
import sys
from datetime import UTC, datetime

from app.core.config import settings


try:
    from apscheduler.schedulers.background import BackgroundScheduler

    scheduler = BackgroundScheduler()
    _HAS_APSCHEDULER = True
except ImportError:
    scheduler = None
    _HAS_APSCHEDULER = False


def executar_ciclo_coletores(rede: str = None, so: str = None):
    """Executa o orquestrador diario de coletores."""
    cmd = [sys.executable, "-m", "app.tasks.cron.diario"]
    if rede:
        cmd.extend(["--rede", rede])
    if so:
        cmd.extend(["--so", so])

    print(f"[{datetime.now(UTC).isoformat()}] [Scheduler] Executando: {' '.join(cmd)}")
    try:
        resultado = subprocess.run(cmd, capture_output=True, text=True, check=False)
        print(f"[Scheduler] Saída (código {resultado.returncode}):\n{resultado.stdout}")
        if resultado.stderr:
            print(f"[Scheduler] Erros:\n{resultado.stderr}")
    except Exception as e:
        print(f"[Scheduler] Falha ao rodar subprocesso: {e}")


def _rodar_job(modulo: str):
    """Wrapper genérico: importa e executa o job pelo nome do módulo."""
    import importlib

    mod = importlib.import_module(modulo)
    mod.executar()


def iniciar_scheduler():
    """Registra os jobs periódicos de coletores e notificações e inicia o scheduler."""
    if not _HAS_APSCHEDULER:
        print("[Scheduler] APScheduler não instalado — agendamento desabilitado.")
        return

    horarios = (settings.COLETA_HORARIOS_UTC or "").strip() or str(settings.SCHEDULE_HOUR)
    scheduler.add_job(
        executar_ciclo_coletores,
        "cron",
        hour=horarios,
        minute=0,
        id="ciclo_coletores_multidiario",
    )

    # Monitoramento das páginas cadastradas dos PPGs a cada 3 dias (06:15 BRT = 09:15 UTC)
    scheduler.add_job(
        executar_ciclo_coletores,
        "cron",
        kwargs={"so": "ppgs_divulgacao"},
        day="*/3",
        hour=9,
        minute=15,
        id="monitorar_paginas_ppg_3dias",
    )

    # Ciclo contínuo de enriquecimento incremental e recálculo das dimensões no contêiner isolado
    intervalo_min = max(5, int(getattr(settings, "COLETA_CONTINUA_MINUTOS", 30) or 30))
    scheduler.add_job(
        executar_ciclo_coletores,
        "interval",
        minutes=intervalo_min,
        kwargs={
            "so": (
                "producao_openalex,producao_veiculo_openalex,producao_acesso_aberto,"
                "beneficiarios_orcid,instituicoes_ror,ppgs_traducao,"
                "dimensoes_calcular"
            )
        },
        id="ciclo_continuo_enriquecimento",
        max_instances=1,
        coalesce=True,
    )

    # Verificador de URLs da Comunicação (5.3): janela diária dedicada, com jitter, para que
    # as 2 falhas consecutivas exigidas para "fora do ar" nunca ocorram em 30 min.
    scheduler.add_job(
        executar_ciclo_coletores,
        "cron",
        kwargs={"so": "comunicacao_link"},
        hour=6,
        minute=0,
        jitter=1800,
        id="verificador_links_comunicacao_diario",
        max_instances=1,
        coalesce=True,
    )

    # Atualização diária das fontes institucionais e descoberta de URLs de PPGs (05:30 UTC)
    scheduler.add_job(
        executar_ciclo_coletores,
        "cron",
        kwargs={"so": "ppgs_urls,sucupira_observatorio,openalex_ies"},
        hour=5,
        minute=30,
        id="coleta_institucional_diaria",
        max_instances=1,
        coalesce=True,
    )

    # ── Jobs migrados das Cloud Functions ──
    # Horários em UTC (BRT + 3h).
    jobs = [
        # 06:00 BRT → 09:00 UTC — documento comprobatório do membro
        ("app.tasks.cron.cobrar_documento", {"hour": 9, "minute": 0}, "cobrar_documento_membro"),
        # 06:30 BRT → 09:30 UTC — pedido aprovado → prestação pendente
        (
            "app.tasks.cron.prestacao_pendente",
            {"hour": 9, "minute": 30},
            "marcar_prestacao_pendente",
        ),
        # 07:00 BRT → 10:00 UTC — contrato a vencer
        ("app.tasks.cron.contrato_vencer", {"hour": 10, "minute": 0}, "avisar_contrato_a_vencer"),
        # Varredura legada notificar_prazos desativada após migração para monitoramento_prazos_capes (MET-19).
        # 07:45 BRT → 10:45 UTC — monitoramento proativo de prazos e pendências CAPES (30, 15, 7 dias)
        (
            "app.tasks.monitoring.monitoramento_prazos",
            {"hour": 10, "minute": 45},
            "monitoramento_prazos_capes",
        ),
        # 08:00 BRT → 11:00 UTC — prazos do termo de outorga (bolsa)
        ("app.tasks.cron.prazos_bolsa", {"hour": 11, "minute": 0}, "prazos_da_bolsa"),
        # segunda 09:00 BRT → 12:00 UTC — cadastro incompleto
        (
            "app.tasks.cron.cadastro_incompleto",
            {"hour": 12, "minute": 0, "day_of_week": "mon"},
            "lembrar_cadastro_incompleto",
        ),
        # quarta 09:00 BRT → 12:00 UTC — etapas e dimensões da rede
        (
            "app.tasks.cron.dados_rede",
            {"hour": 12, "minute": 0, "day_of_week": "wed"},
            "lembrar_dados_da_rede",
        ),
        # terça 10:00 BRT → 13:00 UTC — ficha do beneficiário
        (
            "app.tasks.cron.beneficiario_ficha",
            {"hour": 13, "minute": 0, "day_of_week": "tue"},
            "lembrar_beneficiario_da_ficha",
        ),
        # seg-sex 18:00 BRT → 21:00 UTC — resumo de cadastros do dia
        (
            "app.tasks.cron.resumo_cadastros",
            {"hour": 21, "minute": 0, "day_of_week": "mon-fri"},
            "resumo_de_cadastros",
        ),
        # 02:00 BRT → 05:00 UTC — backup diário em nuvem (dump + uploads incrementais) — 5.5
        (
            "app.tasks.cron.backup_diario",
            {"hour": 5, "minute": 0},
            "backup_diario_nuvem",
        ),
        # domingo 02:30 BRT → 05:30 UTC — backup semanal em nuvem (retenção semanal) — 5.5
        (
            "app.tasks.cron.backup_semanal",
            {"hour": 5, "minute": 30, "day_of_week": "sun"},
            "backup_semanal_nuvem",
        ),
    ]

    for modulo, cron_kwargs, job_id in jobs:
        scheduler.add_job(
            _rodar_job,
            "cron",
            args=[modulo],
            id=job_id,
            **cron_kwargs,
        )

    scheduler.start()
    n = len(jobs) + 4
    print(f"[Scheduler] Agendador iniciado: {n} job(s) registrados (contínuo={intervalo_min}min).")


def parar_scheduler():
    """Desliga o scheduler de forma graciosa."""
    if not _HAS_APSCHEDULER or not scheduler:
        return
    scheduler.shutdown()
    print("[Scheduler] Agendador finalizado.")
