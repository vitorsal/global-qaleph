# -*- coding: utf-8 -*-
"""
sucupira_observatorio.py — Coleta dados públicos da Plataforma Sucupira via API REST
do Observatório da Pós-Graduação CAPES (`https://apigw-proxy.capes.gov.br/observatorio`).

Extrai, para TODA a universidade (cada IES em `diagnostico_ies`):
  1. Perfil institucional (/data/observatorio/ies): idIes, ROR, ISNI, organização acadêmica;
  2. Todos os PPGs (/data/observatorio/ppg): código Sucupira, conceito, modalidade, área,
     programa em rede → atualiza `comunicacao_ppgs` e grava em `ingestao_institucional`;
  3. Produções (/data/observatorio/producao): histórico por IES/ano → grava em `ingestao_institucional`.

Uso:
    python -m app.tasks.coletores.sucupira_observatorio --rede <id_rede> --dry-run
    python -m app.tasks.coletores.sucupira_observatorio --rede <id_rede> --ies UFG --incluir-producoes
"""

from __future__ import annotations

import argparse
import re
import sys
import time
import unicodedata
from typing import Any

from sqlalchemy import func

from app.core.database import SessionLocal
from app.models.rede import DiagnosticoIes
from app.tasks.lib import contexto_db
from app.tasks.lib.coletor import http_json
from app.tasks.lib.ingestao import (
    carregar_ies_alvo,
    carregar_mapa_tema_ppg,
    registrar_execucao_coletor,
    upsert_ingestao,
    upsert_ppg_catalogo,
)


BASE_API = "https://apigw-proxy.capes.gov.br/observatorio/data/observatorio"


def _consultar_paginado(
    endpoint: str,
    query: str,
    *,
    page_size: int = 100,
    limite: int | None = None,
) -> list[dict[str, Any]]:
    itens: list[dict[str, Any]] = []
    page = 0
    while True:
        payload = http_json(
            f"{BASE_API}/{endpoint}",
            params={"query": query, "page": page, "size": page_size},
            timeout=30,
            pausa=0.25,
        )
        if not isinstance(payload, dict):
            break
        content = payload.get("content") or []
        if not content:
            break
        itens.extend(content)
        if limite and len(itens) >= limite:
            return itens[:limite]
        total_pages = payload.get("totalPages")
        last = payload.get("last")
        page += 1
        if last is True or (isinstance(total_pages, int) and page >= total_pages):
            break
    return itens


def _normalizar_ror(ror_raw: str | None) -> str | None:
    val = str(ror_raw or "").strip()
    if not val:
        return None
    if val.startswith("http"):
        return val
    return f"https://ror.org/{val}"


def _norm_sigla(sigla: str | None) -> str:
    return re.sub(r"\s+", "", str(sigla or "")).upper()


def _norm_nome(nome: str | None) -> str:
    s = unicodedata.normalize("NFD", str(nome or ""))
    s = "".join(ch for ch in s if unicodedata.category(ch) != "Mn")
    return " ".join(s.upper().split())


def _encontrar_ies_observatorio(sigla: str, nome_completo: str) -> dict[str, Any] | None:
    """Busca a IES no `/observatorio/ies` exigindo correspondência exata de sigla ou nome."""
    alvo_sigla = _norm_sigla(sigla)
    alvo_nome = _norm_nome(nome_completo)
    page = 0
    while page < 50:
        payload = http_json(
            f"{BASE_API}/ies",
            params={"query": f"sigla:({alvo_sigla})", "page": page, "size": 500},
            timeout=30,
            pausa=0.25,
        )
        if not isinstance(payload, dict):
            break
        content = payload.get("content") or []
        if not content:
            break
        for row in content:
            if _norm_sigla(row.get("sigla")) == alvo_sigla:
                return row
            if alvo_nome and _norm_nome(row.get("nome")) == alvo_nome:
                return row
        if payload.get("last") is True:
            break
        total_pages = payload.get("totalPages")
        page += 1
        if isinstance(total_pages, int) and page >= total_pages:
            break
    return None


