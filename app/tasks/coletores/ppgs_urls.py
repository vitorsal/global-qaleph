# -*- coding: utf-8 -*-
"""
ppgs_urls.py — as URLs das paginas de PPG entram por aqui.

Uso:
    python -m app.tasks.coletores.ppgs_urls --exportar ppgs.csv
    python -m app.tasks.coletores.ppgs_urls --importar ppgs.csv
    python -m app.tasks.coletores.ppgs_urls --descobrir
"""

import csv
import os
import re
import sys
import unicodedata
from datetime import UTC, datetime

from app.tasks.lib import contexto_db, receitas, web
from app.tasks.lib.coletor import Coletor


CAMPOS_CSV = ["codigo_sucupira", "ies", "ppg", "nota", "link_original", "observacao"]

CORTE = 0.34

IGNORAR = ("programa", "pos", "graduacao", "stricto", "sensu", "mestrado", "doutorado")


def slug(texto):
    s = unicodedata.normalize("NFD", str(texto or "")).encode("ascii", "ignore").decode()
    return re.sub(r"[^a-zA-Z0-9]+", "-", s).strip("-").lower()


def palavras(texto):
    s = unicodedata.normalize("NFD", str(texto or "")).encode("ascii", "ignore").decode().lower()
    return {p for p in re.split(r"[^a-z0-9]+", s) if len(p) > 3 and p not in IGNORAR}


def titulo_da_pagina(html):
    m = re.search(r"<title[^>]*>(.*?)</title>", html or "", re.I | re.S)
    return re.sub(r"\s+", " ", m.group(1)).strip() if m else ""


def pontua(nome_ppg, texto, url):
    alvo = palavras(nome_ppg)
    if not alvo:
        return 0.0
    achadas = palavras(texto) | palavras(url)
    return len(alvo & achadas) / len(alvo)


def pontua_html(nome_ppg, html, url):
    texto = titulo_da_pagina(html)
    for m in re.finditer(r"<h1[^>]*>(.*?)</h1>", html or "", re.I | re.S):
        texto += " " + re.sub(r"<[^>]+>", " ", m.group(1))
    return pontua(nome_ppg, texto, url)


def exportar(c, caminho):
    linhas = []
    for d in c.docs("comunicacao_ppgs"):
        x = d.to_dict() or {}
        linhas.append(
            {
                "codigo_sucupira": x.get("codigo_sucupira") or d.id,
                "ies": x.get("ies", ""),
                "ppg": x.get("ppg", ""),
                "nota": x.get("nota", ""),
                "link_original": x.get("link_original", ""),
                "observacao": "",
            }
        )
    if not linhas:
        print("\n  Nenhum PPG cadastrado ainda.")
        print("  Rode antes: python -m app.tasks.coletores.ppgs_sucupira --url <CSV da CAPES>")
        print()
        return 2

    linhas.sort(key=lambda r: (r["ies"], r["ppg"]))
    with open(caminho, "w", encoding="utf-8-sig", newline="") as fh:
        w = csv.DictWriter(fh, fieldnames=CAMPOS_CSV, delimiter=";")
        w.writeheader()
        w.writerows(linhas)

    faltando = sum(1 for r in linhas if not r["link_original"])
    print()
    print(f"  {len(linhas)} PPG(s) -> {caminho}")
    print(f"  {faltando} sem URL. Preencha a coluna `link_original` e rode:")
    print(f"      python -m app.tasks.coletores.ppgs_urls --importar {caminho}")
    print()
    return 0


def importar(c, caminho):
    if not os.path.exists(caminho):
        print(f"\n[ERRO] nao encontrei {caminho}\n")
        return 2

    with open(caminho, encoding="utf-8-sig", newline="") as fh:
        amostra = fh.read(4000)
        fh.seek(0)
        sep = ";" if amostra.count(";") > amostra.count(",") else ","
        linhas = list(csv.DictReader(fh, delimiter=sep))

    if not linhas or "codigo_sucupira" not in (linhas[0] or {}):
        print("\n[ERRO] CSV sem a coluna `codigo_sucupira`.")
        print("       Use o arquivo gerado por --exportar.\n")
        return 2

    for linha in linhas:
        cod = (linha.get("codigo_sucupira") or "").strip()
        url = (linha.get("link_original") or "").strip()
        if not cod or not url:
            continue
        if not url.startswith(("http://", "https://")):
            c.aviso(f"{cod}: URL sem http(s), ignorada: {url[:52]}")
            continue

        c.lidos += 1
        ref = c.col("comunicacao_ppgs").document(cod)
        if not ref.get().exists:
            c.aviso(f"{cod}: PPG nao existe na colecao — pulado")
            continue

        mudou = c.gravar(
            ref,
            {"link_original": url, "dominio": web.dominio_de(url)},
            ["link_original", "dominio"],
        )
        print(
            f"  {'+' if mudou else '='} {cod:<14} {web.dominio_de(url):<18} "
            f"{(linha.get('ppg') or '')[:44]}"
        )
    return 0


