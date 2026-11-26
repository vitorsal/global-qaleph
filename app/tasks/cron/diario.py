# -*- coding: utf-8 -*-
"""
diario.py — orquestrador dos coletores do CAPES Global.

Ponto de entrada do agendador. Roda os coletores na ordem certa, para cada
rede ativa, e grava um resumo em `cgt_coletores/_execucao`.

Uso:
    python -m app.tasks.cron.diario                # todas as redes ativas
    python -m app.tasks.cron.diario --dry-run
    python -m app.tasks.cron.diario --rede demo
    python -m app.tasks.cron.diario --so producao_openalex,cambio_ptax
    python -m app.tasks.cron.diario --listar
"""

import argparse
import subprocess
import sys
import time
from datetime import UTC, datetime

from app.tasks.lib import contexto_db


# (modulo, frequencia, depende_de, descricao)
COLETORES = [
    ("cambio_ptax", "diario", None, "Cotacao PTAX das moedas de bolsa"),
    ("producao_openalex", "diario", None, "Metadados de publicacao pelo OpenAlex"),
    (
        "producao_veiculo_openalex",
        "diario",
        None,
        "Deriva pais de veiculo internacional e coautoria pelo OpenAlex",
    ),
    (
        "producao_acesso_aberto",
        "diario",
        "producao_openalex",
        "Acesso aberto (Unpaywall + DOAJ) — usa o ISSN que o OpenAlex trouxe",
    ),
    ("beneficiarios_orcid", "semanal", None, "Valida ORCID iD e traz afiliacao"),
    ("comunicacao_link", "semanal", None, "Enriquece peca de comunicacao pelo link"),
    ("instituicoes_ror", "semanal", None, "Normaliza instituicao parceira pelo ROR"),
    ("ppgs_traducao", "semanal", "ppgs_sucupira", "Verifica traducao das paginas de PPG"),
    (
        "ppgs_urls",
        "semanal",
        "ppgs_sucupira",
        "Descobre URL de pagina de PPG pela receita do dominio",
    ),
    ("ppgs_sucupira", "manual", None, "Carga dos PPGs (precisa de CGT_URL_CURSOS_CAPES no .env)"),
    (
        "sucupira_observatorio",
        "semanal",
        None,
        "Coleta pública Sucupira/Observatório CAPES por IES (PPGs, ROR e produções)",
    ),
    (
        "capes_dados_abertos",
        "manual",
        None,
        "Ingestão ampla por IES via CKAN Datastore CAPES (docentes, discentes, DRI, SCBA, técnica)",
    ),
    (
        "openalex_ies",
        "semanal",
        None,
        "Ingestão ampla de produções científicas por IES via OpenAlex",
    ),
    (
        "dou_inlabs",
        "manual",
        None,
        "Coleta DOU Seção 3 (acordos) e Seção 2 (afastamentos do país)",
    ),
    (
        "periodicos_capes",
        "manual",
        None,
        "Catálogo público A-Z de bases e periódicos do Portal de Periódicos CAPES",
    ),
    (
        "ppgs_divulgacao",
        "cada_3_dias",
        None,
        "Monitora páginas dos PPGs a cada 3 dias buscando menções ao CAPES Global",
    ),
    (
        "dimensoes_calcular",
        "diario",
        None,
        "Calcula indicadores deriváveis do Anexo III em dimensao_indicador",
    ),
]


def roda(modulo, rede, dry, timeout=1800):
    cmd = [sys.executable, "-m", f"app.tasks.coletores.{modulo}", "--rede", rede]
    if modulo == "ppgs_urls":
        cmd.append("--descobrir")
    if dry:
        cmd.append("--dry-run")
    t0 = time.time()
    try:
        p = subprocess.run(
            cmd, capture_output=True, text=True, timeout=timeout, encoding="utf-8", errors="replace"
        )
        return {
            "modulo": modulo,
            "rede": rede,
            "ok": p.returncode == 0,
            "codigo": p.returncode,
            "duracao_s": round(time.time() - t0, 1),
            "saida": (p.stdout or "")[-2500:],
            "erro": (p.stderr or "")[-1500:],
        }
    except subprocess.TimeoutExpired:
        return {
            "modulo": modulo,
            "rede": rede,
            "ok": False,
            "codigo": -1,
            "duracao_s": round(time.time() - t0, 1),
            "saida": "",
            "erro": f"timeout apos {timeout}s",
        }


