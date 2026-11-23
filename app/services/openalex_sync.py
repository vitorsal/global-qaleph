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
from typing import TYPE_CHECKING, Any

import requests
from sqlalchemy import text

from app.core.database import SessionLocal
from app.models.producao import ProducaoIntelectual


if TYPE_CHECKING:
    from sqlalchemy.orm import Session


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


def _buscar_work_openalex_por_doi(doi: str) -> dict[str, Any] | None:
    try:
        r = requests.get(
            f"{OPENALEX_WORKS_URL}/https://doi.org/{doi}",
            headers=HEADERS,
            timeout=10,
        )
        if r.status_code == 200:
            return r.json()
    except Exception as exc:
        logger.warning("OpenAlex DOI lookup falhou (%s): %s", doi, exc)
    return None


def _buscar_work_openalex_por_titulo(titulo: str) -> dict[str, Any] | None:
    # Remove prefixo de citação bibliográfica se houver (ex.: "AUTOR. Título...")
    norm_alvo = _normalizar_texto(titulo)
    if len(norm_alvo) < 20:
        return None
    # Tenta busca com trecho limpo (até 180 chars)
    query = re.sub(r"https?://\S+", "", titulo)
    query = re.sub(r"\bDOI:\s*\S+", "", query, flags=re.I).strip()[:180]
    try:
        r = requests.get(
            OPENALEX_WORKS_URL,
            params={"search": query, "per-page": 3},
            headers=HEADERS,
            timeout=10,
        )
        if r.status_code != 200:
            return None
        results = (r.json() or {}).get("results") or []
        melhor = None
        melhor_score = 0.0
        for w in results:
            cand = _normalizar_texto(w.get("title") or w.get("display_name") or "")
            if not cand:
                continue
            # Compara título completo e também substring (para citações ABNT que contêm autores + título + revista)
            score_full = SequenceMatcher(None, norm_alvo, cand).ratio()
            score_sub = 0.95 if (len(cand) >= 25 and cand in norm_alvo) else 0.0
            score = max(score_full, score_sub)
            if score > melhor_score:
                melhor_score = score
                melhor = w
        if melhor is not None and melhor_score >= 0.80:
            return melhor
    except Exception as exc:
        logger.warning("OpenAlex title lookup falhou: %s", exc)
    return None


def enriquecer_producoes_existentes(db: Session, rede_id: str) -> dict[str, int]:
    """Enriquece via OpenAlex as produções já cadastradas em `producoes_intelectuais`."""
    rows = db.query(ProducaoIntelectual).filter(ProducaoIntelectual.rede_id == rede_id).all()
    stats = {"total": len(rows), "enriquecidas": 0, "sem_match": 0, "ja_completas": 0}

    for row in rows:
        if row.veiculo and row.issn_isbn and row.doi and row.paises_coautores:
            stats["ja_completas"] += 1
            continue

        work = None
        doi = _extrair_doi(row.doi) or _extrair_doi(row.titulo)
        if doi:
            work = _buscar_work_openalex_por_doi(doi)
        if not work and row.titulo:
            work = _buscar_work_openalex_por_titulo(row.titulo)

        if not work:
            stats["sem_match"] += 1
            continue

        meta = _extrair_metadados_work(work)
        alterado = False
        if not row.doi and meta["doi"]:
            row.doi = meta["doi"]
            alterado = True
        if not row.ano and meta["ano"]:
            row.ano = meta["ano"]
            alterado = True
        if not row.veiculo and meta["veiculo"]:
            row.veiculo = meta["veiculo"]
            alterado = True
        if not row.issn_isbn and meta["issn_isbn"]:
            row.issn_isbn = meta["issn_isbn"]
            alterado = True
        if not row.pais_veiculo and meta["pais_veiculo"]:
            row.pais_veiculo = meta["pais_veiculo"]
            alterado = True
        if not row.is_veiculo_internacional and meta["is_veiculo_internacional"]:
            row.is_veiculo_internacional = True
            alterado = True
        if not row.paises_coautores and meta["paises_coautores"]:
            row.paises_coautores = meta["paises_coautores"]
            alterado = True
        if meta["coautores_estrangeiros"] and (
            not row.coautores_estrangeiros
            or row.coautores_estrangeiros.startswith("Colaboração internacional (PDF")
        ):
            row.coautores_estrangeiros = meta["coautores_estrangeiros"]
            alterado = True

        if alterado:
            db.commit()
            stats["enriquecidas"] += 1
        else:
            stats["ja_completas"] += 1

    return stats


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
    tema_id = str(beneficiario.get("tema_id") or "").strip() or "Geral"
    ppg_id = (
        str(beneficiario.get("codigo_sucupira_ppg") or beneficiario.get("ppg") or "").strip()[:128]
        or None
    )

    inseridas = 0
    db = SessionLocal()
    try:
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
