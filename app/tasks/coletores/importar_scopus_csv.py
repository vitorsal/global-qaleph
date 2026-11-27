# -*- coding: utf-8 -*-
"""
importar_scopus_csv.py — Importa exportações CSV da Scopus para `producoes_intelectuais`.

Recursos principais:
  * Identifica as 6 IES brasileiras da rede a partir das afiliações, filtrando
    homônimos estrangeiros (ex.: URCA Reims na França, UniSC Sunshine Coast na
    Austrália, UFG Linz na Áustria).
  * Calcula coautoria internacional via filiação dos autores (`paises_coautores`
    em ISO-2) e país do periódico (`pais_veiculo`, `is_veiculo_internacional`)
    usando o catálogo de ISSNs do OpenAlex (`app/db/seeds/issn_paises_openalex.json`).
  * Preserva `tipo_documento_fonte` (ex.: `Article`, `Review`, `Conference paper`)
    e `scopus_eid` para contagem única e idempotência por `(rede_id, instituicao_id, scopus_eid)`.

Uso:
    python -m app.tasks.coletores.importar_scopus_csv --rede gaia --csv 1.csv 2.csv 3.csv
"""

from __future__ import annotations

import argparse
import csv
import html
import json
import re
import sys
import time
import unicodedata
import uuid
from datetime import UTC, datetime
from pathlib import Path
from typing import Any

from sqlalchemy.dialects.postgresql import insert as pg_insert

from app.core.database import SessionLocal
from app.models.producao import ProducaoIntelectual
from app.tasks.lib import contexto_db
from app.tasks.lib.ingestao import registrar_execucao_coletor


csv.field_size_limit(sys.maxsize)

SEEDS_ISSN_PATH = Path(__file__).resolve().parents[2] / "db" / "seeds" / "issn_paises_openalex.json"

