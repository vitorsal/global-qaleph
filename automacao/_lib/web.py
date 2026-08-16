# -*- coding: utf-8 -*-
"""
web.py — busca educada em site de terceiro.

Os coletores de PPG e de comunicacao leem paginas de universidades que nao sao
nossas. Com uma rede isso e irrelevante; com dez, a Rede vira um robo batendo
em dezenas de servidores alheios. Esta camada existe para que isso nunca seja
um problema para ninguem:

  robots.txt      lido e respeitado por dominio, com cache
  1 req/dominio   intervalo minimo entre duas requisicoes ao MESMO host,
                  independente de quantos coletores rodem
  cache diario    a mesma URL nao e buscada duas vezes no mesmo dia
  identificacao   User-Agent com contato, para quem quiser nos achar

O limite e POR DOMINIO, nao global: 31 PPGs da UFG nao podem virar 31
requisicoes simultaneas no mesmo servidor, mas nao ha razao para atrasar a
UFRRJ por causa disso.
"""

import hashlib
import json
import os
import threading
import time
from datetime import date
from urllib.parse import urlparse
from urllib.robotparser import RobotFileParser

import requests

AQUI = os.path.dirname(os.path.abspath(__file__))
# _lib/ -> automacao/ ; o cache vive em var/ com o resto do que e gerado.
#
# UM dirname, nao dois: no repo da UFG este arquivo estava em
# automacao/capes-global/_lib/, e dois niveis davam automacao/. Aqui a arvore
# foi achatada, e dois niveis cairiam na RAIZ DO REPOSITORIO — o cache passaria
# a gravar global/var/, que nenhum .gitignore cobria, e um `git add -A` levaria
# HTML de sites de terceiros para dentro do repositorio do produto.
CACHE_DIR = os.path.join(os.path.dirname(AQUI), 'var', 'cache')

# Quem esta batendo na porta. Nao e' cortesia: quem for bloqueado precisa saber
# a quem reclamar, e Crossref/Unpaywall/OpenAlex dao prioridade a quem se
# identifica. O produto nao e' da UFG — um administrador que visse a UFG
# raspando o site dele estaria lendo uma informacao falsa, e um bloqueio
# aplicado a este UA atingiria todos os clientes de uma vez.
CONTATO = os.getenv('CGT_CONTATO_EMAIL', 'contato@qaleph.com')
USER_AGENT = f'Qaleph-Global/1.0 (+https://global.qaleph.com; mailto:{CONTATO})'

# Intervalo minimo entre requisicoes ao mesmo host. O robots.txt pode pedir
# mais (Crawl-delay) e a gente obedece; nunca menos que isto.
INTERVALO_PADRAO_S = float(os.getenv('CGT_INTERVALO_DOMINIO_S', '2.0'))

_lock = threading.Lock()
_ultimo_acesso = {}      # host -> timestamp
_robots = {}             # host -> (RobotFileParser | None, crawl_delay)
_sessao = None


def _s():
    global _sessao
    if _sessao is None:
        _sessao = requests.Session()
        _sessao.headers.update({
            'User-Agent': USER_AGENT,
            'Accept': 'text/html,application/xhtml+xml,*/*;q=0.8',
            'Accept-Language': 'pt-BR,pt;q=0.9,en;q=0.8',
        })
    return _sessao


def host_de(url):
    try:
        return (urlparse(url).netloc or '').lower()
    except Exception:
        return ''


def dominio_de(url):
    """Dominio registravel aproximado: tira subdominios de 3+ niveis.

    ppgeco.ufg.br -> ufg.br    |    www.ufrrj.br -> ufrrj.br
    Serve para agrupar receita e limite; nao precisa ser perfeito.
    """
    h = host_de(url)
    if not h:
        return ''
    partes = h.split('.')
    # .br costuma ter dois niveis finais (ufg.br) ou tres (ufg.edu.br)
    if len(partes) >= 3 and partes[-2] in ('edu', 'gov', 'org', 'com', 'net'):
        return '.'.join(partes[-3:])
    return '.'.join(partes[-2:]) if len(partes) >= 2 else h


# ── robots.txt ────────────────────────────────────────────────────────────

def _carrega_robots(host):
    """Le e memoriza o robots.txt do host. Falha => sem restricao conhecida."""
    if host in _robots:
        return _robots[host]
    rp, delay = None, None
    for esquema in ('https', 'http'):
        try:
            r = _s().get(f'{esquema}://{host}/robots.txt', timeout=12)
            if r.status_code == 200 and r.text.strip():
                rp = RobotFileParser()
                rp.parse(r.text.splitlines())
                try:
                    delay = rp.crawl_delay(USER_AGENT) or rp.crawl_delay('*')
                except Exception:
                    delay = None
                break
            # 404 e resposta valida: nao ha robots, tudo liberado
            if r.status_code in (401, 403):
                rp = 'bloqueado'
                break
            if r.status_code == 404:
                break
        except requests.RequestException:
            continue
    _robots[host] = (rp, delay)
    return _robots[host]


