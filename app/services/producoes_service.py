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
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.models import ProducaoIntelectual, PropriedadeIntelectual
from app.schemas.producoes import (
    CotaProducaoItem,
    CotasAnexoIIResponse,
    EstatisticasProducoesResponse,
    ProducaoIntelectualCreate,
    ProducaoIntelectualUpdate,
    PropriedadeIntelectualCreate,
    PropriedadeIntelectualUpdate,
    _validar_tipo_subtipo_producao,
)
from app.services.filtros_service import _norm, aplicar_filtros_cruzados


def _commit_producao(db: Session) -> None:
    """Persiste alterações de produção traduzindo violações de constraint em HTTP 422."""
    try:
        db.commit()
    except IntegrityError as exc:
        db.rollback()
        msg = str(getattr(exc, "orig", exc))
        if "ck_producoes_criterio_d6" in msg:
            detail = "Produção exige publicação em veículo internacional ou coautoria com pesquisador estrangeiro."
        elif "ck_producoes_credito_capes_execucao" in msg:
            detail = "Produções na fase de Execução da Vigência exigem menção de apoio à CAPES (Código 001)."
        elif "ck_producoes_subtipo" in msg or "ck_producoes_tipo_manual" in msg:
            detail = "Tipo oficial ou subtipo inválido para o Manual 6.2.5."
        elif "fk_producoes_intelectuais_ppg_id" in msg:
            detail = "Programa de Pós-Graduação (PPG) não encontrado no catálogo da rede."
        elif "fk_producoes_intelectuais_tema_id" in msg:
            detail = "Tema estratégico não encontrado na rede."
        elif "fk_producoes_intelectuais_instituicao_id" in msg:
            detail = "Instituição (IES) não encontrada no diagnóstico da rede."
        else:
            detail = "Dados inválidos para cadastro da produção intelectual."
        raise HTTPException(status_code=422, detail=detail) from exc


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
    fonte_dados: str | None = None,
    limite: int | None = None,
) -> list[ProducaoIntelectual]:
    """Lista produções intelectuais da rede com filtros opcionais."""
    query = db.query(ProducaoIntelectual).filter(ProducaoIntelectual.rede_id == rede_id)
    if fase_projeto:
        query = query.filter(ProducaoIntelectual.fase_projeto == fase_projeto.upper())
    if categoria:
        query = query.filter(ProducaoIntelectual.categoria == categoria.upper())
    if fonte_dados:
        query = query.filter(ProducaoIntelectual.fonte_dados == fonte_dados.strip().lower())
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

    query = query.order_by(ProducaoIntelectual.fase_projeto, ProducaoIntelectual.criado_em.desc())
    if limite is not None:
        query = query.limit(limite)
    return query.all()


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


def _validar_limite_destaques(
    db: Session, rede_id: str, instituicao_id: str, excluir_id: uuid.UUID | None = None
) -> None:
    """Trava de no máximo 3 destaques de impacto por IES e teto global 3 × IES (DIM-08)."""
    from app.models.rede import DiagnosticoIes

    def _contar(*filtros) -> int:
        q = db.query(ProducaoIntelectual).filter(
            ProducaoIntelectual.rede_id == rede_id,
            ProducaoIntelectual.is_destaque_impacto.is_(True),
            *filtros,
        )
        if excluir_id is not None:
            q = q.filter(ProducaoIntelectual.id != excluir_id)
        return q.count()

    if _contar(ProducaoIntelectual.instituicao_id == instituicao_id) >= 3:
        raise HTTPException(
            status_code=422,
            detail="Limite de 3 destaques de impacto por IES atingido (FAQ III P28 / DIM-08).",
        )
    qtd_ies = max(db.query(DiagnosticoIes).filter(DiagnosticoIes.rede_id == rede_id).count(), 4)
    if _contar() >= 3 * qtd_ies:
        raise HTTPException(
            status_code=422,
            detail=f"Teto global de {3 * qtd_ies} destaques de impacto da rede atingido (DIM-08).",
        )


