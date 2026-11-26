# -*- coding: utf-8 -*-
"""
openalex_sync.py — Enriquecimento de produções seedadas e carga automática
de artigos de beneficiários via API do OpenAlex.
"""

from __future__ import annotations

import logging
import re
import threading
import unicodedata
from difflib import SequenceMatcher
from typing import Any

import requests
from sqlalchemy import text

from app.core.database import SessionLocal
from app.models.producao import ProducaoIntelectual


logger = logging.getLogger(__name__)

OPENALEX_WORKS_URL = "https://api.openalex.org/works"
OPENALEX_AUTHORS_URL = "https://api.openalex.org/authors"
HEADERS = {
    "User-Agent": "Qaleph-Global/1.0 (mailto:global@qaleph.com)",
    "Accept": "application/json",
}

_OPENALEX_TYPE_PARA_SUBTIPO: dict[str, str] = {
    "article": "artigo",
    "review": "artigo",
    "book-chapter": "capitulo",
    "book": "livro",
    "proceedings-article": "anais",
    "dissertation": "dissertacao",
    "report": "relatorio_tecnico",
}


def _normalizar_texto(s: str | None) -> str:
    if not s:
        return ""
    s = unicodedata.normalize("NFKD", str(s))
    s = "".join(ch for ch in s if not unicodedata.combining(ch))
    s = re.sub(r"[^a-z0-9\s]", " ", s.lower())
    return re.sub(r"\s+", " ", s).strip()


def _extrair_doi(raw: str | None) -> str:
    if not raw:
        return ""
    s = str(raw).strip()
    s = re.sub(r"^https?://(dx\.)?doi\.org/", "", s, flags=re.I)
    m = re.search(r"(10\.\d{4,9}/[^\s\"<>]+)", s, re.I)
    if not m:
        return ""
    return m.group(1).strip().rstrip(".,;)").lower()


def _normalizar_orcid(raw: str | None) -> str:
    if not raw:
        return ""
    m = re.search(r"(\d{4}-\d{4}-\d{4}-\d{3}[\dX])", str(raw).upper())
    return m.group(1) if m else ""


def _extrair_metadados_work(w: dict[str, Any]) -> dict[str, Any]:
    loc = w.get("primary_location") or {}
    src = loc.get("source") or {}

    doi_raw = w.get("doi") or ""
    doi = _extrair_doi(doi_raw) or None
    titulo = (w.get("title") or w.get("display_name") or "").strip()[:500]
    ano = w.get("publication_year")

    veiculo = (src.get("display_name") or src.get("host_organization_name") or "").strip()[
        :500
    ] or None

    issns = src.get("issn") or []
    issn_l = src.get("issn_l") or (issns[0] if issns else None)
    issn_isbn = str(issn_l)[:64] if issn_l else None

    pais_veiculo = (src.get("country_code") or "").strip().upper()[:128] or None
    is_veiculo_intl = bool(pais_veiculo and pais_veiculo != "BR")

    paises_set: set[str] = set()
    coautores_estrangeiros_list: list[str] = []
    for auth in w.get("authorships") or []:
        author_name = ((auth.get("author") or {}).get("display_name") or "").strip()
        auth_countries = [str(c).strip().upper() for c in (auth.get("countries") or []) if c]
        if not auth_countries:
            for inst in auth.get("institutions") or []:
                cc = (inst.get("country_code") or "").strip().upper()
                if cc:
                    auth_countries.append(cc)
        for cc in auth_countries:
            paises_set.add(cc)
        if (
            any(cc != "BR" for cc in auth_countries)
            and author_name
            and author_name not in coautores_estrangeiros_list
        ):
            coautores_estrangeiros_list.append(author_name)

    oa_type = (w.get("type") or "").strip().lower()
    subtipo = _OPENALEX_TYPE_PARA_SUBTIPO.get(oa_type, "artigo")

    return {
        "doi": doi,
        "titulo": titulo,
        "ano": int(ano) if ano else None,
        "veiculo": veiculo,
        "issn_isbn": issn_isbn,
        "pais_veiculo": pais_veiculo,
        "is_veiculo_internacional": is_veiculo_intl,
        "paises_coautores": sorted(paises_set) or None,
        "coautores_estrangeiros": (
            ", ".join(coautores_estrangeiros_list[:15]) if coautores_estrangeiros_list else None
        ),
        "subtipo": subtipo,
    }


def _openalex_id_por_ies(rede_id: str, ies: str) -> str | None:
    """Busca o identificador OpenAlex da IES cadastrado em diagnostico_ies."""
    if not ies:
        return None
    db = SessionLocal()
    try:
        row = db.execute(
            text(
                "SELECT openalex_id FROM diagnostico_ies "
                "WHERE rede_id = :rede_id AND upper(ies) = upper(:ies)"
            ),
            {"rede_id": rede_id, "ies": ies},
        ).fetchone()
        return row[0] if row else None
    finally:
        db.close()