def pode_buscar(url):
    """(permitido, motivo). 401/403 no robots.txt e tratado como proibicao."""
    host = host_de(url)
    if not host:
        return False, 'url invalida'
    rp, _ = _carrega_robots(host)
    if rp == 'bloqueado':
        return False, 'robots.txt inacessivel (401/403)'
    if rp is None:
        return True, 'sem robots.txt'
    try:
        return (True, 'permitido') if rp.can_fetch(USER_AGENT, url) \
            else (False, 'proibido pelo robots.txt')
    except Exception:
        return True, 'robots.txt ilegivel'


# ── limite por dominio ────────────────────────────────────────────────────

def _espera(host):
    _, delay = _robots.get(host, (None, None))
    minimo = max(float(delay or 0), INTERVALO_PADRAO_S)
    with _lock:
        ultimo = _ultimo_acesso.get(host, 0)
        falta = minimo - (time.time() - ultimo)
        if falta > 0:
            time.sleep(falta)
        _ultimo_acesso[host] = time.time()


# ── cache diario ──────────────────────────────────────────────────────────

def _caminho_cache(url):
    h = hashlib.sha256(url.encode('utf-8')).hexdigest()[:24]
    return os.path.join(CACHE_DIR, str(date.today()), f'{h}.json')


def _do_cache(url):
    p = _caminho_cache(url)
    if not os.path.exists(p):
        return None
    try:
        with open(p, encoding='utf-8') as fh:
            return json.load(fh)
    except Exception:
        return None


def _grava_cache(url, dados):
    p = _caminho_cache(url)
    try:
        os.makedirs(os.path.dirname(p), exist_ok=True)
        with open(p, 'w', encoding='utf-8') as fh:
            json.dump(dados, fh)
    except Exception:
        pass


# ── busca ─────────────────────────────────────────────────────────────────

def buscar(url, timeout=20, usar_cache=True, max_bytes=400_000):
    """
    Busca uma pagina respeitando robots.txt, limite por dominio e cache.

    Devolve sempre um dict, nunca lanca:
      { ok, status, html, url_final, motivo, do_cache }

    `status` 0 significa que nem chegou a requisitar (bloqueio ou erro de
    rede) — `motivo` diz qual.
    """
    if not url or not url.startswith(('http://', 'https://')):
        return {'ok': False, 'status': 0, 'html': '', 'url_final': url,
                'motivo': 'url invalida', 'do_cache': False}

    if usar_cache:
        c = _do_cache(url)
        if c is not None:
            c['do_cache'] = True
            return c

    permitido, motivo = pode_buscar(url)
    if not permitido:
        r = {'ok': False, 'status': 0, 'html': '', 'url_final': url,
             'motivo': motivo, 'do_cache': False}
        _grava_cache(url, r)     # nao insiste no mesmo dia
        return r

    _espera(host_de(url))

    try:
        resp = _s().get(url, timeout=timeout, allow_redirects=True, stream=True)
        tipo = (resp.headers.get('Content-Type') or '')
        html = ''
        if 'html' in tipo or 'xml' in tipo:
            bruto = resp.raw.read(max_bytes, decode_content=True) or b''
            html = bruto.decode(resp.encoding or 'utf-8', errors='replace')
        resp.close()
        r = {'ok': 200 <= resp.status_code < 300, 'status': resp.status_code,
             'html': html, 'url_final': resp.url,
             'motivo': 'ok' if resp.ok else f'HTTP {resp.status_code}',
             'do_cache': False}
    except requests.RequestException as e:
        r = {'ok': False, 'status': 0, 'html': '', 'url_final': url,
             'motivo': f'{type(e).__name__}', 'do_cache': False}

    _grava_cache(url, r)
    return r


def limpar_cache_antigo(dias=3):
    """Remove pastas de cache anteriores a `dias`. Chamado pelo orquestrador."""
    if not os.path.isdir(CACHE_DIR):
        return 0
    from datetime import timedelta
    manter = {str(date.today() - timedelta(days=i)) for i in range(dias)}
    n = 0
    for nome in os.listdir(CACHE_DIR):
        if nome in manter:
            continue
        alvo = os.path.join(CACHE_DIR, nome)
        try:
            for f in os.listdir(alvo):
                os.remove(os.path.join(alvo, f))
            os.rmdir(alvo)
            n += 1
        except Exception:
            pass
    return n