SCOPUS_COUNTRY_TO_ISO2: dict[str, str] = {
    "brazil": "BR",
    "brasil": "BR",
    "united states": "US",
    "usa": "US",
    "united kingdom": "GB",
    "uk": "GB",
    "italy": "IT",
    "france": "FR",
    "spain": "ES",
    "australia": "AU",
    "canada": "CA",
    "germany": "DE",
    "iran": "IR",
    "india": "IN",
    "portugal": "PT",
    "china": "CN",
    "netherlands": "NL",
    "argentina": "AR",
    "switzerland": "CH",
    "japan": "JP",
    "mexico": "MX",
    "ethiopia": "ET",
    "chile": "CL",
    "colombia": "CO",
    "sweden": "SE",
    "poland": "PL",
    "south africa": "ZA",
    "belgium": "BE",
    "south korea": "KR",
    "russian federation": "RU",
    "russia": "RU",
    "austria": "AT",
    "denmark": "DK",
    "finland": "FI",
    "nigeria": "NG",
    "saudi arabia": "SA",
    "peru": "PE",
    "pakistan": "PK",
    "norway": "NO",
    "greece": "GR",
    "turkey": "TR",
    "turkiye": "TR",
    "egypt": "EG",
    "romania": "RO",
    "singapore": "SG",
    "czech republic": "CZ",
    "czechia": "CZ",
    "bangladesh": "BD",
    "new zealand": "NZ",
    "malaysia": "MY",
    "taiwan": "TW",
    "israel": "IL",
    "indonesia": "ID",
    "croatia": "HR",
    "ireland": "IE",
    "viet nam": "VN",
    "vietnam": "VN",
    "hong kong": "HK",
    "united arab emirates": "AE",
    "thailand": "TH",
    "hungary": "HU",
    "ecuador": "EC",
    "serbia": "RS",
    "uruguay": "UY",
    "iraq": "IQ",
    "nepal": "NP",
    "venezuela": "VE",
    "philippines": "PH",
    "jordan": "JO",
    "bulgaria": "BG",
    "costa rica": "CR",
    "kenya": "KE",
    "ghana": "GH",
    "ukraine": "UA",
    "paraguay": "PY",
    "panama": "PA",
    "cuba": "CU",
    "lebanon": "LB",
    "tunisia": "TN",
    "sri lanka": "LK",
    "qatar": "QA",
    "algeria": "DZ",
    "lithuania": "LT",
    "slovenia": "SI",
    "slovakia": "SK",
    "mozambique": "MZ",
    "estonia": "EE",
    "uganda": "UG",
    "kazakhstan": "KZ",
    "cameroon": "CM",
    "morocco": "MA",
    "kuwait": "KW",
    "armenia": "AM",
    "bolivia": "BO",
    "iceland": "IS",
    "oman": "OM",
    "georgia": "GE",
    "cyprus": "CY",
    "tanzania": "TZ",
    "honduras": "HN",
    "dominican republic": "DO",
    "latvia": "LV",
    "kyrgyzstan": "KG",
    "yemen": "YE",
    "bahrain": "BH",
    "luxembourg": "LU",
    "palestine": "PS",
    "puerto rico": "PR",
    "sudan": "SD",
    "guatemala": "GT",
    "brunei darussalam": "BN",
    "madagascar": "MG",
    "rwanda": "RW",
    "benin": "BJ",
    "north macedonia": "MK",
    "macedonia": "MK",
    "botswana": "BW",
    "malawi": "MW",
    "cote d ivoire": "CI",
    "myanmar": "MM",
    "jamaica": "JM",
    "malta": "MT",
    "bosnia and herzegovina": "BA",
    "zambia": "ZM",
    "libya": "LY",
    "democratic republic congo": "CD",
    "democratic republic of the congo": "CD",
    "congo": "CG",
    "albania": "AL",
    "macao": "MO",
    "macau": "MO",
    "anguilla": "AI",
    "mongolia": "MN",
    "el salvador": "SV",
    "zimbabwe": "ZW",
    "azerbaijan": "AZ",
    "cambodia": "KH",
    "mauritius": "MU",
    "syrian arab republic": "SY",
    "mali": "ML",
    "haiti": "HT",
    "senegal": "SN",
    "namibia": "NA",
    "barbados": "BB",
    "angola": "AO",
    "federated states of micronesia": "FM",
    "nicaragua": "NI",
    "burundi": "BI",
    "gambia": "GM",
    "belarus": "BY",
    "uzbekistan": "UZ",
    "cape verde": "CV",
    "cabo verde": "CV",
    "burkina faso": "BF",
    "trinidad and tobago": "TT",
    "togo": "TG",
    "moldova": "MD",
    "solomon islands": "SB",
    "french guiana": "GF",
    "guyana": "GY",
    "fiji": "FJ",
    "seychelles": "SC",
    "montenegro": "ME",
    "suriname": "SR",
    "papua new guinea": "PG",
    "tajikistan": "TJ",
    "somalia": "SO",
    "tonga": "TO",
    "niger": "NE",
    "belize": "BZ",
    "lesotho": "LS",
    "afghanistan": "AF",
    "faroe islands": "FO",
    "gabon": "GA",
    "greenland": "GL",
    "bouvet island": "BV",
    "american samoa": "AS",
    "reunion": "RE",
    "guinea": "GN",
    "yugoslavia": "RS",
    "bahamas": "BS",
    "swaziland": "SZ",
    "eswatini": "SZ",
    "laos": "LA",
    "lao people s democratic republic": "LA",
    "gibraltar": "GI",
    "bermuda": "BM",
    "kosovo": "XK",
    "aruba": "AW",
    "martinique": "MQ",
    "guadeloupe": "GP",
    "new caledonia": "NC",
    "curacao": "CW",
    "cayman islands": "KY",
    "liechtenstein": "LI",
    "andorra": "AD",
    "monaco": "MC",
    "san marino": "SM",
    "vatican": "VA",
    "bhutan": "BT",
    "maldives": "MV",
    "eritrea": "ER",
    "djibouti": "DJ",
    "equatorial guinea": "GQ",
    "central african republic": "CF",
    "chad": "TD",
    "comoros": "KM",
    "guinea bissau": "GW",
    "liberia": "LR",
    "mauritania": "MR",
    "sao tome and principe": "ST",
    "sierra leone": "SL",
    "south sudan": "SS",
    "timor leste": "TL",
    "turkmenistan": "TM",
    "vanuatu": "VU",
    "samoa": "WS",
    "kiribati": "KI",
    "palau": "PW",
    "nauru": "NR",
    "tuvalu": "TV",
    "marshall islands": "MH",
    "french polynesia": "PF",
    "northern mariana islands": "MP",
    "virgin islands": "VI",
    "guam": "GU",
    "isle of man": "IM",
    "jersey": "JE",
    "guernsey": "GG",
    "falkland islands": "FK",
    "saint lucia": "LC",
    "grenada": "GD",
    "saint vincent and the grenadines": "VC",
    "antigua and barbuda": "AG",
    "dominica": "DM",
    "saint kitts and nevis": "KN",
    "north korea": "KP",
}

