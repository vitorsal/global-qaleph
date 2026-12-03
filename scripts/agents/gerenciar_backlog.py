#!/usr/bin/env python3
"""Utilitário para gerenciamento do backlog (`ajustes.md` <-> `historico_ajustes.md`)
e controle de tentativas por tarefa no orquestrador."""

from __future__ import annotations

import argparse
import datetime as dt
import hashlib
import json
import re
import sys
from pathlib import Path


AJUSTES_DEFAULT = Path("docs/specs/ajustes.md")
HISTORICO_DEFAULT = Path("docs/specs/historico_ajustes.md")

RE_CONCLUIDA = re.compile(r"^\[CONCLU[ÍI]DA\b[^\]]*\]\s*tarefa\s+(\d+)-", re.IGNORECASE)
RE_BLOQUEADA = re.compile(r"^\[BLOQUEADA\b[^\]]*\]\s*tarefa\s+(\d+)-", re.IGNORECASE)
RE_PENDENTE = re.compile(r"^tarefa\s+(\d+)-\s*(.*)$")
RE_TAG = re.compile(r"^\[(BE|UX)\]\s*")
RE_HEADING = re.compile(r"^##\s+")
RE_TAREFA_ID = re.compile(r"\btarefa\s+(\d+)-")


def _hoje() -> str:
    return dt.date.today().isoformat()


def arquivar_concluidas(ajustes_path: Path, historico_path: Path) -> int:
    """Move todas as linhas `[CONCLUÍDA ...] tarefa <N>-` de `ajustes.md` para
    `historico_ajustes.md`, removendo seções `##` que ficarem vazias."""
    if not ajustes_path.exists():
        return 0

    linhas = ajustes_path.read_text(encoding="utf-8").splitlines()

    preambulo: list[str] = []
    secoes: list[tuple[str | None, list[str]]] = []
    heading_atual: str | None = None
    buffer_atual: list[str] = []
    viu_secao_ou_tarefa = False

    for linha in linhas:
        stripped = linha.strip()
        if RE_HEADING.match(stripped):
            if viu_secao_ou_tarefa:
                secoes.append((heading_atual, buffer_atual))
            else:
                preambulo.extend(buffer_atual)
            heading_atual = stripped
            buffer_atual = []
            viu_secao_ou_tarefa = True
            continue

        if (
            RE_CONCLUIDA.match(stripped)
            or RE_BLOQUEADA.match(stripped)
            or RE_PENDENTE.match(stripped)
        ):
            if not viu_secao_ou_tarefa:
                preambulo.extend(buffer_atual)
                buffer_atual = []
                viu_secao_ou_tarefa = True

        buffer_atual.append(linha)

    if viu_secao_ou_tarefa:
        secoes.append((heading_atual, buffer_atual))
    else:
        preambulo.extend(buffer_atual)

    movidas_por_secao: list[tuple[str | None, list[str]]] = []
    novas_secoes: list[tuple[str | None, list[str]]] = []
    total_movidas = 0

    for heading, conteudo in secoes:
        concluidas_sec: list[str] = []
        restantes_sec: list[str] = []
        tem_tarefa_restante = False

        for linha in conteudo:
            stripped = linha.strip()
            if RE_CONCLUIDA.match(stripped):
                concluidas_sec.append(stripped)
                total_movidas += 1
            else:
                if RE_PENDENTE.match(stripped) or RE_BLOQUEADA.match(stripped):
                    tem_tarefa_restante = True
                restantes_sec.append(linha)

        if concluidas_sec:
            movidas_por_secao.append((heading, concluidas_sec))

        if tem_tarefa_restante:
            novas_secoes.append((heading, restantes_sec))

    if total_movidas == 0:
        return 0

    # Atualiza historico_ajustes.md
    if historico_path.exists():
        hist_texto = historico_path.read_text(encoding="utf-8")
        hist_linhas = hist_texto.splitlines()
    else:
        hist_linhas = [
            "# Histórico de Ajustes Concluídos",
            "",
            "Registro das tarefas concluídas e movidas de `docs/specs/ajustes.md`.",
        ]

    existentes = {l.strip() for l in hist_linhas if l.strip()}
    ultimo_heading_hist: str | None = None
    for l in reversed(hist_linhas):
        if RE_HEADING.match(l.strip()):
            ultimo_heading_hist = l.strip()
            break

    for heading, itens in movidas_por_secao:
        novos_itens = [item for item in itens if item not in existentes]
        if not novos_itens:
            continue
        sec_title = heading or f"## Concluídas em {_hoje()}"
        if sec_title != ultimo_heading_hist:
            if hist_linhas and hist_linhas[-1].strip():
                hist_linhas.append("")
            hist_linhas.append(sec_title)
            ultimo_heading_hist = sec_title
        for item in novos_itens:
            hist_linhas.append("")
            hist_linhas.append(item)
            existentes.add(item)

    historico_path.parent.mkdir(parents=True, exist_ok=True)
    historico_path.write_text("\n".join(hist_linhas).rstrip() + "\n", encoding="utf-8")

    # Reconstrói ajustes.md sem linhas vazias duplicadas
    saida_ajustes: list[str] = list(preambulo)
    for heading, conteudo in novas_secoes:
        if heading:
            if saida_ajustes and saida_ajustes[-1].strip():
                saida_ajustes.append("")
            saida_ajustes.append(heading)
        saida_ajustes.extend(conteudo)

    compactado: list[str] = []
    for linha in saida_ajustes:
        if not linha.strip():
            if compactado and compactado[-1].strip():
                compactado.append("")
        else:
            compactado.append(linha.rstrip())

    ajustes_path.write_text("\n".join(compactado).rstrip() + "\n", encoding="utf-8")
    return total_movidas


