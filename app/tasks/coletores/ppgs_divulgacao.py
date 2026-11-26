# -*- coding: utf-8 -*-
"""
ppgs_divulgacao.py — Monitora as páginas web dos PPGs cadastradas em `comunicacao_ppgs`
em busca de notícias, editais, chamadas ou menções ao programa CAPES Global.

Cadência padrão no agendador: a cada 3 dias (`cada_3_dias`).

Uso:
    python -m app.tasks.coletores.ppgs_divulgacao --rede <id_rede> --dry-run
    python -m app.tasks.coletores.ppgs_divulgacao --rede <id_rede> --ies UFG --limite 30
"""

from __future__ import annotations

import argparse
import html as html_lib
import re
import sys
import time
from datetime import UTC, datetime
from typing import Any
from urllib.parse import urljoin, urlparse

from app.core.database import SessionLocal
from app.models.onda0_entidades import ComunicacaoPpg
from app.tasks.lib import contexto_db, web
from app.tasks.lib.coletor import sem_acento
from app.tasks.lib.ingestao import (
    carregar_mapa_tema_ppg,
    registrar_execucao_coletor,
    upsert_ingestao,
)


_RE_SCRIPT_STYLE = re.compile(r"<(script|style|noscript)[^>]*>.*?</\1>", re.I | re.S)
_RE_TAGS = re.compile(r"<[^>]+>")
_RE_ESPACOS = re.compile(r"\s+")
_RE_ANCHOR = re.compile(
    r'<a\b[^>]+href=["\']([^"\'#]+)["\'][^>]*>(.*?)</a>',
    re.I | re.S,
)

# Sinais inequívocos de menção ao CAPES Global nas páginas e notícias dos PPGs
_TERMOS_CAPES_GLOBAL: tuple[tuple[str, re.Pattern[str]], ...] = (
    ("capes_global", re.compile(r"\bcapes[\s_-]*global(?:\.edu)?\b", re.I)),
    ("edital_13_2025", re.compile(r"\bedital(?:\s+n[.º°]*)?\s*13\s*/\s*2025\b", re.I)),
)

_PALAVRAS_SUBLINK = (
    "notici",
    "edital",
    "editais",
    "informe",
    "aviso",
    "destaque",
    "internacional",
    "capes",
    "global",
    "parceria",
    "cooperacao",
    "mobilidade",
    "bolsa",
)


def _limpar_texto_html(conteudo_html: str) -> str:
    sem_scripts = _RE_SCRIPT_STYLE.sub(" ", conteudo_html or "")
    sem_tags = _RE_TAGS.sub(" ", sem_scripts)
    desescapado = html_lib.unescape(sem_tags)
    return _RE_ESPACOS.sub(" ", desescapado).strip()


def detectar_mencoes_capes_global(conteudo_html: str) -> list[dict[str, Any]]:
    """Extrai ocorrências e trechos contextualizados mencionando o CAPES Global."""
    texto = _limpar_texto_html(conteudo_html)
    if not texto:
        return []
    texto_norm = sem_acento(texto)

    ocorrencias: list[dict[str, Any]] = []
    posicoes_vistas: set[int] = set()
    for rotulo, padrao in _TERMOS_CAPES_GLOBAL:
        for m in padrao.finditer(texto_norm):
            pos = m.start()
            # Evita múltiplos trechos sobrepostos no mesmo bloco de texto
            if any(abs(pos - p) < 120 for p in posicoes_vistas):
                continue
            posicoes_vistas.add(pos)
            ini = max(0, pos - 90)
            fim = min(len(texto), m.end() + 140)
            ocorrencias.append(
                {
                    "termo": rotulo,
                    "trecho": texto[ini:fim].strip(),
                }
            )
            if len(ocorrencias) >= 10:
                return ocorrencias
    return ocorrencias


