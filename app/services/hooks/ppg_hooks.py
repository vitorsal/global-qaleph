# -*- coding: utf-8 -*-
"""
ppg_hooks.py — Agrupa novas URLs de PPGs por domínio e cria itens na fila de receita.

Equivalente a onLinkPpgCadastrado.ts.
Registrado via core/events.on("comunicacao_ppgs", ...).
"""

import logging
import re
from urllib.parse import urlparse

from sqlalchemy.orm import Session


logger = logging.getLogger(__name__)


def _dominio(url: str) -> str:
    try:
        parsed = urlparse(url if "://" in url else f"https://{url}")
        host = (parsed.hostname or "").lower()
        return re.sub(r"^www\.", "", host)
    except Exception:
        return ""


def on_link_ppg_cadastrado(
    db: Session, rede: str, ppg_id: str, antes: dict | None, depois: dict | None
) -> None:
    if not depois:
        return

    from app.tasks.lib.ingestao import disparar_coleta_reativa

    url_nova = str(
        depois.get("link") or depois.get("link_original") or depois.get("url") or ""
    ).strip()
    url_antiga = str(
        (antes or {}).get("link")
        or (antes or {}).get("link_original")
        or (antes or {}).get("url")
        or ""
    ).strip()

    if not url_nova:
        disparar_coleta_reativa(
            db,
            rede_id=rede,
            modulos=("ppgs_urls", "dimensoes_calcular"),
            motivo="hook_ppg_sem_url",
            commit=True,
        )
        return

    if url_nova == url_antiga:
        return

    dominio = _dominio(url_nova)
    if not dominio:
        return

    nome_ppg = str(depois.get("ppg") or depois.get("nome") or depois.get("sigla") or ppg_id).strip()
    ies = str(depois.get("ies") or "").strip()

    item = {
        "ppg_id": ppg_id,
        "nome_ppg": nome_ppg,
        "ies": ies,
        "url": url_nova,
        "dominio": dominio,
        "processado": False,
    }

    doc_id = f"{dominio}--{ppg_id}"

    try:
        from app.models.plataforma import FilaReceitaPpg

        db.merge(
            FilaReceitaPpg(
                id=doc_id,
                rede_id=rede,
                ppg_id=str(item.get("ppg_id") or ppg_id),
                ies=item.get("ies"),
                url=item.get("url"),
                dominio=item.get("dominio"),
                processado=bool(item.get("processado")),
            )
        )
        db.commit()
        logger.info("[ppg] fila_receita_ppg: %s → %s", ppg_id, dominio)
    except Exception:
        logger.error("[ppg] falha ao enfileirar %s em %s", ppg_id, rede, exc_info=True)
        db.rollback()

    disparar_coleta_reativa(
        db,
        rede_id=rede,
        modulos=("ppgs_traducao", "ppgs_divulgacao", "dimensoes_calcular"),
        motivo="hook_ppg_url",
        commit=True,
    )