_BR_LOC_RE = re.compile(
    r"\b(?:brazil|brasil|sao paulo|goiania|goias|seropedica|rio de janeiro|"
    r"crato|ceara|santa cruz do sul|rio grande do sul|diadema|santos|"
    r"rio verde|urutai|ceres|morrinhos|juazeiro|cep|sp|go|rj|ce|rs)\b"
)

_DOC_TYPE_TO_SUBTIPO = {
    "article": "artigo",
    "review": "artigo",
    "article in press": "artigo",
    "conference paper": "anais",
    "book chapter": "capitulo",
    "book": "livro",
}


def _norm(texto: str | None) -> str:
    s = html.unescape(texto or "")
    s = unicodedata.normalize("NFKD", s)
    s = "".join(c for c in s if not unicodedata.combining(c))
    return re.sub(r"[^a-z0-9]+", " ", s.lower()).strip()


def _split_affs(aff_str: str | None) -> list[str]:
    clean = html.unescape(aff_str or "")
    clean = re.sub(r"&[a-zA-Z]+;", "", clean)
    return [s.strip() for s in clean.split(";") if s.strip()]


def _detectar_ies_segmento(seg_raw: str) -> set[str]:
    pn = _norm(seg_raw)
    if not pn:
        return set()
    ies: set[str] = set()
    is_br_loc = bool(_BR_LOC_RE.search(pn))

    if re.search(
        r"\b(?:universidade federal de sao paulo|federal university of sao paulo|"
        r"escola paulista de medicina|escola paulista de enfermagem)\b",
        pn,
    ) or (re.search(r"\bunifesp\b", pn) and is_br_loc):
        ies.add("UNIFESP")

    if re.search(
        r"\b(?:universidade federal de goias|federal university of goias)\b", pn
    ) or (
        re.search(r"\bufg\b", pn)
        and is_br_loc
        and "linz" not in pn
        and "austria" not in pn
    ):
        ies.add("UFG")

    if re.search(
        r"\b(?:universidade federal rural do rio de janeiro|"
        r"federal rural university of rio de janeiro)\b",
        pn,
    ) or (re.search(r"\bufrrj\b", pn) and is_br_loc):
        ies.add("UFRRJ")

    if re.search(
        r"\b(?:instituto federal goiano|"
        r"instituto federal de educacao ciencia e tecnologia goiano|"
        r"goiano federal institute|federal institute goiano|"
        r"federal institute of education science and technology goiano|"
        r"if goiano|ifgoiano)\b",
        pn,
    ):
        ies.add("IF Goiano")

    if re.search(r"\b(?:universidade regional do cariri|regional university of cariri)\b", pn) or (
        re.search(r"\burca\b", pn)
        and is_br_loc
        and not re.search(r"\b(?:reims|champagne|ardenne|france)\b", pn)
    ):
        ies.add("URCA")

    if re.search(
        r"\b(?:universidade de santa cruz do sul|university of santa cruz do sul)\b", pn
    ) or (
        re.search(r"\bunisc\b", pn)
        and is_br_loc
        and not re.search(r"\b(?:sunshine coast|australia|sippy downs|birtinya|hervey bay)\b", pn)
    ):
        ies.add("UNISC")

    return ies


