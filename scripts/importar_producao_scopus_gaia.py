# -*- coding: utf-8 -*-
"""
importar_producao_scopus_gaia.py — Lê os CSVs exportados da Scopus, filtra as
publicações das IES da Rede GAIA que possuam:
  1) Coautoria internacional (afiliação em país estrangeiro), OU
  2) Publicação em revista/veículo não brasileiro,
e grava em lote na coleção `producao_cientifica` do PostgreSQL.
"""

from __future__ import annotations

import argparse
import csv
import json
import re
import subprocess
import sys
import unicodedata
import urllib.request
from collections import Counter
from pathlib import Path


csv.field_size_limit(10**8)

# Prefixos oficiais do Centro Brasileiro do ISSN (IBICT)
BR_ISSN_PREFIXES = {
    "0100",
    "0101",
    "0102",
    "0103",
    "0104",
    "1413",
    "1414",
    "1415",
    "1516",
    "1517",
    "1518",
    "1519",
    "1676",
    "1677",
    "1678",
    "1679",
    "1806",
    "1807",
    "1808",
    "1809",
    "1980",
    "1981",
    "1982",
    "1983",
    "1984",
    "2175",
    "2176",
    "2177",
    "2178",
    "2179",
    "2236",
    "2237",
    "2238",
    "2316",
    "2317",
    "2318",
    "2319",
    "2357",
    "2358",
    "2359",
    "2446",
    "2447",
    "2448",
    "2525",
    "2526",
    "2527",
    "2594",
    "2595",
    "2596",
    "2674",
    "2675",
    "2676",
    "2763",
    "2764",
    "2765",
    "2965",
    "2966",
}

BR_TITLE_RE = re.compile(
    r"\b("
    r"brasil\w*|brazil\w*|"
    r"arquivos\s+de\s+neuro-psiquiatria|"
    r"ciencia\s+e\s+saude\s+coletiva|"
    r"cadernos\s+de\s+saude\s+publica|"
    r"acta\s+paulista|"
    r"semina\s*:|"
    r"quimica\s+nova|"
    r"memorias\s+do\s+instituto\s+oswaldo\s+cruz|"
    r"pesquisa\s+agropecuaria|"
    r"scientia\s+agricola|"
    r"biota\s+neotropica|"
    r"ciencia\s+rural|"
    r"ciencia\s+florestal|"
    r"ciencia\s+e\s+agrotecnologia|"
    r"engenharia\s+agricola|"
    r"horticultura\s+brasileira|"
    r"revista\s+de\s+saude\s+publica|"
    r"revista\s+do\s+instituto\s+de\s+medicina\s+tropical|"
    r"revista\s+da\s+sociedade\s+brasileira|"
    r"revista\s+latino-americana\s+de\s+enfermagem|"
    r"texto\s+e\s+contexto\s+enfermagem|"
    r"revista\s+gaucha\s+de\s+enfermagem|"
    r"revista\s+ da\s+escola\s+de\s+enfermagem\s+da\s+usp|"
    r"interface\s+comunicacao\s+saude\s+educacao|"
    r"saude\s+e\s+sociedade|"
    r"physis|"
    r"pro-fono|"
    r"codas|"
    r"audiology\s+communication\s+research|"
    r"jornal\s+de\s+pediatria|"
    r"jornal\s+brasileiro|"
    r"jornal\s+vascular\s+brasileiro|"
    r"einstein\s*\(sao\s+paulo\)|"
    r"clinics\b"
    r")\b",
    re.I,
)

IES_RULES = [
    (
        "UNIFESP",
        re.compile(
            r"unifesp|universidade\s+federal\s+de\s+sao[\s-]*paulo|"
            r"federal[\s,]+university\s+of\s+sao[\s-]*paulo|"
            r"escola\s+paulista\s+de\s+medicina|univ\.?\s*fed\.?\s*de?\s*sao\s*paulo"
        ),
    ),
    (
        "UFG",
        re.compile(
            r"\bufg\b|universidade\s+federal\s+de\s+goias|"
            r"federal[\s,]+university\s+of\s+goias|"
            r"univ\.?\s*fed\.?\s*de?\s*goias"
        ),
    ),
    (
        "UFRRJ",
        re.compile(
            r"ufrrj|universidade\s+federal\s+rural\s+do\s+rio\s+de\s+janeiro|"
            r"federal\s+rural\s+university\s+of\s+rio\s+de\s+janeiro|"
            r"univ\.?\s*fed\.?\s*rural\s+do\s+rio\s+de\s+janeiro"
        ),
    ),
    (
        "URCA",
        re.compile(
            r"\burca\b|universidade\s+regional\s+do\s+cariri|"
            r"regional\s+university\s+of\s+cariri|"
            r"univ\.?\s*reg\.?\s*do\s+cariri"
        ),
    ),
    (
        "IF Goiano",
        re.compile(
            r"if\s*goiano|instituto\s+federal\s+goiano|"
            r"instituto\s+federal\s+de\s+educacao.*goiano|"
            r"federal\s+institute.*goiano"
        ),
    ),
    (
        "UNISC",
        re.compile(
            r"\bunisc\b|universidade\s+de\s+santa\s+cruz\s+do\s+sul|"
            r"university\s+of\s+santa\s+cruz\s+do\s+sul"
        ),
    ),
]