def _resolver_author_id_openalex(rede_id: str, beneficiario: dict[str, Any]) -> str | None:
    orcid = _normalizar_orcid(beneficiario.get("orcid_id"))
    if orcid:
        try:
            r = requests.get(
                f"{OPENALEX_AUTHORS_URL}/https://orcid.org/{orcid}",
                headers=HEADERS,
                timeout=10,
            )
            if r.status_code == 200:
                aid = (r.json() or {}).get("id") or ""
                if aid:
                    return aid.replace("https://openalex.org/", "")
        except Exception as exc:
            logger.warning("OpenAlex ORCID lookup falhou (%s): %s", orcid, exc)

    nome = str(beneficiario.get("nome") or "").strip()
    ies = str(beneficiario.get("ies") or "").strip().upper()
    ies_oa = _openalex_id_por_ies(rede_id, ies)
    if not nome or not ies_oa:
        return None

    try:
        r = requests.get(
            OPENALEX_AUTHORS_URL,
            params={
                "search": nome,
                "filter": f"last_known_institutions.id:{ies_oa}",
                "per-page": 3,
            },
            headers=HEADERS,
            timeout=10,
        )
        if r.status_code != 200:
            return None
        results = (r.json() or {}).get("results") or []
        norm_nome = _normalizar_texto(nome)
        exatos = [
            a
            for a in results
            if SequenceMatcher(None, norm_nome, _normalizar_texto(a.get("display_name"))).ratio()
            >= 0.88
        ]
        if len(exatos) == 1:
            return str(exatos[0]["id"]).replace("https://openalex.org/", "")
    except Exception as exc:
        logger.warning("OpenAlex author search falhou (%s/%s): %s", nome, ies, exc)
    return None


def sincronizar_producoes_beneficiario(rede_id: str, beneficiario: dict[str, Any]) -> int:
    """
    Busca artigos do beneficiário no OpenAlex (via ORCID ou nome + IES) e
    insere de forma idempotente em `producoes_intelectuais`.
    """
    orcid = _normalizar_orcid(beneficiario.get("orcid_id"))
    author_id = _resolver_author_id_openalex(rede_id, beneficiario)
    if not orcid and not author_id:
        return 0

    filtro = f"author.orcid:{orcid}" if orcid else f"author.id:{author_id}"
    try:
        r = requests.get(
            OPENALEX_WORKS_URL,
            params={
                "filter": filtro,
                "sort": "publication_year:desc",
                "per-page": 25,
            },
            headers=HEADERS,
            timeout=12,
        )
        if r.status_code != 200:
            return 0
        works = (r.json() or {}).get("results") or []
    except Exception as exc:
        logger.warning("Falha ao buscar obras OpenAlex (%s): %s", filtro, exc)
        return 0

    if not works:
        return 0

    ies = str(beneficiario.get("ies") or "").strip() or "REDE"
    tema_ref = beneficiario.get("tema_id")
    ppg_id = (
        str(beneficiario.get("codigo_sucupira_ppg") or beneficiario.get("ppg") or "").strip()[:128]
        or None
    )

    inseridas = 0
    db = SessionLocal()
    try:
        from app.models.rede import Tema
        from app.services.filtros_service import buscar_tema_por_ref

        tema_obj = buscar_tema_por_ref(db, rede_id, tema_ref) if tema_ref else None
        if not tema_obj:
            tema_obj = (
                db.query(Tema).filter(Tema.rede_id == rede_id).order_by(Tema.numero.asc()).first()
            )
        if not tema_obj:
            return 0
        tema_id = tema_obj.id
        for w in works:
            meta = _extrair_metadados_work(w)
            titulo = meta["titulo"]
            if not titulo:
                continue

            q = db.query(ProducaoIntelectual).filter(
                ProducaoIntelectual.rede_id == rede_id,
                ProducaoIntelectual.instituicao_id == ies,
            )
            if meta["doi"]:
                existe = q.filter(
                    (ProducaoIntelectual.doi == meta["doi"])
                    | (ProducaoIntelectual.titulo == titulo)
                ).first()
            else:
                existe = q.filter(ProducaoIntelectual.titulo == titulo).first()

            if existe:
                continue

            # Respeita ck_producoes_criterio_d6: tipo_manual só é definido se internacional ou com coautor estrangeiro
            eh_intl = bool(meta["is_veiculo_internacional"] or meta["coautores_estrangeiros"])
            row = ProducaoIntelectual(
                rede_id=rede_id,
                instituicao_id=ies,
                tema_id=tema_id,
                ppg_id=ppg_id,
                fase_projeto="EXECUCAO_VIGENCIA",
                categoria="CIENTIFICA",
                tipo_manual="BIBLIOGRAFICA" if eh_intl else None,
                subtipo=meta["subtipo"],
                titulo=titulo,
                ano=meta["ano"],
                doi=meta["doi"],
                veiculo=meta["veiculo"],
                issn_isbn=meta["issn_isbn"],
                pais_veiculo=meta["pais_veiculo"],
                is_veiculo_internacional=meta["is_veiculo_internacional"],
                paises_coautores=meta["paises_coautores"],
                coautores_estrangeiros=meta["coautores_estrangeiros"],
                is_destaque_impacto=False,
                possui_credito_capes=False,
                registrado_lattes_inpi=False,
            )
            db.add(row)
            db.commit()
            inseridas += 1
    except Exception:
        db.rollback()
        logger.error(
            "[openalex_sync] erro ao gravar produções do beneficiário %s",
            beneficiario.get("id"),
            exc_info=True,
        )
    finally:
        db.close()

    return inseridas


def agendar_sync_beneficiario_openalex(rede_id: str, beneficiario: dict[str, Any]) -> None:
    """Dispara sincronização OpenAlex em background sem bloquear a requisição HTTP."""
    t = threading.Thread(
        target=sincronizar_producoes_beneficiario,
        args=(rede_id, dict(beneficiario)),
        daemon=True,
    )
    t.start()
