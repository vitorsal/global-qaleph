# -*- coding: utf-8 -*-
"""
ingestao.py — Infraestrutura compartilhada para ingestão ampla por IES (toda a universidade).

Persiste registros na tabela `ingestao_institucional` de forma idempotente e
classifica automaticamente cada registro contra os PPGs da rede cadastrada (`tema_ppg`)
sem contaminar tabelas e cotas oficiais CAPES.
"""

from __future__ import annotations

import logging
import os
import threading
import time
import uuid
from dataclasses import dataclass
from datetime import UTC, datetime
from typing import TYPE_CHECKING, Any

from sqlalchemy import func, text
from sqlalchemy.dialects.postgresql import insert as pg_insert

from app.models.plataforma import ColetorExecucao, FilaColetor, IngestaoInstitucional
from app.models.rede import DiagnosticoIes, TemaPpg


if TYPE_CHECKING:
    from sqlalchemy.orm import Session


_NOTAS_VALIDAS_COMUNICACAO = frozenset({"A", "3", "4", "5", "6", "7"})


@dataclass
class IesIngestao:
    ies: str
    rede_id: str
    nome_completo: str
    cnpj: str
    openalex_id: str | None
    ror_id: str | None


def carregar_ies_alvo(
    db: Session, rede_id: str, ies_filtro: str | None = None
) -> list[IesIngestao]:
    """Carrega todas as IES cadastradas em `diagnostico_ies` para a rede."""
    q = db.query(DiagnosticoIes).filter(DiagnosticoIes.rede_id == rede_id)
    if ies_filtro:
        q = q.filter(func.upper(func.trim(DiagnosticoIes.ies)) == ies_filtro.strip().upper())
    saida: list[IesIngestao] = []
    for row in q.order_by(DiagnosticoIes.ies).all():
        saida.append(
            IesIngestao(
                ies=(row.ies or "").strip(),
                rede_id=row.rede_id,
                nome_completo=(row.nome_completo or "").strip(),
                cnpj=(row.cnpj or "").strip(),
                openalex_id=(row.openalex_id or "").strip() or None,
                ror_id=(row.ror_id or "").strip() or None,
            )
        )
    return saida


def carregar_mapa_tema_ppg(db: Session, rede_id: str) -> dict[str, list[uuid.UUID]]:
    """Mapeia `codigo_ppg` (normalizado) -> lista de `tema_id`s vinculados em `tema_ppg`."""
    mapa: dict[str, list[uuid.UUID]] = {}
    rows = (
        db.query(TemaPpg.codigo_ppg, TemaPpg.tema_id)
        .filter(TemaPpg.rede_id == rede_id, TemaPpg.codigo_ppg.isnot(None))
        .all()
    )
    for cod, tid in rows:
        chave = str(cod or "").strip().upper()
        if not chave or not tid:
            continue
        lista = mapa.setdefault(chave, [])
        if tid not in lista:
            lista.append(tid)
    return mapa


def classificar_escopo_ppg(
    codigo_ppg: str | None,
    mapa_tema_ppg: dict[str, list[uuid.UUID]] | None,
) -> tuple[bool, uuid.UUID | None, str]:
    """
    Classifica um registro por `codigo_ppg`:
      - 1 tema em `tema_ppg`: `(True, tema_id, "auto_rede")`
      - 2+ temas em `tema_ppg`: `(True, None, "pendente_triagem")`
      - fora de `tema_ppg`: `(False, None, "geral_ies")`
    """
    cod = str(codigo_ppg or "").strip().upper()
    if not cod or not mapa_tema_ppg:
        return False, None, "geral_ies"
    temas = mapa_tema_ppg.get(cod) or []
    if len(temas) == 1:
        return True, temas[0], "auto_rede"
    if len(temas) > 1:
        return True, None, "pendente_triagem"
    return False, None, "geral_ies"