def _extrair_ies_registro(row: dict[str, str]) -> set[str]:
    ies_set: set[str] = set()
    for seg in _split_affs(row.get("Affiliations")):
        ies_set |= _detectar_ies_segmento(seg)
    if not ies_set:
        for seg in _split_affs(row.get("Authors with affiliations")):
            ies_set |= _detectar_ies_segmento(seg)
    if not ies_set:
        ies_set |= _detectar_ies_segmento(row.get("Correspondence Address") or "")
    return ies_set


def _extrair_paises_autores(row: dict[str, str]) -> list[str]:
    paises: set[str] = set()
    for seg in _split_affs(row.get("Affiliations")):
        last = _norm(seg.split(",")[-1]) if "," in seg else _norm(seg)
        iso = SCOPUS_COUNTRY_TO_ISO2.get(last)
        if iso:
            paises.add(iso)
    if not paises:
        paises.add("BR")
    return sorted(paises)


def _formatar_issn(raw: str | None) -> str | None:
    s = (raw or "").strip().upper()
    if re.fullmatch(r"\d{7}[\dX]", s):
        return f"{s[:4]}-{s[4:]}"
    m = re.search(r"\b(\d{4})-?(\d{3}[\dX])\b", s)
    return f"{m.group(1)}-{m.group(2)}" if m else None


def _carregar_mapa_issn(issn_json_path: Path | None) -> dict[str, str]:
    p = issn_json_path or SEEDS_ISSN_PATH
    if not p.exists():
        return {}
    return json.loads(p.read_text(encoding="utf-8"))