def norm_ascii(s: str) -> str:
    return (
        unicodedata.normalize("NFKD", s or "")
        .encode("ascii", "ignore")
        .decode("ascii")
        .lower()
        .strip()
    )


def format_issn(raw: str) -> str:
    clean = re.sub(r"[^0-9Xx]", "", (raw or "").upper())
    if len(clean) == 8:
        return f"{clean[:4]}-{clean[4:]}"
    return (raw or "").strip()


def fetch_openalex_br_journals() -> tuple[set[str], set[str]]:
    """Busca periódicos brasileiros no OpenAlex para enriquecer a detecção de revista nacional."""
    br_issns: set[str] = set()
    br_titles: set[str] = set()
    cursor = "*"
    pages = 0
    while cursor and pages < 35:
        url = (
            "https://api.openalex.org/sources"
            f"?filter=country_code:BR&per-page=200&cursor={cursor}"
            "&select=display_name,issn_l,issn"
        )
        req = urllib.request.Request(
            url, headers={"User-Agent": "Qaleph/1.0 (mailto:suporte@qaleph.org)"}
        )
        try:
            with urllib.request.urlopen(req, timeout=12) as resp:
                data = json.loads(resp.read().decode("utf-8"))
        except Exception as exc:
            print(f"[OpenAlex] Aviso na página {pages + 1}: {exc}", file=sys.stderr)
            break
        results = data.get("results") or []
        if not results:
            break
        for item in results:
            name = norm_ascii(item.get("display_name") or "")
            if name:
                br_titles.add(name)
            issn_l = re.sub(r"[^0-9Xx]", "", (item.get("issn_l") or "").upper())
            if len(issn_l) == 8:
                br_issns.add(issn_l)
            for issn in item.get("issn") or []:
                c = re.sub(r"[^0-9Xx]", "", (issn or "").upper())
                if len(c) == 8:
                    br_issns.add(c)
        cursor = (data.get("meta") or {}).get("next_cursor")
        pages += 1
    print(
        f"[OpenAlex] Carregados {len(br_issns)} ISSNs e {len(br_titles)} títulos de periódicos brasileiros."
    )
    return br_issns, br_titles


def is_brazilian_journal(
    source_title: str, issn_raw: str, br_issns: set[str], br_titles: set[str]
) -> bool:
    issn_clean = re.sub(r"[^0-9Xx]", "", (issn_raw or "").upper())
    if len(issn_clean) == 8:
        if issn_clean in br_issns:
            return True
        if issn_clean[:4] in BR_ISSN_PREFIXES:
            return True
    title_norm = norm_ascii(source_title)
    if title_norm and title_norm in br_titles:
        return True
    return bool(BR_TITLE_RE.search(title_norm))


def map_doc_type(doc_type_raw: str) -> str:
    dt = (doc_type_raw or "").strip().lower()
    if dt in ("book chapter",):
        return "capitulo"
    if dt in ("book",):
        return "livro"
    if dt in ("conference paper",):
        return "trabalho_evento"
    return "artigo"


def parse_affiliations_and_coauthorship(aff_raw: str) -> tuple[bool, list[str], str]:
    """
    Retorna:
      - has_foreign_coauthor (bool)
      - lista de países estrangeiros únicos
      - string compacta de afiliações ('Instituição, País; ...') compatível com dimensoes_calcular.py
    """
    if not aff_raw:
        return False, [], ""
    blocks = [b.strip() for b in aff_raw.split(";") if b.strip()]
    foreign_countries: list[str] = []
    compact_blocks: list[str] = []
    for b in blocks:
        parts = [p.strip() for p in b.split(",") if p.strip()]
        if not parts:
            continue
        country = parts[-1].rstrip(".")
        inst = parts[0]
        compact_blocks.append(f"{inst}, {country}" if len(parts) > 1 else country)
        c_norm = norm_ascii(country)
        if c_norm and c_norm not in ("brazil", "brasil", "br") and country not in foreign_countries:
            foreign_countries.append(country)
    # Limita tamanho da string compacta mantendo todos os países representados
    seen_compact: list[str] = []
    for cb in compact_blocks:
        if cb not in seen_compact:
            seen_compact.append(cb)
    return len(foreign_countries) > 0, foreign_countries, "; ".join(seen_compact[:25])


