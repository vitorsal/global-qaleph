# -*- coding: utf-8 -*-
"""
producao_openalex.py — enriquece cgt_producao_cientifica pelo OpenAlex.

Uso:
    python -m app.tasks.coletores.producao_openalex --dry-run
"""

import re
import sys

from app.tasks.lib.coletor import Coletor, http_json, norm_doi


API = "https://api.openalex.org/works/doi:"
CROSSREF_API = "https://api.crossref.org/works/"

CAMPOS_GERIDOS = [
    "titulo",
    "periodico",
    "fonte",
    "veiculo",
    "ano",
    "volume",
    "issue",
    "page_start",
    "page_end",
    "data",
    "doi",
    "issn",
    "language",
    "document_type",
    "cited_by",
    "open_access",
    "link",
    "autores",
    "affiliations",
    "publisher",
    "abstract",
    "index_keywords",
    "referencias_qtd",
    "openalex_id",
    "ror_ids",
    "grants_brutos",
    "coautoria",
    "coautoria_internacional",
    "acesso_aberto",
]

TIPO = {
    "article": "artigo",
    "review": "artigo",
    "letter": "artigo",
    "editorial": "artigo",
    "erratum": "artigo",
    "paratext": "artigo",
    "book-chapter": "capitulo",
    "book": "livro",
    "monograph": "livro",
    "proceedings-article": "anais",
    "proceedings": "anais",
    "dataset": "tecnica",
    "report": "tecnica",
    "standard": "tecnica",
}


def _abstract(inv):
    if not isinstance(inv, dict) or not inv:
        return ""
    pos = {}
    for palavra, idxs in inv.items():
        for i in idxs:
            pos[i] = palavra
    return " ".join(pos[i] for i in sorted(pos))[:6000]


def _autores(w):
    out, rors, paises = [], set(), set()
    for a in w.get("authorships") or []:
        autor = a.get("author") or {}
        insts = a.get("institutions") or []
        siglas = []
        for i in insts:
            if i.get("ror"):
                rors.add(i["ror"])
            if i.get("country_code"):
                paises.add(i["country_code"])
            if i.get("display_name"):
                siglas.append(i["display_name"])
        out.append(
            {
                "nome": autor.get("display_name") or "",
                "orcid": (autor.get("orcid") or "").replace("https://orcid.org/", ""),
                "ies": "; ".join(siglas[:3]),
                "pais": ", ".join(
                    sorted({i.get("country_code") or "" for i in insts if i.get("country_code")})
                ),
                "beneficiario": False,
            }
        )
    return out, sorted(rors), paises


def _coautoria(paises, n_autores):
    if not paises:
        return ""
    if any(p != "BR" for p in paises):
        return "internacional"
    return "nacional" if n_autores > 1 else "individual"


def _limpar_doi(raw):
    d = norm_doi(raw)
    # Remove marcas d'agua de rodape de PDF (ex: "(0123456789" da Springer)
    d = re.sub(r"\(0123456789.*$", "", d).strip().rstrip(".,;)")
    return d


def _buscar_crossref(doi):
    try:
        res = http_json(CROSSREF_API + doi)
    except RuntimeError:
        return None
    msg = (res or {}).get("message") if isinstance(res, dict) else None
    if not isinstance(msg, dict):
        return None
    titulos = msg.get("title") or []
    containers = msg.get("container-title") or []
    titulo = re.sub(r"<[^>]+>", "", titulos[0]).strip() if titulos else ""
    periodico = containers[0].strip() if containers else ""
    issued = ((msg.get("issued") or {}).get("date-parts") or [[None]])[0]
    ano = str(issued[0]) if issued and issued[0] else ""
    return {
        "titulo": titulo,
        "periodico": periodico,
        "fonte": periodico,
        "veiculo": periodico,
        "ano": ano,
        "publisher": msg.get("publisher") or "",
        "doi": doi,
        "link": f"https://doi.org/{doi}",
    }


