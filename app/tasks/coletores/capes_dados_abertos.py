# -*- coding: utf-8 -*-
"""
capes_dados_abertos.py — Coleta dados consolidados por IES no Portal de Dados Abertos
da CAPES (`https://dadosabertos.capes.gov.br/api/3/action/...`) via CKAN Datastore API.

Consulta apenas os registros da(s) IES da rede sem baixar os CSVs nacionais inteiros.
Módulos disponíveis (`--modulos`):
  - programas: 2021–2024 Programas Stricto Sensu (atualiza também `comunicacao_ppgs`)
  - docentes: 2021–2024 Docentes (visitantes/estrangeiros, doutorado no exterior, PQ/DT)
  - discentes: 2021–2024 Discentes (estrangeiros por país, titulados)
  - bolsas_dri: 2017–2025 Bolsistas DRI (mobilidade internacional CAPES)
  - projetos_scba: 2023–2025 Projetos de Cooperação Internacional SCBA
  - financiadores: 2021–2024 Financiadores de projetos (estrangeiros e não acadêmicos)
  - producao_tecnica: 2021–2024 Produção técnica (patentes, software, transferência, impacto)
  - producao_bibliografica: 2021–2024 Detalhes da produção bibliográfica
  - teses: 2021–2024 Catálogo de Teses e Dissertações

Uso:
    python -m app.tasks.coletores.capes_dados_abertos --rede <id_rede> --modulos programas,docentes --dry-run
"""

from __future__ import annotations

import argparse
import hashlib
import sys
import time
from typing import Any

from app.core.database import SessionLocal
from app.tasks.lib import contexto_db
from app.tasks.lib.coletor import http_json
from app.tasks.lib.ingestao import (
    carregar_ies_alvo,
    carregar_mapa_tema_ppg,
    registrar_execucao_coletor,
    upsert_ingestao,
    upsert_ppg_catalogo,
)


CKAN_API = "https://dadosabertos.capes.gov.br/api/3/action"