def importar_csvs(
    *,
    rede_id: str,
    caminhos: list[Path],
    issn_json: Path | None = None,
    apenas_artigos: bool = False,
    dry_run: bool = False,
) -> dict[str, int]:
    t0 = time.time()
    mapa_issn = _carregar_mapa_issn(issn_json)
    stats = {
        "linhas_lidas": 0,
        "unicos_rede": 0,
        "excluidos_homonimos": 0,
        "registros_ies": 0,
        "gravados": 0,
    }

    eids_vistos: set[str] = set()
    lote: list[dict[str, Any]] = []
    agora = datetime.now(UTC)

    for caminho in caminhos:
        with caminho.open("r", encoding="utf-8-sig", newline="") as fh:
            for row in csv.DictReader(fh):
                stats["linhas_lidas"] += 1
                eid = (row.get("EID") or "").strip()
                if eid:
                    if eid in eids_vistos:
                        continue
                    eids_vistos.add(eid)

                doc_type = ((row.get("Document Type") or "").strip() or "Article")[:64]
                if apenas_artigos and doc_type != "Article":
                    continue

                ies_set = _extrair_ies_registro(row)
                if not ies_set:
                    stats["excluidos_homonimos"] += 1
                    continue

                stats["unicos_rede"] += 1
                ano_raw = (row.get("Year") or "").strip()
                ano = int(ano_raw) if ano_raw.isdigit() else None
                issn_fmt = _formatar_issn(row.get("ISSN"))
                pais_veic = mapa_issn.get(issn_fmt) if issn_fmt else None
                is_veic_intl = bool(pais_veic and pais_veic != "BR")
                paises = _extrair_paises_autores(row)
                doi = ((row.get("DOI") or "").strip()[:255]) or None
                veiculo = ((row.get("Source title") or "").strip()[:500]) or None
                titulo = ((row.get("Title") or "").strip()[:500]) or "Sem título"
                subtipo = _DOC_TYPE_TO_SUBTIPO.get(doc_type.lower(), "outro")
                isbn_raw = ((row.get("ISBN") or "").strip()[:64]) or None
                eid_clean = eid[:64] if eid else None

                for ies in sorted(ies_set):
                    stats["registros_ies"] += 1
                    lote.append(
                        {
                            "id": uuid.uuid4(),
                            "rede_id": rede_id,
                            "instituicao_id": ies,
                            "tema_id": None,
                            "fase_projeto": "DIAGNOSTICO_2017_2024",
                            "categoria": "CIENTIFICA",
                            "subtipo": subtipo,
                            "tipo_manual": None,
                            "fonte_dados": "scopus",
                            "scopus_eid": eid_clean,
                            "tipo_documento_fonte": doc_type,
                            "titulo": titulo,
                            "is_destaque_impacto": False,
                            "possui_credito_capes": False,
                            "registrado_lattes_inpi": False,
                            "ano": ano,
                            "doi": doi,
                            "veiculo": veiculo,
                            "issn_isbn": issn_fmt or isbn_raw,
                            "paises_coautores": paises,
                            "coautores_estrangeiros": None,
                            "is_veiculo_internacional": is_veic_intl,
                            "pais_veiculo": pais_veic,
                            "criado_em": agora,
                            "atualizado_em": agora,
                        }
                    )

    if dry_run:
        return stats

    CHUNK = 1000
    with SessionLocal() as db:
        for i in range(0, len(lote), CHUNK):
            fatia = lote[i : i + CHUNK]
            stmt = pg_insert(ProducaoIntelectual).values(fatia)
            stmt = stmt.on_conflict_do_update(
                index_elements=["rede_id", "instituicao_id", "scopus_eid"],
                index_where=ProducaoIntelectual.scopus_eid.isnot(None),
                set_={
                    "subtipo": stmt.excluded.subtipo,
                    "tipo_documento_fonte": stmt.excluded.tipo_documento_fonte,
                    "titulo": stmt.excluded.titulo,
                    "ano": stmt.excluded.ano,
                    "doi": stmt.excluded.doi,
                    "veiculo": stmt.excluded.veiculo,
                    "issn_isbn": stmt.excluded.issn_isbn,
                    "paises_coautores": stmt.excluded.paises_coautores,
                    "is_veiculo_internacional": stmt.excluded.is_veiculo_internacional,
                    "pais_veiculo": stmt.excluded.pais_veiculo,
                    "atualizado_em": stmt.excluded.atualizado_em,
                },
            )
            db.execute(stmt)
            stats["gravados"] += len(fatia)
        db.commit()

        registrar_execucao_coletor(
            db,
            rede_id=rede_id,
            nome="importar_scopus_csv",
            descricao="Carga da base Scopus (CSVs) em producoes_intelectuais",
            lidos=stats["linhas_lidas"],
            escritos=stats["gravados"],
            erros=0,
            avisos=[f"Homônimos excluídos: {stats['excluidos_homonimos']}"],
            duracao_s=time.time() - t0,
            dry_run=dry_run,
        )
        db.commit()

    return stats


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--rede", help="ID da rede (default: CGT_REDE)")
    parser.add_argument("--csv", nargs="+", required=True, help="Caminhos dos CSVs da Scopus")
    parser.add_argument("--issn-json", help="JSON opcional {issn: country_code}")
    parser.add_argument("--apenas-artigos", action="store_true", help="Importa somente Document Type=Article")
    parser.add_argument("--dry-run", action="store_true")
    args = parser.parse_args()

    rede = contexto_db.definir_rede(args.rede)
    caminhos = [Path(p) for p in args.csv]
    stats = importar_csvs(
        rede_id=rede,
        caminhos=caminhos,
        issn_json=Path(args.issn_json) if args.issn_json else None,
        apenas_artigos=args.apenas_artigos,
        dry_run=args.dry_run,
    )
    print(f"[importar_scopus_csv] rede={rede} stats={stats}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
