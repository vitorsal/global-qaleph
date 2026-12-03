# -*- coding: utf-8 -*-
"""
web.py — busca educada em site de terceiro.

Versão migrada de _lib/web.py para app/jobs/lib/.
Sem dependência de contexto.py — este módulo é auto-contido.

  robots.txt      lido e respeitado por dominio, com cache
  1 req/dominio   intervalo minimo entre duas requisicoes ao MESMO host
  cache diario    a mesma URL nao e buscada duas vezes no mesmo dia
  identificacao   User-Agent com contato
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

from app.core.config import settings
from app.tasks.lib.url_segura import UrlBloqueada, requisitar, validar_url_publica


AQUI = os.path.dirname(os.path.abspath(__file__))
CACHE_DIR = os.path.join(os.path.dirname(os.path.dirname(AQUI)), "var", "cache")

CONTATO = settings.CGT_CONTATO_EMAIL
USER_AGENT = f"Qaleph-Global/1.0 (+https://global.qaleph.com; mailto:{CONTATO})"

INTERVALO_PADRAO_S = settings.CGT_INTERVALO_DOMINIO_S

_lock = threading.Lock()
_ultimo_acesso = {}
_robots = {}
_sessao = None


def _s():
    global _sessao
    if _sessao is None:
        _sessao = requests.Session()
        _sessao.headers.update(
            {
                "User-Agent": USER_AGENT,
                "Accept": "text/html,application/xhtml+xml,*/*;q=0.8",
                "Accept-Language": "pt-BR,pt;q=0.9,en;q=0.8",
            }
        )
    return _sessao


def host_de(url):
    try:
        return (urlparse(url).netloc or "").lower()
    except Exception:
        return ""


def dominio_de(url):
    h = host_de(url)
    if not h:
        return ""
    partes = h.split(".")
    if len(partes) >= 3 and partes[-2] in ("edu", "gov", "org", "com", "net"):
        return ".".join(partes[-3:])
    return ".".join(partes[-2:]) if len(partes) >= 2 else h


def _carrega_robots(host):
    if host in _robots:
        return _robots[host]
    rp, delay = None, None
    for esquema in ("https", "http"):
        try:
            r = requisitar(_s(), "GET", f"{esquema}://{host}/robots.txt", timeout=12)
            if r.status_code == 200 and r.text.strip():
                rp = RobotFileParser()
                rp.parse(r.text.splitlines())
                try:
                    delay = rp.crawl_delay(USER_AGENT) or rp.crawl_delay("*")
                except Exception:
                    delay = None
                break
            if r.status_code in (401, 403):
                rp = "bloqueado"
                break
            if r.status_code == 404:
                break
        except (requests.RequestException, UrlBloqueada):
            continue
    _robots[host] = (rp, delay)
    return _robots[host]


def pode_buscar(url):
    host = host_de(url)
    if not host:
        return False, "url invalida"
    rp, _ = _carrega_robots(host)
    if rp == "bloqueado":
        return False, "robots.txt inacessivel (401/403)"
    if rp is None:
        return True, "sem robots.txt"
    try:
        return (
            (True, "permitido")
            if rp.can_fetch(USER_AGENT, url)
            else (False, "proibido pelo robots.txt")
        )
    except Exception:
        return True, "robots.txt ilegivel"


def _espera(host):
    _, delay = _robots.get(host, (None, None))
    minimo = max(float(delay or 0), INTERVALO_PADRAO_S)
    with _lock:
        ultimo = _ultimo_acesso.get(host, 0)
        falta = minimo - (time.time() - ultimo)
        if falta > 0:
            time.sleep(falta)
        _ultimo_acesso[host] = time.time()


def _caminho_cache(url):
    h = hashlib.sha256(url.encode("utf-8")).hexdigest()[:24]
    return os.path.join(CACHE_DIR, str(date.today()), f"{h}.json")


def _do_cache(url):
    p = _caminho_cache(url)
    if not os.path.exists(p):
        return None
    try:
        with open(p, encoding="utf-8") as fh:
            return json.load(fh)
    except Exception:
        return None


def _grava_cache(url, dados):
    p = _caminho_cache(url)
    try:
        os.makedirs(os.path.dirname(p), exist_ok=True)
        with open(p, "w", encoding="utf-8") as fh:
            json.dump(dados, fh)
    except Exception:
        pass


def buscar(url, timeout=20, usar_cache=True, max_bytes=400_000):
    if not url or not url.startswith(("http://", "https://")):
        return {
            "ok": False,
            "status": 0,
            "html": "",
            "url_final": url,
            "motivo": "url invalida",
            "do_cache": False,
        }

    if usar_cache:
        c = _do_cache(url)
        if c is not None:
            c["do_cache"] = True
            return c

    # SSRF (tarefa 61): nada de robots.txt nem página em destino interno.
    try:
        validar_url_publica(url)
    except UrlBloqueada as e:
        return {
            "ok": False,
            "status": 0,
            "html": "",
            "url_final": url,
            "motivo": str(e),
            "do_cache": False,
        }

    permitido, motivo = pode_buscar(url)
    if not permitido:
        r = {
            "ok": False,
            "status": 0,
            "html": "",
            "url_final": url,
            "motivo": motivo,
            "do_cache": False,
        }
        _grava_cache(url, r)
        return r

    _espera(host_de(url))

    try:
        resp = requisitar(_s(), "GET", url, timeout=timeout, stream=True)
        tipo = resp.headers.get("Content-Type") or ""
        html = ""
        if "html" in tipo or "xml" in tipo:
            bruto = resp.raw.read(max_bytes, decode_content=True) or b""
            html = bruto.decode(resp.encoding or "utf-8", errors="replace")
        resp.close()
        r = {
            "ok": 200 <= resp.status_code < 300,
            "status": resp.status_code,
            "html": html,
            "url_final": resp.url,
            "motivo": "ok" if resp.ok else f"HTTP {resp.status_code}",
            "do_cache": False,
        }
    except (requests.RequestException, UrlBloqueada) as e:
        r = {
            "ok": False,
            "status": 0,
            "html": "",
            "url_final": url,
            "motivo": str(e) if isinstance(e, UrlBloqueada) else f"{type(e).__name__}",
            "do_cache": False,
        }

    _grava_cache(url, r)
    return r


def limpar_cache_antigo(dias=3):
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
