# -*- coding: utf-8 -*-
"""
receitas.py — como raspar cada dominio.

Versão migrada de _lib/receitas.py para automacao/jobs/lib/.
Usa contexto_db.db_collection() para acessar receitas_scraping (colecao global).
"""

import re

from automacao.tasks.lib import contexto_db

COLECAO = 'receitas_scraping'

ESTRATEGIAS = ('padrao', 'catalogo', 'manual')
DETECCOES = ('hreflang', 'rota', 'seletor')


def receita_vazia(dominio):
    return {
        'dominio': dominio,
        'estrategia': 'manual',
        'padroes_ppg': [],
        'catalogo_url': '',
        'catalogo_regex_link': '',
        'deteccao': 'hreflang',
        'rotas_idioma': ['/en', '/en-us'],
        'seletor_link_idioma': '',
        'observacao': '',
        'validada_em': None,
        'ppgs_atendidos': 0,
        'ativa': False,
    }


def carregar(dominio):
    if not dominio:
        return None
    ref = contexto_db.db_collection(COLECAO)
    snap = ref.document(dominio).get()
    return (snap.to_dict() or {}) if snap.exists else None


def carregar_todas():
    ref = contexto_db.db_collection(COLECAO)
    return {d.id: (d.to_dict() or {}) for d in ref.stream()
            if not d.id.startswith('_')}


def urls_por_padrao(receita, slug_variantes):
    out = []
    for padrao in (receita.get('padroes_ppg') or []):
        for v in slug_variantes:
            if v:
                out.append(padrao.replace('{dominio}', receita.get('dominio', ''))
                                 .replace('{slug}', v))
    return list(dict.fromkeys(out))


def links_do_catalogo(html, base_url, receita):
    from urllib.parse import urljoin
    filtro = receita.get('catalogo_regex_link') or ''
    achados = []
    for m in re.finditer(r'<a[^>]+href=["\']([^"\']+)["\'][^>]*>(.*?)</a>',
                         html or '', re.I | re.S):
        href, texto = m.group(1), re.sub(r'<[^>]+>', ' ', m.group(2))
        texto = re.sub(r'\s+', ' ', texto).strip()
        if not texto or len(texto) < 4:
            continue
        alvo = urljoin(base_url, href)
        if filtro and not re.search(filtro, alvo + ' ' + texto, re.I):
            continue
        achados.append((alvo, texto))
    return list(dict.fromkeys(achados))


IDIOMAS = {'en': 'ingles', 'es': 'espanhol', 'fr': 'frances',
           'de': 'alemao', 'it': 'italiano'}


def idiomas_por_hreflang(html, base):
    from urllib.parse import urljoin
    achados = {}
    for m in re.finditer(r'<link[^>]+rel=["\']alternate["\'][^>]*>', html or '', re.I):
        tag = m.group(0)
        lang = re.search(r'hreflang=["\']([a-zA-Z-]+)["\']', tag)
        href = re.search(r'href=["\']([^"\']+)["\']', tag)
        if not lang or not href:
            continue
        cod = lang.group(1).split('-')[0].lower()
        if cod in IDIOMAS:
            achados[IDIOMAS[cod]] = urljoin(base, href.group(1))
    return achados


def idiomas_por_seletor(html, base, receita):
    from urllib.parse import urljoin
    padrao = receita.get('seletor_link_idioma') or ''
    if not padrao:
        return {}
    achados = {}
    try:
        for m in re.finditer(padrao, html or '', re.I | re.S):
            href = m.group(1) if m.groups() else m.group(0)
            cod = 'en'
            g = re.search(r'\b(en|es|fr|de|it)\b', m.group(0), re.I)
            if g:
                cod = g.group(1).lower()
            achados[IDIOMAS.get(cod, 'ingles')] = urljoin(base, href)
    except re.error:
        return {}
    return achados