def main():
    c = Coletor(
        "producao_openalex",
        "Enriquece publicacoes com metadados do OpenAlex/Crossref (busca por DOI)",
    )

    for doc in c.docs("producao_cientifica"):
        d = doc.to_dict() or {}
        doi = _limpar_doi(d.get("doi"))
        if not doi or "/" not in doi or len(doi.split("/", 1)[1]) < 4:
            continue
        titulo_atual = str(d.get("titulo") or "")
        placeholder = titulo_atual.startswith("Artigo Científico Internacional (")
        if d.get("openalex_id") and not placeholder and not c.forcar:
            c.inalterados += 1
            continue

        w = None
        try:
            w = http_json(API + doi)
        except RuntimeError as e:
            c.aviso(f"{doi} (OpenAlex): {e}")

        if not w:
            cr = _buscar_crossref(doi)
            if cr and cr.get("titulo"):
                mudou = c.gravar(doc.reference, cr, campos_geridos=CAMPOS_GERIDOS, atual=d)
                marca = "+" if mudou else "="
                print(f"  {marca} [Crossref] {doi[:36]:<36} {(cr['titulo'] or '')[:44]}")
                continue
            c.aviso(f"sem registro no OpenAlex/Crossref: {doi}")
            continue

        autores, rors, paises = _autores(w)
        loc = w.get("primary_location") or {}
        fonte = loc.get("source") or {}
        bib = w.get("biblio") or {}
        oa = w.get("open_access") or {}

        nome_periodico = (
            fonte.get("display_name")
            or (w.get("host_venue") or {}).get("display_name")
            or fonte.get("host_organization_name")
            or ""
        )
        ano_pub = str(w.get("publication_year") or "") or (w.get("publication_date") or "")[:4]
        coaut = _coautoria(paises, len(autores))
        is_intl = (
            (coaut == "internacional") if coaut else bool(d.get("coautoria_internacional", True))
        )
        is_oa = bool(oa.get("is_oa")) if oa else bool(d.get("acesso_aberto", False))

        dados = {
            "doi": doi,
            "titulo": w.get("title") or w.get("display_name") or "",
            "periodico": nome_periodico,
            "fonte": nome_periodico,
            "veiculo": nome_periodico,
            "ano": ano_pub,
            "issn": (fonte.get("issn_l") or (fonte.get("issn") or [""])[0] or ""),
            "publisher": fonte.get("host_organization_name") or "",
            "volume": bib.get("volume") or "",
            "issue": bib.get("issue") or "",
            "page_start": bib.get("first_page") or "",
            "page_end": bib.get("last_page") or "",
            "data": (w.get("publication_date") or str(w.get("publication_year") or ""))[:7],
            "language": w.get("language") or "",
            "document_type": w.get("type") or "",
            "cited_by": w.get("cited_by_count"),
            "open_access": ("Open Access — " + (oa.get("oa_status") or ""))
            if oa.get("is_oa")
            else "",
            "acesso_aberto": is_oa,
            "link": (loc.get("landing_page_url") or w.get("doi") or f"https://doi.org/{doi}"),
            "autores": autores,
            "ror_ids": rors,
            "affiliations": "; ".join(
                sorted(
                    {
                        i.get("display_name", "")
                        for a in (w.get("authorships") or [])
                        for i in (a.get("institutions") or [])
                        if i.get("display_name")
                    }
                )
            ),
            "abstract": _abstract(w.get("abstract_inverted_index")),
            "index_keywords": [
                k.get("display_name") for k in (w.get("keywords") or []) if k.get("display_name")
            ][:25],
            "referencias_qtd": len(w.get("referenced_works") or []),
            "openalex_id": (w.get("id") or "").replace("https://openalex.org/", ""),
            "grants_brutos": [
                g.get("funder_display_name")
                for g in (w.get("grants") or [])
                if g.get("funder_display_name")
            ],
            "coautoria": is_intl,
            "coautoria_internacional": is_intl,
        }

        if (not d.get("tipo") or d.get("tipo") == "artigo") and w.get("type") in TIPO:
            dados["tipo"] = TIPO[w["type"]]

        mudou = c.gravar(doc.reference, dados, campos_geridos=CAMPOS_GERIDOS + ["tipo"], atual=d)
        marca = "+" if mudou else "="
        print(f"  {marca} {doi[:44]:<44} {(dados['titulo'] or '')[:46]}")

    return c.encerrar()


if __name__ == "__main__":
    sys.exit(main())
