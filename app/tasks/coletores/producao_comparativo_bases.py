# -*- coding: utf-8 -*-
"""
producao_comparativo_bases.py — Coletor e comparador multi-base de produção científica (Scopus vs OpenAlex).

Mapeia a produção das IES da rede de 2017 a 2024 em duas bases:
1. Scopus (base indexada internacionalmente, foco em periódicos estrangeiros).
2. OpenAlex (base aberta e ampla, incluindo produção nacional, SciELO, repositórios).

Calcula os indicadores e a nota D6 em cada base para diagnóstico comparativo.

Uso:
    python -m app.tasks.coletores.producao_comparativo_bases --rede gaia --dry-run
    python -m app.tasks.coletores.producao_comparativo_bases --rede gaia
"""

import os
import sys
import time

import requests
from sqlalchemy import text

from app.core.database import SessionLocal
from app.models.plataforma import ComparativoProducaoBases
from app.tasks.coletores.openalex_ies import resolver_openalex_ies
from app.tasks.lib.coletor import Coletor
from app.tasks.lib.ingestao import carregar_ies_alvo


API_OPENALEX = "https://api.openalex.org/works"
OPENALEX_API_KEY = os.getenv("OPENALEX_API_KEY", "").strip()


def _oa_headers() -> dict[str, str]:
    h = {"User-Agent": "Qaleph-Global/1.0 (mailto:global@qaleph.com)"}
    if OPENALEX_API_KEY:
        h["Authorization"] = f"Bearer {OPENALEX_API_KEY}"
    return h


def consultar_openalex_serie(openalex_id: str) -> dict[str, dict[str, int]]:
    """Consulta o OpenAlex com group_by=publication_year (2 chamadas por IES para 2017–2024)."""
    hdr = _oa_headers()
    r_tot = requests.get(
        API_OPENALEX,
        params={
            "filter": f"institutions.id:{openalex_id},publication_year:2017-2024,type:article",
            "group_by": "publication_year",
        },
        headers=hdr,
        timeout=25,
    )
    r_tot.raise_for_status()
    r_intl = requests.get(
        API_OPENALEX,
        params={
            "filter": (
                f"institutions.id:{openalex_id},publication_year:2017-2024,"
                "type:article,countries_distinct_count:>1"
            ),
            "group_by": "publication_year",
        },
        headers=hdr,
        timeout=25,
    )
    r_intl.raise_for_status()

    por_ano = {str(a): {"total": 0, "coaut_int": 0} for a in range(2017, 2025)}
    for g in r_tot.json().get("group_by") or []:
        k = str(g.get("key") or "")
        if k in por_ano:
            por_ano[k]["total"] = int(g.get("count") or 0)
    for g in r_intl.json().get("group_by") or []:
        k = str(g.get("key") or "")
        if k in por_ano:
            por_ano[k]["coaut_int"] = int(g.get("count") or 0)

    time.sleep(0.2)
    return por_ano


def obter_dados_scopus_db(rede_id: str) -> dict:
    """Busca os totais de Scopus (Artigos) presentes no PostgreSQL para a rede."""
    db = SessionLocal()
    try:
        query = text("""
            SELECT
                COALESCE(p.instituicao_id, 'Desconhecido') as ies,
                COUNT(*) as total,
                COUNT(*) FILTER (WHERE COALESCE(cardinality(p.paises_coautores), 0) > 0
                    AND NOT (p.paises_coautores <@ ARRAY['BR']::varchar[])
                    OR NULLIF(TRIM(COALESCE(p.coautores_estrangeiros, '')), '') IS NOT NULL) as coaut_int,
                COUNT(*) FILTER (WHERE COALESCE(p.is_veiculo_internacional, false)) as veic_int
            FROM producoes_intelectuais p
            WHERE p.rede_id = :r
              AND COALESCE(p.fonte_dados, 'manual') = 'scopus'
              AND COALESCE(p.tipo_documento_fonte, 'Article') = 'Article'
              AND p.ano BETWEEN 2017 AND 2024
            GROUP BY p.instituicao_id;
        """)
        rows = db.execute(query, {"r": rede_id}).fetchall()
        return {
            r.ies: {
                "total": int(r.total),
                "coautoria_int": int(r.coaut_int),
                "veiculo_int": int(r.veic_int),
            }
            for r in rows
        }
    finally:
        db.close()