def extrair_sublinks_relevantes(
    conteudo_html: str,
    url_base: str,
    *,
    max_links: int = 5,
) -> list[str]:
    """Seleciona até `max_links` sublinks internos de notícias/editais/internacionalização."""
    host_base = (urlparse(url_base).netloc or "").lower()
    if not host_base:
        return []

    candidatos: list[str] = []
    vistos = {url_base.rstrip("/")}

    for href, texto_anchor in _RE_ANCHOR.findall(conteudo_html or ""):
        href_limpo = href.strip()
        if not href_limpo or href_limpo.startswith(("mailto:", "tel:", "javascript:")):
            continue
        destino = urljoin(url_base, href_limpo)
        parsed = urlparse(destino)
        if parsed.scheme not in ("http", "https"):
            continue
        if (parsed.netloc or "").lower() != host_base:
            continue
        if destino.lower().endswith((".jpg", ".jpeg", ".png", ".gif", ".svg", ".css", ".js")):
            continue
        chave = destino.rstrip("/")
        if chave in vistos:
            continue

        texto_comb = sem_acento(f"{destino} {_limpar_texto_html(texto_anchor)}").lower()
        if any(p in texto_comb for p in _PALAVRAS_SUBLINK):
            vistos.add(chave)
            candidatos.append(destino)
            if len(candidatos) >= max_links:
                break

    return candidatos


def _urls_cadastradas_ppg(reg: ComunicacaoPpg) -> list[str]:
    brutas = [reg.link_original, reg.link]
    saida: list[str] = []
    vistas: set[str] = set()
    for raw in brutas:
        u = str(raw or "").strip()
        if not u.startswith(("http://", "https://")):
            continue
        chave = u.rstrip("/")
        if chave not in vistas:
            vistas.add(chave)
            saida.append(u)
    return saida


def inspecionar_pagina_ppg(
    url_inicial: str,
    *,
    max_sublinks: int = 5,
) -> dict[str, Any]:
    """Busca a página do PPG e sublinks relevantes de divulgação, retornando evidências."""
    paginas_checadas: list[str] = []
    ocorrencias_totais: list[dict[str, str]] = []
    urls_com_mencao: list[str] = []
    status_http = 0
    erro_motivo: str | None = None

    principal = web.buscar(url_inicial, usar_cache=True)
    status_http = int(principal.get("status") or 0)
    if not principal.get("ok") or not principal.get("html"):
        return {
            "acessivel": False,
            "status_http": status_http,
            "motivo": principal.get("motivo") or "indisponivel",
            "urls_checadas": [url_inicial],
            "urls_com_mencao": [],
            "ocorrencias": [],
        }

    url_final = str(principal.get("url_final") or url_inicial)
    paginas_checadas.append(url_final)
    hits_principal = detectar_mencoes_capes_global(principal["html"])
    if hits_principal:
        urls_com_mencao.append(url_final)
        for h in hits_principal:
            ocorrencias_totais.append({"url": url_final, **h})

    for sub in extrair_sublinks_relevantes(principal["html"], url_final, max_links=max_sublinks):
        pag_sub = web.buscar(sub, usar_cache=True)
        if not pag_sub.get("ok") or not pag_sub.get("html"):
            continue
        sub_final = str(pag_sub.get("url_final") or sub)
        paginas_checadas.append(sub_final)
        hits_sub = detectar_mencoes_capes_global(pag_sub["html"])
        if hits_sub:
            urls_com_mencao.append(sub_final)
            for h in hits_sub:
                ocorrencias_totais.append({"url": sub_final, **h})

    return {
        "acessivel": True,
        "status_http": status_http,
        "motivo": erro_motivo or "ok",
        "urls_checadas": paginas_checadas,
        "urls_com_mencao": urls_com_mencao,
        "ocorrencias": ocorrencias_totais[:15],
    }


