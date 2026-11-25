#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Gera o bloco de enums canônicos em public/assets/js/listas.js a partir da
mesma fonte de verdade exposta por GET /api/metadados/enums (app/schemas/__init__.py).

Uso:
    python3 scripts/gerar_listas_enums.py          # atualiza public/assets/js/listas.js
    python3 scripts/gerar_listas_enums.py --check  # verifica se listas.js está sincronizado
"""

from __future__ import annotations

import argparse
import ast
import json
import re
import sys
from enum import Enum
from pathlib import Path


ROOT = Path(__file__).resolve().parent.parent
LISTAS_JS = ROOT / "public" / "assets" / "js" / "dados" / "listas.js"
SCHEMAS_DIR = ROOT / "app" / "schemas"

BEGIN_MARKER = "  // === BEGIN GENERATED ENUMS (GET /api/metadados/enums) ==="
END_MARKER = "  // === END GENERATED ENUMS ==="


def _extrair_via_import() -> dict[str, list[dict[str, str]]]:
    sys.path.insert(0, str(ROOT))
    import app.schemas as schemas_pkg

    enums_out: dict[str, list[dict[str, str]]] = {}
    for nome in getattr(schemas_pkg, "__all__", []):
        obj = getattr(schemas_pkg, nome, None)
        if isinstance(obj, type) and issubclass(obj, Enum):
            enums_out[nome] = [{"nome": m.name, "valor": str(m.value)} for m in obj]
    return enums_out


def _extrair_via_ast() -> dict[str, list[dict[str, str]]]:
    init_tree = ast.parse((SCHEMAS_DIR / "__init__.py").read_text(encoding="utf-8"))
    all_names: list[str] = []
    for node in init_tree.body:
        if (
            isinstance(node, ast.Assign)
            and len(node.targets) == 1
            and isinstance(node.targets[0], ast.Name)
            and node.targets[0].id == "__all__"
        ):
            all_names = list(ast.literal_eval(node.value))
            break

    all_enums: dict[str, list[dict[str, str]]] = {}
    for py_file in sorted(SCHEMAS_DIR.glob("*.py")):
        if py_file.name == "__init__.py":
            continue
        tree = ast.parse(py_file.read_text(encoding="utf-8"), str(py_file))
        for node in tree.body:
            if isinstance(node, ast.ClassDef) and any("Enum" in ast.unparse(b) for b in node.bases):
                members: list[dict[str, str]] = []
                for item in node.body:
                    if (
                        isinstance(item, ast.Assign)
                        and len(item.targets) == 1
                        and isinstance(item.targets[0], ast.Name)
                    ):
                        members.append(
                            {
                                "nome": item.targets[0].id,
                                "valor": str(ast.literal_eval(item.value)),
                            }
                        )
                all_enums[node.name] = members

    return {nome: all_enums[nome] for nome in all_names if nome in all_enums}


def extrair_enums_canonicos() -> dict[str, list[dict[str, str]]]:
    try:
        return _extrair_via_import()
    except Exception:
        return _extrair_via_ast()


def renderizar_bloco_js(enums_out: dict[str, list[dict[str, str]]]) -> str:
    json_str = json.dumps(enums_out, ensure_ascii=False, indent=2)
    indented = "\n".join(
        ("  " + line if idx > 0 else line) for idx, line in enumerate(json_str.splitlines())
    )
    return (
        f"{BEGIN_MARKER}\n"
        f"  // Gerado automaticamente por scripts/gerar_listas_enums.py — não editar manualmente.\n"
        f"  const ENUMS = {indented};\n"
        f"{END_MARKER}"
    )


def atualizar_listas_js(check: bool = False) -> int:
    conteudo = LISTAS_JS.read_text(encoding="utf-8")
    padrao = re.compile(
        re.escape(BEGIN_MARKER) + r".*?" + re.escape(END_MARKER),
        re.DOTALL,
    )
    if not padrao.search(conteudo):
        print("ERRO: marcadores de geração não encontrados em listas.js", file=sys.stderr)
        return 2

    enums_out = extrair_enums_canonicos()
    novo_bloco = renderizar_bloco_js(enums_out)
    novo_conteudo = padrao.sub(lambda _: novo_bloco, conteudo, count=1)

    if check:
        if conteudo != novo_conteudo:
            print(
                f"DESATUALIZADO: {LISTAS_JS.relative_to(ROOT)} diverge dos enums de app/schemas/.",
                file=sys.stderr,
            )
            return 1
        print(f"OK: {len(enums_out)} enums sincronizados em {LISTAS_JS.relative_to(ROOT)}.")
        return 0

    LISTAS_JS.write_text(novo_conteudo, encoding="utf-8")
    print(f"Atualizado {LISTAS_JS.relative_to(ROOT)} com {len(enums_out)} enums canônicos.")
    return 0


def main() -> int:
    parser = argparse.ArgumentParser(description="Gera enums em listas.js a partir do backend.")
    parser.add_argument("--check", action="store_true", help="Apenas verifica sincronia.")
    args = parser.parse_args()
    return atualizar_listas_js(check=args.check)


if __name__ == "__main__":
    raise SystemExit(main())
