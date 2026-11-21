# -*- coding: utf-8 -*-
"""
instituicoes_ror.py — normaliza instituicao estrangeira pelo ROR.

Uso:
    python -m app.tasks.coletores.instituicoes_ror --dry-run
"""

import sys

from app.tasks.lib.coletor import Coletor, http_json


ROR = "https://api.ror.org/v2/organizations"
CORTE_ACEITA = 0.90
CORTE_SUGERE = 0.60

CAMPOS_GERIDOS = ["ror_id", "ror_nome", "ror_pais", "ror_score", "ror_candidatos"]

ALVOS = [
    ("convenios", "instituicao"),
    ("setor_nao_academico", "nome_organizacao"),
]


def buscar(nome):
    r = http_json(ROR, params={"query": nome}, pausa=0.5)
    itens = (r or {}).get("items") or []
    saida = []
    for it in itens[:5]:
        nomes = it.get("names") or []
        principal = next(
            (n.get("value") for n in nomes if "ror_display" in (n.get("types") or [])),
            (nomes[0].get("value") if nomes else ""),
        )
        locs = it.get("locations") or []
        pais = ""
        if locs:
            geo = locs[0].get("geonames_details") or {}
            pais = geo.get("country_name") or ""
        saida.append(
            {
                "id": (it.get("id") or "").replace("https://ror.org/", ""),
                "nome": principal,
                "pais": pais,
            }
        )
    return saida


def score(digitado, candidato):
    a = {p for p in digitado.lower().replace(".", " ").split() if len(p) > 2}
    b = {p for p in candidato.lower().replace(".", " ").split() if len(p) > 2}
    if not a or not b:
        return 0.0
    return len(a & b) / len(a | b)


def main():
    c = Coletor("instituicoes_ror", "Normaliza instituicao parceira pelo ROR (id estavel + pais)")

    for colecao, campo in ALVOS:
        print(f"\n-- {colecao}.{campo}")
        for doc in c.docs(colecao):
            d = doc.to_dict() or {}
            nome = (d.get(campo) or "").strip()
            if not nome:
                continue
            if d.get("ror_id") and not c.forcar:
                c.inalterados += 1
                continue

            try:
                cands = buscar(nome)
            except RuntimeError as e:
                c.erro(f"{nome[:40]}: {e}")
                continue
            if not cands:
                c.aviso(f"sem candidato no ROR: {nome[:50]}")
                continue

            melhor = max(cands, key=lambda x: score(nome, x["nome"]))
            s = round(score(nome, melhor["nome"]), 2)

            if s >= CORTE_ACEITA:
                dados = {
                    "ror_id": melhor["id"],
                    "ror_nome": melhor["nome"],
                    "ror_pais": melhor["pais"],
                    "ror_score": s,
                }
                marca = "+"
            elif s >= CORTE_SUGERE:
                dados = {"ror_candidatos": cands, "ror_score": s}
                marca = "?"
            else:
                c.aviso(f"nenhum candidato convincente ({s}): {nome[:44]}")
                continue

            c.gravar(doc.reference, dados, CAMPOS_GERIDOS, atual=d)
            print(
                f"  {marca} {nome[:38]:<38} -> {melhor['nome'][:34]:<34} "
                f"{melhor['pais'][:14]:<14} score {s}"
            )

    return c.encerrar()


if __name__ == "__main__":
    sys.exit(main())
