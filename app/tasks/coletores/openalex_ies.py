# -*- coding: utf-8 -*-
"""
openalex_ies.py — Ingestão ampla da produção científica de TODA a universidade
via OpenAlex (`https://api.openalex.org/works`), por `diagnostico_ies.openalex_id` / ROR.

Se a IES não tiver `openalex_id` cadastrado em `diagnostico_ies`, tenta resolver
automaticamente por `ror_id` ou por nome em `/institutions` e atualiza o cadastro.

Extrai: DOI, título, tipo, ano, idioma, periódico (ISSN, país do veículo, acesso aberto),
coautoria internacional (`countries_distinct_count > 1`), países e RORs das instituições
parceiras, financiadores/fomento (incluindo detecção CAPES/CNPq/FAPs), ODS e citações,
gravando tudo em `ingestao_institucional` (`fonte='openalex'`, `categoria='producao'`).

Uso:
    python -m app.tasks.coletores.openalex_ies --rede <id_rede> --ano-inicio 2024 --dry-run
    python -m app.tasks.coletores.openalex_ies --rede <id_rede> --ies UFG --apenas-internacionais
"""

from __future__ import annotations

import argparse
import sys
import time
from datetime import date
from typing import Any

from sqlalchemy import func

from app.core.database import SessionLocal
from app.models.rede import DiagnosticoIes
from app.tasks.lib import contexto_db
from app.tasks.lib.coletor import http_json
from app.tasks.lib.ingestao import (
    IesIngestao,
    carregar_ies_alvo,
    registrar_execucao_coletor,
    upsert_ingestao,
)


OPENALEX_API = "https://api.openalex.org"


def resolver_openalex_ies(db, ies_obj: IesIngestao, dry_run: bool = False) -> str | None:
    """Obtém o `openalex_id` (ex.: `I68106152`) via cadastro, ROR ou busca por nome."""
    if ies_obj.openalex_id:
        return ies_obj.openalex_id.replace("https://openalex.org/", "").strip()

    inst_encontrada: dict[str, Any] | None = None
    if ies_obj.ror_id:
        ror_limpo = ies_obj.ror_id.replace("https://ror.org/", "").strip()
        res = http_json(f"{OPENALEX_API}/institutions/ror:{ror_limpo}", timeout=20, pausa=0.2)
        if isinstance(res, dict) and res.get("id"):
            inst_encontrada = res

    if not inst_encontrada and ies_obj.nome_completo:
        res = http_json(
            f"{OPENALEX_API}/institutions",
            params={"search": ies_obj.nome_completo, "filter": "country_code:BR", "per-page": 5},
            timeout=20,
            pausa=0.2,
        )
        candidatos = (res or {}).get("results") or []
        if candidatos:
            inst_encontrada = candidatos[0]

    if not inst_encontrada:
        return None

    oa_id = str(inst_encontrada["id"]).replace("https://openalex.org/", "").strip()
    ror_novo = inst_encontrada.get("ror")
    if not dry_run:
        patch: dict[str, Any] = {"openalex_id": oa_id}
        if ror_novo and not ies_obj.ror_id:
            patch["ror_id"] = ror_novo
        db.query(DiagnosticoIes).filter(
            DiagnosticoIes.rede_id == ies_obj.rede_id,
            func.upper(func.trim(DiagnosticoIes.ies)) == ies_obj.ies.strip().upper(),
        ).update(patch, synchronize_session=False)
    return oa_id