# Mapeamento (modulo -> slug CKAN, coluna_sigla_ies, coluna_nome_ies, coluna_ppg, coluna_ano, campo_titulo)
CONJUNTOS_CKAN: dict[str, dict[str, Any]] = {
    "programas": {
        "slug": "2021-a-2024-programas-da-pos-graduacao-stricto-sensu-no-brasil",
        "col_sigla": "SG_ENTIDADE_ENSINO",
        "col_nome_ies": "NM_ENTIDADE_ENSINO",
        "col_ppg": "CD_PROGRAMA_IES",
        "col_ano": "AN_BASE",
        "col_titulo": "NM_PROGRAMA_IES",
        "cols_chave": ["AN_BASE", "CD_PROGRAMA_IES"],
    },
    "docentes": {
        "slug": "2021-a-2024-docentes-da-pos-graduacao-stricto-sensu-no-brasil",
        "col_sigla": "SG_ENTIDADE_ENSINO",
        "col_nome_ies": "NM_ENTIDADE_ENSINO",
        "col_ppg": "CD_PROGRAMA_IES",
        "col_ano": "AN_BASE",
        "col_titulo": "NM_DOCENTE",
        "cols_chave": ["AN_BASE", "CD_PROGRAMA_IES", "ID_PESSOA", "DS_CATEGORIA_DOCENTE"],
    },
    "discentes": {
        "slug": "2021-a-2024-discentes-da-pos-graduacao-stricto-sensu-do-brasil",
        "col_sigla": "SG_ENTIDADE_ENSINO",
        "col_nome_ies": "NM_ENTIDADE_ENSINO",
        "col_ppg": "CD_PROGRAMA_IES",
        "col_ano": "AN_BASE",
        "col_titulo": "NM_DISCENTE",
        "cols_chave": ["AN_BASE", "CD_PROGRAMA_IES", "ID_PESSOA", "DS_GRAU_ACADEMICO_DISCENTE"],
    },
    "bolsas_dri": {
        "slug": "2017-a-2025-bolsistas-dos-programas-da-diretoria-de-relacoes-internacionais-dri",
        "col_sigla": None,
        "col_nome_ies": "NM_IES_ORIGEM_PRINCIPAL_DA",
        "col_ppg": None,
        "col_ano": "AN_INICIO",
        "col_titulo": "NM_BENEFICIARIO",
        "cols_chave": ["ID_PROCESSO", "NM_BENEFICIARIO", "AN_INICIO", "ME_INICIO"],
    },
    "projetos_scba": {
        "slug": "2023-a-2025-projetos-de-cooperacao-internacional-pesquisa-scba",
        "col_sigla": "SG_IES_CAPES",
        "col_nome_ies": "NM_IES_CAPES",
        "col_ppg": "CD_PPG",
        "col_ano": "AN_CONCESSAO",
        "col_titulo": "NM_BENEFICIARIO",
        "cols_chave": ["AN_CONCESSAO", "SG_PROGRAMA_FOMENTO", "NM_BENEFICIARIO", "CD_PPG"],
    },
    "financiadores": {
        "slug": "2021-a-2024-financiadores-de-projetos-dos-programas-de-pos-graduacao-stricto-sensu-no-brasil",
        "col_sigla": "SG_ENTIDADE_ENSINO",
        "col_nome_ies": "NM_ENTIDADE_ENSINO",
        "col_ppg": "CD_PROGRAMA_IES",
        "col_ano": "AN_BASE",
        "col_titulo": "NM_FINANCIADOR",
        "cols_chave": ["AN_BASE", "CD_PROGRAMA_IES", "ID_PROJETO", "NM_FINANCIADOR"],
    },
    "producao_tecnica": {
        "slug": "2021-a-2024-detalhes-da-producao-intelectual-tecnica-de-programas-de-pos-graduacao-stricto-sensu",
        "col_sigla": "SG_ENTIDADE_ENSINO",
        "col_nome_ies": "NM_ENTIDADE_ENSINO",
        "col_ppg": "CD_PROGRAMA_IES",
        "col_ano": "AN_BASE_PRODUCAO",
        "col_titulo": "DS_CORRESP_SUBTIPO",
        "cols_chave": ["AN_BASE_PRODUCAO", "CD_PROGRAMA_IES", "ID_ADD_PRODUCAO_INTELECTUAL"],
    },
    "producao_bibliografica": {
        "slug": "2021-a-2024-detalhes-da-producao-intelectual-bibliografica-de-programas-de-pos-graduacao",
        "col_sigla": "SG_ENTIDADE_ENSINO",
        "col_nome_ies": "NM_ENTIDADE_ENSINO",
        "col_ppg": "CD_PROGRAMA_IES",
        "col_ano": "AN_BASE_PRODUCAO",
        "col_titulo": "NM_TITULO",
        "cols_chave": ["AN_BASE_PRODUCAO", "CD_PROGRAMA_IES", "ID_ADD_PRODUCAO_INTELECTUAL"],
    },
    "teses": {
        "slug": "2021-a-2024-catalogo-de-teses-e-dissertacoes-brasil",
        "col_sigla": "SG_ENTIDADE_ENSINO",
        "col_nome_ies": "NM_ENTIDADE_ENSINO",
        "col_ppg": "CD_PROGRAMA_IES",
        "col_ano": "AN_BASE",
        "col_titulo": "NM_PRODUCAO",
        "cols_chave": ["AN_BASE", "CD_PROGRAMA_IES", "ID_ADD_PRODUCAO_INTELECTUAL"],
    },
}


def listar_recursos_datastore(slug: str) -> list[dict[str, Any]]:
    """Retorna os recursos CSV com Datastore ativo de um pacote CKAN CAPES."""
    resp = http_json(f"{CKAN_API}/package_show", params={"id": slug}, timeout=20, pausa=0.2)
    if not isinstance(resp, dict) or not resp.get("success"):
        return []
    recursos = resp.get("result", {}).get("resources") or []
    ativos = [
        r
        for r in recursos
        if str(r.get("format") or "").upper() == "CSV" and r.get("datastore_active")
    ]
    return ativos