def _espelhar_na_d7(db: Session, producao: ProducaoIntelectual) -> None:
    from app.services.impacto_service import espelhar_producao_d6

    espelhar_producao_d6(db, producao)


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

    if dados.is_destaque_impacto:
        _validar_limite_destaques(db, rede_id, dados.instituicao_id)

    tipo_manual = (
        dados.tipo_manual.value
        if hasattr(dados.tipo_manual, "value")
        else (str(dados.tipo_manual).strip().upper() if dados.tipo_manual else None)
    )
    ppg_id = str(dados.ppg_id).strip() if dados.ppg_id and str(dados.ppg_id).strip() else None

    from app.services.filtros_service import resolver_tema_id

    tema_uuid = resolver_tema_id(db, rede_id, dados.tema_id, obrigatorio=True)

    producao = ProducaoIntelectual(
        id=uuid.uuid4(),
        rede_id=rede_id,
        instituicao_id=dados.instituicao_id,
        tema_id=tema_uuid,
        fase_projeto=fase,
        categoria=categoria,
        tipo_manual=tipo_manual,
        subtipo=dados.subtipo,
        titulo=dados.titulo,
        is_veiculo_internacional=bool(dados.is_veiculo_internacional),
        pais_veiculo=dados.pais_veiculo,
        is_destaque_impacto=bool(dados.is_destaque_impacto),
        descricao=dados.descricao,
        resultados_obtidos_esperados=dados.resultados_obtidos_esperados,
        impactos_obtidos_esperados=dados.impactos_obtidos_esperados,
        agencias_fomentadoras=dados.agencias_fomentadoras,
        possui_credito_capes=bool(dados.possui_credito_capes),
        texto_credito_capes=dados.texto_credito_capes,
        registrado_lattes_inpi=bool(dados.registrado_lattes_inpi),
        ano=dados.ano,
        doi=dados.doi,
        veiculo=dados.veiculo,
        issn_isbn=dados.issn_isbn,
        coautores_estrangeiros=dados.coautores_estrangeiros,
        paises_coautores=dados.paises_coautores,
        ppg_id=ppg_id,
        parceiro_id=dados.parceiro_id,
        arquivo_id=dados.arquivo_id,
        criado_em=datetime.now(UTC),
        atualizado_em=datetime.now(UTC),
    )
    db.add(producao)
    db.flush()
    _espelhar_na_d7(db, producao)
    _commit_producao(db)
    db.refresh(producao)
    if producao.categoria == "CIENTIFICA" and producao.doi:
        from app.core.events import dispatch

        dispatch(
            db,
            rede_id,
            "producao_cientifica",
            str(producao.id),
            None,
            {
                "id": str(producao.id),
                "categoria": producao.categoria,
                "titulo": producao.titulo,
                "ano": producao.ano,
                "doi": producao.doi,
                "veiculo": producao.veiculo,
                "fonte": producao.veiculo,
                "periodico": producao.veiculo,
            },
        )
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
    if "tema_id" in update_data and update_data["tema_id"] is not None:
        from app.services.filtros_service import resolver_tema_id

        update_data["tema_id"] = resolver_tema_id(
            db, rede_id, update_data["tema_id"], obrigatorio=True
        )

    for campo, valor in update_data.items():
        if hasattr(p, campo):
            if campo in ("fase_projeto", "categoria", "tipo_manual") and valor is not None:
                valor = valor.value if hasattr(valor, "value") else str(valor).upper()
            elif campo == "ppg_id":
                valor = str(valor).strip() if valor and str(valor).strip() else None
            setattr(p, campo, valor)

    try:
        _validar_tipo_subtipo_producao(p.tipo_manual, p.subtipo)
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc

    p.atualizado_em = datetime.now(UTC)

    if p.fase_projeto == "EXECUCAO_VIGENCIA" and p.is_destaque_impacto:
        _validar_limite_destaques(db, rede_id, p.instituicao_id, excluir_id=p.id)

    if p.fase_projeto == "DIAGNOSTICO_2017_2024" and (
        p.tipo_manual is not None or p.is_destaque_impacto
    ):
        from app.models.rede import DiagnosticoIes
        from app.schemas.producoes import validar_cotas_producao_anexo_ii

        qtd_ies = db.query(DiagnosticoIes).filter(DiagnosticoIes.rede_id == rede_id).count()
        base_q = db.query(ProducaoIntelectual).filter(
            ProducaoIntelectual.rede_id == rede_id,
            ProducaoIntelectual.fase_projeto == "DIAGNOSTICO_2017_2024",
            ProducaoIntelectual.id != p.id,
        )
        total_tema_ies = base_q.filter(
            ProducaoIntelectual.instituicao_id == p.instituicao_id,
            ProducaoIntelectual.tema_id == p.tema_id,
            ProducaoIntelectual.is_destaque_impacto.is_(False),
        ).count()
        total_amostra_rede = base_q.filter(
            ProducaoIntelectual.is_destaque_impacto.is_(False)
        ).count()
        total_destaques_ies = base_q.filter(
            ProducaoIntelectual.instituicao_id == p.instituicao_id,
            ProducaoIntelectual.is_destaque_impacto.is_(True),
        ).count()
        total_destaques_rede = base_q.filter(
            ProducaoIntelectual.is_destaque_impacto.is_(True)
        ).count()
        try:
            validar_cotas_producao_anexo_ii(
                qtd_ies=qtd_ies,
                total_tema_ies=total_tema_ies,
                total_amostra_rede=total_amostra_rede,
                total_destaques_ies=total_destaques_ies,
                total_destaques_rede=total_destaques_rede,
                is_destaque_impacto=bool(p.is_destaque_impacto),
            )
        except ValueError as exc:
            raise HTTPException(status_code=422, detail=str(exc)) from exc

    db.flush()
    _espelhar_na_d7(db, p)
    _commit_producao(db)
    db.refresh(p)
    if p.categoria == "CIENTIFICA" and p.doi:
        from app.core.events import dispatch

        dispatch(
            db,
            rede_id,
            "producao_cientifica",
            str(p.id),
            None,
            {
                "id": str(p.id),
                "categoria": p.categoria,
                "titulo": p.titulo,
                "ano": p.ano,
                "doi": p.doi,
                "veiculo": p.veiculo,
                "fonte": p.veiculo,
                "periodico": p.veiculo,
            },
        )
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
_CACHE_TABELAS_SCOPUS: dict[str, tuple[float, dict]] = {}
_CACHE_COMPARATIVO_BASES: dict[str, tuple[float, dict]] = {}
_CACHE_DISTRIBUICAO: dict[str, tuple[float, dict]] = {}
CACHE_TTL_SEGUNDOS = 3600  # 1 hora em memória para respostas instantâneas (<1ms)


def invalidar_cache_producoes(rede_id: str | None = None):
    """Invalida caches em memória quando há escrita de produção."""
    if rede_id:
        _CACHE_CONSOLIDADO.pop(rede_id, None)
        _CACHE_EVOLUCAO.pop(rede_id, None)
        _CACHE_RESUMO_PAINEL.pop(rede_id, None)
        _CACHE_TABELAS_SCOPUS.pop(rede_id, None)
        _CACHE_COMPARATIVO_BASES.pop(rede_id, None)
        _CACHE_DISTRIBUICAO.pop(rede_id, None)
    else:
        _CACHE_CONSOLIDADO.clear()
        _CACHE_EVOLUCAO.clear()
        _CACHE_RESUMO_PAINEL.clear()
        _CACHE_TABELAS_SCOPUS.clear()
        _CACHE_COMPARATIVO_BASES.clear()
        _CACHE_DISTRIBUICAO.clear()


# Expressões SQL sobre `producoes_intelectuais` (alias p) usadas nos agregados.
# Coautoria estrangeira comprovada: nomes informados ou ao menos um país ≠ BR.
_SQL_COAUT = (
    "(NULLIF(TRIM(COALESCE(p.coautores_estrangeiros, '')), '') IS NOT NULL "
    "OR (p.paises_coautores IS NOT NULL AND NOT (p.paises_coautores <@ ARRAY['BR']::varchar[])))"
)
_SQL_VEIC = "COALESCE(p.is_veiculo_internacional, false)"
_SQL_SEM_EVID = f"(NOT {_SQL_VEIC} AND NOT {_SQL_COAUT})"

PESO_VEICULO = 40.0
PESO_COAUTORIA = 60.0
META_OCDE_COAUTORIA = 0.50


def calcular_nota_d6(total: int, coaut: int, veic: int) -> dict:
    """Nota D6 (0–100) = veículo internacional (até 40) + coautoria normalizada pela meta OCDE (até 60).

    A coautoria atinge os 60 pontos ao chegar à meta de 50%; acima disso o componente não cresce.
    """
    if not total or total <= 0:
        return {
            "pct_coautoria": 0.0,
            "pct_veiculo": 0.0,
            "pts_coautoria": 0.0,
            "pts_veiculo": 0.0,
            "nota": 0,
        }
    taxa_c = coaut / total
    taxa_v = veic / total
    pts_c = min(PESO_COAUTORIA, (taxa_c / META_OCDE_COAUTORIA) * PESO_COAUTORIA)
    pts_v = taxa_v * PESO_VEICULO
    return {
        "pct_coautoria": round(taxa_c * 100.0, 1),
        "pct_veiculo": round(taxa_v * 100.0, 1),
        "pts_coautoria": round(pts_c, 1),
        "pts_veiculo": round(pts_v, 1),
        "nota": int(round(min(100.0, pts_c + pts_v))),
    }


_SQL_TIPO = "LOWER(COALESCE(NULLIF(TRIM(p.subtipo), ''), 'artigo'))"


