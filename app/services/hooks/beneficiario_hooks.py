# -*- coding: utf-8 -*-
"""
beneficiario_hooks.py — Revalida flags derivadas de pendência ao gravar beneficiário.

Equivalente a onBeneficiarioWrite.ts.
Registrado via core/events.on("beneficiarios", ...).

Guard anti-loop: só escreve quando o valor calculado difere do persistido.
"""

import json
import logging
from typing import Optional

from sqlalchemy import text
from sqlalchemy.orm import Session

logger = logging.getLogger(__name__)


def _calcular_pendencias(dados: dict) -> dict:
    orcid = str(dados.get("orcid_id") or "").strip()
    lattes = str(dados.get("lattes_id") or "").strip()
    return {
        "has_pendencia_orcid": not bool(orcid),
        "has_pendencia_lattes": not bool(lattes),
    }


def on_beneficiario_write(db: Session, rede: str, beneficiario_id: str,
                          antes: Optional[dict], depois: Optional[dict]) -> None:
    if not depois:
        return

    esperado = _calcular_pendencias(depois)

    diverge_orcid = depois.get("has_pendencia_orcid") != esperado["has_pendencia_orcid"]
    diverge_lattes = depois.get("has_pendencia_lattes") != esperado["has_pendencia_lattes"]
    if not diverge_orcid and not diverge_lattes:
        return

    try:
        patch = json.dumps(esperado)
        db.execute(
            text("""
                UPDATE colecoes_documentos
                SET dados = dados || CAST(:patch AS jsonb), atualizado_em = NOW()
                WHERE rede_id = :r AND colecao = 'beneficiarios' AND doc_id = :id
            """),
            {"r": rede, "id": beneficiario_id, "patch": patch},
        )
        db.commit()
    except Exception:
        logger.error(
            "[beneficiario] pendencias não gravadas para %s em %s",
            beneficiario_id, rede, exc_info=True,
        )
        db.rollback()