def detect_gaia_ies(aff_raw: str, authors_aff_raw: str) -> list[str]:
    combined = norm_ascii(f"{aff_raw or ''} {authors_aff_raw or ''}")
    matched = [sigla for sigla, pat in IES_RULES if pat.search(combined)]
    return matched if matched else ["UNIFESP"]


def main() -> None:
    parser = argparse.ArgumentParser(
        description="Importa produção Scopus filtrada para a Rede GAIA"
    )
    parser.add_argument(
        "--csv",
        nargs="+",
        default=[
            "/mnt/c/Users/perei/Downloads/2.csv",
            "/mnt/c/Users/perei/Downloads/1.csv",
            "/mnt/c/Users/perei/Downloads/3.csv",
        ],
        help="Caminhos dos arquivos CSV da Scopus",
    )
    parser.add_argument("--rede", default="gaia", help="Slug da rede no banco")
    args = parser.parse_args()

    br_issns, br_titles = fetch_openalex_br_journals()

    seen_keys: set[str] = set()
    stats = Counter()
    ies_stats = Counter()

    tmp_jsonl = Path("/mnt/c/Users/perei/Documentos/Qaleph/global/.tmp_scopus_gaia.jsonl")

    with open(tmp_jsonl, "w", encoding="utf-8") as out_f:
        for csv_path in args.csv:
            p = Path(csv_path)
            if not p.exists():
                print(f"[Erro] Arquivo não encontrado: {p}", file=sys.stderr)
                continue
            print(f"[Leitura] Processando {p.name}...")
            with open(p, encoding="utf-8-sig", errors="replace") as f:
                reader = csv.DictReader(f)
                for row in reader:
                    stats["lidos_bruto"] += 1
                    eid = (row.get("EID") or "").strip()
                    doi = (row.get("DOI") or "").strip()
                    titulo = (row.get("Title") or "").strip()
                    ano = (row.get("Year") or "").strip()

                    dedup_key = eid or (doi.lower() if doi else f"{norm_ascii(titulo)}|{ano}")
                    if not dedup_key or dedup_key in seen_keys:
                        stats["duplicados"] += 1
                        continue
                    seen_keys.add(dedup_key)
                    stats["unicos"] += 1

                    aff_raw = (row.get("Affiliations") or "").strip()
                    authors_aff_raw = (row.get("Authors with affiliations") or "").strip()
                    source_title = (row.get("Source title") or "").strip()
                    issn_raw = (row.get("ISSN") or "").strip()

                    has_coaut, foreign_countries, compact_aff = parse_affiliations_and_coauthorship(
                        aff_raw
                    )
                    eh_rev_br = is_brazilian_journal(source_title, issn_raw, br_issns, br_titles)
                    veiculo_int = not eh_rev_br

                    if has_coaut:
                        stats["com_coautoria_internacional"] += 1
                    if veiculo_int:
                        stats["em_revista_nao_brasileira"] += 1

                    # Critério solicitado: Coautoria internacional OU Revista não brasileira
                    if not (has_coaut or veiculo_int):
                        stats["descartados_nacionais_sem_coautoria"] += 1
                        continue

                    stats["aprovados_filtro"] += 1
                    ies_list = detect_gaia_ies(aff_raw, authors_aff_raw)
                    ies_principal = ies_list[0]
                    ies_stats[ies_principal] += 1

                    doc_id_suffix = re.sub(
                        r"[^a-zA-Z0-9_-]+", "_", eid or doi or str(stats["aprovados_filtro"])
                    )[:80]
                    doc_id = f"scopus_{ies_principal.replace(' ', '_')}_{doc_id_suffix}"

                    open_access_raw = (row.get("Open Access") or "").strip()
                    acesso_aberto = bool(open_access_raw)

                    sponsors_raw = (row.get("Sponsors") or "").strip()
                    cita_capes = (
                        "cita"
                        if re.search(
                            r"\b(capes|001|coordenacao de aperfeicoamento)\b",
                            norm_ascii(sponsors_raw),
                        )
                        else ""
                    )

                    try:
                        cited_by = int(row.get("Cited by") or 0)
                    except ValueError:
                        cited_by = 0

                    doc_type_raw = (row.get("Document Type") or "Article").strip()
                    tipo = map_doc_type(doc_type_raw)
                    issn_fmt = format_issn(issn_raw)
                    link = f"https://doi.org/{doi}" if doi else (row.get("Link") or "").strip()

                    doc_payload = {
                        "id": doc_id,
                        "titulo": titulo,
                        "tipo": tipo,
                        "subtipo": doc_type_raw,
                        "fonte": source_title,
                        "veiculo": source_title,
                        "periodico": source_title,
                        "veiculo_internacional": veiculo_int,
                        "coautoria": "internacional" if has_coaut else "nacional",
                        "coautoria_internacional": has_coaut,
                        "paises_parceiros": foreign_countries,
                        "acesso_aberto": acesso_aberto,
                        "open_access": open_access_raw,
                        "doi": doi,
                        "link": link,
                        "issn": issn_fmt,
                        "ano": ano,
                        "data": ano,
                        "volume": (row.get("Volume") or "").strip(),
                        "issue": (row.get("Issue") or "").strip(),
                        "cited_by": cited_by,
                        "ies": ies_principal,
                        "instituicao_id": ies_principal,
                        "ies_rede": ies_list,
                        "status": "validado",
                        "cita_capes": cita_capes,
                        "eid": eid,
                        "affiliations": compact_aff,
                        "coletado_por": "scopus_csv",
                    }
                    out_f.write(
                        json.dumps({"doc_id": doc_id, "dados": doc_payload}, ensure_ascii=False)
                        + "\n"
                    )

    print("\n=== RESUMO DA FILTRAGEM SCOPUS ===")
    for k, v in stats.items():
        print(f"  {k}: {v}")
    print("\n=== PUBLICAÇÕES APROVADAS POR IES (GAIA) ===")
    for k, v in ies_stats.most_common():
        print(f"  {k}: {v}")

    print("\n[Banco] Gravando registros em lote no PostgreSQL (colecao='producao_cientifica')...")
    db_cmd = [
        "docker",
        "exec",
        "-i",
        "qaleph_app",
        "python",
        "-c",
        (
            "import json, sys\n"
            "from sqlalchemy import text\n"
            "from app.core.database import SessionLocal\n"
            f"rede = {args.rede!r}\n"
            "with SessionLocal() as db:\n"
            "    db.execute(text(\"DELETE FROM colecoes_documentos WHERE rede_id = :r AND colecao = 'producao_cientifica'\"), {'r': rede})\n"
            "    batch = []\n"
            "    total = 0\n"
            "    sql = text('''\n"
            "        INSERT INTO colecoes_documentos (rede_id, colecao, doc_id, dados, criado_em, atualizado_em)\n"
            "        VALUES (:r, 'producao_cientifica', :id, CAST(:dados AS jsonb), NOW(), NOW())\n"
            "        ON CONFLICT (rede_id, colecao, doc_id)\n"
            "        DO UPDATE SET dados = CAST(:dados AS jsonb), atualizado_em = NOW()\n"
            "    ''')\n"
            "    for line in sys.stdin:\n"
            "        if not line.strip(): continue\n"
            "        obj = json.loads(line)\n"
            "        batch.append({'r': rede, 'id': obj['doc_id'], 'dados': json.dumps(obj['dados'], ensure_ascii=False)})\n"
            "        if len(batch) >= 1000:\n"
            "            db.execute(sql, batch)\n"
            "            total += len(batch)\n"
            "            batch.clear()\n"
            "    if batch:\n"
            "        db.execute(sql, batch)\n"
            "        total += len(batch)\n"
            "        batch.clear()\n"
            "    db.commit()\n"
            "    print(f'[PostgreSQL] {total} publicações gravadas com sucesso em producao_cientifica.')\n"
        ),
    ]
    with open(tmp_jsonl, "rb") as in_f:
        subprocess.run(db_cmd, stdin=in_f, check=True)
    tmp_jsonl.unlink(missing_ok=True)

    print("[Indicadores] Recalculando indicadores da Dimensão 6...")
    subprocess.run(
        [
            "docker",
            "exec",
            "qaleph_app",
            "python",
            "-m",
            "app.tasks.coletores.dimensoes_calcular",
            "--rede",
            args.rede,
        ],
        check=False,
    )


if __name__ == "__main__":
    main()
