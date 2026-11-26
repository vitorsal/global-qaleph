"""
producao_hooks.py — Enriquecimento automático por DOI de produções (tabela producoes_intelectuais).

Quando uma publicação é cadastrada/atualizada com DOI e sem título/veículo reais
(ou com placeholder genérico), consulta OpenAlex / Crossref e atualiza o documento.
"""

import logging
import re

import requests
from sqlalchemy.orm import Session


logger = logging.getLogger(__name__)

OPENALEX_URL = "https://api.openalex.org/works/doi:"
CROSSREF_URL = "https://api.crossref.org/works/"
HEADERS = {
    "User-Agent": "Qaleph-Global/1.0 (mailto:global@qaleph.com)",
    "Accept": "application/json",
}


def _extrair_doi(raw: str | None) -> str:
    if not raw:
        return ""
    s = str(raw).strip()
    m = re.search(r"(10\.\d{4,9}/[^\s\"<>]+)", s, re.I)
    if not m:
        return ""
    doi = re.sub(r"\(0123456789.*$", "", m.group(1)).strip().rstrip(".,;)")
    return doi.lower()


def _precisa_enriquecer(dados: dict) -> bool:
    titulo = str(dados.get("titulo") or "").strip()
    fonte = str(dados.get("fonte") or dados.get("veiculo") or "").strip()
    if not titulo or titulo.startswith("Artigo Científico Internacional ("):
        return True
    return bool(not fonte or fonte.startswith("Periódico Internacional Indexado"))


def on_producao_write(
    db: Session,
    rede: str,
    doc_id: str,
    antes: dict | None,
    depois: dict | None,
) -> None:
    if not depois:
        return

    from app.tasks.lib.ingestao import disparar_coleta_reativa

    doi = _extrair_doi(depois.get("doi"))
    issn = str(depois.get("issn_isbn") or depois.get("issn") or "").strip()
    modulos_prod = (
        (
            "producao_openalex",
            "producao_veiculo_openalex",
            "producao_acesso_aberto",
            "dimensoes_calcular",
        )
        if (doi or issn)
        else ("dimensoes_calcular",)
    )
    disparar_coleta_reativa(
        db,
        rede_id=rede,
        modulos=modulos_prod,
        motivo="hook_producao",
        commit=True,
    )

    if not doi or not _precisa_enriquecer(depois):
        return

    patch: dict = {}
    try:
        r = requests.get(OPENALEX_URL + doi, headers=HEADERS, timeout=10)
        if r.status_code == 200:
            w = r.json()
            loc = w.get("primary_location") or {}
            src = loc.get("source") or {}
            titulo = w.get("title") or w.get("display_name") or ""
            periodico = (
                src.get("display_name")
                or (w.get("host_venue") or {}).get("display_name")
                or src.get("host_organization_name")
                or ""
            )
            ano = str(w.get("publication_year") or "")
            if titulo:
                patch["titulo"] = titulo
            if periodico:
                patch["periodico"] = periodico
                patch["fonte"] = periodico
                patch["veiculo"] = periodico
            if ano and not depois.get("ano"):
                patch["ano"] = ano
            if w.get("id"):
                patch["openalex_id"] = str(w["id"]).replace("https://openalex.org/", "")
        else:
            rc = requests.get(CROSSREF_URL + doi, headers=HEADERS, timeout=10)
            if rc.status_code == 200:
                msg = (rc.json() or {}).get("message") or {}
                titulos = msg.get("title") or []
                containers = msg.get("container-title") or []
                titulo = re.sub(r"<[^>]+>", "", titulos[0]).strip() if titulos else ""
                periodico = containers[0].strip() if containers else ""
                if titulo:
                    patch["titulo"] = titulo
                if periodico:
                    patch["periodico"] = periodico
                    patch["fonte"] = periodico
                    patch["veiculo"] = periodico
    except Exception as exc:
        logger.warning("Falha ao enriquecer DOI %s: %s", doi, exc)
        return

    if not patch:
        return

    try:
        from app.tasks.lib.adaptadores import gravar_producao

        gravar_producao(db, rede, doc_id, patch)
        db.commit()
    except Exception:
        logger.exception("Erro ao gravar metadados de DOI para %s em %s", doc_id, rede)
        db.rollback()
