# -*- coding: utf-8 -*-
"""
beneficiario_hooks.py — Revalida flags derivadas de pendência ao gravar beneficiário.

Equivalente a onBeneficiarioWrite.ts.
Registrado via core/events.on("beneficiarios", ...).

Guard anti-loop: só escreve quando o valor calculado difere do persistido.
"""

import logging

from sqlalchemy.orm import Session

from app.services.openalex_sync import agendar_sync_beneficiario_openalex
from app.tasks.lib.ingestao import disparar_coleta_reativa


logger = logging.getLogger(__name__)


def _calcular_pendencias(dados: dict) -> dict:
    orcid = str(dados.get("orcid_id") or "").strip()
    lattes = str(dados.get("lattes_id") or "").strip()
    return {
        "has_pendencia_orcid": not bool(orcid),
        "has_pendencia_lattes": not bool(lattes),
    }


def on_beneficiario_write(
    db: Session, rede: str, beneficiario_id: str, antes: dict | None, depois: dict | None
) -> None:
    if not depois:
        return

    # Dispara carga automática de produções científicas via OpenAlex em background
    deve_sync_openalex = (
        antes is None
        or antes.get("orcid_id") != depois.get("orcid_id")
        or antes.get("nome") != depois.get("nome")
        or antes.get("ies") != depois.get("ies")
    )
    if deve_sync_openalex and (
        depois.get("orcid_id") or (depois.get("nome") and depois.get("ies"))
    ):
        agendar_sync_beneficiario_openalex(rede, depois)

    orcid_val = str(depois.get("orcid_id") or depois.get("orcid") or "").strip()
    modulos_ben = (
        ("beneficiarios_orcid", "dimensoes_calcular") if orcid_val else ("dimensoes_calcular",)
    )
    disparar_coleta_reativa(
        db,
        rede_id=rede,
        modulos=modulos_ben,
        motivo="hook_beneficiario",
        commit=True,
    )

    esperado = _calcular_pendencias(depois)

    diverge_orcid = depois.get("has_pendencia_orcid") != esperado["has_pendencia_orcid"]
    diverge_lattes = depois.get("has_pendencia_lattes") != esperado["has_pendencia_lattes"]
    if not diverge_orcid and not diverge_lattes:
        return

    try:
        import uuid as _uuid

        from app.models.onda0_entidades import BeneficiarioRede

        db.query(BeneficiarioRede).filter(
            BeneficiarioRede.rede_id == rede,
            BeneficiarioRede.id == _uuid.UUID(str(beneficiario_id)),
        ).update(
            {
                "has_pendencia_orcid": esperado["has_pendencia_orcid"],
                "has_pendencia_lattes": esperado["has_pendencia_lattes"],
            },
            synchronize_session=False,
        )
        db.commit()
    except Exception:
        logger.error(
            "[beneficiario] pendencias não gravadas para %s em %s",
            beneficiario_id,
            rede,
            exc_info=True,
        )
        db.rollback()
