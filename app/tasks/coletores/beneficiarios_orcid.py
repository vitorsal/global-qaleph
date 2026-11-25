# -*- coding: utf-8 -*-
"""
beneficiarios_orcid.py — valida o ORCID iD e traz vinculo e titulacao.

Uso:
    python -m app.tasks.coletores.beneficiarios_orcid --dry-run
"""

import re
import sys

from app.tasks.lib.coletor import Coletor, http_json


API = "https://pub.orcid.org/v3.0/"
CAMPOS_GERIDOS = [
    "orcid_valido",
    "orcid_nome",
    "orcid_afiliacao_atual",
    "orcid_divergencias",
    "data_titulacao_doutorado",
]


def digito_ok(orcid):
    s = re.sub(r"[^0-9X]", "", (orcid or "").upper())
    if len(s) != 16:
        return False
    total = 0
    for ch in s[:15]:
        total = (total + int(ch)) * 2
    resto = total % 11
    esperado = (12 - resto) % 11
    return s[15] == ("X" if esperado == 10 else str(esperado))


def _texto(v):
    return (v or {}).get("value") if isinstance(v, dict) else None


def main():
    c = Coletor("beneficiarios_orcid", "Valida ORCID iD e traz afiliacao e titulacao declaradas")

    for doc in c.docs("beneficiarios"):
        d = doc.to_dict() or {}
        orcid = (d.get("orcid_id") or "").strip()
        if not orcid:
            continue
        if d.get("orcid_valido") is not None and not c.forcar:
            c.inalterados += 1
            continue

        if not digito_ok(orcid):
            c.aviso(f"ORCID invalido (digito verificador): {orcid} — {d.get('nome', '')[:30]}")
            c.gravar(doc.reference, {"orcid_valido": False}, CAMPOS_GERIDOS, atual=d)
            continue

        try:
            r = http_json(API + orcid + "/record", pausa=0.4)
        except RuntimeError as e:
            c.erro(f"{orcid}: {e}")
            continue
        if not r:
            c.aviso(f"ORCID nao encontrado: {orcid}")
            c.gravar(doc.reference, {"orcid_valido": False}, CAMPOS_GERIDOS, atual=d)
            continue

        pessoa = r.get("person") or {}
        nome_obj = pessoa.get("name") or {}
        nome = " ".join(
            filter(None, [_texto(nome_obj.get("given-names")), _texto(nome_obj.get("family-name"))])
        ).strip()

        atv = r.get("activities-summary") or {}
        afil = ""
        empregos = (atv.get("employments") or {}).get("affiliation-group") or []
        if empregos:
            resumos = empregos[0].get("summaries") or []
            if resumos:
                es = resumos[0].get("employment-summary") or {}
                afil = ((es.get("organization") or {}).get("name")) or ""

        titulacao = ""
        for g in (atv.get("educations") or {}).get("affiliation-group") or []:
            for s in g.get("summaries") or []:
                ed = s.get("education-summary") or {}
                papel = (ed.get("role-title") or "").lower()
                if "phd" in papel or "doutor" in papel or "ph.d" in papel:
                    fim = ed.get("end-date") or {}
                    ano = (fim.get("year") or {}).get("value")
                    if ano:
                        titulacao = str(ano)
                    break

        dados = {"orcid_valido": True, "orcid_nome": nome, "orcid_afiliacao_atual": afil}

        if titulacao and not d.get("data_titulacao_doutorado"):
            # Onda 2.5 (P-08): a coluna virou DATE. O ORCID só informa o ano de
            # conclusão, então grava-se 1º de janeiro — mesma convenção usada
            # pela migration ao converter o histórico.
            dados["data_titulacao_doutorado"] = f"{titulacao}-01-01"

        div = []
        cad = (d.get("nome") or "").strip().lower()
        if nome and cad and nome.lower() not in cad and cad not in nome.lower():
            div.append(f'nome: cadastro="{d.get("nome")}" orcid="{nome}"')
        if div:
            dados["orcid_divergencias"] = div

        c.gravar(doc.reference, dados, CAMPOS_GERIDOS, atual=d)
        print(f"  ok {orcid}  {nome[:32]:<32} {afil[:34]}")

    return c.encerrar()


if __name__ == "__main__":
    sys.exit(main())