def executar(
    *,
    rede: str,
    ies_filtro: str | None = None,
    max_sublinks: int = 5,
    dry_run: bool = False,
    limite: int | None = None,
) -> dict[str, int]:
    t0 = time.time()
    stats = {
        "lidos": 0,
        "escritos": 0,
        "com_mencao": 0,
        "inacessiveis": 0,
        "erros": 0,
    }
    avisos: list[str] = []

    with SessionLocal() as db:
        q = db.query(ComunicacaoPpg).filter(ComunicacaoPpg.rede_id == rede)
        if ies_filtro:
            q = q.filter(ComunicacaoPpg.ies == ies_filtro.strip().upper())
        registros = q.order_by(ComunicacaoPpg.ies.asc(), ComunicacaoPpg.ppg.asc()).all()
        mapa_temas = carregar_mapa_tema_ppg(db, rede)
        agora_iso = datetime.now(UTC).isoformat(timespec="seconds")

        for reg in registros:
            urls = _urls_cadastradas_ppg(reg)
            if not urls:
                continue
            if limite and stats["lidos"] >= limite:
                break

            stats["lidos"] += 1
            cod_ppg = (reg.codigo_sucupira or "").strip() or None
            chave = cod_ppg or str(reg.id)
            ies = (reg.ies or "REDE").strip().upper()

            try:
                achados_ppg: list[dict[str, str]] = []
                urls_com_mencao: list[str] = []
                urls_checadas: list[str] = []
                acessivel_alguma = False
                ultimo_motivo = "ok"

                for u in urls:
                    res = inspecionar_pagina_ppg(u, max_sublinks=max_sublinks)
                    urls_checadas.extend(res["urls_checadas"])
                    if res["acessivel"]:
                        acessivel_alguma = True
                    else:
                        ultimo_motivo = str(res["motivo"])
                    for um in res["urls_com_mencao"]:
                        if um not in urls_com_mencao:
                            urls_com_mencao.append(um)
                    achados_ppg.extend(res["ocorrencias"])

                if not acessivel_alguma:
                    stats["inacessiveis"] += 1
                if achados_ppg:
                    stats["com_mencao"] += 1
                    upsert_ingestao(
                        db,
                        rede_id=rede,
                        ies=ies,
                        fonte="ppg_monitor",
                        categoria="divulgacao_capes_global",
                        chave_externa=chave,
                        ano_referencia=datetime.now(UTC).year,
                        codigo_ppg=cod_ppg,
                        titulo=f"{reg.ppg or chave} — CAPES Global no site do PPG",
                        dados={
                            "ppg": reg.ppg,
                            "codigo_ppg": cod_ppg,
                            "urls_cadastradas": urls,
                            "urls_checadas": urls_checadas,
                            "urls_com_mencao": urls_com_mencao,
                            "total_ocorrencias": len(achados_ppg),
                            "ocorrencias": achados_ppg[:15],
                            "verificado_em": agora_iso,
                        },
                        mapa_tema_ppg=mapa_temas,
                        dry_run=dry_run,
                    )
                    stats["escritos"] += 1
                elif not acessivel_alguma:
                    avisos.append(
                        f"{ies}/{reg.ppg or chave}: página indisponível ({ultimo_motivo})"
                    )
            except Exception as exc:
                stats["erros"] += 1
                avisos.append(f"{ies}/{chave}: {exc}")

        if not dry_run:
            db.commit()

        registrar_execucao_coletor(
            db,
            rede_id=rede,
            nome="ppgs_divulgacao",
            descricao="Monitora páginas cadastradas dos PPGs buscando menções ao CAPES Global",
            lidos=stats["lidos"],
            escritos=stats["escritos"],
            erros=stats["erros"],
            avisos=avisos,
            duracao_s=time.time() - t0,
            dry_run=dry_run,
        )
        if not dry_run:
            db.commit()

    return stats


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--rede", help="ID da rede (default: CGT_REDE)")
    parser.add_argument("--ies", help="Sigla da IES específica (ex.: UFG)")
    parser.add_argument("--max-sublinks", type=int, default=5)
    parser.add_argument("--limite", type=int, help="Máximo de PPGs a verificar")
    parser.add_argument("--dry-run", action="store_true")
    args = parser.parse_args()

    rede = contexto_db.definir_rede(args.rede)
    stats = executar(
        rede=rede,
        ies_filtro=args.ies,
        max_sublinks=args.max_sublinks,
        dry_run=args.dry_run,
        limite=args.limite,
    )
    print(f"[ppgs_divulgacao] rede={rede} stats={stats}")
    return 0 if stats["erros"] == 0 else 1


if __name__ == "__main__":
    sys.exit(main())