def executar(
    *,
    rede: str,
    ies_filtro: str | None = None,
    incluir_producoes: bool = False,
    ano_inicio: int = 2017,
    dry_run: bool = False,
    limite: int | None = None,
) -> dict[str, int]:
    t0 = time.time()
    stats = {"lidos": 0, "escritos": 0, "ppgs": 0, "producoes": 0, "erros": 0}
    avisos: list[str] = []

    with SessionLocal() as db:
        ies_lista = carregar_ies_alvo(db, rede, ies_filtro=ies_filtro)
        if not ies_lista:
            print(f"[sucupira_observatorio] Nenhuma IES em diagnostico_ies para rede={rede}")
            return stats

        mapa_temas = carregar_mapa_tema_ppg(db, rede)

        for ies_obj in ies_lista:
            sigla = ies_obj.ies
            try:
                # 1. Metadados da IES (inclui ROR e ISNI)
                match_ies = _encontrar_ies_observatorio(sigla, ies_obj.nome_completo)
                if match_ies:
                    stats["lidos"] += 1
                    idents = match_ies.get("identificadores") or {}
                    ror_url = _normalizar_ror(idents.get("rorid"))
                    if ror_url and not ies_obj.ror_id and not dry_run:
                        db.query(DiagnosticoIes).filter(
                            DiagnosticoIes.rede_id == rede,
                            func.upper(func.trim(DiagnosticoIes.ies)) == sigla.upper(),
                        ).update({"ror_id": ror_url}, synchronize_session=False)
                    upsert_ingestao(
                        db,
                        rede_id=rede,
                        ies=sigla,
                        fonte="sucupira_observatorio",
                        categoria="ies_observatorio",
                        chave_externa=str(match_ies.get("idIes") or sigla),
                        titulo=match_ies.get("nome") or sigla,
                        dados=match_ies,
                        dry_run=dry_run,
                    )
                    stats["escritos"] += 1

                # 2. Todos os PPGs da IES
                sigla_norm = _norm_sigla(sigla)
                ppgs = _consultar_paginado(
                    "ppg", f"siglaIes:({sigla_norm})", page_size=100, limite=limite
                )
                for p in ppgs:
                    if _norm_sigla(p.get("siglaIes")) != sigla_norm:
                        continue
                    cod = str(p.get("codigo") or "").strip()
                    if not cod:
                        continue
                    stats["lidos"] += 1
                    stats["ppgs"] += 1
                    upsert_ppg_catalogo(
                        db,
                        rede_id=rede,
                        ies=sigla,
                        codigo_sucupira=cod,
                        nome_ppg=str(p.get("nome") or cod).strip(),
                        area=p.get("nomeAreaAvaliacao") or p.get("nomeAreaConhecimento"),
                        nota=p.get("conceito"),
                        nota_ciclo="2021-2024",
                        dry_run=dry_run,
                    )
                    upsert_ingestao(
                        db,
                        rede_id=rede,
                        ies=sigla,
                        fonte="sucupira_observatorio",
                        categoria="ppg",
                        chave_externa=cod,
                        titulo=str(p.get("nome") or cod).strip(),
                        codigo_ppg=cod,
                        dados=p,
                        mapa_tema_ppg=mapa_temas,
                        dry_run=dry_run,
                    )
                    stats["escritos"] += 1

                # 3. Produções da IES (opcional / sob demanda)
                if incluir_producoes:
                    prods = _consultar_paginado(
                        "producao",
                        f"siglaIes:({sigla})",
                        page_size=100,
                        limite=limite,
                    )
                    for prod in prods:
                        ano_b = prod.get("anoBase")
                        if isinstance(ano_b, int) and ano_b < ano_inicio:
                            continue
                        pid = prod.get("id")
                        if not pid:
                            continue
                        stats["lidos"] += 1
                        stats["producoes"] += 1
                        upsert_ingestao(
                            db,
                            rede_id=rede,
                            ies=sigla,
                            fonte="sucupira_observatorio",
                            categoria="producao",
                            chave_externa=str(pid),
                            ano_referencia=ano_b if isinstance(ano_b, int) else None,
                            titulo=str(prod.get("nomeProducao") or "")[:500],
                            dados=prod,
                            dry_run=dry_run,
                        )
                        stats["escritos"] += 1

                if not dry_run:
                    db.commit()
            except Exception as exc:
                stats["erros"] += 1
                avisos.append(f"{sigla}: {exc}")
                db.rollback()
                print(f"  [ERRO] {sigla}: {exc}")

        registrar_execucao_coletor(
            db,
            rede_id=rede,
            nome="sucupira_observatorio",
            descricao="Coleta pública Sucupira/Observatório CAPES (IES, PPGs e produções)",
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
    parser.add_argument(
        "--incluir-producoes",
        action="store_true",
        help="Coleta também produções do /observatorio/producao",
    )
    parser.add_argument("--ano-inicio", type=int, default=2017)
    parser.add_argument("--limite", type=int, help="Máximo de registros por endpoint")
    parser.add_argument("--dry-run", action="store_true")
    args = parser.parse_args()

    rede = contexto_db.definir_rede(args.rede)
    stats = executar(
        rede=rede,
        ies_filtro=args.ies,
        incluir_producoes=args.incluir_producoes,
        ano_inicio=args.ano_inicio,
        dry_run=args.dry_run,
        limite=args.limite,
    )
    print(f"[sucupira_observatorio] rede={rede} stats={stats}")
    return 0 if stats["erros"] == 0 else 1


if __name__ == "__main__":
    sys.exit(main())
