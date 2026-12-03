# -*- coding: utf-8 -*-
"""
worker.py — Entrypoint do contêiner dedicado `qaleph_coletores`.

Executa duas frentes isoladas da API FastAPI:
  1. APScheduler com ciclos de coletores várias vezes ao dia (`COLETA_HORARIOS_UTC`)
     e monitoramento de páginas dos PPGs a cada 3 dias (`ppgs_divulgacao`).
  2. Consumo contínuo da fila PostgreSQL `fila_coletores` (`FOR UPDATE SKIP LOCKED`),
     para atender cadastros de novas IES e disparos sob demanda sem bloquear o web server.

Uso:
    python -m app.tasks.worker
"""

from __future__ import annotations

import logging
import signal
import sys
import time
from datetime import UTC, datetime
from typing import TYPE_CHECKING, Any

from app.core.config import settings
from app.core.database import SessionLocal
from app.models.plataforma import FilaColetor
from app.tasks.lib.ingestao import executar_coleta_ies
from app.tasks.scheduler import executar_ciclo_coletores, iniciar_scheduler, parar_scheduler


if TYPE_CHECKING:
    from sqlalchemy.orm import Session


logger = logging.getLogger(__name__)
_parar = False


def _executar_job(job: FilaColetor) -> dict[str, Any]:
    """Despacha um item da fila `fila_coletores` conforme o módulo solicitado."""
    mod = (job.modulo or "").strip()
    if mod == "nova_ies":
        if not job.ies:
            raise ValueError("Job 'nova_ies' exige campo 'ies'.")
        return executar_coleta_ies(job.rede_id, job.ies)

    if mod == "ciclo":
        executar_ciclo_coletores(rede=job.rede_id)
        return {"ciclo": True, "rede": job.rede_id}

    executar_ciclo_coletores(rede=job.rede_id, so=mod)
    return {"modulo": mod, "rede": job.rede_id}


def processar_proximo_job(db: Session, rede_id: str | None = None) -> FilaColetor | None:
    """
    Reserva e executa 1 job pendente em `fila_coletores` com `FOR UPDATE SKIP LOCKED`.
    Com `rede_id`, considera só os jobs daquela rede (isola testes de resíduos de outras).
    Retorna o registro processado ou `None` se a fila estiver vazia.
    """
    consulta = db.query(FilaColetor).filter(FilaColetor.status == "pendente")
    if rede_id is not None:
        consulta = consulta.filter(FilaColetor.rede_id == rede_id)
    job = consulta.order_by(FilaColetor.criado_em.asc()).with_for_update(skip_locked=True).first()
    if not job:
        return None

    job.status = "executando"
    job.tentativas = int(job.tentativas or 0) + 1
    job.iniciado_em = datetime.now(UTC)
    db.commit()

    try:
        res = _executar_job(job)
        job.status = "concluido"
        job.resultado = res
        job.erro = None
    except Exception as exc:
        logger.exception("[worker] Erro ao processar job %s (%s): %s", job.id, job.modulo, exc)
        job.status = "erro"
        job.erro = str(exc)[:2000]
    finally:
        job.finalizado_em = datetime.now(UTC)
        db.commit()
        db.refresh(job)

    return job


def _tratar_sinal(_signum, _frame) -> None:
    global _parar
    _parar = True


def main() -> int:
    logging.basicConfig(
        level=logging.INFO,
        format="%(asctime)s [%(levelname)s] %(name)s: %(message)s",
    )
    signal.signal(signal.SIGTERM, _tratar_sinal)
    signal.signal(signal.SIGINT, _tratar_sinal)

    iniciar_scheduler()
    poll = max(2, int(settings.WORKER_POLL_SECONDS or 10))
    logger.info(
        "[worker] Contêiner de coletores ativo (poll=%ss, horarios_utc=%s).",
        poll,
        settings.COLETA_HORARIOS_UTC,
    )

    try:
        while not _parar:
            try:
                with SessionLocal() as db:
                    job = processar_proximo_job(db)
                if job is not None:
                    # Drena imediatamente caso haja outros itens enfileirados
                    continue
            except Exception as exc:
                logger.exception("[worker] Erro no loop da fila de coletores: %s", exc)
            time.sleep(poll)
    finally:
        parar_scheduler()
        logger.info("[worker] Contêiner de coletores encerrado.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