def upsert_ingestao(
    db: Session,
    *,
    rede_id: str,
    ies: str,
    fonte: str,
    categoria: str,
    chave_externa: str,
    titulo: str | None,
    dados: dict[str, Any],
    ano_referencia: int | None = None,
    codigo_ppg: str | None = None,
    mapa_tema_ppg: dict[str, list[uuid.UUID]] | None = None,
    dry_run: bool = False,
) -> tuple[bool, str]:
    """
    Faz upsert idempotente em `ingestao_institucional`, preservando `status_triagem`
    quando o registro já tiver sido manualmente promovido ou descartado.
    Retorna `(pertence_rede, status_triagem)`.
    """
    pertence, tema_id, status_auto = classificar_escopo_ppg(codigo_ppg, mapa_tema_ppg)
    if dry_run:
        return pertence, status_auto

    agora = datetime.now(UTC)
    cod_norm = str(codigo_ppg or "").strip().upper()[:64] or None
    titulo_limpo = str(titulo or "").strip()[:512] or None

    stmt = pg_insert(IngestaoInstitucional).values(
        id=uuid.uuid4(),
        rede_id=rede_id,
        ies=ies.strip().upper()[:64],
        fonte=fonte.strip()[:48],
        categoria=categoria.strip()[:48],
        chave_externa=str(chave_externa).strip()[:255],
        ano_referencia=ano_referencia,
        codigo_ppg=cod_norm,
        pertence_rede=pertence,
        tema_id=tema_id,
        status_triagem=status_auto,
        titulo=titulo_limpo,
        dados=dados,
        coletado_em=agora,
        atualizado_em=agora,
    )

    # Não sobrescreve decisão humana (`promovido`/`descartado`) em re-coletas.
    status_expr = text(
        "CASE WHEN ingestao_institucional.status_triagem IN ('promovido', 'descartado') "
        "THEN ingestao_institucional.status_triagem ELSE EXCLUDED.status_triagem END"
    )
    tema_expr = text(
        "CASE WHEN ingestao_institucional.status_triagem = 'promovido' "
        "THEN ingestao_institucional.tema_id ELSE EXCLUDED.tema_id END"
    )
    stmt = stmt.on_conflict_do_update(
        index_elements=["rede_id", "ies", "fonte", "categoria", "chave_externa"],
        set_={
            "ano_referencia": stmt.excluded.ano_referencia,
            "codigo_ppg": stmt.excluded.codigo_ppg,
            "pertence_rede": stmt.excluded.pertence_rede,
            "tema_id": tema_expr,
            "status_triagem": status_expr,
            "titulo": stmt.excluded.titulo,
            "dados": stmt.excluded.dados,
            "atualizado_em": agora,
        },
    )
    db.execute(stmt)
    return pertence, status_auto


def upsert_ppg_catalogo(
    db: Session,
    *,
    rede_id: str,
    ies: str,
    codigo_sucupira: str,
    nome_ppg: str,
    area: str | None = None,
    nota: str | int | None = None,
    nota_ciclo: str | None = None,
    uf: str | None = None,
    municipio: str | None = None,
    dry_run: bool = False,
) -> None:
    """Atualiza ou insere o PPG em `comunicacao_ppgs` respeitando constraints CAPES."""
    if dry_run or not codigo_sucupira:
        return
    from app.models.onda0_entidades import ComunicacaoPpg

    nota_str = str(nota).strip().upper() if nota is not None else ""
    nota_ok = nota_str if nota_str in _NOTAS_VALIDAS_COMUNICACAO else None

    existente = (
        db.query(ComunicacaoPpg)
        .filter(
            ComunicacaoPpg.rede_id == rede_id,
            ComunicacaoPpg.codigo_sucupira == codigo_sucupira,
        )
        .first()
    )
    if existente is None:
        existente = ComunicacaoPpg(
            id=uuid.uuid4(),
            rede_id=rede_id,
            ies=ies.strip(),
            codigo_sucupira=codigo_sucupira,
            ppg=nome_ppg,
        )
        db.add(existente)

    if nome_ppg:
        existente.ppg = nome_ppg
    if area:
        existente.area = str(area).strip()[:255]
    if nota_ok:
        existente.nota = nota_ok
    if nota_ciclo:
        existente.nota_ciclo = str(nota_ciclo).strip()[:16]
    if uf:
        existente.uf = str(uf).strip().upper()[:2]
    if municipio:
        existente.municipio = str(municipio).strip()[:255]