def _filtros_producoes(
    rede_id: str,
    ies_n: str | None,
    tema_n: str | None,
    ano: Any,
    desde_2017: bool | str = False,
    *,
    db: Session | None = None,
) -> tuple[str, dict[str, Any]]:
    conds = ["p.rede_id = :r"]
    params: dict[str, Any] = {"r": rede_id}
    if desde_2017 == "com_sem_ano":
        conds.append("(p.ano IS NULL OR p.ano >= 2017)")
    elif desde_2017:
        conds.append("p.ano >= 2017")
    if ies_n:
        conds.append("LOWER(TRIM(COALESCE(p.instituicao_id, ''))) = :ies")
        params["ies"] = ies_n.lower()
    if tema_n:
        from app.services.filtros_service import buscar_tema_por_ref, parse_uuid

        tema_obj = buscar_tema_por_ref(db, rede_id, tema_n) if db is not None else None
        tema_uuid = tema_obj.id if tema_obj else parse_uuid(tema_n)
        if tema_uuid is not None:
            conds.append("p.tema_id = :tema")
            params["tema"] = tema_uuid
        else:
            conds.append("1 = 0")
    if ano is not None:
        conds.append("p.ano = :ano")
        params["ano"] = int(ano)
    return " AND ".join(conds), params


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

    where_sql, params = _filtros_producoes(rede_id, ies_n, tema_n, ano, db=db)
    query = text(f"""
        SELECT
            COUNT(*) as detectadas,
            COUNT(*) as validadas,
            COUNT(*) FILTER (WHERE {_SQL_COAUT}) as coautoria_intl,
            COUNT(*) FILTER (WHERE p.possui_credito_capes IS TRUE) as citam_capes,
            COUNT(*) FILTER (WHERE p.possui_credito_capes IS NOT TRUE) as sem_citacao,
            COUNT(*) FILTER (WHERE {_SQL_TIPO} = 'artigo') as tipo_artigo,
            COUNT(*) FILTER (WHERE {_SQL_TIPO} = 'livro') as tipo_livro,
            COUNT(*) FILTER (WHERE {_SQL_TIPO} = 'capitulo') as tipo_capitulo,
            COUNT(*) FILTER (WHERE {_SQL_TIPO} IN ('trabalho_evento', 'anais')) as tipo_trabalho_evento,
            COUNT(*) FILTER (WHERE {_SQL_TIPO} = 'tecnica') as tipo_tecnica,
            COUNT(*) FILTER (WHERE {_SQL_TIPO} NOT IN ('artigo', 'livro', 'capitulo', 'trabalho_evento', 'anais', 'tecnica')) as tipo_outro
        FROM producoes_intelectuais p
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

    # Produções sem ano continuam na amostra (aparecem como pendência "sem ano").
    p_where, params = _filtros_producoes(
        rede_id, ies_n, tema_n, ano, desde_2017="com_sem_ano", db=db
    )
    d_where = "d.rede_id = :r" + (" AND LOWER(TRIM(d.ies)) = :ies" if ies_n else "")
    query = text(f"""
        SELECT
            d.ies as ies,
            COALESCE(d.nome_completo, d.ies) as nome,
            COALESCE(d.papel, 'associada') as papel,
            COALESCE(agg.total, 0) as total,
            COALESCE(agg.coautoria_int, 0) as coautoria_int,
            COALESCE(agg.veiculo_int, 0) as veiculo_int,
            COALESCE(agg.destaques, 0) as destaques,
            COALESCE(agg.sem_evidencia, 0) as sem_evidencia,
            COALESCE(agg.sem_ano, 0) as sem_ano,
            COALESCE(agg.execucao, 0) as execucao,
            COALESCE(agg.execucao_credito, 0) as execucao_credito
        FROM diagnostico_ies d
        LEFT JOIN (
            SELECT
                p.instituicao_id as ies,
                COUNT(*) as total,
                COUNT(*) FILTER (WHERE {_SQL_COAUT}) as coautoria_int,
                COUNT(*) FILTER (WHERE {_SQL_VEIC}) as veiculo_int,
                COUNT(*) FILTER (WHERE p.is_destaque_impacto) as destaques,
                COUNT(*) FILTER (WHERE {_SQL_SEM_EVID}) as sem_evidencia,
                COUNT(*) FILTER (WHERE p.ano IS NULL) as sem_ano,
                COUNT(*) FILTER (WHERE p.fase_projeto = 'EXECUCAO_VIGENCIA') as execucao,
                COUNT(*) FILTER (WHERE p.fase_projeto = 'EXECUCAO_VIGENCIA' AND p.possui_credito_capes) as execucao_credito
            FROM producoes_intelectuais p
            WHERE {p_where}
            GROUP BY p.instituicao_id
        ) agg ON d.ies = agg.ies
        WHERE {d_where}
        ORDER BY COALESCE(agg.total, 0) DESC, d.ies;
    """)

    rows = db.execute(query, params).fetchall()

    somas = dict.fromkeys(
        (
            "total",
            "coautoria_int",
            "veiculo_int",
            "destaques",
            "sem_evidencia",
            "sem_ano",
            "execucao",
            "execucao_credito",
        ),
        0,
    )
    itens = []

    for r in rows:
        linha = {k: int(getattr(r, k)) for k in somas}
        for k, v in linha.items():
            somas[k] += v
        nota = calcular_nota_d6(linha["total"], linha["coautoria_int"], linha["veiculo_int"])
        itens.append(
            {
                "ies": r.ies,
                "nome": r.nome,
                "papel": r.papel,
                **linha,
                "pct_coautoria": nota["pct_coautoria"],
                "pct_veiculo": nota["pct_veiculo"],
                "pts_coautoria": nota["pts_coautoria"],
                "pts_veiculo": nota["pts_veiculo"],
                "nota_base": nota["nota"],
                "destaques_cota": 3,
            }
        )

    nota_rede = calcular_nota_d6(somas["total"], somas["coautoria_int"], somas["veiculo_int"])
    resultado = {
        "rede_id": rede_id,
        "periodo": "2017 a 2026+",
        "total_geral": somas["total"],
        "total_coautoria": somas["coautoria_int"],
        "pct_coautoria_geral": nota_rede["pct_coautoria"],
        "total_veiculo": somas["veiculo_int"],
        "pct_veiculo_geral": nota_rede["pct_veiculo"],
        "pts_coautoria": nota_rede["pts_coautoria"],
        "pts_veiculo": nota_rede["pts_veiculo"],
        "nota_rede": nota_rede["nota"],
        "peso_coautoria": PESO_COAUTORIA,
        "peso_veiculo": PESO_VEICULO,
        "meta_coautoria_pct": META_OCDE_COAUTORIA * 100,
        "total_destaques": somas["destaques"],
        "cota_destaques": 3 * len(itens),
        "total_sem_evidencia": somas["sem_evidencia"],
        "total_sem_ano": somas["sem_ano"],
        "total_execucao": somas["execucao"],
        "execucao_com_credito": somas["execucao_credito"],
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
    """Retorna lista paginada e filtrada de produções (tabela producoes_intelectuais)."""
    offset = max(0, (pagina - 1) * limite)
    filtros = ["p.rede_id = :r"]
    params: dict[str, Any] = {"r": rede_id, "lim": limite, "off": offset}

    if ies and ies.strip() and ies.strip().lower() != "todas":
        ies_parts = [x.strip() for x in ies.split(",") if x.strip()]
        if len(ies_parts) == 1:
            filtros.append("p.instituicao_id = :ies")
            params["ies"] = ies_parts[0]
        elif len(ies_parts) > 1:
            placeholders = ", ".join(f":ies_{idx}" for idx in range(len(ies_parts)))
            filtros.append(f"p.instituicao_id IN ({placeholders})")
            for idx, val in enumerate(ies_parts):
                params[f"ies_{idx}"] = val

    if ano and ano.strip() and ano.strip().lower() != "todos" and ano.strip().isdigit():
        filtros.append("p.ano = :ano")
        params["ano"] = int(ano.strip())

    if tema_id and tema_id.strip() and tema_id.strip().lower() not in ("todos", "todas"):
        from app.services.filtros_service import buscar_tema_por_ref

        tema_obj = buscar_tema_por_ref(db, rede_id, tema_id)
        if tema_obj:
            filtros.append("p.tema_id = :tema_id")
            params["tema_id"] = tema_obj.id
        else:
            filtros.append("1 = 0")

    if coautoria_int is not None:
        filtros.append(_SQL_COAUT if coautoria_int else f"NOT {_SQL_COAUT}")

    if busca and busca.strip():
        filtros.append("p.titulo ILIKE :busca")
        params["busca"] = f"%{busca.strip()}%"

    where_clause = " AND ".join(filtros)

    count_sql = text(f"SELECT COUNT(*) FROM producoes_intelectuais p WHERE {where_clause}")
    total = db.execute(count_sql, params).scalar() or 0

    data_sql = text(f"""
        SELECT
            p.id::text as doc_id,
            p.titulo as titulo,
            p.veiculo as veiculo,
            p.instituicao_id as ies,
            p.ano::text as ano,
            {_SQL_COAUT} as coautoria_internacional,
            {_SQL_VEIC} as veiculo_internacional,
            p.pais_veiculo as pais_veiculo,
            p.paises_coautores as paises_coautores,
            p.doi as doi,
            COALESCE(p.possui_credito_capes, false) as possui_credito_capes,
            p.fase_projeto as fase_projeto,
            NULL::text as link
        FROM producoes_intelectuais p
        WHERE {where_clause}
        ORDER BY p.ano DESC NULLS LAST, p.titulo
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
            "pais_veiculo": r.pais_veiculo,
            "paises_coautores": sorted(
                {str(x).upper() for x in (r.paises_coautores or []) if str(x).upper() != "BR"}
            ),
            "doi": r.doi,
            "possui_credito_capes": bool(r.possui_credito_capes),
            "fase_projeto": r.fase_projeto,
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

    where_sql, params = _filtros_producoes(rede_id, ies_n, tema_n, ano, desde_2017=True, db=db)
    query = text(f"""
        SELECT
            COALESCE(p.instituicao_id, 'Desconhecido') as ies,
            p.ano::text as ano,
            COUNT(*) as total,
            COUNT(*) FILTER (WHERE {_SQL_COAUT}) as coaut_int,
            COUNT(*) FILTER (WHERE {_SQL_VEIC}) as veic_int,
            COUNT(*) FILTER (WHERE COALESCE(p.possui_credito_capes, false)) as com_codigo_001
        FROM producoes_intelectuais p
        WHERE {where_sql}
        GROUP BY p.instituicao_id, p.ano
        ORDER BY p.ano ASC;
    """)
    rows = db.execute(query, params).fetchall()

    def calc_nota(total, coaut, veic):
        n = calcular_nota_d6(total, coaut, veic)
        return n["pct_coautoria"], n["pct_veiculo"], n["nota"]

    totais_ano: dict[str, dict] = {}
    por_ies: dict[str, dict[str, dict]] = {}
    anos_set = set()

    for r in rows:
        ano = str(r.ano)
        ies = str(r.ies)
        tot = int(r.total)
        coaut = int(r.coaut_int)
        veic = int(r.veic_int)
        c001 = int(r.com_codigo_001)
        anos_set.add(ano)

        if ano not in totais_ano:
            totais_ano[ano] = {"ano": ano, "total": 0, "coaut_int": 0, "veic_int": 0, "c001": 0}
        totais_ano[ano]["c001"] += c001
        totais_ano[ano]["total"] += tot
        totais_ano[ano]["coaut_int"] += coaut
        totais_ano[ano]["veic_int"] += veic

        if ies not in por_ies:
            por_ies[ies] = {}
        por_ies[ies][ano] = {
            "ano": ano,
            "total": tot,
            "coaut_int": coaut,
            "veic_int": veic,
            "c001": c001,
        }

    anos_ordenados = sorted(anos_set, key=lambda x: int(x))

    rede_geral = []
    for ano in anos_ordenados:
        d = totais_ano.get(ano, {"ano": ano, "total": 0, "coaut_int": 0, "veic_int": 0, "c001": 0})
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
                "com_codigo_001": d["c001"],
                "sem_codigo_001": d["total"] - d["c001"],
            }
        )

    por_ies_formatado = {}
    for ies, anos_dict in por_ies.items():
        lista_ies = []
        for ano in anos_ordenados:
            d = anos_dict.get(
                ano, {"ano": ano, "total": 0, "coaut_int": 0, "veic_int": 0, "c001": 0}
            )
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
                    "com_codigo_001": d["c001"],
                    "sem_codigo_001": d["total"] - d["c001"],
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
    query = db.query(PropriedadeIntelectual).filter(PropriedadeIntelectual.rede_id == rede_id)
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
    from app.services.filtros_service import resolver_tema_id

    payload = dados.model_dump()
    if "tema_id" in payload:
        payload["tema_id"] = resolver_tema_id(db, rede_id, payload["tema_id"], obrigatorio=False)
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
    from app.services.filtros_service import resolver_tema_id

    reg = obter_propriedade_intelectual(db, rede_id, pi_id)
    upd = dados.model_dump(exclude_unset=True)
    if "tema_id" in upd:
        upd["tema_id"] = resolver_tema_id(db, rede_id, upd["tema_id"], obrigatorio=False)
    for k, v in upd.items():
        setattr(reg, k, v)
    reg.atualizado_em = datetime.now(UTC)
    db.commit()
    db.refresh(reg)
    return reg