def listar_pendentes(ajustes_path: Path, tag: str | None = None) -> list[tuple[str, str]]:
    """Retorna lista `(id, linha)` das tarefas pendentes (`^tarefa <N>-`)."""
    if not ajustes_path.exists():
        return []
    resultado: list[tuple[str, str]] = []
    for linha in ajustes_path.read_text(encoding="utf-8").splitlines():
        stripped = linha.strip()
        m = RE_PENDENTE.match(stripped)
        if not m:
            continue
        tid, resto = m.group(1), m.group(2)
        if tag is not None:
            m_tag = RE_TAG.match(resto)
            if not m_tag or m_tag.group(1) != tag:
                continue
        resultado.append((tid, stripped))
    return resultado


def contar_bloqueadas(ajustes_path: Path) -> int:
    if not ajustes_path.exists():
        return 0
    return sum(
        1
        for linha in ajustes_path.read_text(encoding="utf-8").splitlines()
        if RE_BLOQUEADA.match(linha.strip())
    )


def registrar_tentativa(
    ajustes_path: Path,
    tag: str,
    pre_ids: list[str],
    state_path: Path,
    max_attempts: int,
) -> tuple[list[str], dict[str, int]]:
    """Atualiza contagem de falhas das tarefas do lote e marca `[BLOQUEADA]` ao atingir `max_attempts`."""
    if state_path.exists():
        try:
            tentativas: dict[str, int] = json.loads(state_path.read_text(encoding="utf-8"))
        except json.JSONDecodeError:
            tentativas = {}
    else:
        tentativas = {}

    pendentes_atuais = {tid for tid, _ in listar_pendentes(ajustes_path, tag=tag)}
    indices_concluidos = [i for i, tid in enumerate(pre_ids) if tid not in pendentes_atuais]

    if indices_concluidos:
        for i in indices_concluidos:
            tentativas.pop(pre_ids[i], None)
        max_done = max(indices_concluidos)
        for i in range(max_done):
            tid = pre_ids[i]
            if tid in pendentes_atuais:
                tentativas[tid] = tentativas.get(tid, 0) + 1
    elif pre_ids:
        # Nenhuma tarefa do lote foi concluída: a primeira tarefa do lote falhou.
        tid = pre_ids[0]
        if tid in pendentes_atuais:
            tentativas[tid] = tentativas.get(tid, 0) + 1

    bloqueadas_agora: list[str] = []
    for tid in pre_ids:
        if tid in pendentes_atuais and tentativas.get(tid, 0) >= max_attempts:
            bloqueadas_agora.append(tid)

    if bloqueadas_agora and ajustes_path.exists():
        linhas = ajustes_path.read_text(encoding="utf-8").splitlines()
        novas_linhas: list[str] = []
        bloq_set = set(bloqueadas_agora)
        for linha in linhas:
            stripped = linha.strip()
            m = RE_PENDENTE.match(stripped)
            if m and m.group(1) in bloq_set:
                novas_linhas.append(
                    f"[BLOQUEADA {_hoje()} — limite de {max_attempts} tentativas atingido] {stripped}"
                )
            else:
                novas_linhas.append(linha)
        ajustes_path.write_text("\n".join(novas_linhas).rstrip() + "\n", encoding="utf-8")
        for tid in bloqueadas_agora:
            tentativas.pop(tid, None)

    state_path.parent.mkdir(parents=True, exist_ok=True)
    state_path.write_text(json.dumps(tentativas, indent=2, sort_keys=True) + "\n", encoding="utf-8")
    return bloqueadas_agora, tentativas