def registrar_execucao_coletor(
    db: Session,
    *,
    rede_id: str,
    nome: str,
    descricao: str,
    lidos: int,
    escritos: int,
    erros: int,
    avisos: list[str],
    duracao_s: float,
    dry_run: bool = False,
) -> None:
    if dry_run:
        return
    agora = datetime.now(UTC)
    stmt = pg_insert(ColetorExecucao).values(
        rede_id=rede_id,
        nome=nome[:64],
        descricao=descricao,
        ultima_execucao=agora,
        duracao_s=round(duracao_s, 1),
        lidos=lidos,
        escritos=escritos,
        erros=erros,
        total=lidos,
        avisos=avisos[:50],
        ok=(erros == 0),
    )
    stmt = stmt.on_conflict_do_update(
        index_elements=["rede_id", "nome"],
        set_={
            "descricao": stmt.excluded.descricao,
            "ultima_execucao": agora,
            "duracao_s": stmt.excluded.duracao_s,
            "lidos": stmt.excluded.lidos,
            "escritos": stmt.excluded.escritos,
            "erros": stmt.excluded.erros,
            "total": stmt.excluded.total,
            "avisos": stmt.excluded.avisos,
            "ok": stmt.excluded.ok,
        },
    )
    db.execute(stmt)


def finalizar_execucao_coletor(
    db: Session,
    *,
    rede_id: str,
    nome: str,
    descricao: str,
    stats: dict[str, int],
    avisos: list[str],
    inicio: float,
    dry_run: bool = False,
) -> dict[str, int]:
    """Registra o resumo da execução do coletor, persiste fora de dry-run e retorna ``stats``."""
    registrar_execucao_coletor(
        db,
        rede_id=rede_id,
        nome=nome,
        descricao=descricao,
        lidos=stats["lidos"],
        escritos=stats["escritos"],
        erros=stats["erros"],
        avisos=avisos,
        duracao_s=time.time() - inicio,
        dry_run=dry_run,
    )
    if not dry_run:
        db.commit()
    return stats


_log = logging.getLogger(__name__)


def reclassificar_ppg_ingestao(
    db: Session,
    *,
    rede_id: str,
    codigo_ppg: str | None,
) -> int:
    """
    Reavalia `pertence_rede`, `tema_id` e `status_triagem` dos registros de `ingestao_institucional`
    para o `codigo_ppg` informado após vincular, editar ou remover linha em `tema_ppg`.
    Preserva decisões manuais (`promovido` / `descartado`).
    """
    cod = str(codigo_ppg or "").strip().upper()
    if not cod:
        return 0

    mapa_temas = carregar_mapa_tema_ppg(db, rede_id)
    pertence, tema_id, status_auto = classificar_escopo_ppg(cod, mapa_temas)

    res = (
        db.query(IngestaoInstitucional)
        .filter(
            IngestaoInstitucional.rede_id == rede_id,
            func.upper(func.trim(IngestaoInstitucional.codigo_ppg)) == cod,
            ~IngestaoInstitucional.status_triagem.in_(("promovido", "descartado")),
        )
        .update(
            {
                IngestaoInstitucional.pertence_rede: pertence,
                IngestaoInstitucional.tema_id: tema_id,
                IngestaoInstitucional.status_triagem: status_auto,
                IngestaoInstitucional.atualizado_em: datetime.now(UTC),
            },
            synchronize_session=False,
        )
    )
    return int(res or 0)


def executar_coleta_ies(rede_id: str, ies: str) -> dict[str, Any]:
    """
    Executa em sequência os coletores automáticos da IES recém-cadastrada:
    `sucupira_observatorio` + `openalex_ies` + `capes_dados_abertos`.
    """
    from app.tasks.coletores import capes_dados_abertos, openalex_ies, sucupira_observatorio

    sigla = ies.strip().upper()
    resultados: dict[str, Any] = {}
    etapas = (
        (
            "sucupira_observatorio",
            lambda: sucupira_observatorio.executar(rede=rede_id, ies_filtro=sigla),
        ),
        ("openalex_ies", lambda: openalex_ies.executar(rede=rede_id, ies_filtro=sigla)),
        (
            "capes_dados_abertos",
            lambda: capes_dados_abertos.executar(rede=rede_id, ies_filtro=sigla),
        ),
    )
    for nome, fn in etapas:
        try:
            resultados[nome] = fn()
        except Exception as exc:
            _log.exception("[ingestao] Falha em %s (%s/%s): %s", nome, rede_id, sigla, exc)
            resultados[nome] = {"erro": str(exc)}
    return resultados