def remover_propriedade_intelectual(db: Session, rede_id: str, pi_id: uuid.UUID) -> None:
    """Remove um ativo de propriedade intelectual."""
    reg = obter_propriedade_intelectual(db, rede_id, pi_id)
    db.delete(reg)
    db.commit()


def obter_cotas_producao_intelectual(
    db: Session,
    rede_id: str,
    ies: str | None = None,
    tema_id: str | None = None,
) -> CotasAnexoIIResponse:
    """Consome `vw_cota_producao_intelectual` e consolida tetos do Anexo II 2.4.1 (K-01)."""
    qtd_ies = (
        db.execute(
            text("SELECT COUNT(*) FROM diagnostico_ies WHERE rede_id = :r"),
            {"r": rede_id},
        ).scalar()
        or 0
    )
    base_ies = max(int(qtd_ies), 4)
    teto_amostra = 15 * base_ies
    teto_destaques = 3 * base_ies

    conds = ["rede_id = :r"]
    params: dict[str, Any] = {"r": rede_id}
    if ies and _norm(ies):
        conds.append("LOWER(TRIM(COALESCE(instituicao_id, ''))) = :ies")
        params["ies"] = _norm(ies).lower()
    if tema_id and _norm(tema_id):
        from app.services.filtros_service import buscar_tema_por_ref

        tema_obj = buscar_tema_por_ref(db, rede_id, tema_id)
        if tema_obj:
            conds.append("tema_id = :tema")
            params["tema"] = tema_obj.id
        else:
            conds.append("1 = 0")

    rows = (
        db.execute(
            text(
                f"SELECT rede_id, tema_id, instituicao_id, qtd_amostra, qtd_destaques "
                f"FROM vw_cota_producao_intelectual WHERE {' AND '.join(conds)} "
                f"ORDER BY tema_id NULLS LAST, instituicao_id NULLS LAST"
            ),
            params,
        )
        .mappings()
        .all()
    )

    from app.services.filtros_service import mapa_temas_rede

    mapa_temas = mapa_temas_rede(db, rede_id)
    itens = [
        CotaProducaoItem(
            rede_id=r["rede_id"],
            tema_id=r["tema_id"],
            tema_nome=mapa_temas.get(r["tema_id"]) if r.get("tema_id") else None,
            instituicao_id=r["instituicao_id"],
            qtd_amostra=int(r["qtd_amostra"] or 0),
            qtd_destaques=int(r["qtd_destaques"] or 0),
            limite_amostra_tema_ies=3,
            excede_cota_tema_ies=int(r["qtd_amostra"] or 0) > 3,
        )
        for r in rows
    ]

    return CotasAnexoIIResponse(
        rede_id=rede_id,
        qtd_ies=int(qtd_ies),
        teto_amostra_global=teto_amostra,
        teto_destaques_global=teto_destaques,
        total_amostra=sum(i.qtd_amostra for i in itens),
        total_destaques=sum(i.qtd_destaques for i in itens),
        itens=itens,
    )


