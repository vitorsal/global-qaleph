# -*- coding: utf-8 -*-
"""
comunicacao_link.py — enriquece uma peca de comunicacao a partir do link.

Uso:
    python -m app.tasks.coletores.comunicacao_link --dry-run
"""

import json
import re
import sys
from datetime import UTC, datetime, timedelta

from app.tasks.lib import html_tags
from app.tasks.lib.url_segura import UrlBloqueada, requisitar
from app.tasks.lib.coletor import Coletor, sessao


CAMPOS_GERIDOS = [
    "titulo",
    "canal_nome",
    "data",
    "resumo",
    "link_ok",
    "link_verificado_em",
    "link_status",
    "link_situacao",
    "link_falhas_consecutivas",
    "link_origem_status",
]

PRAZO_PREVALENCIA_MANUAL = timedelta(days=7)
FALHAS_PARA_FORA_DO_AR = 2


def _jsonld(doc):
    """Primeiro objeto JSON-LD do tipo Article (ou derivado) da página."""
    for bloco in doc.jsonld:
        try:
            j = json.loads(bloco.strip())
        except (ValueError, TypeError):
            continue
        for obj in j if isinstance(j, list) else [j]:
            if isinstance(obj, dict) and "Article" in str(obj.get("@type", "")):
                return obj
    return {}


def _limpa_titulo(t, canal):
    if not t:
        return ""
    for sep in (" | ", " - ", " – ", " — "):
        if sep in t:
            cabeca, cauda = t.rsplit(sep, 1)
            if canal and cauda.strip().lower() in canal.lower():
                return cabeca.strip()
            if len(cauda) < 32 and len(cabeca) > 24:
                return cabeca.strip()
    return t.strip()


def _verificar_link(url, precisa_metadados):
    """Checa a URL com HEAD primeiro; recorre a GET parcial em 405/501 ou quando
    precisamos extrair metadados do HTML. Retorna (status_http, html_parcial)."""
    status = None
    try:
        r = requisitar(sessao(), "HEAD", url, timeout=20)
        r.close()
        status = r.status_code
        if status not in (405, 501) and not precisa_metadados:
            return status, ""
    except UrlBloqueada:
        raise
    except Exception:
        status = None

    r = requisitar(
        sessao(),
        "GET",
        url,
        timeout=25,
        headers={"Accept": "text/html,*/*"},
        stream=True,
    )
    try:
        status = r.status_code
        html = ""
        if "html" in (r.headers.get("Content-Type") or ""):
            bruto = b""
            for pedaco in r.iter_content(chunk_size=8192):
                bruto += pedaco
                if len(bruto) >= 200000:
                    break
            html = bruto.decode(r.encoding or "utf-8", errors="ignore")
        return status, html
    finally:
        r.close()


def _situacao_apos_falha(falhas, situacao_anterior):
    if falhas >= FALHAS_PARA_FORA_DO_AR:
        return "fora_do_ar"
    return situacao_anterior


def main():
    c = Coletor("comunicacao_link", "Enriquece peca de comunicacao pelos metadados da pagina")

    agora_dt = datetime.now(UTC)
    agora = agora_dt.isoformat(timespec="seconds")

    for doc in c.docs("comunicacao"):
        d = doc.to_dict() or {}
        url = (d.get("link") or "").strip()
        if not re.match(r"^https?://", url):
            continue

        origem = d.get("link_origem_status") or "automatico"
        marcado_em = d.get("link_marcado_manualmente_em")
        if origem == "manual" and marcado_em and not c.forcar:
            try:
                marcado_dt = datetime.fromisoformat(str(marcado_em).replace("Z", "+00:00"))
                if agora_dt - marcado_dt < PRAZO_PREVALENCIA_MANUAL:
                    c.inalterados += 1
                    continue
            except ValueError:
                pass

        falhas_anteriores = int(d.get("link_falhas_consecutivas") or 0)
        situacao_anterior = d.get("link_situacao")
        precisa_metadados = not (d.get("titulo") and d.get("resumo") and d.get("canal_nome"))

        try:
            status, html = _verificar_link(url, precisa_metadados)
        except Exception as e:
            # UrlBloqueada (destino interno/porta/esquema) cai aqui sem nenhuma requisição,
            # com o mesmo resultado de um link fora do ar: não serve de oráculo da rede interna.
            motivo = str(e) if isinstance(e, UrlBloqueada) else type(e).__name__
            c.aviso(f"link nao verificado: {url[:56]} ({motivo})")
            falhas = falhas_anteriores + 1
            dados = {
                "link_ok": False,
                "link_status": 0,
                "link_verificado_em": agora,
                "link_falhas_consecutivas": falhas,
                "link_origem_status": "automatico",
            }
            nova_situacao = _situacao_apos_falha(falhas, situacao_anterior)
            if nova_situacao:
                dados["link_situacao"] = nova_situacao
            c.gravar(doc.reference, dados, CAMPOS_GERIDOS, atual=d)
            continue

        sucesso = 200 <= status < 300
        pagina = html_tags.analisar(html)
        canal = html_tags.meta(pagina, "og:site_name")
        ld = _jsonld(pagina)
        dados = {
            "link_ok": sucesso,
            "link_status": status,
            "link_verificado_em": agora,
            "link_origem_status": "automatico",
        }
        if sucesso:
            dados["link_situacao"] = "ativo"
            dados["link_falhas_consecutivas"] = 0
        else:
            falhas = falhas_anteriores + 1
            dados["link_falhas_consecutivas"] = falhas
            nova_situacao = _situacao_apos_falha(falhas, situacao_anterior)
            if nova_situacao:
                dados["link_situacao"] = nova_situacao
        if not d.get("canal_nome") and canal:
            dados["canal_nome"] = canal
        if not d.get("titulo"):
            t = _limpa_titulo(html_tags.meta(pagina, "og:title") or ld.get("headline", ""), canal)
            if t:
                dados["titulo"] = t[:300]
        if not d.get("resumo"):
            desc = html_tags.meta(pagina, "og:description") or ld.get("description", "")
            if desc:
                dados["resumo"] = desc[:600]
        if not d.get("data"):
            pub = html_tags.meta(pagina, "article:published_time") or ld.get("datePublished") or ""
            if re.match(r"^\d{4}-\d{2}-\d{2}", pub):
                dados["data"] = pub[:10]

        c.gravar(doc.reference, dados, CAMPOS_GERIDOS, atual=d)
        print(f"  {status}  {url[:56]:<56} {(dados.get('titulo') or d.get('titulo') or '')[:34]}")

    return c.encerrar()


if __name__ == "__main__":
    sys.exit(main())
