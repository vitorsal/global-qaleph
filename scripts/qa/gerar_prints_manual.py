#!/usr/bin/env python3
"""
gerar_prints_manual.py — Gera screenshots atualizados das telas principais do
sistema em `docs/manual/assets/` utilizando Playwright (via Node no WSL) e as
sessões autenticadas de `.auth/sessoes_e2e.json`.

Uso:
    python3 scripts/qa/gerar_prints_manual.py
    python3 scripts/qa/gerar_prints_manual.py --rede gaia --telas painel orcamento
    python3 scripts/qa/gerar_prints_manual.py --atualizar-sessoes --full-page
"""

from __future__ import annotations

import argparse
import os
import shutil
import subprocess
import sys
from pathlib import Path


ROOT = Path(__file__).resolve().parent.parent.parent
SESSOES_PADRAO = ROOT / ".auth" / "sessoes_e2e.json"
SAIDA_PADRAO = ROOT / "docs" / "manual" / "assets"
SCRIPT_JS = ROOT / "scripts" / "qa" / "gerar_prints_manual.mjs"
SCRIPT_SESSOES = ROOT / "scripts" / "qa" / "gerar_sessoes_e2e.py"


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__.split("\n\n")[0])
    parser.add_argument("--rede", default=os.environ.get("E2E_REDE", "gaia"))
    parser.add_argument("--base-url", default=os.environ.get("BASE_URL", "http://localhost:80"))
    parser.add_argument("--sessoes", type=Path, default=SESSOES_PADRAO)
    parser.add_argument("--saida", type=Path, default=SAIDA_PADRAO)
    parser.add_argument("--full-page", action="store_true")
    parser.add_argument("--atualizar-sessoes", action="store_true")
    parser.add_argument("--telas", nargs="+", default=[])
    args = parser.parse_args()

    node_bin = shutil.which("node")
    if not node_bin:
        sys.exit("[ERRO] Node.js não encontrado no PATH (necessário para Playwright no WSL).")

    if not SCRIPT_JS.exists():
        sys.exit(f"[ERRO] Script Playwright não encontrado: {SCRIPT_JS}")

    if args.atualizar_sessoes or not args.sessoes.exists():
        print(f"Gerando sessões autenticadas em {args.sessoes}...")
        cmd_sessoes = [
            sys.executable,
            str(SCRIPT_SESSOES),
            "--rede",
            args.rede,
            "--saida",
            str(args.sessoes),
        ]
        res_sessoes = subprocess.run(cmd_sessoes, cwd=ROOT, check=False)
        if res_sessoes.returncode != 0:
            return res_sessoes.returncode

    cmd = [
        node_bin,
        str(SCRIPT_JS),
        "--rede",
        args.rede,
        "--base-url",
        args.base_url,
        "--sessoes",
        str(args.sessoes),
        "--saida",
        str(args.saida),
    ]
    if args.full_page:
        cmd.append("--full-page")
    if args.telas:
        cmd.append("--telas")
        cmd.extend(args.telas)

    res = subprocess.run(cmd, cwd=ROOT, check=False)
    return res.returncode


if __name__ == "__main__":
    sys.exit(main())
