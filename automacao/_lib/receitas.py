# -*- coding: utf-8 -*-
"""
receitas.py — como raspar cada dominio.

A unidade NAO e a pagina, e o dominio. Os 31 PPGs da UFG estao no mesmo CMS,
com a mesma rota de traducao: uma receita atende os 31. E como UFG, UFRRJ e
UNIFESP aparecem em mais de uma rede, a receita escrita para um cliente ja
serve o proximo.

Por isso `receitas_scraping/{dominio}` e uma colecao GLOBAL, fora de
`redes/`: e conhecimento da plataforma, nao dado do cliente.

Estrategias de descoberta de URL de PPG:

  padrao     a URL e derivavel do nome. `padroes_ppg` com {dominio} e {slug}.
             Serve para IES com subdominio por programa.
  catalogo   ha uma pagina que lista os programas com link. E o caso mais
             comum nas federais — a UFG, por exemplo, so tem pos.ufg.br e um
             catalogo; nao existe subdominio por PPG.
  manual     nao ha como derivar. As URLs entram por CSV.

Deteccao de traducao:

  hreflang   <link rel="alternate" hreflang="en"> — o jeito correto
  rota       /en, /en-us, ?lang=en
  seletor    um link visivel de troca de idioma, dado por regex
"""

import re

COLECAO = 'receitas_scraping'

ESTRATEGIAS = ('padrao', 'catalogo', 'manual')
DETECCOES = ('hreflang', 'rota', 'seletor')


def receita_vazia(dominio):
    """Esqueleto de receita — o que a plataforma preenche quando um dominio cai na fila."""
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


def carregar(db, dominio):
    """Receita do dominio, ou None."""
    if not dominio:
        return None
    snap = db.collection(COLECAO).document(dominio).get()
    return (snap.to_dict() or {}) if snap.exists else None


def carregar_todas(db):
    return {d.id: (d.to_dict() or {}) for d in db.collection(COLECAO).stream()
            if not d.id.startswith('_')}


# ── descoberta de URL ─────────────────────────────────────────────────────

def urls_por_padrao(receita, slug_variantes):
    out = []
    for padrao in (receita.get('padroes_ppg') or []):
        for v in slug_variantes:
            if v:
                out.append(padrao.replace('{dominio}', receita.get('dominio', ''))
                                 .replace('{slug}', v))
    return list(dict.fromkeys(out))


def links_do_catalogo(html, base_url, receita):
    """
    Extrai (url, texto) dos links do catalogo.

    `catalogo_regex_link` filtra quais links interessam — sem ele, uma pagina
    de universidade devolve centenas de links de menu e rodape.
    """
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


# ── deteccao de traducao ──────────────────────────────────────────────────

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
    """`seletor_link_idioma` e uma regex sobre o HTML que captura o href."""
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