def calc_nota_d6(total: int, coaut: int, veic_int: int) -> tuple[float, float, int]:
    if total <= 0:
        return 0.0, 0.0, 0
    taxa_v = veic_int / total
    taxa_c = coaut / total
    nota = min(100, round((taxa_v * 40.0) + ((taxa_c / 0.50) * 60.0)))
    return round(taxa_c * 100.0, 1), round(taxa_v * 100.0, 1), nota


def main():
    c = Coletor(
        "producao_comparativo_bases",
        "Comparativo multi-base de produção científica (Scopus vs OpenAlex) 2017–2024",
    )

    rede = c.rede
    print("\n==================================================================")
    print(f"Comparativo de Bases: Scopus vs OpenAlex (2017–2024) — Rede {rede.upper()}")
    print("==================================================================\n")

    scopus_db = obter_dados_scopus_db(rede)
    tot_scopus = 0
    tot_scopus_coaut = 0
    tot_oa = 0
    tot_oa_coaut = 0

    print(
        f"{'IES':<10} | {'Base':<8} | {'Total Artigos':<13} | {'Coaut. Int.':<12} | {'% Coaut':<8} | {'Nota D6':<7}"
    )
    print("-" * 72)

    with SessionLocal() as db:
        ies_lista = carregar_ies_alvo(db, rede)
        for ies_obj in ies_lista:
            sigla = ies_obj.ies
            oa_id = resolver_openalex_ies(db, ies_obj, dry_run=c.dry)
            if not oa_id:
                c.avisos.append(f"{sigla}: OpenAlex ID não encontrado")
                continue

            d_scopus = scopus_db.get(sigla, {"total": 0, "coautoria_int": 0, "veiculo_int": 0})
            pct_c_scopus, _pct_v_scopus, nota_scopus = calc_nota_d6(
                d_scopus["total"], d_scopus["coautoria_int"], d_scopus["veiculo_int"]
            )
            tot_scopus += d_scopus["total"]
            tot_scopus_coaut += d_scopus["coautoria_int"]

            oa_anos = consultar_openalex_serie(oa_id)
            oa_total = sum(v["total"] for v in oa_anos.values())
            oa_coaut = sum(v["coaut_int"] for v in oa_anos.values())
            tot_oa += oa_total
            tot_oa_coaut += oa_coaut

            pct_c_oa, _, nota_oa = calc_nota_d6(oa_total, oa_coaut, oa_coaut)

            if not c.dry:
                db.merge(
                    ComparativoProducaoBases(
                        rede_id=rede,
                        ies=sigla,
                        nome=ies_obj.nome_completo or sigla,
                        papel="Coordenadora" if ies_obj.is_coordenadora else "Associada",
                        openalex_id=oa_id,
                        ror=ies_obj.ror_id,
                        scopus_total=d_scopus["total"],
                        scopus_coautoria_int=d_scopus["coautoria_int"],
                        scopus_pct_coautoria=pct_c_scopus,
                        scopus_nota_d6=nota_scopus,
                        openalex_total=oa_total,
                        openalex_coautoria_int=oa_coaut,
                        openalex_pct_coautoria=pct_c_oa,
                        openalex_nota_d6=nota_oa,
                        openalex_por_ano=oa_anos,
                        periodo="2017 a 2024",
                    )
                )

            print(
                f"{sigla:<10} | Scopus   | {d_scopus['total']:>13,d} | {d_scopus['coautoria_int']:>12,d} | {pct_c_scopus:>7.1f}% | {nota_scopus:>7d}"
            )
            print(
                f"{'':<10} | OpenAlex | {oa_total:>13,d} | {oa_coaut:>12,d} | {pct_c_oa:>7.1f}% | {nota_oa:>7d}"
            )
            print("-" * 72)

        if not c.dry:
            db.commit()
            print("\n[OK] Comparativo gravado em `comparativo_producao_bases`.")
        else:
            print("\n[DRY-RUN] Nenhuma gravação efetuada.")

    pct_scopus_geral = (tot_scopus_coaut / tot_scopus * 100) if tot_scopus else 0
    pct_oa_geral = (tot_oa_coaut / tot_oa * 100) if tot_oa else 0

    print(
        f"{'TOTAL REDE':<10} | Scopus   | {tot_scopus:>13,d} | {tot_scopus_coaut:>12,d} | {pct_scopus_geral:>7.1f}%"
    )
    print(
        f"{'TOTAL REDE':<10} | OpenAlex | {tot_oa:>13,d} | {tot_oa_coaut:>12,d} | {pct_oa_geral:>7.1f}%"
    )
    print("=" * 72)

    return c.encerrar()


if __name__ == "__main__":
    sys.exit(main())
