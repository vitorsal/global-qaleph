#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Gera as páginas e assets de docs/_build/requisitos/ a partir da fonte única de verdade
docs/specs/requisitos.md (e dos arquivos base de docs/requisitos/), preparando o
build do portal de revisão (/requisitos/).

As páginas geradas NÃO devem ser editadas à mão: edite a especificação e
rode este script. O build do MkDocs (`make requisitos-build`) já o executa.

Uso:
    python3 scripts/gerar_docs_requisitos.py          # regera as páginas
    python3 scripts/gerar_docs_requisitos.py --check  # verifica se estão sincronizadas
"""

from __future__ import annotations

import argparse
import re
import shutil
import sys
from pathlib import Path


ROOT = Path(__file__).resolve().parent.parent
SPEC = ROOT / "docs" / "specs" / "requisitos.md"
FONTE_ESTATICA = ROOT / "docs" / "requisitos"
DESTINO = ROOT / "docs" / "_build" / "requisitos"

AVISO = (
    "<!-- GERADO AUTOMATICAMENTE por scripts/gerar_docs_requisitos.py\n"
    "     Fonte: docs/specs/requisitos.md — não edite este arquivo à mão. -->\n"
)

# Cada fatia é (arquivo, título da página, heading inicial na spec, heading final exclusivo).
# O heading final `None` significa "até o fim do documento".
FATIAS: list[tuple[str, str, str, str | None]] = [
    (
        "01-visao-geral.md",
        "Visão Geral do Sistema",
        "## 1. Visão Geral do Sistema",
        "## 2. Usuários e Controle de Acesso",
    ),
    (
        "02-perfis-acesso.md",
        "Usuários e Controle de Acesso",
        "## 2. Usuários e Controle de Acesso",
        "## 3. Escopo Funcional e Fluxos Principais",
    ),
    (
        "03-fluxos-entidades.md",
        "Escopo Funcional e Fluxos",
        "## 3. Escopo Funcional e Fluxos Principais",
        "### 3.7. Especificação de Formulários",
    ),
    (
        "04-formularios.md",
        "Especificação de Formulários",
        "### 3.7. Especificação de Formulários",
        "### 3.8. Especificação de Painéis e Dashboards",
    ),
    (
        "05-paineis.md",
        "Painéis e Dashboards",
        "### 3.8. Especificação de Painéis e Dashboards",
        "## 4. Regras de Negócio e Dados",
    ),
    (
        "06-regras-negocio.md",
        "Regras de Negócio e Dados",
        "## 4. Regras de Negócio e Dados",
        "## 5. Arquitetura, Integrações e Requisitos Não Funcionais",
    ),
    (
        "07-arquitetura-rnf.md",
        "Arquitetura e Requisitos Não Funcionais",
        "## 5. Arquitetura, Integrações e Requisitos Não Funcionais",
        "## Apêndice A",
    ),
    (
        "08-glossario.md",
        "Glossário e Conceitos do Edital",
        "## Apêndice A",
        None,
    ),
]


def _indice_do_heading(linhas: list[str], prefixo: str) -> int:
    """Primeira linha que começa com o prefixo do heading. -1 se não houver."""
    for i, linha in enumerate(linhas):
        if linha.startswith(prefixo):
            return i
    return -1


def _promover_headings(corpo: str) -> str:
    """
    Desloca todos os headings da fatia para que o heading que a abre vire o H1
    da página — seções que começam em `###` sobem dois níveis, as que começam
    em `##` sobem um. Mantém o texto e, com ele, as âncoras geradas pelo
    MkDocs: as threads do fórum são ancoradas por `section_anchor`, então
    mudar o id de um heading órfã as discussões daquela seção.
    """
    primeiro = re.match(r"(#{1,6}) ", corpo)
    if not primeiro:
        return corpo
    delta = len(primeiro.group(1)) - 1
    if delta <= 0:
        return corpo
    return re.sub(
        r"^(#{1,6}) ",
        lambda m: "#" * max(1, len(m.group(1)) - delta) + " ",
        corpo,
        flags=re.M,
    )


def _renderizar(titulo: str, corpo: str) -> str:
    corpo = _promover_headings(corpo.strip())
    # Fallback: fatia que, por algum motivo, não abre com heading.
    if not corpo.startswith("# "):
        corpo = f"# {titulo}\n\n{corpo}"
    return f"{AVISO}\n{corpo}\n"


def gerar() -> dict[str, str]:
    """Devolve {nome_do_arquivo: conteúdo} para todas as fatias."""
    if not SPEC.exists():
        raise SystemExit(f"[erro] especificação não encontrada: {SPEC}")

    linhas = SPEC.read_text(encoding="utf-8").splitlines(keepends=True)
    paginas: dict[str, str] = {}

    for arquivo, titulo, inicio, fim in FATIAS:
        i = _indice_do_heading(linhas, inicio)
        if i < 0:
            raise SystemExit(f"[erro] heading não encontrado em {SPEC.name}: {inicio!r}")

        if fim is None:
            j = len(linhas)
        else:
            j = _indice_do_heading(linhas, fim)
            if j < 0:
                raise SystemExit(f"[erro] heading não encontrado em {SPEC.name}: {fim!r}")
            if j <= i:
                raise SystemExit(f"[erro] {fim!r} aparece antes de {inicio!r} em {SPEC.name}")

        corpo = "".join(linhas[i:j]).rstrip()
        # Remove a régua horizontal que separa as seções na spec monolítica.
        corpo = re.sub(r"\n+-{3,}\s*$", "", corpo)
        paginas[arquivo] = _renderizar(titulo, corpo)

    return paginas


def _arquivos_estaticos() -> list[Path]:
    """Retorna os caminhos relativos dos arquivos estáticos em docs/requisitos/."""
    if not FONTE_ESTATICA.exists():
        return []
    return sorted(p.relative_to(FONTE_ESTATICA) for p in FONTE_ESTATICA.rglob("*") if p.is_file())


def main() -> int:
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument(
        "--check",
        action="store_true",
        help="apenas verifica se as páginas estão sincronizadas com a especificação",
    )
    args = ap.parse_args()

    paginas = gerar()
    estaticos = _arquivos_estaticos()

    if args.check:
        divergentes = [
            nome
            for nome, conteudo in paginas.items()
            if not (DESTINO / nome).exists()
            or (DESTINO / nome).read_text(encoding="utf-8") != conteudo
        ]
        for rel in estaticos:
            alvo = DESTINO / rel
            if not alvo.exists() or alvo.read_bytes() != (FONTE_ESTATICA / rel).read_bytes():
                divergentes.append(str(rel))
        if divergentes:
            print(
                "[check] páginas fora de sincronia com docs/specs/requisitos.md ou docs/requisitos/:"
            )
            for nome in divergentes:
                print(f"  - {nome}")
            print("Rode: python3 scripts/gerar_docs_requisitos.py")
            return 1
        print(f"[check] {len(paginas)} páginas sincronizadas com a especificação.")
        return 0

    DESTINO.mkdir(parents=True, exist_ok=True)
    for rel in estaticos:
        destino = DESTINO / rel
        destino.parent.mkdir(parents=True, exist_ok=True)
        shutil.copy2(FONTE_ESTATICA / rel, destino)

    for nome, conteudo in paginas.items():
        destino = DESTINO / nome
        anterior = destino.read_text(encoding="utf-8") if destino.exists() else None
        destino.write_text(conteudo, encoding="utf-8")
        marca = "=" if anterior == conteudo else "+"
        print(f"  [{marca}] {nome} ({len(conteudo.splitlines())} linhas)")

    print(
        f"[ok] {len(paginas)} páginas geradas em {DESTINO.relative_to(ROOT)} a partir de {SPEC.relative_to(ROOT)}"
    )
    return 0


if __name__ == "__main__":
    sys.exit(main())
