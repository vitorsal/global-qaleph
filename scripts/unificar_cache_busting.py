#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Unifica o cache-busting (?v=<hash>) de todos os assets (/assets/js/* e /assets/css/*)
em todas as páginas HTML de public/ e referências estáticas em JS, usando um hash
único de build derivado do conteúdo dos próprios assets (ARQ-032 / Onda 3.24).

Uso:
    python3 scripts/unificar_cache_busting.py          # atualiza as referências
    python3 scripts/unificar_cache_busting.py --check  # verifica se estão unificadas
"""

from __future__ import annotations

import argparse
import hashlib
import re
import sys
from pathlib import Path


ROOT = Path(__file__).resolve().parent.parent
PUBLIC_DIR = ROOT / "public"
ASSETS_DIR = PUBLIC_DIR / "assets"

ASSET_REF_RE = re.compile(
    r"(/assets/(?:js|css)/[A-Za-z0-9_./-]+\.(?:js|css))(?:\?v=[A-Za-z0-9_.-]+)?"
)


def calcular_hash_build() -> str:
    """Calcula hash SHA-256 curto (8 hex) determinístico dos assets JS/CSS."""
    h = hashlib.sha256()
    for subdir in ("css", "js"):
        base = ASSETS_DIR / subdir
        if not base.exists():
            continue
        for arq in sorted(base.rglob(f"*.{subdir}")):
            rel = arq.relative_to(PUBLIC_DIR).as_posix()
            conteudo = arq.read_text(encoding="utf-8", errors="ignore")
            # Normaliza ?v=... para garantir idempotência do hash após atualização
            conteudo_norm = ASSET_REF_RE.sub(r"\1", conteudo)
            h.update(rel.encode("utf-8"))
            h.update(b"\0")
            h.update(conteudo_norm.encode("utf-8"))
            h.update(b"\0")
    return h.hexdigest()[:8]


def _arquivos_alvo() -> list[Path]:
    alvos = sorted(PUBLIC_DIR.rglob("*.html"))
    for extra in (
        ASSETS_DIR / "js" / "dimensoes" / "mapa-cooperacao.js",
        ASSETS_DIR / "js" / "ui" / "nav.js",
        ASSETS_DIR / "js" / "ui" / "sino-rede.js",
        ASSETS_DIR / "js" / "controllers" / "index.js",
    ):
        if extra.exists():
            alvos.append(extra)
    return alvos


def unificar_cache_busting(check: bool = False, build_hash: str | None = None) -> int:
    """Aplica (ou verifica) ?v=<build_hash> único em todas as referências de assets."""
    alvo_hash = build_hash or calcular_hash_build()
    divergentes: list[Path] = []

    for arq in _arquivos_alvo():
        original = arq.read_text(encoding="utf-8")
        atualizado = ASSET_REF_RE.sub(rf"\1?v={alvo_hash}", original)
        if atualizado != original:
            if check:
                divergentes.append(arq)
            else:
                arq.write_text(atualizado, encoding="utf-8")

    if check:
        if divergentes:
            for p in divergentes:
                print(
                    f"DESATUALIZADO: {p.relative_to(ROOT)} não usa ?v={alvo_hash}",
                    file=sys.stderr,
                )
            return 1
        print(f"OK: todos os assets unificados com ?v={alvo_hash}.")
        return 0

    print(f"Cache-busting unificado com ?v={alvo_hash}.")
    return 0


def main() -> int:
    parser = argparse.ArgumentParser(description="Unifica ?v=<hash> dos assets em public/")
    parser.add_argument(
        "--check",
        action="store_true",
        help="Apenas verifica se todas as referências usam o mesmo hash de build",
    )
    parser.add_argument(
        "--hash",
        dest="build_hash",
        default=None,
        help="Hash explícito de build (opcional; padrão é hash SHA-256 dos assets)",
    )
    args = parser.parse_args()
    return unificar_cache_busting(check=args.check, build_hash=args.build_hash)


if __name__ == "__main__":
    raise SystemExit(main())