def _pct(parte: int, total: int) -> float:
    return round((parte / total) * 100.0, 1) if total > 0 else 0.0


def obter_tabelas_scopus(
    db: Session,
    rede_id: str,
    ies: str | None = None,
    ano: int | None = None,
) -> dict:
    """Retorna as 3 visões analíticas de artigos Scopus (Totais gerais, Resumo por IES e Ano × IES)."""
    ies_n = _norm(ies)
    sem_filtros = not ies_n and ano is None
    agora = time.time()
    if sem_filtros and rede_id in _CACHE_TABELAS_SCOPUS:
        t, cached = _CACHE_TABELAS_SCOPUS[rede_id]
        if agora - t < CACHE_TTL_SEGUNDOS:
            return cached

    conds = [
        "p.rede_id = :r",
        "COALESCE(p.fonte_dados, 'manual') = 'scopus'",
        "COALESCE(p.tipo_documento_fonte, 'Article') = 'Article'",
    ]
    params: dict[str, Any] = {"r": rede_id}
    if ies_n:
        conds.append("LOWER(TRIM(COALESCE(p.instituicao_id, ''))) = :ies")
        params["ies"] = ies_n.lower()
    if ano is not None:
        conds.append("p.ano = :ano")
        params["ano"] = int(ano)
    where_sql = " AND ".join(conds)

    eid_expr = "COALESCE(p.scopus_eid, p.id::text)"
    is_br_veic = (
        f"(NOT {_SQL_VEIC} AND UPPER(TRIM(COALESCE(p.pais_veiculo, ''))) IN ('BR', 'BRASIL'))"
    )
    is_sem_pais = f"(NOT {_SQL_VEIC} AND NULLIF(TRIM(COALESCE(p.pais_veiculo, '')), '') IS NULL)"

    tot_row = db.execute(
        text(f"""
            SELECT
                COUNT(DISTINCT {eid_expr}) AS total_artigos_unicos,
                COUNT(DISTINCT {eid_expr}) FILTER (WHERE {_SQL_COAUT}) AS coautoria_internacional,
                COUNT(DISTINCT {eid_expr}) FILTER (WHERE {_SQL_VEIC}) AS revistas_estrangeiras,
                COUNT(DISTINCT {eid_expr}) FILTER (WHERE {is_br_veic}) AS revistas_brasileiras,
                COUNT(DISTINCT {eid_expr}) FILTER (WHERE {is_sem_pais}) AS revistas_sem_pais,
                COUNT(DISTINCT p.issn_isbn) FILTER (
                    WHERE {is_sem_pais} AND NULLIF(TRIM(COALESCE(p.issn_isbn, '')), '') IS NOT NULL
                ) AS issns_sem_pais,
                COUNT(*) AS total_registros_ies
            FROM producoes_intelectuais p
            WHERE {where_sql};
        """),
        params,
    ).fetchone()

    pub_conds = ["p.rede_id = :r", "COALESCE(p.fonte_dados, 'manual') = 'scopus'"]
    if ies_n:
        pub_conds.append("LOWER(TRIM(COALESCE(p.instituicao_id, ''))) = :ies")
    if ano is not None:
        pub_conds.append("p.ano = :ano")
    total_pub_scopus = int(
        db.execute(
            text(
                f"SELECT COUNT(DISTINCT {eid_expr}) FROM producoes_intelectuais p WHERE {' AND '.join(pub_conds)}"
            ),
            params,
        ).scalar()
        or 0
    )

    u_tot = int(tot_row.total_artigos_unicos or 0) if tot_row else 0
    u_coaut = int(tot_row.coautoria_internacional or 0) if tot_row else 0
    u_est = int(tot_row.revistas_estrangeiras or 0) if tot_row else 0
    u_br = int(tot_row.revistas_brasileiras or 0) if tot_row else 0
    u_sem = int(tot_row.revistas_sem_pais or 0) if tot_row else 0
    u_issns = int(tot_row.issns_sem_pais or 0) if tot_row else 0
    u_regs = int(tot_row.total_registros_ies or 0) if tot_row else 0

    totais_gerais = {
        "total_artigos_unicos": u_tot,
        "coautoria_internacional": u_coaut,
        "pct_coautoria_internacional": _pct(u_coaut, u_tot),
        "revistas_estrangeiras": u_est,
        "pct_revistas_estrangeiras": _pct(u_est, u_tot),
        "revistas_brasileiras": u_br,
        "pct_revistas_brasileiras": _pct(u_br, u_tot),
        "revistas_sem_pais": u_sem,
        "pct_revistas_sem_pais": _pct(u_sem, u_tot),
        "issns_sem_pais": u_issns,
        "total_registros_ies": u_regs,
        "total_publicacoes_scopus": total_pub_scopus,
    }

    ies_rows = db.execute(
        text(f"""
            SELECT
                p.instituicao_id AS ies,
                COALESCE(MAX(d.nome_completo), p.instituicao_id) AS nome,
                COUNT(*) AS total_artigos,
                COUNT(*) FILTER (WHERE {_SQL_COAUT}) AS coautoria_int,
                COUNT(*) FILTER (WHERE {_SQL_VEIC}) AS revista_estrangeira,
                COUNT(*) FILTER (WHERE {is_br_veic}) AS revista_br,
                COUNT(*) FILTER (WHERE {is_sem_pais}) AS sem_pais
            FROM producoes_intelectuais p
            LEFT JOIN diagnostico_ies d
              ON d.rede_id = p.rede_id AND LOWER(TRIM(d.ies)) = LOWER(TRIM(p.instituicao_id))
            WHERE {where_sql}
            GROUP BY p.instituicao_id
            ORDER BY COUNT(*) DESC, p.instituicao_id ASC;
        """),
        params,
    ).fetchall()

    resumo_ies = []
    for r in ies_rows:
        t_i = int(r.total_artigos or 0)
        c_i = int(r.coautoria_int or 0)
        e_i = int(r.revista_estrangeira or 0)
        resumo_ies.append(
            {
                "ies": r.ies,
                "nome": r.nome,
                "total_artigos": t_i,
                "coautoria_int": c_i,
                "pct_coautoria_int": _pct(c_i, t_i),
                "revista_estrangeira": e_i,
                "pct_revista_estrangeira": _pct(e_i, t_i),
                "revista_br": int(r.revista_br or 0),
                "sem_pais": int(r.sem_pais or 0),
            }
        )

    ano_ies_rows = db.execute(
        text(f"""
            SELECT
                p.ano AS ano,
                p.instituicao_id AS ies,
                COUNT(*) AS total_artigos,
                COUNT(*) FILTER (WHERE {_SQL_COAUT}) AS coautoria_int,
                COUNT(*) FILTER (WHERE {_SQL_VEIC}) AS revista_estrangeira,
                COUNT(*) FILTER (WHERE {is_br_veic}) AS revista_br,
                COUNT(*) FILTER (WHERE {is_sem_pais}) AS sem_pais
            FROM producoes_intelectuais p
            WHERE {where_sql} AND p.ano IS NOT NULL
            GROUP BY p.ano, p.instituicao_id
            ORDER BY p.ano ASC, COUNT(*) DESC, p.instituicao_id ASC;
        """),
        params,
    ).fetchall()

    por_ano_ies = []
    for r in ano_ies_rows:
        t_ai = int(r.total_artigos or 0)
        c_ai = int(r.coautoria_int or 0)
        e_ai = int(r.revista_estrangeira or 0)
        por_ano_ies.append(
            {
                "ano": int(r.ano),
                "ies": r.ies,
                "total_artigos": t_ai,
                "coautoria_int": c_ai,
                "pct_coautoria_int": _pct(c_ai, t_ai),
                "revista_estrangeira": e_ai,
                "pct_revista_estrangeira": _pct(e_ai, t_ai),
                "revista_br": int(r.revista_br or 0),
                "sem_pais": int(r.sem_pais or 0),
            }
        )

    res = {
        "rede_id": rede_id,
        "periodo": "2017–2024",
        "totais_gerais": totais_gerais,
        "resumo_ies": resumo_ies,
        "por_ano_ies": por_ano_ies,
    }
    if sem_filtros:
        _CACHE_TABELAS_SCOPUS[rede_id] = (agora, res)
    return res


