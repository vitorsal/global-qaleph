# -*- coding: utf-8 -*-
"""
producoes_service.py — Serviço e regras de negócio da dimensão Produção Intelectual e Tecnológica.
Modo de Acompanhamento e Gestão da Execução da Rede Aprovada (registros ilimitados).
"""

import math
import time
import uuid
from datetime import UTC, datetime
from typing import Any

from fastapi import HTTPException
from sqlalchemy import text
from sqlalchemy.orm import Session

from app.models import ProducaoIntelectual, PropriedadeIntelectual
from app.schemas.producoes import (
    EstatisticasProducoesResponse,
    ProducaoIntelectualCreate,
    ProducaoIntelectualUpdate,
    PropriedadeIntelectualCreate,
    PropriedadeIntelectualUpdate,
)
from app.services.filtros_service import _norm, aplicar_filtros_cruzados


def listar_producoes(
    db: Session,
    rede_id: str,
    fase_projeto: str | None = None,
    categoria: str | None = None,
    instituicao_id: str | None = None,
    tema_id: str | None = None,
    is_destaque_impacto: bool | None = None,
    possui_credito_capes: bool | None = None,
    ies: str | None = None,
    ano: int | None = None,
) -> list[ProducaoIntelectual]:
    """Lista produções intelectuais da rede com filtros opcionais."""
    query = db.query(ProducaoIntelectual).filter(ProducaoIntelectual.rede_id == rede_id)
    if fase_projeto:
        query = query.filter(ProducaoIntelectual.fase_projeto == fase_projeto.upper())
    if categoria:
        query = query.filter(ProducaoIntelectual.categoria == categoria.upper())
    if is_destaque_impacto is not None:
        query = query.filter(ProducaoIntelectual.is_destaque_impacto == is_destaque_impacto)
    if possui_credito_capes is not None:
        query = query.filter(ProducaoIntelectual.possui_credito_capes == possui_credito_capes)
    query = aplicar_filtros_cruzados(
        query,
        db,
        rede_id,
        ProducaoIntelectual,
        ies=ies or instituicao_id,
        tema_id=tema_id,
        ano=ano,
    )

    return query.order_by(
        ProducaoIntelectual.fase_projeto, ProducaoIntelectual.criado_em.desc()
    ).all()


def obter_producao(db: Session, rede_id: str, producao_id: uuid.UUID) -> ProducaoIntelectual:
    """Recupera uma produção intelectual pelo UUID."""
    p = (
        db.query(ProducaoIntelectual)
        .filter(
            ProducaoIntelectual.id == producao_id,
            ProducaoIntelectual.rede_id == rede_id,
        )
        .first()
    )
    if not p:
        raise HTTPException(
            status_code=404,
            detail=f"Produção intelectual '{producao_id}' não encontrada na rede '{rede_id}'.",
        )
    return p


def criar_producao(
    db: Session,
    rede_id: str,
    dados: ProducaoIntelectualCreate,
) -> ProducaoIntelectual:
    """
    Cadastra uma nova produção intelectual/tecnológica.
    Registros 100% livres e ilimitados por IES e Tema em modo de Acompanhamento e Gestão.
    """
    fase = (
        dados.fase_projeto.value
        if hasattr(dados.fase_projeto, "value")
        else str(dados.fase_projeto).upper()
    )
    categoria = (
        dados.categoria.value if hasattr(dados.categoria, "value") else str(dados.categoria).upper()
    )

    producao = ProducaoIntelectual(
        id=uuid.uuid4(),
        rede_id=rede_id,
        instituicao_id=dados.instituicao_id,
        tema_id=dados.tema_id,
        fase_projeto=fase,
        categoria=categoria,
        subtipo=dados.subtipo,
        titulo=dados.titulo,
        is_destaque_impacto=bool(dados.is_destaque_impacto),
        descricao=dados.descricao,
        resultados_obtidos_esperados=dados.resultados_obtidos_esperados,
        impactos_obtidos_esperados=dados.impactos_obtidos_esperados,
        agencias_fomentadoras=dados.agencias_fomentadoras,
        possui_credito_capes=bool(dados.possui_credito_capes),
        registrado_lattes_inpi=bool(dados.registrado_lattes_inpi),
        ano=dados.ano,
        doi=dados.doi,
        veiculo=dados.veiculo,
        issn_isbn=dados.issn_isbn,
        coautores_estrangeiros=dados.coautores_estrangeiros,
        paises_coautores=dados.paises_coautores,
        ppg_id=dados.ppg_id,
        arquivo_id=dados.arquivo_id,
        criado_em=datetime.now(UTC),
        atualizado_em=datetime.now(UTC),
    )
    db.add(producao)
    db.commit()
    db.refresh(producao)
    invalidar_cache_producoes(rede_id)
    return producao


