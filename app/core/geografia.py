# -*- coding: utf-8 -*-
"""
geografia.py — Derivação país → continente (6 regiões do Edital) e flag transversal BRICS.

BRICS NÃO é continente: é uma classificação ortogonal (`is_brics`) derivada do país.
A fonte do continente é `public/assets/dados/paises.json` (campo `regiao`).
"""

import json
import re
import unicodedata
from functools import lru_cache
from pathlib import Path


CONTINENTES = (
    "AFRICA",
    "AMERICA_NORTE",
    "AMERICA_LATINA_CARIBE",
    "ASIA",
    "EUROPA",
    "OCEANIA",
)
CONTINENTES_SET = frozenset(CONTINENTES)

# Membros BRICS (ISO-3), alinhado a paises-regiao.json (11 membros, inclui BRA)
BRICS_ISO3 = frozenset(
    {"BRA", "RUS", "IND", "CHN", "ZAF", "EGY", "ETH", "IRN", "ARE", "SAU", "IDN"}
)

_ARQUIVO_PAISES = (
    Path(__file__).resolve().parents[2] / "public" / "assets" / "dados" / "paises.json"
)

# Alias adicionais comuns de entrada livre
_ALIAS_ISO3 = {
    "emirados arabes": "ARE",
    "russia": "RUS",
    "estados unidos da america": "USA",
    "estados unidos": "USA",
    "eua": "USA",
    "usa": "USA",
    "united states of america": "USA",
}

# Fallback mínimo caso o JSON não esteja disponível
_FALLBACK = {
    "RUS": "EUROPA",
    "IND": "ASIA",
    "CHN": "ASIA",
    "ZAF": "AFRICA",
    "EGY": "AFRICA",
    "ETH": "AFRICA",
    "IRN": "ASIA",
    "ARE": "ASIA",
    "SAU": "ASIA",
    "IDN": "ASIA",
    "USA": "AMERICA_NORTE",
    "CAN": "AMERICA_NORTE",
    "BRA": "AMERICA_LATINA_CARIBE",
}


def _chave(x: str | None) -> str:
    s = unicodedata.normalize("NFD", str(x or ""))
    s = "".join(c for c in s if unicodedata.category(c) != "Mn")
    return re.sub(r"[^a-z0-9]+", " ", s.lower()).strip()


@lru_cache(maxsize=1)
def _indices() -> tuple[dict, dict]:
    """Retorna (por_chave -> iso3, iso3 -> continente)."""
    por_chave: dict[str, str] = {}
    continente: dict[str, str] = dict(_FALLBACK)
    try:
        lista = json.loads(_ARQUIVO_PAISES.read_text(encoding="utf-8")).get("paises", [])
    except (OSError, ValueError):
        lista = []
    for p in lista:
        iso3 = p.get("iso3")
        if not iso3:
            continue
        reg = str(p.get("regiao") or "").upper()
        if reg in CONTINENTES_SET:
            continente[iso3] = reg
        for k in (p.get("nome"), p.get("nome_en"), p.get("iso2"), iso3):
            if k:
                por_chave[_chave(k)] = iso3
        # Nome com parênteses, ex.: "Rússia (Federação Russa)"
        if p.get("nome") and "(" in p["nome"]:
            por_chave[_chave(p["nome"].split("(")[0])] = iso3
    for k, v in _ALIAS_ISO3.items():
        por_chave.setdefault(k, v)
    for iso in _FALLBACK:
        por_chave.setdefault(_chave(iso), iso)
    return por_chave, continente


def iso3_do_pais(pais: str | None) -> str | None:
    if not pais or not str(pais).strip():
        return None
    return _indices()[0].get(_chave(pais))


def derivar_continente_por_pais(pais: str | None) -> str | None:
    """Retorna um dos 6 continentes (nunca 'BRICS') ou None se o país for desconhecido."""
    iso = iso3_do_pais(pais)
    return _indices()[1].get(iso) if iso else None


def is_pais_brics(pais: str | None) -> bool:
    return iso3_do_pais(pais) in BRICS_ISO3