def obter_comparativo_bases(db: Session, rede_id: str) -> dict:
    """Compara totais gerais da rede e por IES entre Scopus, OpenAlex e Sucupira."""
    agora = time.time()
    if rede_id in _CACHE_COMPARATIVO_BASES:
        t, cached = _CACHE_COMPARATIVO_BASES[rede_id]
        if agora - t < CACHE_TTL_SEGUNDOS:
            return cached

    tabelas = obter_tabelas_scopus(db, rede_id)
    tg = tabelas["totais_gerais"]
    scopus_ies = {item["ies"].upper(): item for item in tabelas["resumo_ies"]}

    base_scopus = {
        "base": "Scopus",
        "escopo": "Artigos únicos da rede (CSVs importados)",
        "periodo": "2017–2024",
        "total_publicacoes": tg["total_publicacoes_scopus"],
        "total_artigos": tg["total_artigos_unicos"],
        "coautoria_internacional": tg["coautoria_internacional"],
        "pct_coautoria_int": tg["pct_coautoria_internacional"],
        "revistas_estrangeiras": tg["revistas_estrangeiras"],
        "pct_revistas_estrangeiras": tg["pct_revistas_estrangeiras"],
        "revistas_brasileiras": tg["revistas_brasileiras"],
        "sem_pais": tg["revistas_sem_pais"],
        "status_coleta": "disponivel" if tg["total_artigos_unicos"] > 0 else "pendente",
        "observacao": (
            f"{tg['total_artigos_unicos']:,} artigos únicos ({tg['total_publicacoes_scopus']:,} publicações totais; "
            f"{tg['issns_sem_pais']} ISSNs sem país)."
        ).replace(",", "."),
    }

    # OpenAlex: prefere ingestao_institucional (fonte='openalex'), fallback para comparativo_producao_bases.
    oa_ing_tot = db.execute(
        text("""
            SELECT
                COUNT(DISTINCT chave_externa) AS total_pub,
                COUNT(DISTINCT chave_externa) FILTER (WHERE LOWER(COALESCE(dados->>'tipo', '')) = 'article') AS total_art,
                COUNT(DISTINCT chave_externa) FILTER (
                    WHERE LOWER(COALESCE(dados->>'tipo', '')) = 'article'
                      AND COALESCE((dados->>'coautoria_internacional')::boolean, false)
                ) AS art_coaut,
                COUNT(DISTINCT chave_externa) FILTER (
                    WHERE LOWER(COALESCE(dados->>'tipo', '')) = 'article'
                      AND COALESCE((dados->>'is_veiculo_internacional')::boolean, false)
                ) AS art_veic_est,
                COUNT(DISTINCT chave_externa) FILTER (
                    WHERE LOWER(COALESCE(dados->>'tipo', '')) = 'article'
                      AND UPPER(COALESCE(dados->>'pais_veiculo', '')) = 'BR'
                ) AS art_veic_br,
                COUNT(DISTINCT chave_externa) FILTER (
                    WHERE LOWER(COALESCE(dados->>'tipo', '')) = 'article'
                      AND NULLIF(TRIM(COALESCE(dados->>'pais_veiculo', '')), '') IS NULL
                ) AS art_sem_pais,
                MIN(ano_referencia) AS ano_min,
                MAX(ano_referencia) AS ano_max
            FROM ingestao_institucional
            WHERE rede_id = :r AND fonte = 'openalex' AND categoria = 'producao';
        """),
        {"r": rede_id},
    ).fetchone()

    oa_comp_rows = db.execute(
        text("""
            SELECT ies, openalex_total, openalex_coautoria_int
            FROM comparativo_producao_bases
            WHERE rede_id = :r;
        """),
        {"r": rede_id},
    ).fetchall()
    oa_ies_map: dict[str, dict[str, int]] = {}

    if oa_ing_tot and int(oa_ing_tot.total_pub or 0) > 0:
        oa_art = int(oa_ing_tot.total_art or 0)
        oa_coaut = int(oa_ing_tot.art_coaut or 0)
        oa_est = int(oa_ing_tot.art_veic_est or 0)
        oa_br = int(oa_ing_tot.art_veic_br or 0)
        oa_sem = int(oa_ing_tot.art_sem_pais or 0)
        oa_per = (
            f"{oa_ing_tot.ano_min}–{oa_ing_tot.ano_max}"
            if oa_ing_tot.ano_min and oa_ing_tot.ano_max
            else "2017–2024"
        )
        base_openalex = {
            "base": "OpenAlex",
            "escopo": "Obras únicas coletadas por ROR/OpenAlex ID",
            "periodo": oa_per,
            "total_publicacoes": int(oa_ing_tot.total_pub or 0),
            "total_artigos": oa_art,
            "coautoria_internacional": oa_coaut,
            "pct_coautoria_int": _pct(oa_coaut, oa_art),
            "revistas_estrangeiras": oa_est,
            "pct_revistas_estrangeiras": _pct(oa_est, oa_art),
            "revistas_brasileiras": oa_br,
            "sem_pais": oa_sem,
            "status_coleta": "disponivel",
            "observacao": "Registros deduplicados por OpenAlex ID em ingestao_institucional.",
        }
        oa_ies_rows = db.execute(
            text("""
                SELECT
                    UPPER(TRIM(ies)) AS ies_u,
                    COUNT(*) FILTER (WHERE LOWER(COALESCE(dados->>'tipo', '')) = 'article') AS art,
                    COUNT(*) FILTER (
                        WHERE LOWER(COALESCE(dados->>'tipo', '')) = 'article'
                          AND COALESCE((dados->>'coautoria_internacional')::boolean, false)
                    ) AS coaut
                FROM ingestao_institucional
                WHERE rede_id = :r AND fonte = 'openalex' AND categoria = 'producao'
                GROUP BY UPPER(TRIM(ies));
            """),
            {"r": rede_id},
        ).fetchall()
        for r in oa_ies_rows:
            oa_ies_map[r.ies_u] = {"art": int(r.art or 0), "coaut": int(r.coaut or 0)}
    elif oa_comp_rows and any(int(r.openalex_total or 0) > 0 for r in oa_comp_rows):
        oa_art = sum(int(r.openalex_total or 0) for r in oa_comp_rows)
        oa_coaut = sum(int(r.openalex_coautoria_int or 0) for r in oa_comp_rows)
        for r in oa_comp_rows:
            oa_ies_map[str(r.ies).strip().upper()] = {
                "art": int(r.openalex_total or 0),
                "coaut": int(r.openalex_coautoria_int or 0),
            }
        base_openalex = {
            "base": "OpenAlex",
            "escopo": "Soma por IES (comparativo_producao_bases)",
            "periodo": "2017–2024",
            "total_publicacoes": oa_art,
            "total_artigos": oa_art,
            "coautoria_internacional": oa_coaut,
            "pct_coautoria_int": _pct(oa_coaut, oa_art),
            "revistas_estrangeiras": None,
            "pct_revistas_estrangeiras": None,
            "revistas_brasileiras": None,
            "sem_pais": None,
            "status_coleta": "disponivel",
            "observacao": "Totais agregados da API OpenAlex por IES (pode incluir coautorias inter-IES).",
        }
    else:
        base_openalex = {
            "base": "OpenAlex",
            "escopo": "Obras abertas por ROR das 6 IES",
            "periodo": "2017–2024",
            "total_publicacoes": 0,
            "total_artigos": 0,
            "coautoria_internacional": None,
            "pct_coautoria_int": None,
            "revistas_estrangeiras": None,
            "pct_revistas_estrangeiras": None,
            "revistas_brasileiras": None,
            "sem_pais": None,
            "status_coleta": "pendente",
            "observacao": (
                "Coleta OpenAlex pendente (cota diária gratuita sem API key esgotada; "
                "configure OPENALEX_API_KEY e execute openalex_ies / producao_comparativo_bases)."
            ),
        }

    # Sucupira (capes_ckan producao_bibliografica + sucupira_observatorio producao)
    suc_tot = db.execute(
        text("""
            SELECT
                COUNT(*) AS total_pub,
                COUNT(*) FILTER (WHERE dados->>'ID_SUBTIPO_PRODUCAO' = '10') AS total_art,
                COUNT(*) FILTER (
                    WHERE dados->>'ID_SUBTIPO_PRODUCAO' = '10'
                      AND NULLIF(TRIM(COALESCE(dados->>'NM_PAIS', '')), '') IS NOT NULL
                      AND UPPER(TRIM(dados->>'NM_PAIS')) NOT IN ('BRASIL', 'BRAZIL', '-')
                ) AS rev_est,
                COUNT(*) FILTER (
                    WHERE dados->>'ID_SUBTIPO_PRODUCAO' = '10'
                      AND UPPER(TRIM(COALESCE(dados->>'NM_PAIS', ''))) IN ('BRASIL', 'BRAZIL')
                ) AS rev_br,
                COUNT(*) FILTER (
                    WHERE dados->>'ID_SUBTIPO_PRODUCAO' = '10'
                      AND (
                          NULLIF(TRIM(COALESCE(dados->>'NM_PAIS', '')), '') IS NULL
                          OR TRIM(dados->>'NM_PAIS') = '-'
                      )
                ) AS sem_pais,
                MIN(ano_referencia) AS ano_min,
                MAX(ano_referencia) AS ano_max
            FROM ingestao_institucional
            WHERE rede_id = :r
              AND (
                  (fonte = 'capes_ckan' AND categoria = 'producao_bibliografica')
                  OR (fonte = 'sucupira_observatorio' AND categoria = 'producao')
              );
        """),
        {"r": rede_id},
    ).fetchone()

    s_pub = int(suc_tot.total_pub or 0) if suc_tot else 0
    s_art = int(suc_tot.total_art or 0) if suc_tot else 0
    s_est = int(suc_tot.rev_est or 0) if suc_tot else 0
    s_br = int(suc_tot.rev_br or 0) if suc_tot else 0
    s_sem = int(suc_tot.sem_pais or 0) if suc_tot else 0
    s_per = (
        f"{suc_tot.ano_min}–{suc_tot.ano_max}"
        if suc_tot and suc_tot.ano_min and suc_tot.ano_max
        else "2021–2024"
    )

    suc_ies_rows = db.execute(
        text("""
            SELECT
                UPPER(TRIM(ies)) AS ies_u,
                COUNT(*) AS total_pub,
                COUNT(*) FILTER (WHERE dados->>'ID_SUBTIPO_PRODUCAO' = '10') AS total_art
            FROM ingestao_institucional
            WHERE rede_id = :r
              AND (
                  (fonte = 'capes_ckan' AND categoria = 'producao_bibliografica')
                  OR (fonte = 'sucupira_observatorio' AND categoria = 'producao')
              )
            GROUP BY UPPER(TRIM(ies));
        """),
        {"r": rede_id},
    ).fetchall()
    suc_ies_map = {
        r.ies_u: {"pub": int(r.total_pub or 0), "art": int(r.total_art or 0)} for r in suc_ies_rows
    }

    base_sucupira = {
        "base": "Sucupira",
        "escopo": "CAPES Dados Abertos (produção bibliográfica)",
        "periodo": s_per,
        "total_publicacoes": s_pub,
        "total_artigos": s_art,
        "coautoria_internacional": None,
        "pct_coautoria_int": None,
        "revistas_estrangeiras": s_est if s_art else None,
        "pct_revistas_estrangeiras": _pct(s_est, s_art) if s_art else None,
        "revistas_brasileiras": s_br if s_art else None,
        "sem_pais": s_sem if s_art else None,
        "status_coleta": "disponivel" if s_pub > 0 else "pendente",
        "observacao": (
            "Extrato CAPES CKAN (2021–2024); coautoria internacional não consta no campo do extrato."
            if s_pub > 0
            else "Sem registros Sucupira coletados."
        ),
    }

    ies_ordem = db.execute(
        text("SELECT ies FROM diagnostico_ies WHERE rede_id = :r ORDER BY ies"), {"r": rede_id}
    ).fetchall()
    por_ies = []
    for r in ies_ordem:
        sigla = r.ies
        su = sigla.upper()
        sc = scopus_ies.get(su, {})
        oa = oa_ies_map.get(su)
        suc = suc_ies_map.get(su, {"pub": 0, "art": 0})
        por_ies.append(
            {
                "ies": sigla,
                "scopus_artigos": int(sc.get("total_artigos", 0)),
                "scopus_coautoria_int": int(sc.get("coautoria_int", 0)),
                "scopus_rev_estrangeira": int(sc.get("revista_estrangeira", 0)),
                "openalex_artigos": oa["art"] if oa else None,
                "openalex_coautoria_int": oa["coaut"] if oa else None,
                "sucupira_total": suc["pub"],
                "sucupira_artigos": suc["art"],
            }
        )

    res = {
        "rede_id": rede_id,
        "bases": [base_scopus, base_openalex, base_sucupira],
        "por_ies": por_ies,
    }
    _CACHE_COMPARATIVO_BASES[rede_id] = (agora, res)
    return res