def resumir_obra_openalex(work: dict[str, Any], oa_ies_id: str) -> dict[str, Any]:
    """Extrai os metadados essenciais de uma obra OpenAlex para estadiamento."""
    loc = work.get("primary_location") or {}
    fonte = loc.get("source") or {}
    oa = work.get("open_access") or {}

    paises: set[str] = set()
    parceiros_estrangeiros: list[dict[str, str]] = []
    parceiros_vistos: set[str] = set()

    for auth in work.get("authorships") or []:
        for cc in auth.get("countries") or []:
            if cc:
                paises.add(str(cc).upper())
        for inst in auth.get("institutions") or []:
            cc = str(inst.get("country_code") or "").upper()
            iid = str(inst.get("id") or "").replace("https://openalex.org/", "")
            if cc:
                paises.add(cc)
            if cc and cc != "BR" and iid and iid != oa_ies_id and iid not in parceiros_vistos:
                parceiros_vistos.add(iid)
                parceiros_estrangeiros.append(
                    {
                        "openalex_id": iid,
                        "ror": inst.get("ror") or "",
                        "nome": inst.get("display_name") or "",
                        "pais": cc,
                    }
                )

    funders = [
        {
            "nome": f.get("display_name") or "",
            "id": str(f.get("id") or "").replace("https://openalex.org/", ""),
        }
        for f in (work.get("funders") or [])
        if f.get("display_name")
    ]
    awards = [
        {
            "funder": a.get("funder_display_name") or "",
            "codigo": a.get("funder_award_id") or "",
        }
        for a in (work.get("awards") or [])
        if a.get("funder_display_name") or a.get("funder_award_id")
    ]
    fomento_texto = " ".join([f["nome"] for f in funders] + [a["funder"] for a in awards]).upper()

    pais_veic = (fonte.get("country_code") or "").upper() or None
    coautoria_intl = (
        any(p != "BR" for p in paises) or (work.get("countries_distinct_count") or 0) > 1
    )

    return {
        "openalex_id": str(work.get("id") or "").replace("https://openalex.org/", ""),
        "doi": (work.get("doi") or "").replace("https://doi.org/", "") or None,
        "titulo": work.get("title") or work.get("display_name") or "",
        "ano": work.get("publication_year"),
        "data_publicacao": work.get("publication_date"),
        "tipo": work.get("type"),
        "idioma": work.get("language"),
        "citacoes": work.get("cited_by_count") or 0,
        "veiculo": fonte.get("display_name"),
        "issn_l": fonte.get("issn_l"),
        "pais_veiculo": pais_veic,
        "is_veiculo_internacional": bool(pais_veic and pais_veic != "BR"),
        "acesso_aberto": bool(oa.get("is_oa")),
        "oa_status": oa.get("oa_status"),
        "paises_coautores": sorted(paises),
        "coautoria_internacional": coautoria_intl,
        "parceiros_estrangeiros": parceiros_estrangeiros[:25],
        "funders": funders[:15],
        "awards": awards[:15],
        "menciona_capes_funder": "CAPES" in fomento_texto
        or "COORDENACAO DE APERFEICOAMENTO" in fomento_texto,
        "ods": [
            {"id": s.get("id"), "nome": s.get("display_name"), "score": s.get("score")}
            for s in (work.get("sustainable_development_goals") or [])[:5]
        ],
        "primary_topic": (work.get("primary_topic") or {}).get("display_name"),
    }


def coletar_obras_ies(
    openalex_id: str,
    *,
    ano_inicio: int,
    ano_fim: int,
    apenas_internacionais: bool = False,
    limite: int | None = None,
) -> list[dict[str, Any]]:
    """Pagina `/works` por cursor no OpenAlex para uma instituição e intervalo de anos."""
    filtro = (
        f"institutions.id:{openalex_id},"
        f"publication_year:{ano_inicio}-{ano_fim},"
        "type:article|book-chapter|book|conference-paper|dataset|report"
    )
    if apenas_internacionais:
        filtro += ",countries_distinct_count:>1"

    obras: list[dict[str, Any]] = []
    cursor = "*"
    while cursor:
        per_page = min(200, limite - len(obras)) if limite else 200
        if per_page <= 0:
            break
        resp = http_json(
            f"{OPENALEX_API}/works",
            params={
                "filter": filtro,
                "per-page": per_page,
                "cursor": cursor,
                "select": (
                    "id,doi,title,display_name,publication_year,publication_date,"
                    "type,language,cited_by_count,primary_location,open_access,"
                    "authorships,countries_distinct_count,funders,awards,"
                    "sustainable_development_goals,primary_topic"
                ),
            },
            timeout=35,
            pausa=0.2,
        )
        if not isinstance(resp, dict):
            break
        results = resp.get("results") or []
        if not results:
            break
        obras.extend(results)
        if limite and len(obras) >= limite:
            return obras[:limite]
        cursor = (resp.get("meta") or {}).get("next_cursor")
    return obras


