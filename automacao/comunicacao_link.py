# -*- coding: utf-8 -*-
"""
comunicacao_link.py — enriquece uma peca de comunicacao a partir do link.

Le a URL informada em cgt_comunicacao e extrai titulo, veiculo e data dos
metadados Open Graph / JSON-LD da propria pagina. Tambem confere se o link
ainda responde — em inventario usado como prova documental, link quebrado e
problema.

Limite honesto: isto NAO descobre pecas novas. So enriquece o que alguem ja
cadastrou com um link. Descoberta de mencao na imprensa exige monitoramento de
midia, que nao tem fonte gratuita estavel.

Nao usa biblioteca de parsing: as tags que interessam sao poucas e regex sobre
o <head> resolve sem dependencia nova.

Uso:
    python comunicacao_link.py --dry-run
"""

import json
import os
import re
import sys
from datetime import datetime, timezone

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from _lib.coletor import Coletor, sessao  # noqa: E402

CAMPOS_GERIDOS = ['titulo', 'canal_nome', 'data', 'resumo',
                  'link_ok', 'link_verificado_em', 'link_status']


def _meta(html, prop):
    for pat in (rf'<meta[^>]+property=["\']{prop}["\'][^>]+content=["\']([^"\']+)',
                rf'<meta[^>]+content=["\']([^"\']+)["\'][^>]+property=["\']{prop}["\']',
                rf'<meta[^>]+name=["\']{prop}["\'][^>]+content=["\']([^"\']+)'):
        m = re.search(pat, html, re.I)
        if m:
            return m.group(1).strip()
    return ''


def _jsonld(html):
    """Primeiro bloco JSON-LD do tipo Article/NewsArticle."""
    for m in re.finditer(r'<script[^>]+application/ld\+json[^>]*>(.*?)</script>',
                         html, re.I | re.S):
        try:
            j = json.loads(m.group(1).strip())
        except (ValueError, TypeError):
            continue
        for obj in (j if isinstance(j, list) else [j]):
            if isinstance(obj, dict) and 'Article' in str(obj.get('@type', '')):
                return obj
    return {}


def _limpa_titulo(t, canal):
    """og:title costuma vir como 'Titulo | Veiculo'; tira o sufixo do veiculo."""
    if not t:
        return ''
    for sep in (' | ', ' - ', ' – ', ' — '):
        if sep in t:
            cabeca, cauda = t.rsplit(sep, 1)
            if canal and cauda.strip().lower() in canal.lower():
                return cabeca.strip()
            if len(cauda) < 32 and len(cabeca) > 24:
                return cabeca.strip()
    return t.strip()


def main():
    c = Coletor('comunicacao_link',
                'Enriquece peca de comunicacao pelos metadados da pagina')

    agora = datetime.now(timezone.utc).isoformat(timespec='seconds')

    for doc in c.docs('comunicacao'):
        d = doc.to_dict() or {}
        url = (d.get('link') or '').strip()
        if not re.match(r'^https?://', url):
            continue
        if d.get('link_verificado_em') and not c.forcar:
            c.inalterados += 1
            continue

        try:
            r = sessao().get(url, timeout=25, allow_redirects=True,
                             headers={'Accept': 'text/html,*/*'})
            status = r.status_code
            html = r.text[:200000] if 'html' in (r.headers.get('Content-Type') or '') else ''
        except Exception as e:
            c.aviso(f'link nao respondeu: {url[:56]} ({type(e).__name__})')
            c.gravar(doc.reference, {'link_ok': False, 'link_status': 0,
                                     'link_verificado_em': agora}, CAMPOS_GERIDOS, atual=d)
            continue

        canal = _meta(html, 'og:site_name')
        ld = _jsonld(html)
        dados = {
            'link_ok': 200 <= status < 300,
            'link_status': status,
            'link_verificado_em': agora,
        }
        # So preenche o que ainda esta vazio — o que a rede digitou vale mais.
        if not d.get('canal_nome') and canal:
            dados['canal_nome'] = canal
        if not d.get('titulo'):
            t = _limpa_titulo(_meta(html, 'og:title') or ld.get('headline', ''), canal)
            if t:
                dados['titulo'] = t[:300]
        if not d.get('resumo'):
            desc = _meta(html, 'og:description') or ld.get('description', '')
            if desc:
                dados['resumo'] = desc[:600]
        if not d.get('data'):
            pub = (_meta(html, 'article:published_time')
                   or ld.get('datePublished') or '')
            if re.match(r'^\d{4}-\d{2}-\d{2}', pub):
                dados['data'] = pub[:10]

        c.gravar(doc.reference, dados, CAMPOS_GERIDOS, atual=d)
        print(f'  {status}  {url[:56]:<56} {(dados.get("titulo") or d.get("titulo") or "")[:34]}')

    return c.encerrar()


if __name__ == '__main__':
    sys.exit(main())