def obter_distribuicao_producoes(
    db: Session,
    rede_id: str,
    ies: str | None = None,
    tema_id: str | None = None,
    ano: int | None = None,
) -> dict:
    """Retorna agregados leves de países (coautores/veículo) e tipos para gráficos da D6."""
    ies_n = _norm(ies)
    tema_n = _norm(tema_id)
    sem_filtros = not ies_n and not tema_n and ano is None
    agora = time.time()
    if sem_filtros and rede_id in _CACHE_DISTRIBUICAO:
        t, cached = _CACHE_DISTRIBUICAO[rede_id]
        if agora - t < CACHE_TTL_SEGUNDOS:
            return cached

    where_sql, params = _filtros_producoes(rede_id, ies_n, tema_n, ano, db=db)

    tot_row = db.execute(
        text(f"""
            SELECT
                COUNT(*) AS total,
                COUNT(*) FILTER (WHERE {_SQL_COAUT}) AS total_coaut,
                COUNT(*) FILTER (WHERE {_SQL_VEIC}) AS total_veic
            FROM producoes_intelectuais p
            WHERE {where_sql};
        """),
        params,
    ).fetchone()

    paises_coaut_rows = db.execute(
        text(f"""
            SELECT UPPER(TRIM(c)) AS codigo, COUNT(*) AS qtd
            FROM producoes_intelectuais p,
                 LATERAL unnest(COALESCE(p.paises_coautores, ARRAY[]::varchar[])) AS c
            WHERE {where_sql}
              AND UPPER(TRIM(c)) NOT IN ('', 'BR', 'BRASIL')
            GROUP BY UPPER(TRIM(c))
            ORDER BY COUNT(*) DESC, UPPER(TRIM(c)) ASC
            LIMIT 40;
        """),
        params,
    ).fetchall()

    paises_veic_rows = db.execute(
        text(f"""
            SELECT UPPER(TRIM(p.pais_veiculo)) AS codigo, COUNT(*) AS qtd
            FROM producoes_intelectuais p
            WHERE {where_sql}
              AND {_SQL_VEIC}
              AND NULLIF(TRIM(COALESCE(p.pais_veiculo, '')), '') IS NOT NULL
              AND UPPER(TRIM(p.pais_veiculo)) NOT IN ('BR', 'BRASIL')
            GROUP BY UPPER(TRIM(p.pais_veiculo))
            ORDER BY COUNT(*) DESC, UPPER(TRIM(p.pais_veiculo)) ASC
            LIMIT 40;
        """),
        params,
    ).fetchall()

    tipos_rows = db.execute(
        text(f"""
            SELECT {_SQL_TIPO} AS subtipo, COUNT(*) AS qtd
            FROM producoes_intelectuais p
            WHERE {where_sql}
            GROUP BY {_SQL_TIPO}
            ORDER BY COUNT(*) DESC;
        """),
        params,
    ).fetchall()

    res = {
        "rede_id": rede_id,
        "total": int(tot_row.total or 0) if tot_row else 0,
        "total_coautoria_paises": int(tot_row.total_coaut or 0) if tot_row else 0,
        "total_veiculo_estrangeiro": int(tot_row.total_veic or 0) if tot_row else 0,
        "paises_coautores": [{"codigo": r.codigo, "qtd": int(r.qtd)} for r in paises_coaut_rows],
        "paises_veiculo": [{"codigo": r.codigo, "qtd": int(r.qtd)} for r in paises_veic_rows],
        "tipos": [{"subtipo": r.subtipo, "qtd": int(r.qtd)} for r in tipos_rows],
    }
    if sem_filtros:
        _CACHE_DISTRIBUICAO[rede_id] = (agora, res)
    return res