def descobrir(c):
    todas = receitas.carregar_todas()

    ies_dominio = {}
    for d in c.docs("config_coleta"):
        x = d.to_dict() or {}
        if x.get("dominio"):
            ies_dominio[d.id.upper()] = x["dominio"]
    if not ies_dominio:
        print("\n[ERRO] nenhuma IES em config_coleta/.")
        print("       Cadastre { ies, dominio } por instituicao antes.\n")
        return 2

    print(f"  IES: {', '.join(sorted(ies_dominio))}")
    print(f"  receitas: {', '.join(sorted(todas)) or '(nenhuma)'}")
    print()

    porta = {}
    for d in c.docs("comunicacao_ppgs"):
        x = d.to_dict() or {}
        if x.get("link_original") and not c.forcar:
            c.inalterados += 1
            continue
        dom = ies_dominio.get((x.get("ies") or "").upper())
        if dom and x.get("ppg"):
            porta.setdefault(dom, []).append((d, x))

    sem_receita = {}

    for dom, itens in sorted(porta.items()):
        r = todas.get(dom)
        if not r or not r.get("ativa"):
            sem_receita[dom] = len(itens)
            print(f"  {dom:<20} {len(itens):>3} PPG(s)  SEM RECEITA -> fila da plataforma")
            continue

        estrategia = r.get("estrategia", "manual")
        print(f"  {dom:<20} {len(itens):>3} PPG(s)  estrategia={estrategia}")

        catalogo = []
        if estrategia == "catalogo":
            cat = web.buscar(r.get("catalogo_url") or "")
            if not cat["ok"]:
                c.aviso(f"{dom}: catalogo nao respondeu ({cat['motivo']})")
                sem_receita[dom] = len(itens)
                continue
            catalogo = receitas.links_do_catalogo(cat["html"], cat["url_final"], r)
            print(f"      catalogo: {len(catalogo)} link(s)")

        for doc, x in itens:
            nome = x["ppg"]
            achados = []

            if estrategia == "catalogo":
                for url, texto in catalogo:
                    p = round(pontua(nome, texto, url), 2)
                    if p >= CORTE:
                        achados.append({"url": url, "score": p, "titulo": texto[:120]})

            elif estrategia == "padrao":
                sl = slug(nome)
                variantes = {sl, "-".join(sl.split("-")[:2]), "".join(sl.split("-")[:2])}
                for url in receitas.urls_por_padrao(r, variantes):
                    res = web.buscar(url)
                    if not res["ok"] or not res["html"]:
                        continue
                    p = round(pontua_html(nome, res["html"], res["url_final"]), 2)
                    if p >= CORTE:
                        achados.append(
                            {
                                "url": res["url_final"],
                                "score": p,
                                "titulo": titulo_da_pagina(res["html"])[:120],
                            }
                        )

            if not achados:
                c.aviso(f"{dom} - {nome[:40]}: nenhum candidato")
                continue

            achados.sort(key=lambda a: -a["score"])
            c.gravar(
                doc.reference,
                {"link_original_candidatos": achados[:5], "dominio": dom},
                ["link_original_candidatos", "dominio"],
                atual=x,
            )
            print(f"      ? {nome[:36]:<36} {achados[0]['score']:.2f}  {achados[0]['url'][:52]}")

    if sem_receita and not c.dry:
        agora = datetime.now(UTC).isoformat(timespec="seconds")
        fila = contexto_db.db_collection("plataforma_fila_receitas")
        for dom, n in sem_receita.items():
            fila.document(dom).set(
                {
                    "dominio": dom,
                    "ppgs_aguardando": n,
                    "rede": c.rede,
                    "detectado_em": agora,
                    "status": "pendente",
                    "esqueleto": receitas.receita_vazia(dom),
                },
                merge=True,
            )
        print()
        print(f"  {len(sem_receita)} dominio(s) na fila da plataforma:")
        for dom, n in sem_receita.items():
            print(f"     {dom} — {n} PPG(s) esperando receita")

    print()
    print("  Candidatos em `link_original_candidatos`. Confirme e promova para")
    print("  `link_original` — a maquina nao decide isto.")
    print()
    return 0


def main():
    c = Coletor(
        "ppgs_urls",
        "Exporta, importa e descobre as URLs das paginas de PPG",
        extra_args=[
            ("--exportar", {"metavar": "CSV", "help": "gera o CSV para preencher"}),
            ("--importar", {"metavar": "CSV", "help": "le o CSV preenchido"}),
            (
                "--descobrir",
                {"action": "store_true", "help": "propoe URLs pela receita do dominio"},
            ),
        ],
    )

    if c.args.exportar:
        return exportar(c, c.args.exportar)
    if c.args.importar:
        return importar(c, c.args.importar) or c.encerrar()
    if c.args.descobrir:
        return descobrir(c) or c.encerrar()

    print("\n  Escolha: --exportar CSV | --importar CSV | --descobrir\n")
    return 2


if __name__ == "__main__":
    sys.exit(main())
