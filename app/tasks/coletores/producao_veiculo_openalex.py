# -*- coding: utf-8 -*-
"""
producao_veiculo_openalex.py — deriva "veículo internacional" da D6 pelo OpenAlex.

Para cada produção de `producoes_intelectuais`:
  * ISSN (de `issn_isbn`, ou do DOI via /works) → /sources/issn:{issn} → `country_code`
    do periódico. Grava `pais_veiculo` (ISO-2) e `is_veiculo_internacional`
    (country_code ≠ BR).
  * DOI → /works/doi:{doi} → países das afiliações dos autores; preenche
    `paises_coautores` apenas quando está vazio (evidência de coautoria).

Só grava o que o OpenAlex devolve; registros sem correspondência ficam como estão.
Cada linha roda num savepoint: se a gravação violar `ck_producoes_criterio_d6`
(registro legado sem evidência), a linha é pulada e registrada no log.

Uso:
    python -m app.tasks.coletores.producao_veiculo_openalex --rede gaia --dry-run
"""

import argparse
import re
import time

import httpx
from sqlalchemy.exc import IntegrityError

from app.core.database import SessionLocal
from app.models import ProducaoIntelectual


API = "https://api.openalex.org"
RE_ISSN = re.compile(r"\b(\d{4})-?(\d{3}[\dXx])\b")
PAUSA_S = 0.15


def _issn(texto: str | None) -> str | None:
    m = RE_ISSN.search(texto or "")
    return f"{m.group(1)}-{m.group(2).upper()}" if m else None


def _doi(texto: str | None) -> str | None:
    d = (texto or "").strip()
    d = re.sub(r"^https?://(dx\.)?doi\.org/", "", d, flags=re.I)
    return d if d.startswith("10.") else None


class ClienteOpenAlex:
    def __init__(self):
        self.http = httpx.Client(
            timeout=25, headers={"User-Agent": "qaleph-coletor-d6/1.0"}, follow_redirects=True
        )
        self._paises_fonte: dict[str, str | None] = {}

    def _get(self, caminho: str) -> dict | None:
        time.sleep(PAUSA_S)
        try:
            r = self.http.get(API + caminho)
        except httpx.HTTPError:
            return None
        return r.json() if r.status_code == 200 else None

    def pais_da_fonte(self, issn: str) -> str | None:
        if issn not in self._paises_fonte:
            j = self._get(f"/sources/issn:{issn}") or {}
            self._paises_fonte[issn] = (j.get("country_code") or None) and j["country_code"].upper()
        return self._paises_fonte[issn]

    def obra(self, doi: str) -> dict | None:
        return self._get(f"/works/doi:{doi}")


def _paises_autores(obra: dict) -> list[str]:
    paises = set()
    for a in obra.get("authorships") or []:
        for inst in a.get("institutions") or []:
            if inst.get("country_code"):
                paises.add(inst["country_code"].upper())
        for cc in a.get("countries") or []:
            paises.add(str(cc).upper())
    return sorted(paises)


def executar(rede: str | None = None, dry_run: bool = False) -> dict:
    db = SessionLocal()
    cli = ClienteOpenAlex()
    stats = {
        "lidas": 0,
        "veiculo_int": 0,
        "veiculo_br": 0,
        "paises_coautores": 0,
        "sem_correspondencia": 0,
        "puladas_constraint": 0,
    }
    try:
        q = db.query(ProducaoIntelectual)
        if rede:
            q = q.filter(ProducaoIntelectual.rede_id == rede)
        for p in q.all():
            stats["lidas"] += 1
            issn = _issn(p.issn_isbn)
            doi = _doi(p.doi)
            mudancas: dict = {}

            if doi:
                obra = cli.obra(doi)
                if obra:
                    fonte = (obra.get("primary_location") or {}).get("source") or {}
                    issn = issn or _issn(fonte.get("issn_l") or "")
                    if not p.paises_coautores:
                        paises = _paises_autores(obra)
                        if paises:
                            mudancas["paises_coautores"] = paises

            if issn:
                cc = cli.pais_da_fonte(issn)
                if cc:
                    mudancas["pais_veiculo"] = cc
                    mudancas["is_veiculo_internacional"] = cc != "BR"

            if not mudancas:
                stats["sem_correspondencia"] += 1
                continue
            if dry_run:
                print(f"[dry-run] {p.instituicao_id} {str(p.titulo)[:60]!r} -> {mudancas}")
                continue

            sp = db.begin_nested()
            try:
                for campo, valor in mudancas.items():
                    setattr(p, campo, valor)
                db.flush()
                sp.commit()
            except IntegrityError:
                sp.rollback()
                stats["puladas_constraint"] += 1
                print(f"[pulada] {p.id} viola ck_producoes_criterio_d6 (sem evidência): {mudancas}")
                continue

            if "is_veiculo_internacional" in mudancas:
                stats["veiculo_int" if mudancas["is_veiculo_internacional"] else "veiculo_br"] += 1
            if "paises_coautores" in mudancas:
                stats["paises_coautores"] += 1

        if not dry_run:
            db.commit()
    finally:
        db.close()
        cli.http.close()
    print(stats)
    return stats


if __name__ == "__main__":
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("--rede", default=None)
    ap.add_argument("--dry-run", action="store_true")
    a = ap.parse_args()
    executar(rede=a.rede, dry_run=a.dry_run)
