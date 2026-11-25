#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Consolida os esquemas de formulários em public/assets/js/dados/campos/*.js
no arquivo único public/assets/js/dados/cadastro-campos.js.

Uso:
    python3 scripts/gerar_cadastro_campos.py          # gera cadastro-campos.js
    python3 scripts/gerar_cadastro_campos.py --check  # verifica se está sincronizado
"""

from __future__ import annotations

import argparse
import json
import re
import sys
from pathlib import Path


ROOT = Path(__file__).resolve().parent.parent
DADOS_DIR = ROOT / "public" / "assets" / "js" / "dados"
CAMPOS_DIR = DADOS_DIR / "campos"
SAIDA_JS = DADOS_DIR / "cadastro-campos.js"

PADRAO_MODULO = re.compile(
    r"C\[(['\"])([a-z0-9_]+)\1\]\s*=\s*(\{.*\})\s*;\s*\n\}\)\(window\.CGT_CAMPOS",
    re.DOTALL,
)


def carregar_campos_individuais() -> dict[str, dict]:
    """Lê todos os arquivos *.js em dados/campos/ e retorna {colecao: definicao}."""
    if not CAMPOS_DIR.exists():
        raise FileNotFoundError(f"Diretório não encontrado: {CAMPOS_DIR}")

    arquivos = sorted(CAMPOS_DIR.glob("*.js"))
    if not arquivos:
        raise RuntimeError(f"Nenhum arquivo *.js encontrado em {CAMPOS_DIR}")

    catalogo: dict[str, dict] = {}
    for arq in arquivos:
        conteudo = arq.read_text(encoding="utf-8")
        m = PADRAO_MODULO.search(conteudo)
        if not m:
            raise ValueError(f"Formato inválido em {arq.relative_to(ROOT)}")
        colecao = m.group(2)
        if colecao in catalogo:
            raise ValueError(f"Coleção duplicada '{colecao}' em {arq.relative_to(ROOT)}")
        catalogo[colecao] = json.loads(m.group(3))
    return catalogo


def renderizar_bundle(catalogo: dict[str, dict]) -> str:
    """Renderiza o conteúdo completo de public/assets/js/dados/cadastro-campos.js."""
    json_str = json.dumps(catalogo, ensure_ascii=False, indent=2)
    indented = "\n".join(
        ("  " + line if idx > 0 else line) for idx, line in enumerate(json_str.splitlines())
    )
    return (
        "// Gerado automaticamente por scripts/gerar_cadastro_campos.py a partir de dados/campos/*.js.\n"
        "(function () {\n"
        "  'use strict';\n\n"
        f"  window.CGT_CAMPOS = {indented};\n\n"
        "  const ALIASES_SSOT = {\n"
        "    governanca: 'plano_governanca_rede',\n"
        "    dimensoes_baseline: 'dimensao_baseline_item',\n"
        "  };\n\n"
        "  window.CGT_CAMPOS_DE = function (colecao, variante) {\n"
        "    const chave = ALIASES_SSOT[colecao] || colecao;\n"
        "    const info = window.CGT_CAMPOS[chave];\n"
        "    if (!info) return null;\n"
        "    const comuns = info.variantes[''] || [];\n"
        "    const especificos = variante ? (info.variantes[variante] || []) : [];\n"
        "    const todos = comuns.concat(especificos);\n"
        "    return todos.length ? { titulo: info.titulo, campos: todos } : null;\n"
        "  };\n"
        "})();\n"
    )


def gerar_cadastro_campos(check: bool = False) -> int:
    catalogo = carregar_campos_individuais()
    novo = renderizar_bundle(catalogo)
    atual = SAIDA_JS.read_text(encoding="utf-8") if SAIDA_JS.exists() else ""

    if check:
        if atual != novo:
            print(
                f"DESATUALIZADO: {SAIDA_JS.relative_to(ROOT)} diverge de dados/campos/*.js. "
                "Rode: python3 scripts/gerar_cadastro_campos.py",
                file=sys.stderr,
            )
            return 1
        print(f"OK: {len(catalogo)} formulários sincronizados em {SAIDA_JS.relative_to(ROOT)}.")
        return 0

    SAIDA_JS.write_text(novo, encoding="utf-8")
    print(
        f"Gerado {SAIDA_JS.relative_to(ROOT)} com {len(catalogo)} formulários a partir de dados/campos/*.js."
    )
    return 0


def main() -> int:
    parser = argparse.ArgumentParser(
        description="Gera dados/cadastro-campos.js a partir de dados/campos/*.js."
    )
    parser.add_argument("--check", action="store_true", help="Apenas verifica sincronia.")
    args = parser.parse_args()
    return gerar_cadastro_campos(check=args.check)


if __name__ == "__main__":
    raise SystemExit(main())