def main() -> int:
    parser = argparse.ArgumentParser(description="Gerenciador de backlog do orquestrador")
    parser.add_argument("--ajustes", type=Path, default=AJUSTES_DEFAULT)
    parser.add_argument("--historico", type=Path, default=HISTORICO_DEFAULT)

    sub = parser.add_subparsers(dest="cmd", required=True)

    sub.add_parser("archive", help="Move tarefas [CONCLUÍDA] para historico_ajustes.md")

    p_count = sub.add_parser("pending-count")
    p_count.add_argument("--tag", choices=["BE", "UX"], default=None)

    sub.add_parser("pending-hash")

    p_top = sub.add_parser("top-tasks")
    p_top.add_argument("--tag", choices=["BE", "UX"], required=True)
    p_top.add_argument("--limit", type=int, default=3)

    sub.add_parser("untagged-pending")
    sub.add_parser("blocked-count")

    p_reg = sub.add_parser("register-attempt")
    p_reg.add_argument("--tag", choices=["BE", "UX"], required=True)
    p_reg.add_argument("--pre-ids", required=True, help="IDs separados por vírgula")
    p_reg.add_argument("--state", type=Path, required=True)
    p_reg.add_argument("--max-attempts", type=int, default=4)

    args = parser.parse_args()

    if args.cmd == "archive":
        qtd = arquivar_concluidas(args.ajustes, args.historico)
        print(qtd)
        return 0

    if args.cmd == "pending-count":
        print(len(listar_pendentes(args.ajustes, tag=args.tag)))
        return 0

    if args.cmd == "pending-hash":
        texto = "\n".join(linha for _, linha in listar_pendentes(args.ajustes))
        print(hashlib.sha256(texto.encode("utf-8")).hexdigest()[:16])
        return 0

    if args.cmd == "top-tasks":
        itens = listar_pendentes(args.ajustes, tag=args.tag)[: args.limit]
        print(",".join(tid for tid, _ in itens))
        return 0

    if args.cmd == "untagged-pending":
        untagged = [
            linha
            for _, linha in listar_pendentes(args.ajustes)
            if not re.match(r"^tarefa\s+\d+-\s*\[(BE|UX)\]", linha)
        ]
        for l in untagged:
            print(l)
        return 0 if not untagged else 1

    if args.cmd == "blocked-count":
        print(contar_bloqueadas(args.ajustes))
        return 0

    if args.cmd == "register-attempt":
        pre_ids = [x.strip() for x in args.pre_ids.split(",") if x.strip()]
        bloqueadas, tentativas = registrar_tentativa(
            args.ajustes, args.tag, pre_ids, args.state, args.max_attempts
        )
        print(json.dumps({"bloqueadas": bloqueadas, "tentativas": tentativas}))
        return 0

    return 2


if __name__ == "__main__":
    sys.exit(main())