def _paginar_datastore(
    resource_id: str,
    *,
    extra_params: dict[str, Any],
    col_sigla: str | None,
    col_nome_ies: str | None,
    sigla: str,
    nome_completo: str,
    limite: int | None,
    page_size: int,
) -> list[dict[str, Any]]:
    registros: list[dict[str, Any]] = []
    offset = 0
    while True:
        params: dict[str, Any] = {
            "resource_id": resource_id,
            "limit": min(page_size, limite - len(registros)) if limite else page_size,
            "offset": offset,
            **extra_params,
        }
        resp = http_json(f"{CKAN_API}/datastore_search", params=params, timeout=30, pausa=0.25)
        if not isinstance(resp, dict) or not resp.get("success"):
            break
        result = resp.get("result") or {}
        lote = result.get("records") or []
        if not lote:
            break
        for rec in lote:
            rec.pop("_id", None)
            if not col_sigla and col_nome_ies and nome_completo:
                nome_rec = str(rec.get(col_nome_ies) or "").strip().lower()
                if nome_completo.lower() not in nome_rec and sigla.lower() not in nome_rec:
                    continue
            registros.append(rec)
            if limite and len(registros) >= limite:
                return registros
        offset += len(lote)
        total = result.get("total")
        if len(lote) < params["limit"] or (isinstance(total, int) and offset >= total):
            break
    return registros


def consultar_datastore_por_ies(
    resource_id: str,
    *,
    col_sigla: str | None,
    col_nome_ies: str | None,
    sigla: str,
    nome_completo: str,
    limite: int | None = None,
    page_size: int = 200,
) -> list[dict[str, Any]]:
    """Consulta o CKAN Datastore paginando pelos registros da IES alvo."""
    if col_sigla:
        import json

        candidatos = list(
            dict.fromkeys(c for c in (sigla, sigla.upper(), sigla.replace(" ", "").upper()) if c)
        )
        for cand in candidatos:
            registros = _paginar_datastore(
                resource_id,
                extra_params={"filters": json.dumps({col_sigla: cand})},
                col_sigla=col_sigla,
                col_nome_ies=col_nome_ies,
                sigla=sigla,
                nome_completo=nome_completo,
                limite=limite,
                page_size=page_size,
            )
            if registros:
                return registros
        return []

    return _paginar_datastore(
        resource_id,
        extra_params={"q": nome_completo or sigla},
        col_sigla=col_sigla,
        col_nome_ies=col_nome_ies,
        sigla=sigla,
        nome_completo=nome_completo,
        limite=limite,
        page_size=page_size,
    )


def _chave_registro(rec: dict[str, Any], cols_chave: list[str]) -> str:
    partes = [str(rec.get(c) or "").strip() for c in cols_chave if rec.get(c) not in (None, "")]
    if partes:
        bruta = "|".join(partes)
        if len(bruta) <= 240:
            return bruta
    import json

    bruta = json.dumps(rec, sort_keys=True, ensure_ascii=False)
    return hashlib.sha1(bruta.encode("utf-8")).hexdigest()[:32]


def _int_ano(valor: Any) -> int | None:
    try:
        ano = int(str(valor).strip()[:4])
        return ano if 1980 <= ano <= 2035 else None
    except (TypeError, ValueError):
        return None


