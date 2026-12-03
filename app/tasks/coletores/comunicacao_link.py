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
from app.tasks.lib.coletor import Coletor, sessao
from app.tasks.lib.url_segura import UrlBloqueada, requisitar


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
# Duas falhas só contam como "fora do ar" se separadas por este intervalo: o coletor roda
# em janela diária, e disparos reativos (cadastro/edição) não podem somar 2 falhas em 30 min.
INTERVALO_MIN_ENTRE_FALHAS = timedelta(hours=6)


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


def _como_datetime(valor):
    if isinstance(valor, datetime):
        return valor if valor.tzinfo else valor.replace(tzinfo=UTC)
    try:
        dt = datetime.fromisoformat(str(valor).replace("Z", "+00:00"))
    except (TypeError, ValueError):
        return None
    return dt if dt.tzinfo else dt.replace(tzinfo=UTC)


def _resultado_verificacao(d, sucesso, status, agora_dt):
    """Campos de status do link após uma verificação.

    `link_ok` espelha `link_situacao` e só é gravado em transição real da situação.
    Retorna (dados, transicao) com transicao = (situacao_anterior, situacao_nova) ou None.
    """
    situacao_anterior = d.get("link_situacao")
    falhas_anteriores = int(d.get("link_falhas_consecutivas") or 0)
    dados = {
        "link_status": status,
        "link_verificado_em": agora_dt.isoformat(timespec="seconds"),
        "link_origem_status": "automatico",
    }
    if sucesso:
        falhas = 0
        nova = "ativo"
    else:
        ultima = _como_datetime(d.get("link_verificado_em"))
        recente = ultima is not None and agora_dt - ultima < INTERVALO_MIN_ENTRE_FALHAS
        falhas = falhas_anteriores if recente and falhas_anteriores else falhas_anteriores + 1
        nova = _situacao_apos_falha(falhas, situacao_anterior)
    dados["link_falhas_consecutivas"] = falhas
    if nova and nova != situacao_anterior:
        dados["link_situacao"] = nova
        dados["link_ok"] = nova == "ativo"
        return dados, (situacao_anterior, nova)
    if nova and d.get("link_ok") is None:
        dados["link_ok"] = nova == "ativo"
    return dados, None


def _gravar_com_auditoria(c, doc, dados, d, transicao, url):
    """Grava o resultado; transições de situação levam motivo na trilha de auditoria."""
    from app.db.session import clear_audit_context, set_audit_context

    if transicao:
        set_audit_context(
            usuario_label="coletor:comunicacao_link",
            motivo=f"link_situacao {transicao[0] or 'nao_verificado'} -> {transicao[1]}: {url[:120]}",
        )
    try:
        c.gravar(doc.reference, dados, CAMPOS_GERIDOS, atual=d)
    finally:
        if transicao:
            clear_audit_context()


def main():
    c = Coletor("comunicacao_link", "Enriquece peca de comunicacao pelos metadados da pagina")

    agora_dt = datetime.now(UTC)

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

        precisa_metadados = not (d.get("titulo") and d.get("resumo") and d.get("canal_nome"))

        try:
            status, html = _verificar_link(url, precisa_metadados)
        except Exception as e:
            # UrlBloqueada (destino interno/porta/esquema) cai aqui sem nenhuma requisição,
            # com o mesmo resultado de um link fora do ar: não serve de oráculo da rede interna.
            motivo = str(e) if isinstance(e, UrlBloqueada) else type(e).__name__
            c.aviso(f"link nao verificado: {url[:56]} ({motivo})")
            dados, transicao = _resultado_verificacao(d, False, 0, agora_dt)
            _gravar_com_auditoria(c, doc, dados, d, transicao, url)
            continue

        sucesso = 200 <= status < 300
        pagina = html_tags.analisar(html)
        canal = html_tags.meta(pagina, "og:site_name")
        ld = _jsonld(pagina)
        dados, transicao = _resultado_verificacao(d, sucesso, status, agora_dt)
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

        _gravar_com_auditoria(c, doc, dados, d, transicao, url)
        print(f"  {status}  {url[:56]:<56} {(dados.get('titulo') or d.get('titulo') or '')[:34]}")

    return c.encerrar()


if __name__ == "__main__":
    sys.exit(main())
