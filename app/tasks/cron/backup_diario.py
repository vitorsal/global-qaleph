# -*- coding: utf-8 -*-
"""
backup_diario.py — Backup automatizado diário em nuvem (5.5).

Dump criptografado do PostgreSQL + sincronização incremental de /uploads/ para
o Google Drive, com retenção de BACKUP_RETENCAO_DIARIA_DIAS dias.
"""

import logging

from app.services.backup_service import executar_backup


logger = logging.getLogger(__name__)


def executar():
    try:
        resultado = executar_backup("diario")
        logger.info("[backup_diario] %s", resultado)
        return resultado
    except Exception:
        logger.exception("[backup_diario] Falha ao executar backup diário")
        raise


if __name__ == "__main__":
    executar()