def atualizar_producao(
    db: Session,
    rede_id: str,
    producao_id: uuid.UUID,
    dados: ProducaoIntelectualUpdate,
) -> ProducaoIntelectual:
    """Atualização cadastral de uma produção intelectual existente."""
    p = obter_producao(db, rede_id, producao_id)
    update_data = dados.model_dump(exclude_unset=True)

    for campo, valor in update_data.items():
        if hasattr(p, campo):
            if (
                campo == "fase_projeto"
                and valor is not None
                or campo == "categoria"
                and valor is not None
            ):
                valor = valor.value if hasattr(valor, "value") else str(valor).upper()
            setattr(p, campo, valor)

    p.atualizado_em = datetime.now(UTC)
    db.commit()
    db.refresh(p)
    invalidar_cache_producoes(rede_id)
    return p


def deletar_producao(db: Session, rede_id: str, producao_id: uuid.UUID) -> None:
    """Exclui uma produção intelectual."""
    p = obter_producao(db, rede_id, producao_id)
    db.delete(p)
    db.commit()
    invalidar_cache_producoes(rede_id)


def obter_estatisticas_producoes(
    db: Session,
    rede_id: str,
    ies: str | None = None,
    tema_id: str | None = None,
    ano: int | None = None,
) -> EstatisticasProducoesResponse:
    """
    Retorna métricas consolidadas agrupadas por fase do projeto, categoria,
    destaques de impacto e percentual de conformidade de crédito da CAPES.
    """
    query = db.query(ProducaoIntelectual).filter(ProducaoIntelectual.rede_id == rede_id)
    query = aplicar_filtros_cruzados(
        query, db, rede_id, ProducaoIntelectual, ies=ies, tema_id=tema_id, ano=ano
    )
    producoes = query.all()

    por_fase: dict[str, int] = {
        "DIAGNOSTICO_2017_2024": 0,
        "EXECUCAO_VIGENCIA": 0,
    }
    por_categoria: dict[str, int] = {
        "CIENTIFICA": 0,
        "TECNOLOGICA": 0,
        "IMPACTO_SOCIEDADE": 0,
        "DIVULGACAO": 0,
    }

    total_destaque_impacto = 0
    total_execucao = 0
    execucao_com_credito_capes = 0
    total_registrado_lattes_inpi = 0

    for p in producoes:
        # Contagem por fase
        por_fase[p.fase_projeto] = por_fase.get(p.fase_projeto, 0) + 1

        # Contagem por categoria
        por_categoria[p.categoria] = por_categoria.get(p.categoria, 0) + 1

        # Destaque de impacto
        if p.is_destaque_impacto:
            total_destaque_impacto += 1

        # Conformidade Lattes / INPI
        if p.registrado_lattes_inpi:
            total_registrado_lattes_inpi += 1

        # Auditoria da fase de execução
        if p.fase_projeto == "EXECUCAO_VIGENCIA":
            total_execucao += 1
            if p.possui_credito_capes:
                execucao_com_credito_capes += 1

    percentual_credito = (
        round((execucao_com_credito_capes / total_execucao * 100.0), 2)
        if total_execucao > 0
        else 0.0
    )

    return EstatisticasProducoesResponse(
        rede_id=rede_id,
        total_producoes=len(producoes),
        por_fase=por_fase,
        por_categoria=por_categoria,
        total_destaque_impacto=total_destaque_impacto,
        total_execucao=total_execucao,
        execucao_com_credito_capes=execucao_com_credito_capes,
        percentual_credito_capes_execucao=percentual_credito,
        total_registrado_lattes_inpi=total_registrado_lattes_inpi,
    )


