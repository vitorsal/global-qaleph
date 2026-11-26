# -*- coding: utf-8 -*-
"""
periodicos_capes.py — Raspagem do catálogo público A–Z do Portal de Periódicos
da CAPES (`https://www.periodicos.capes.gov.br/index.php/acervo/lista-a-z-*.html`).

Nota técnica verificada:
  - `lista-a-z-periodicos.html` e `lista-a-z-bases.html` são públicas (`HTTP 200`) e
    listam títulos e IDs de recursos no acervo CAPES.
  - O buscador completo (`buscador.html`) exige sessão institucional/CAFe (`HTTP 403`
    para bots) e não possui API pública; para metadados de periódicos de artigos
    individuais (ISSN, país, acesso aberto), o sistema complementa com OpenAlex
    (`/sources/issn:{issn}`) e DOAJ (`producao_veiculo_openalex.py` / `producao_acesso_aberto.py`).

Uso:
    python -m app.tasks.coletores.periodicos_capes --rede <id_rede> --limite 200 --dry-run
"""

from __future__ import annotations

import argparse
import html
import re
import sys
import time
from typing import Any

import requests

from app.core.database import SessionLocal
from app.tasks.lib import contexto_db
from app.tasks.lib.ingestao import (
    carregar_ies_alvo,
    registrar_execucao_coletor,
    upsert_ingestao,
)


URL_PERIODICOS = "https://www.periodicos.capes.gov.br/index.php/acervo/lista-a-z-periodicos.html"
URL_BASES = "https://www.periodicos.capes.gov.br/index.php/acervo/lista-a-z-bases.html"

_RE_ITEM_BUSCADOR = re.compile(
    r'<a[^>]+href=["\']([^"\']*buscador\.html\?[^"\']*id=([^"\'&]+)[^"\']*)["\'][^>]*>(.*?)</a>',
    re.IGNORECASE | re.DOTALL,
)
_RE_TAGS = re.compile(r"<[^>]+>")
_RE_ESPACOS = re.compile(r"\s+")
_RE_ISSN = re.compile(r"\b(\d{4}-\d{3}[\dXx])\b")


def extrair_itens_catalogo_html(conteudo_html: str, tipo_catalogo: str) -> list[dict[str, Any]]:
    """Extrai títulos, IDs e eventual ISSN do HTML da lista A–Z do Portal CAPES."""
    itens: list[dict[str, Any]] = []
    vistos: set[str] = set()
    for href, item_id, texto_raw in _RE_ITEM_BUSCADOR.findall(conteudo_html or ""):
        chave = item_id.strip()
        if not chave or chave in vistos:
            continue
        titulo = _RE_ESPACOS.sub(" ", html.unescape(_RE_TAGS.sub(" ", texto_raw))).strip()
        if not titulo:
            continue
        vistos.add(chave)
        m_issn = _RE_ISSN.search(titulo)
        url_completa = (
            href if href.startswith("http") else f"https://www.periodicos.capes.gov.br{href}"
        )
        itens.append(
            {
                "id_portal": chave,
                "titulo": titulo[:500],
                "tipo_catalogo": tipo_catalogo,
                "issn": m_issn.group(1).upper() if m_issn else None,
                "url": url_completa,
            }
        )
    return itens


def baixar_html_portal(url: str) -> str:
    r = requests.get(
        url,
        headers={
            "User-Agent": "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36",
            "Accept": "text/html,application/xhtml+xml",
        },
        timeout=30,
    )
    r.raise_for_status()
    return r.text


def executar(
    *,
    rede: str,
    incluir_bases: bool = True,
    incluir_periodicos: bool = True,
    dry_run: bool = False,
    limite: int | None = None,
) -> dict[str, int]:
    t0 = time.time()
    stats = {"lidos": 0, "escritos": 0, "bases": 0, "periodicos": 0, "erros": 0}
    avisos: list[str] = []

    coletados: list[dict[str, Any]] = []
    fontes_html: list[tuple[str, str]] = []
    if incluir_bases:
        fontes_html.append(("base_capes", URL_BASES))
    if incluir_periodicos:
        fontes_html.append(("catalogo_periodico", URL_PERIODICOS))

    for categoria, url in fontes_html:
        try:
            pagina = baixar_html_portal(url)
            itens = extrair_itens_catalogo_html(pagina, categoria)
            if limite:
                itens = itens[:limite]
            coletados.extend(itens)
        except Exception as exc:
            stats["erros"] += 1
            avisos.append(f"{categoria}: {exc}")

    with SessionLocal() as db:
        ies_lista = carregar_ies_alvo(db, rede)
        ies_ref = next((i.ies for i in ies_lista), None) or "REDE"

        for item in coletados:
            stats["lidos"] += 1
            cat = item["tipo_catalogo"]
            if cat == "base_capes":
                stats["bases"] += 1
            else:
                stats["periodicos"] += 1

            upsert_ingestao(
                db,
                rede_id=rede,
                ies=ies_ref,
                fonte="periodicos_capes",
                categoria=cat,
                chave_externa=item["id_portal"],
                titulo=item["titulo"],
                dados=item,
                dry_run=dry_run,
            )
            stats["escritos"] += 1

        if not dry_run and stats["escritos"] > 0:
            db.commit()

        registrar_execucao_coletor(
            db,
            rede_id=rede,
            nome="periodicos_capes",
            descricao="Catálogo público A-Z de bases e periódicos do Portal de Periódicos CAPES",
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
    parser.add_argument("--sem-bases", action="store_true")
    parser.add_argument("--sem-periodicos", action="store_true")
    parser.add_argument("--limite", type=int, help="Máximo de itens por lista A-Z")
    parser.add_argument("--dry-run", action="store_true")
    args = parser.parse_args()

    rede = contexto_db.definir_rede(args.rede)
    stats = executar(
        rede=rede,
        incluir_bases=not args.sem_bases,
        incluir_periodicos=not args.sem_periodicos,
        dry_run=args.dry_run,
        limite=args.limite,
    )
    print(f"[periodicos_capes] rede={rede} stats={stats}")
    return 0 if stats["erros"] == 0 else 1


if __name__ == "__main__":
    sys.exit(main())