def executar(
    *,
    rede: str,
    ies_filtro: str | None = None,
    ano_inicio: int = 2024,
    ano_fim: int | None = None,
    apenas_internacionais: bool = False,
    dry_run: bool = False,
    limite: int | None = None,
) -> dict[str, int]:
    t0 = time.time()
    ano_max = ano_fim or date.today().year
    stats = {"lidos": 0, "escritos": 0, "erros": 0}
    avisos: list[str] = []

    with SessionLocal() as db:
        ies_lista = carregar_ies_alvo(db, rede, ies_filtro=ies_filtro)
        if not ies_lista:
            print(f"[openalex_ies] Nenhuma IES em diagnostico_ies para rede={rede}")
            return stats

        for ies_obj in ies_lista:
            try:
                oa_id = resolver_openalex_ies(db, ies_obj, dry_run=dry_run)
                if not oa_id:
                    avisos.append(f"{ies_obj.ies}: OpenAlex ID não encontrado")
                    continue

                obras = coletar_obras_ies(
                    oa_id,
                    ano_inicio=ano_inicio,
                    ano_fim=ano_max,
                    apenas_internacionais=apenas_internacionais,
                    limite=limite,
                )
                for work in obras:
                    stats["lidos"] += 1
                    resumo = resumir_obra_openalex(work, oa_id)
                    chave = resumo["openalex_id"] or resumo["doi"]
                    if not chave:
                        continue
                    upsert_ingestao(
                        db,
                        rede_id=rede,
                        ies=ies_obj.ies,
                        fonte="openalex",
                        categoria="producao",
                        chave_externa=chave,
                        ano_referencia=resumo["ano"],
                        titulo=resumo["titulo"],
                        dados=resumo,
                        dry_run=dry_run,
                    )
                    stats["escritos"] += 1

                if not dry_run:
                    db.commit()
            except Exception as exc:
                stats["erros"] += 1
                avisos.append(f"{ies_obj.ies}: {exc}")
                db.rollback()
                print(f"  [ERRO] {ies_obj.ies}: {exc}")

        registrar_execucao_coletor(
            db,
            rede_id=rede,
            nome="openalex_ies",
            descricao="Ingestão ampla de obras por IES via OpenAlex",
            lidos=stats["lidos"],
            escritos=stats["escritos"],
            erros=stats["erros"],
            avisos=avisos,
            duracao_s=time.time() - t0,
            dry_run=dry_run,
        )
        if not dry_run:
            db.commit()

    return stats


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--rede", help="ID da rede (default: CGT_REDE)")
    parser.add_argument("--ies", help="Sigla da IES específica (ex.: UFG)")
    parser.add_argument("--ano-inicio", type=int, default=2024)
    parser.add_argument("--ano-fim", type=int)
    parser.add_argument("--apenas-internacionais", action="store_true")
    parser.add_argument("--limite", type=int, help="Máximo de obras por IES")
    parser.add_argument("--dry-run", action="store_true")
    args = parser.parse_args()

    rede = contexto_db.definir_rede(args.rede)
    stats = executar(
        rede=rede,
        ies_filtro=args.ies,
        ano_inicio=args.ano_inicio,
        ano_fim=args.ano_fim,
        apenas_internacionais=args.apenas_internacionais,
        dry_run=args.dry_run,
        limite=args.limite,
    )
    print(f"[openalex_ies] rede={rede} stats={stats}")
    return 0 if stats["erros"] == 0 else 1


if __name__ == "__main__":
    sys.exit(main())