_CACHE_CONSOLIDADO: dict[str, tuple[float, dict]] = {}
_CACHE_EVOLUCAO: dict[str, tuple[float, dict]] = {}
_CACHE_RESUMO_PAINEL: dict[str, tuple[float, dict]] = {}
CACHE_TTL_SEGUNDOS = 3600  # 1 hora em memória para respostas instantâneas (<1ms)


def invalidar_cache_producoes(rede_id: str | None = None):
    """Invalida caches em memória quando há escrita de produção."""
    if rede_id:
        _CACHE_CONSOLIDADO.pop(rede_id, None)
        _CACHE_EVOLUCAO.pop(rede_id, None)
        _CACHE_RESUMO_PAINEL.pop(rede_id, None)
    else:
        _CACHE_CONSOLIDADO.clear()
        _CACHE_EVOLUCAO.clear()
        _CACHE_RESUMO_PAINEL.clear()


def obter_resumo_painel(
    db: Session,
    rede_id: str,
    ies: str | None = None,
    tema_id: str | None = None,
    ano: int | None = None,
) -> dict:
    """Retorna contadores e métricas ultraleves de produção para o Painel Geral (substitui download de 44MB)."""
    ies_n = _norm(ies)
    tema_n = _norm(tema_id)
    sem_filtros = not ies_n and not tema_n and ano is None

    agora = time.time()
    if sem_filtros and rede_id in _CACHE_RESUMO_PAINEL:
        t, res = _CACHE_RESUMO_PAINEL[rede_id]
        if agora - t < CACHE_TTL_SEGUNDOS:
            return res

    conds = ["rede_id = :r", "colecao = 'producao_cientifica'"]
    params: dict[str, Any] = {"r": rede_id}
    if ies_n:
        conds.append("LOWER(TRIM(COALESCE(dados->>'ies', ''))) = :ies")
        params["ies"] = ies_n.lower()
    if tema_n:
        conds.append("LOWER(TRIM(COALESCE(dados->>'tema', ''))) = :tema")
        params["tema"] = tema_n.lower()
    if ano is not None:
        conds.append("(dados->>'ano')::int = :ano")
        params["ano"] = int(ano)

    where_sql = " AND ".join(conds)
    query = text(f"""
        SELECT
            COUNT(*) as detectadas,
            COUNT(*) FILTER (WHERE dados->>'status' = 'validado' OR dados->>'status' IS NULL) as validadas,
            COUNT(*) FILTER (WHERE dados->>'coautoria_internacional' IN ('true', 't', '1') OR dados->>'coautoria' = 'internacional') as coautoria_intl,
            COUNT(*) FILTER (WHERE dados->>'cita_capes' IN ('true', 't', '1', 'cita')) as citam_capes,
            COUNT(*) FILTER (WHERE dados->>'cita_capes' IN ('false', 'f', '0', 'nao_cita')) as sem_citacao,
            COUNT(*) FILTER (WHERE dados->>'tipo' = 'artigo' OR dados->>'tipo' IS NULL) as tipo_artigo,
            COUNT(*) FILTER (WHERE dados->>'tipo' = 'livro') as tipo_livro,
            COUNT(*) FILTER (WHERE dados->>'tipo' = 'capitulo') as tipo_capitulo,
            COUNT(*) FILTER (WHERE dados->>'tipo' IN ('trabalho_evento', 'anais')) as tipo_trabalho_evento,
            COUNT(*) FILTER (WHERE dados->>'tipo' = 'tecnica') as tipo_tecnica,
            COUNT(*) FILTER (WHERE dados->>'tipo' NOT IN ('artigo', 'livro', 'capitulo', 'trabalho_evento', 'anais', 'tecnica') AND dados->>'tipo' IS NOT NULL) as tipo_outro
        FROM colecoes_documentos
        WHERE {where_sql};
    """)
    row = db.execute(query, params).fetchone()
    if not row:
        res = {
            "detectadas": 0,
            "validadas": 0,
            "coautoria_intl": 0,
            "citam_capes": 0,
            "sem_citacao": 0,
            "tipos": {
                "artigo": 0,
                "livro": 0,
                "capitulo": 0,
                "trabalho_evento": 0,
                "tecnica": 0,
                "outro": 0,
            },
        }
    else:
        res = {
            "detectadas": int(row.detectadas or 0),
            "validadas": int(row.validadas or 0),
            "coautoria_intl": int(row.coautoria_intl or 0),
            "citam_capes": int(row.citam_capes or 0),
            "sem_citacao": int(row.sem_citacao or 0),
            "tipos": {
                "artigo": int(row.tipo_artigo or 0),
                "livro": int(row.tipo_livro or 0),
                "capitulo": int(row.tipo_capitulo or 0),
                "trabalho_evento": int(row.tipo_trabalho_evento or 0),
                "tecnica": int(row.tipo_tecnica or 0),
                "outro": int(row.tipo_outro or 0),
            },
        }

    _CACHE_RESUMO_PAINEL[rede_id] = (agora, res)
    return res