def main():
    p = argparse.ArgumentParser(description="Orquestrador dos coletores CAPES Global")
    p.add_argument("--rede", help="processa so esta rede")
    p.add_argument("--dry-run", action="store_true")
    p.add_argument("--so", help="lista de modulos separados por virgula")
    p.add_argument(
        "--incluir-manual", action="store_true", help="roda tambem os marcados como manual"
    )
    p.add_argument("--listar", action="store_true")
    args = p.parse_args()

    if args.listar:
        print(f"\n{'modulo':<30} {'freq':<9} {'depende de':<26} descricao")
        print("-" * 108)
        for m, f, dep, d in COLETORES:
            print(f"{m:<30} {f:<9} {(dep or '—'):<26} {d}")
        print()
        return 0

    hoje = datetime.now()
    hoje_segunda = hoje.weekday() == 0
    dia_3 = hoje.date().toordinal() % 3 == 0
    escolhidos = []
    for m, f, dep, d in COLETORES:
        if args.so:
            if m in [x.strip() for x in args.so.split(",")]:
                escolhidos.append((m, f, dep, d))
            continue
        if (
            f == "diario"
            or (f == "cada_3_dias" and dia_3)
            or (f == "semanal" and hoje_segunda)
            or (f == "manual" and args.incluir_manual)
        ):
            escolhidos.append((m, f, dep, d))

    redes = [args.rede] if args.rede else contexto_db.redes_ativas()

    print(f"\n{'=' * 74}")
    print(f"CAPES Global — coletores   {datetime.now():%d/%m/%Y %H:%M}")
    print(
        f"redes: {', '.join(redes)}   ·   layout: {contexto_db.LAYOUT}"
        f"{'   ·   DRY-RUN' if args.dry_run else ''}"
    )
    print(f"{len(escolhidos)} coletor(es): {', '.join(m for m, _, _, _ in escolhidos)}")
    print("=" * 74)

    resultados = []
    for rede in redes:
        for modulo, _freq, dep, _desc in escolhidos:
            if dep and any(
                r["modulo"] == dep and r["rede"] == rede and not r["ok"] for r in resultados
            ):
                print(f"\n> {modulo} [{rede}] PULADO — {dep} falhou")
                resultados.append(
                    {
                        "modulo": modulo,
                        "rede": rede,
                        "ok": False,
                        "codigo": -2,
                        "duracao_s": 0,
                        "saida": "",
                        "erro": f"pulado: dependencia {dep} falhou",
                    }
                )
                continue

            print(f"\n> {modulo} [{rede}]", flush=True)
            r = roda(modulo, rede, args.dry_run)
            resultados.append(r)
            ultimas = [linha for linha in (r["saida"] or "").strip().split("\n") if linha.strip()][
                -3:
            ]
            for linha in ultimas:
                print(f"    {linha}")
            if not r["ok"]:
                print(f"    [FALHOU codigo={r['codigo']}] {(r['erro'] or '')[:220]}")

    ok = sum(1 for r in resultados if r["ok"])
    print(f"\n{'=' * 74}")
    print(
        f"{ok}/{len(resultados)} execucao(oes) ok  ·  "
        f"{sum(r['duracao_s'] for r in resultados):.0f}s no total"
    )
    for r in resultados:
        print(
            f"  {'ok  ' if r['ok'] else 'FALHA'} {r['modulo']:<30} "
            f"[{r['rede']}] {r['duracao_s']:>6.1f}s"
        )

    if not args.dry_run:
        try:
            contexto_db.col("coletores").document("_execucao").set(
                {
                    "quando": datetime.now(UTC).isoformat(timespec="seconds"),
                    "redes": redes,
                    "total": len(resultados),
                    "ok": ok,
                    "falhas": [
                        {"modulo": r["modulo"], "rede": r["rede"], "erro": (r["erro"] or "")[:400]}
                        for r in resultados
                        if not r["ok"]
                    ],
                },
                merge=True,
            )
        except Exception as e:
            print(f"  [!] nao consegui gravar o resumo: {e}")

    return 0 if ok == len(resultados) else 1


if __name__ == "__main__":
    try:
        sys.stdout.reconfigure(encoding="utf-8")
        sys.stderr.reconfigure(encoding="utf-8")
    except (AttributeError, OSError):
        pass
    sys.exit(main())
