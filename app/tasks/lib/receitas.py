# -*- coding: utf-8 -*-
"""
receitas.py — como raspar cada dominio.

Usa contexto_db.db_collection() para acessar receitas_scraping (coleção global).
"""

import re

from app.tasks.lib import contexto_db


COLECAO = "receitas_scraping"

ESTRATEGIAS = ("padrao", "catalogo", "manual")
DETECCOES = ("hreflang", "rota", "seletor")


def receita_vazia(dominio):
    return {
        "dominio": dominio,
        "estrategia": "manual",
        "padroes_ppg": [],
        "catalogo_url": "",
        "catalogo_regex_link": "",
        "deteccao": "hreflang",
        "rotas_idioma": ["/en", "/en-us"],
        "seletor_link_idioma": "",
        "observacao": "",
        "validada_em": None,
        "ppgs_atendidos": 0,
        "ativa": False,
    }


def carregar(dominio):
    if not dominio:
        return None
    ref = contexto_db.db_collection(COLECAO)
    snap = ref.document(dominio).get()
    return (snap.to_dict() or {}) if snap.exists else None


def carregar_todas():
    ref = contexto_db.db_collection(COLECAO)
    return {d.id: (d.to_dict() or {}) for d in ref.stream() if not d.id.startswith("_")}


def urls_por_padrao(receita, slug_variantes):
    out = []
    for padrao in receita.get("padroes_ppg") or []:
        for v in slug_variantes:
            if v:
                out.append(
                    padrao.replace("{dominio}", receita.get("dominio", "")).replace("{slug}", v)
                )
    return list(dict.fromkeys(out))


def links_do_catalogo(html, base_url, receita):
    from urllib.parse import urljoin

    from app.tasks.lib import html_tags

    filtro = receita.get("catalogo_regex_link") or ""
    achados = []
    for href, texto in html_tags.analisar(html).anchors:
        if not texto or len(texto) < 4:
            continue
        alvo = urljoin(base_url, href)
        if filtro and not re.search(filtro, alvo + " " + texto, re.I):
            continue
        achados.append((alvo, texto))
    return list(dict.fromkeys(achados))


IDIOMAS = {"en": "ingles", "es": "espanhol", "fr": "frances", "de": "alemao", "it": "italiano"}


def idiomas_por_hreflang(html, base):
    from urllib.parse import urljoin

    from app.tasks.lib import html_tags

    achados = {}
    for link in html_tags.analisar(html).links:
        if "alternate" not in link.get("rel", "").lower().split():
            continue
        lang, href = link.get("hreflang", ""), link.get("href", "")
        if not lang or not href:
            continue
        cod = lang.split("-")[0].lower()
        if cod in IDIOMAS:
            achados[IDIOMAS[cod]] = urljoin(base, href)
    return achados


def idiomas_por_seletor(html, base, receita):
    from urllib.parse import urljoin

    padrao = receita.get("seletor_link_idioma") or ""
    if not padrao:
        return {}
    achados = {}
    try:
        for m in re.finditer(padrao, html or "", re.I | re.S):
            href = m.group(1) if m.groups() else m.group(0)
            cod = "en"
            g = re.search(r"\b(en|es|fr|de|it)\b", m.group(0), re.I)
            if g:
                cod = g.group(1).lower()
            achados[IDIOMAS.get(cod, "ingles")] = urljoin(base, href)
    except re.error:
        return {}
    return achados