def obter_consolidado_diagnostico(
    db: Session,
    rede_id: str,
    ies: str | None = None,
    tema_id: str | None = None,
    ano: int | None = None,
) -> dict:
    """Retorna a tabela consolidada de evidências da linha de base (2017-2024) por IES."""
    ies_n = _norm(ies)
    tema_n = _norm(tema_id)
    sem_filtros = not ies_n and not tema_n and ano is None

    agora = time.time()
    if sem_filtros and rede_id in _CACHE_CONSOLIDADO:
        t, cache_res = _CACHE_CONSOLIDADO[rede_id]
        if agora - t < CACHE_TTL_SEGUNDOS:
            return cache_res

    p_conds = ["rede_id = :r", "colecao = 'producao_cientifica'", "(dados->>'ano')::int >= 2017"]
    d_conds = ["rede_id = :r", "colecao = 'diagnostico'"]
    params: dict[str, Any] = {"r": rede_id}
    if ies_n:
        p_conds.append("LOWER(TRIM(COALESCE(dados->>'ies', ''))) = :ies")
        d_conds.append("LOWER(TRIM(doc_id)) = :ies")
        params["ies"] = ies_n.lower()
    if tema_n:
        p_conds.append("LOWER(TRIM(COALESCE(dados->>'tema', ''))) = :tema")
        params["tema"] = tema_n.lower()
    if ano is not None:
        p_conds.append("(dados->>'ano')::int = :ano")
        params["ano"] = int(ano)

    p_where = " AND ".join(p_conds)
    d_where = " AND ".join(d_conds)
    query = text(f"""
        SELECT
            d.sigla as ies,
            COALESCE(d.nome, d.sigla) as nome,
            COALESCE(d.papel, 'Associada') as papel,
            COALESCE(p.total, 0) as total,
            COALESCE(p.coautoria_int, 0) as coautoria_int,
            COALESCE(p.veiculo_int, 0) as veiculo_int,
            COALESCE(d.nota_base, 0) as nota_base
        FROM (
            SELECT
                doc_id as sigla,
                dados->>'nome' as nome,
                dados->>'papel' as papel,
                (dados->'base'->>5)::int as nota_base,
                (dados->>'ordem')::int as ordem
            FROM colecoes_documentos
            WHERE {d_where}
        ) d
        LEFT JOIN (
            SELECT
                dados->>'ies' as ies,
                COUNT(*) as total,
                COUNT(*) FILTER (WHERE (dados->>'coautoria_internacional')::boolean = true) as coautoria_int,
                COUNT(*) FILTER (WHERE (dados->>'veiculo_internacional')::boolean = true) as veiculo_int
            FROM colecoes_documentos
            WHERE {p_where}
            GROUP BY dados->>'ies'
        ) p ON d.sigla = p.ies
        ORDER BY COALESCE(p.total, 0) DESC;
    """)

    rows = db.execute(query, params).fetchall()

    total_geral = 0
    total_coautoria = 0
    total_veiculo = 0
    itens = []

    for r in rows:
        tot = int(r.total)
        coaut = int(r.coautoria_int)
        veic = int(r.veiculo_int)
        total_geral += tot
        total_coautoria += coaut
        total_veiculo += veic

        pct_coaut = round((coaut / tot * 100.0), 1) if tot > 0 else 0.0
        pct_veic = round((veic / tot * 100.0), 1) if tot > 0 else 0.0

        itens.append(
            {
                "ies": r.ies,
                "nome": r.nome,
                "papel": r.papel,
                "total": tot,
                "coautoria_int": coaut,
                "pct_coautoria": pct_coaut,
                "veiculo_int": veic,
                "pct_veiculo": pct_veic,
                "nota_base": int(r.nota_base),
            }
        )

    pct_coaut_geral = round((total_coautoria / total_geral * 100.0), 1) if total_geral > 0 else 0.0
    pct_veic_geral = round((total_veiculo / total_geral * 100.0), 1) if total_geral > 0 else 0.0

    resultado = {
        "rede_id": rede_id,
        "periodo": "2017 a 2026+",
        "total_geral": total_geral,
        "total_coautoria": total_coautoria,
        "pct_coautoria_geral": pct_coaut_geral,
        "total_veiculo": total_veiculo,
        "pct_veiculo_geral": pct_veic_geral,
        "itens": itens,
    }
    _CACHE_CONSOLIDADO[rede_id] = (agora, resultado)
    return resultado