def executar(
    *,
    rede: str,
    modulos: list[str] | None = None,
    ies_filtro: str | None = None,
    dry_run: bool = False,
    limite: int | None = None,
) -> dict[str, int]:
    t0 = time.time()
    stats = {"lidos": 0, "escritos": 0, "erros": 0}
    avisos: list[str] = []

    selecionados = modulos or list(CONJUNTOS_CKAN.keys())
    invalidos = [m for m in selecionados if m not in CONJUNTOS_CKAN]
    if invalidos:
        raise ValueError(f"Módulo(s) CKAN inválido(s): {', '.join(invalidos)}")

    with SessionLocal() as db:
        ies_lista = carregar_ies_alvo(db, rede, ies_filtro=ies_filtro)
        if not ies_lista:
            print(f"[capes_dados_abertos] Nenhuma IES em diagnostico_ies para rede={rede}")
            return stats

        mapa_temas = carregar_mapa_tema_ppg(db, rede)

        for mod in selecionados:
            cfg = CONJUNTOS_CKAN[mod]
            try:
                recursos = listar_recursos_datastore(cfg["slug"])
            except Exception as exc:
                stats["erros"] += 1
                avisos.append(f"{mod}: falha ao listar pacote ({exc})")
                continue

            if not recursos:
                avisos.append(f"{mod}: nenhum recurso CSV com Datastore ativo")
                continue

            for ies_obj in ies_lista:
                sigla = ies_obj.ies
                for rec_info in recursos:
                    rid = rec_info["id"]
                    try:
                        linhas = consultar_datastore_por_ies(
                            rid,
                            col_sigla=cfg["col_sigla"],
                            col_nome_ies=cfg["col_nome_ies"],
                            sigla=sigla,
                            nome_completo=ies_obj.nome_completo,
                            limite=limite,
                        )
                    except Exception as exc:
                        stats["erros"] += 1
                        avisos.append(f"{mod}/{sigla}/{rid}: {exc}")
                        continue

                    for row in linhas:
                        stats["lidos"] += 1
                        cod_ppg = (
                            str(row.get(cfg["col_ppg"]) or "").strip() if cfg["col_ppg"] else ""
                        )
                        ano_ref = _int_ano(row.get(cfg["col_ano"]))
                        titulo = str(row.get(cfg["col_titulo"]) or "").strip() or None
                        chave = _chave_registro(row, cfg["cols_chave"])

                        if mod == "programas" and cod_ppg:
                            upsert_ppg_catalogo(
                                db,
                                rede_id=rede,
                                ies=sigla,
                                codigo_sucupira=cod_ppg,
                                nome_ppg=titulo or cod_ppg,
                                area=row.get("NM_AREA_AVALIACAO")
                                or row.get("NM_AREA_CONHECIMENTO"),
                                nota=row.get("CD_CONCEITO_PROGRAMA"),
                                nota_ciclo="2021-2024",
                                uf=row.get("SG_UF_PROGRAMA"),
                                municipio=row.get("NM_MUNICIPIO_PROGRAMA_IES"),
                                dry_run=dry_run,
                            )

                        upsert_ingestao(
                            db,
                            rede_id=rede,
                            ies=sigla,
                            fonte="capes_ckan",
                            categoria=mod,
                            chave_externa=chave,
                            ano_referencia=ano_ref,
                            codigo_ppg=cod_ppg or None,
                            titulo=titulo,
                            dados=row,
                            mapa_tema_ppg=mapa_temas,
                            dry_run=dry_run,
                        )
                        stats["escritos"] += 1

                    if not dry_run:
                        db.commit()

        registrar_execucao_coletor(
            db,
            rede_id=rede,
            nome="capes_dados_abertos",
            descricao="Ingestão ampla por IES via API CKAN Datastore CAPES",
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
        "--modulos",
        help=f"Lista separada por vírgula ({', '.join(CONJUNTOS_CKAN.keys())})",
    )
    parser.add_argument("--limite", type=int, help="Máximo de registros por recurso/IES")
    parser.add_argument("--dry-run", action="store_true")
    args = parser.parse_args()

    rede = contexto_db.definir_rede(args.rede)
    mods = [m.strip() for m in args.modulos.split(",") if m.strip()] if args.modulos else None
    stats = executar(
        rede=rede,
        modulos=mods,
        ies_filtro=args.ies,
        dry_run=args.dry_run,
        limite=args.limite,
    )
    print(f"[capes_dados_abertos] rede={rede} stats={stats}")
    return 0 if stats["erros"] == 0 else 1


if __name__ == "__main__":
    sys.exit(main())