def enfileirar_coleta(
    db: Session,
    *,
    rede_id: str,
    modulo: str,
    ies: str | None = None,
    parametros: dict[str, Any] | None = None,
    solicitado_por: str | None = None,
    deduplicar: bool = False,
) -> FilaColetor:
    """Registra uma solicitação de coleta em `fila_coletores` para o contêiner worker."""
    rede_norm = rede_id.strip()
    mod_norm = modulo.strip()[:64]
    ies_norm = ies.strip().upper()[:64] if ies and ies.strip() else None

    if deduplicar:
        q = db.query(FilaColetor).filter(
            FilaColetor.rede_id == rede_norm,
            FilaColetor.modulo == mod_norm,
            FilaColetor.status == "pendente",
        )
        q = q.filter(FilaColetor.ies == ies_norm if ies_norm else FilaColetor.ies.is_(None))
        existente = q.first()
        if existente is not None:
            return existente

    job = FilaColetor(
        id=uuid.uuid4(),
        rede_id=rede_norm,
        modulo=mod_norm,
        ies=ies_norm,
        parametros=parametros or {},
        status="pendente",
        solicitado_por=solicitado_por.strip()[:255] if solicitado_por else None,
    )
    db.add(job)
    return job


def disparar_coleta_reativa(
    db: Session,
    *,
    rede_id: str,
    modulos: list[str] | tuple[str, ...],
    ies: str | None = None,
    motivo: str = "cadastro_reativo",
    commit: bool = False,
) -> list[FilaColetor]:
    """
    Enfileira de forma deduplicada e resiliente os coletores acionados pelo cadastro
    do dado mínimo necessário (consumidos continuamente pelo contêiner `qaleph_coletores`).
    """
    if not rede_id or not modulos:
        return []
    jobs: list[FilaColetor] = []
    try:
        with db.begin_nested():
            for mod in dict.fromkeys(str(m).strip() for m in modulos if m and str(m).strip()):
                jobs.append(
                    enfileirar_coleta(
                        db,
                        rede_id=rede_id,
                        modulo=mod,
                        ies=ies,
                        solicitado_por=motivo,
                        deduplicar=True,
                    )
                )
        if commit and jobs:
            db.commit()
    except Exception:
        _log.warning(
            "[ingestao] Não foi possível enfileirar coleta reativa (%s / %s): %s",
            rede_id,
            modulos,
            motivo,
            exc_info=True,
        )
        if commit:
            db.rollback()
        return []
    return jobs


def agendar_coleta_nova_ies(
    rede_id: str,
    ies: str,
    *,
    db: Session | None = None,
    solicitado_por: str | None = None,
) -> FilaColetor | threading.Thread | None:
    """
    Enfileira a coleta inicial da nova IES na tabela `fila_coletores` (consumida pelo
    contêiner `qaleph_coletores`). Se chamado sem `db`, usa thread daemon como fallback.
    """
    sigla = ies.strip().upper()
    if not sigla:
        return None
    if db is not None:
        job = enfileirar_coleta(
            db,
            rede_id=rede_id,
            modulo="nova_ies",
            ies=sigla,
            solicitado_por=solicitado_por or "cadastro_ies",
        )
        db.commit()
        return job

    if os.getenv("PYTEST_CURRENT_TEST") and os.getenv("QALEPH_FORCAR_COLETA_BG_TESTE") != "1":
        return None
    t = threading.Thread(
        target=executar_coleta_ies,
        kwargs={"rede_id": rede_id, "ies": sigla},
        daemon=True,
        name=f"coleta-ies-{rede_id}-{sigla}",
    )
    t.start()
    return t