def listar_artigos_scopus(
    db: Session,
    rede_id: str,
    pagina: int = 1,
    limite: int = 15,
    ies: str | None = None,
    tema_id: str | None = None,
    ano: str | None = None,
    coautoria_int: bool | None = None,
    busca: str | None = None,
) -> dict:
    """Retorna lista paginada e filtrada de artigos Scopus da coleção semi-estruturada."""
    offset = max(0, (pagina - 1) * limite)
    filtros = ["rede_id = :r", "colecao = 'producao_cientifica'"]
    params: dict[str, Any] = {"r": rede_id, "lim": limite, "off": offset}

    if ies and ies.strip() and ies.strip().lower() != "todas":
        ies_parts = [x.strip() for x in ies.split(",") if x.strip()]
        if len(ies_parts) == 1:
            filtros.append("dados->>'ies' = :ies")
            params["ies"] = ies_parts[0]
        elif len(ies_parts) > 1:
            placeholders = ", ".join(f":ies_{idx}" for idx in range(len(ies_parts)))
            filtros.append(f"dados->>'ies' IN ({placeholders})")
            for idx, val in enumerate(ies_parts):
                params[f"ies_{idx}"] = val

    if ano and ano.strip() and ano.strip().lower() != "todos":
        filtros.append("dados->>'ano' = :ano")
        params["ano"] = ano.strip()

    if tema_id and tema_id.strip() and tema_id.strip().lower() not in ("todos", "todas"):
        filtros.append("(dados->>'tema' = :tema_id OR dados->>'tema_id' = :tema_id)")
        params["tema_id"] = tema_id.strip()

    if coautoria_int is not None:
        filtros.append("(dados->>'coautoria_internacional')::boolean = :coaut")
        params["coaut"] = coautoria_int

    if busca and busca.strip():
        filtros.append("dados->>'titulo' ILIKE :busca")
        params["busca"] = f"%{busca.strip()}%"

    where_clause = " AND ".join(filtros)

    count_sql = text(f"SELECT COUNT(*) FROM colecoes_documentos WHERE {where_clause}")
    total = db.execute(count_sql, params).scalar() or 0

    data_sql = text(f"""
        SELECT
            doc_id,
            dados->>'titulo' as titulo,
            COALESCE(dados->>'fonte', dados->>'veiculo', dados->>'periodico') as veiculo,
            dados->>'ies' as ies,
            dados->>'ano' as ano,
            COALESCE((dados->>'coautoria_internacional')::boolean, false) as coautoria_internacional,
            COALESCE((dados->>'veiculo_internacional')::boolean, false) as veiculo_internacional,
            dados->>'doi' as doi,
            dados->>'link' as link
        FROM colecoes_documentos
        WHERE {where_clause}
        ORDER BY (dados->>'ano')::int DESC, doc_id
        LIMIT :lim OFFSET :off
    """)
    rows = db.execute(data_sql, params).fetchall()

    total_paginas = math.ceil(total / limite) if total > 0 else 1

    artigos = [
        {
            "id": r.doc_id,
            "titulo": r.titulo or "Sem título",
            "veiculo": r.veiculo or "—",
            "ies": r.ies or "—",
            "ano": r.ano or "—",
            "coautoria_internacional": r.coautoria_internacional,
            "veiculo_internacional": r.veiculo_internacional,
            "doi": r.doi,
            "link": r.link or (f"https://doi.org/{r.doi}" if r.doi else None),
        }
        for r in rows
    ]

    return {
        "total": total,
        "pagina": pagina,
        "limite": limite,
        "total_paginas": total_paginas,
        "artigos": artigos,
    }


