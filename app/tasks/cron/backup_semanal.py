# -*- coding: utf-8 -*-
"""
backup_semanal.py — Backup automatizado semanal em nuvem (5.5).

Dump criptografado do PostgreSQL + sincronização incremental de /uploads/ para
o Google Drive, com retenção de BACKUP_RETENCAO_SEMANAL_SEMANAS semanas.
"""

import logging

from app.services.backup_service import executar_backup


logger = logging.getLogger(__name__)


def executar():
    try:
        resultado = executar_backup("semanal")
        logger.info("[backup_semanal] %s", resultado)
        return resultado
    except Exception:
        logger.exception("[backup_semanal] Falha ao executar backup semanal")
        raise


if __name__ == "__main__":
    executar()