def obter_evolucao_anual(
    db: Session,
    rede_id: str,
    ies: str | None = None,
    tema_id: str | None = None,
    ano: int | None = None,
) -> dict:
    """Retorna a evolução anual (2017 a 2024) da produção e indicadores da D6 para a rede e por IES."""
    ies_n = _norm(ies)
    tema_n = _norm(tema_id)
    sem_filtros = not ies_n and not tema_n and ano is None

    agora = time.time()
    if sem_filtros and rede_id in _CACHE_EVOLUCAO:
        t, cache_res = _CACHE_EVOLUCAO[rede_id]
        if agora - t < CACHE_TTL_SEGUNDOS:
            return cache_res

    conds = ["rede_id = :r", "colecao = 'producao_cientifica'", "(dados->>'ano')::int >= 2017"]
    params: dict[str, Any] = {"r": rede_id}
    if ies_n:
        conds.append("LOWER(TRIM(COALESCE(dados->>'ies', ''))) = :ies")
        params["ies"] = ies_n.lower()
    if tema_n:
        conds.append("LOWER(TRIM(COALESCE(dados->>'tema', ''))) = :tema")
        params["tema"] = tema_n.lower()
    if ano is not None:
        conds.append("(dados->>'ano')::int = :ano")
        params["ano"] = int(ano)

    where_sql = " AND ".join(conds)
    query = text(f"""
        SELECT
            COALESCE(dados->>'ies', 'Desconhecido') as ies,
            dados->>'ano' as ano,
            COUNT(*) as total,
            COUNT(*) FILTER (WHERE (dados->>'coautoria_internacional')::boolean = true) as coaut_int,
            COUNT(*) FILTER (WHERE (dados->>'veiculo_internacional')::boolean = true) as veic_int
        FROM colecoes_documentos
        WHERE {where_sql}
        GROUP BY dados->>'ies', dados->>'ano'
        ORDER BY (dados->>'ano')::int ASC;
    """)
    rows = db.execute(query, params).fetchall()

    def calc_nota(total, coaut, veic):
        if total <= 0:
            return 0.0, 0.0, 0
        taxa_v = veic / total
        taxa_c = coaut / total
        nota = min(100, round((taxa_v * 40.0) + ((taxa_c / 0.50) * 60.0)))
        return round(taxa_c * 100.0, 1), round(taxa_v * 100.0, 1), nota

    totais_ano: dict[str, dict] = {}
    por_ies: dict[str, dict[str, dict]] = {}
    anos_set = set()

    for r in rows:
        ano = str(r.ano)
        ies = str(r.ies)
        tot = int(r.total)
        coaut = int(r.coaut_int)
        veic = int(r.veic_int)
        anos_set.add(ano)

        if ano not in totais_ano:
            totais_ano[ano] = {"ano": ano, "total": 0, "coaut_int": 0, "veic_int": 0}
        totais_ano[ano]["total"] += tot
        totais_ano[ano]["coaut_int"] += coaut
        totais_ano[ano]["veic_int"] += veic

        if ies not in por_ies:
            por_ies[ies] = {}
        por_ies[ies][ano] = {"ano": ano, "total": tot, "coaut_int": coaut, "veic_int": veic}

    anos_ordenados = sorted(anos_set, key=lambda x: int(x))

    rede_geral = []
    for ano in anos_ordenados:
        d = totais_ano.get(ano, {"ano": ano, "total": 0, "coaut_int": 0, "veic_int": 0})
        pct_c, pct_v, nota = calc_nota(d["total"], d["coaut_int"], d["veic_int"])
        rede_geral.append(
            {
                "ano": ano,
                "total": d["total"],
                "coautoria_int": d["coaut_int"],
                "pct_coautoria": pct_c,
                "veiculo_int": d["veic_int"],
                "pct_veiculo": pct_v,
                "nota_d6": nota,
            }
        )

    por_ies_formatado = {}
    for ies, anos_dict in por_ies.items():
        lista_ies = []
        for ano in anos_ordenados:
            d = anos_dict.get(ano, {"ano": ano, "total": 0, "coaut_int": 0, "veic_int": 0})
            pct_c, pct_v, nota = calc_nota(d["total"], d["coaut_int"], d["veic_int"])
            lista_ies.append(
                {
                    "ano": ano,
                    "total": d["total"],
                    "coautoria_int": d["coaut_int"],
                    "pct_coautoria": pct_c,
                    "veiculo_int": d["veic_int"],
                    "pct_veiculo": pct_v,
                    "nota_d6": nota,
                }
            )
        por_ies_formatado[ies] = lista_ies

    resultado = {
        "rede_id": rede_id,
        "periodo": "2017 a 2026+",
        "anos": anos_ordenados,
        "rede_geral": rede_geral,
        "por_ies": por_ies_formatado,
    }
    _CACHE_EVOLUCAO[rede_id] = (agora, resultado)
    return resultado


# ── Propriedade Intelectual (propriedade_intelectual) ──────────────────────────


def listar_propriedade_intelectual(
    db: Session,
    rede_id: str,
    ies: str | None = None,
    tema_id: str | None = None,
    ano: int | None = None,
) -> list[PropriedadeIntelectual]:
    """Lista ativos de propriedade intelectual da rede."""
    query = db.query(PropriedadeIntelectual).filter(
        PropriedadeIntelectual.rede_id == rede_id
    )
    query = aplicar_filtros_cruzados(
        query, db, rede_id, PropriedadeIntelectual, ies=ies, tema_id=tema_id, ano=ano
    )
    return query.order_by(PropriedadeIntelectual.criado_em.desc()).all()


def obter_propriedade_intelectual(
    db: Session, rede_id: str, pi_id: uuid.UUID
) -> PropriedadeIntelectual:
    """Obtém um ativo de propriedade intelectual pelo ID."""
    reg = (
        db.query(PropriedadeIntelectual)
        .filter(
            PropriedadeIntelectual.id == pi_id,
            PropriedadeIntelectual.rede_id == rede_id,
        )
        .first()
    )
    if not reg:
        raise HTTPException(
            status_code=404, detail="Registro de propriedade intelectual não encontrado."
        )
    return reg


def criar_propriedade_intelectual(
    db: Session, rede_id: str, dados: PropriedadeIntelectualCreate
) -> PropriedadeIntelectual:
    """Cria novo ativo na tabela propriedade_intelectual."""
    payload = dados.model_dump()
    if payload.get("ano") is None and payload.get("data_deposito") is not None:
        payload["ano"] = payload["data_deposito"].year
    reg = PropriedadeIntelectual(rede_id=rede_id, **payload)
    db.add(reg)
    db.commit()
    db.refresh(reg)
    return reg


def atualizar_propriedade_intelectual(
    db: Session,
    rede_id: str,
    pi_id: uuid.UUID,
    dados: PropriedadeIntelectualUpdate,
) -> PropriedadeIntelectual:
    """Atualiza parcialmente um ativo de propriedade intelectual."""
    reg = obter_propriedade_intelectual(db, rede_id, pi_id)
    for k, v in dados.model_dump(exclude_unset=True).items():
        setattr(reg, k, v)
    reg.atualizado_em = datetime.now(UTC)
    db.commit()
    db.refresh(reg)
    return reg


def remover_propriedade_intelectual(
    db: Session, rede_id: str, pi_id: uuid.UUID
) -> None:
    """Remove um ativo de propriedade intelectual."""
    reg = obter_propriedade_intelectual(db, rede_id, pi_id)
    db.delete(reg)
    db.commit()
