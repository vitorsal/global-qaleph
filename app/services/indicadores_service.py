# -*- coding: utf-8 -*-
"""
indicadores_service.py — Regras de negócio para Indicadores de Dimensão e Baselines CAPES.
"""

import uuid
from datetime import date
from typing import Any

from fastapi import HTTPException
from sqlalchemy import text
from sqlalchemy.orm import Session

from app.models import (
    BolsaMobilidade,
    DiagnosticoIes,
    DimensaoBaselineItem,
    DimensaoIndicador,
    MissaoTrabalho,
    PlanoAcao,
    Tema,
)
from app.schemas.indicadores import (
    AgregadoOdsPoliticaItem,
    AgregadoOdsPoliticaResponse,
    CoberturaDistribuicaoEquitativaResponse,
    CoberturaIesItem,
    CumprimentoMetasMarcoResponse,
    CumprimentoMetasTemaItem,
    DimensaoBaselineCreate,
    DimensaoBaselineUpdate,
    DimensaoIndicadorCreate,
    DimensaoIndicadorUpdate,
)
from app.services.filtros_service import aplicar_filtros_cruzados
from app.services.planejamento_service import deserializar_campo


# ── Dimensão Indicador ─────────────────────────────────────────────────────


def listar_indicadores(
    db: Session,
    rede_id: str,
    dim: int | None = None,
    ies: str | None = None,
    tipo: str | None = None,
    tema_id: str | None = None,
    ano: int | None = None,
) -> list[DimensaoIndicador]:
    """Lista indicadores das dimensões com filtros opcionais."""
    query = db.query(DimensaoIndicador).filter(
        DimensaoIndicador.rede_id == rede_id,
        DimensaoIndicador.dim.isnot(None),
        DimensaoIndicador.nome.isnot(None),
    )
    if dim is not None:
        query = query.filter(DimensaoIndicador.dim == dim)
    if tipo:
        query = query.filter(DimensaoIndicador.tipo == tipo)
    query = aplicar_filtros_cruzados(
        query, db, rede_id, DimensaoIndicador, ies=ies, tema_id=tema_id, ano=ano
    )
    return query.order_by(DimensaoIndicador.dim, DimensaoIndicador.nome).all()


def obter_indicador(db: Session, rede_id: str, indicador_id: str) -> DimensaoIndicador:
    """Recupera um indicador específico por UUID, label ou nome."""
    query = db.query(DimensaoIndicador).filter(
        DimensaoIndicador.rede_id == rede_id,
        DimensaoIndicador.dim.isnot(None),
        DimensaoIndicador.nome.isnot(None),
    )
    try:
        u = uuid.UUID(str(indicador_id))
        ind = query.filter(DimensaoIndicador.id == u).first()
    except (ValueError, AttributeError):
        ind = query.filter(
            (DimensaoIndicador.label == indicador_id) | (DimensaoIndicador.nome == indicador_id)
        ).first()

    if not ind:
        raise HTTPException(
            status_code=404,
            detail=f"Indicador '{indicador_id}' não encontrado na rede '{rede_id}'.",
        )
    return ind


def criar_indicador(db: Session, rede_id: str, dados: DimensaoIndicadorCreate) -> DimensaoIndicador:
    """Cria um novo indicador de dimensão."""
    ind = DimensaoIndicador(
        id=uuid.uuid4(),
        rede_id=rede_id,
        atualizado_em=date.today(),
    )
    for campo, valor in dados.model_dump(exclude_unset=True).items():
        if hasattr(ind, campo):
            setattr(ind, campo, valor)

    db.add(ind)
    from app.tasks.lib.ingestao import disparar_coleta_reativa

    disparar_coleta_reativa(
        db,
        rede_id=rede_id,
        modulos=("dimensoes_calcular",),
        motivo="definir_meta",
    )
    db.commit()
    db.refresh(ind)
    return ind


def atualizar_indicador(
    db: Session,
    rede_id: str,
    indicador_id: str,
    dados: DimensaoIndicadorUpdate,
) -> DimensaoIndicador:
    """Atualização parcial de um indicador existente."""
    ind = obter_indicador(db, rede_id, indicador_id)
    update_dict = dados.model_dump(exclude_unset=True)
    for campo, valor in update_dict.items():
        if hasattr(ind, campo):
            setattr(ind, campo, valor)
    ind.atualizado_em = date.today()
    from app.tasks.lib.ingestao import disparar_coleta_reativa

    disparar_coleta_reativa(
        db,
        rede_id=rede_id,
        modulos=("dimensoes_calcular",),
        motivo="definir_meta",
    )
    db.commit()
    db.refresh(ind)
    return ind


def definir_meta(
    db: Session,
    rede_id: str,
    indicador_id: str,
    meta: float,
    justificativa: str,
    user: dict,
) -> DimensaoIndicador:
    """Define a meta de um indicador com validação de perfil e auditoria (equivalente ao legado definirMetaDimensao)."""
    from app.services.redes_service import exigir_pode_gerir_rede

    exigir_pode_gerir_rede(db, user, rede_id)

    if not justificativa or len(justificativa.strip()) < 10:
        raise HTTPException(
            status_code=400,
            detail="Justificativa fundamentada é obrigatória (mínimo de 10 caracteres).",
        )
    if meta < 0 or meta > 1_000_000_000:
        raise HTTPException(
            status_code=400, detail="Meta fora dos limites permitidos (0 a 1.000.000.000)."
        )

    ind = obter_indicador(db, rede_id, indicador_id)
    anterior = float(ind.meta or 0)
    ind.meta = meta
    ind.atualizado_em = date.today()
    autor = user.get("email") or user.get("sub") or "desconhecido"
    ind.atualizado_por = autor

    registro_auditoria = f"[{date.today().isoformat()}] Meta alterada de {anterior} para {meta} por {autor}: {justificativa.strip()}"
    if ind.observacao:
        ind.observacao = f"{registro_auditoria}\n{ind.observacao}"
    else:
        ind.observacao = registro_auditoria

    from app.tasks.lib.ingestao import disparar_coleta_reativa

    disparar_coleta_reativa(
        db,
        rede_id=rede_id,
        modulos=("dimensoes_calcular",),
        motivo="definir_meta",
    )
    db.commit()
    db.refresh(ind)
    return ind


def deletar_indicador(db: Session, rede_id: str, indicador_id: str) -> bool:
    """Exclui um indicador de dimensão."""
    ind = obter_indicador(db, rede_id, indicador_id)
    db.delete(ind)
    db.commit()
    return True


def obter_resumo_alertas_metas(
    db: Session,
    rede_id: str,
    ies: str | None = None,
    tema_id: str | None = None,
    ano: int | None = None,
) -> dict[str, Any]:
    """
    Monitoramento de metas CAPES: verifica quais indicadores estão abaixo do
    limiar crítico de 80% de execução exigido nos marcos de 2 anos e 5 anos.
    """
    query = db.query(DimensaoIndicador).filter(
        DimensaoIndicador.rede_id == rede_id,
        DimensaoIndicador.dim.isnot(None),
        DimensaoIndicador.nome.isnot(None),
    )
    query = aplicar_filtros_cruzados(
        query, db, rede_id, DimensaoIndicador, ies=ies, tema_id=tema_id, ano=ano
    )
    indicadores = query.all()
    total_com_meta = 0
    total_abaixo_80 = 0
    alertas = []
    por_marco: dict[str, dict[str, int]] = {
        "ano_2_intermediario": {"total_com_meta": 0, "abaixo_80": 0},
        "ano_5_final": {"total_com_meta": 0, "abaixo_80": 0},
        "geral": {"total_com_meta": 0, "abaixo_80": 0},
    }

    for ind in indicadores:
        if ind.meta is not None and float(ind.meta) > 0:
            total_com_meta += 1
            marco = getattr(ind, "marco_ano_avaliacao", None) or "geral"
            if marco not in por_marco:
                por_marco[marco] = {"total_com_meta": 0, "abaixo_80": 0}
            por_marco[marco]["total_com_meta"] += 1
            val = float(ind.valor or 0.0)
            meta = float(ind.meta)
            pct = round((val / meta) * 100.0, 2)
            if pct < 80.0:
                total_abaixo_80 += 1
                por_marco[marco]["abaixo_80"] += 1
                alertas.append(
                    {
                        "id": str(ind.id),
                        "dim": ind.dim,
                        "nome": ind.nome,
                        "label": ind.label,
                        "valor": val,
                        "meta": meta,
                        "percentual_atingimento": pct,
                        "plano_acao_id": str(ind.plano_acao_id)
                        if getattr(ind, "plano_acao_id", None)
                        else None,
                        "tema_id": getattr(ind, "tema_id", None),
                        "marco_ano_avaliacao": marco,
                        "alerta_abaixo_80_porcento": True,
                        "alerta_marco_anos": (
                            f"Alerta: Indicador '{ind.nome}' está em {pct}% da meta, "
                            f"abaixo do limiar de 80% exigido nos marcos de 2 anos e 5 anos."
                        ),
                    }
                )

    conformidade = (
        round(((total_com_meta - total_abaixo_80) / total_com_meta * 100.0), 2)
        if total_com_meta > 0
        else 100.0
    )

    m_ano2 = por_marco.get("ano_2_intermediario") or {"total_com_meta": 0, "abaixo_80": 0}
    alerta_ano_2 = None
    if m_ano2["abaixo_80"] > 0:
        alerta_ano_2 = (
            f"Alerta preventivo Avaliação Intermediária (2º ano): {m_ano2['abaixo_80']} de "
            f"{m_ano2['total_com_meta']} indicador(es) abaixo de 80% (Edital 13/2025 item 27.3)."
        )
    elif total_abaixo_80 > 0:
        alerta_ano_2 = (
            f"Alerta preventivo (Edital 27.3): {total_abaixo_80} de {total_com_meta} indicador(es) "
            "abaixo de 80% da meta."
        )

    return {
        "rede_id": rede_id,
        "total_indicadores": len(indicadores),
        "total_com_meta": total_com_meta,
        "total_abaixo_80": total_abaixo_80,
        "percentual_conformidade": conformidade,
        "por_marco": por_marco,
        "indicadores_em_alerta": alertas,
        "alerta_preventivo_ano_2": alerta_ano_2,
    }


# ── Dimensão Baseline ──────────────────────────────────────────────────────

_SUBDIMENSAO_LEGADO = "BASELINE_LEGADO"
_ANO_BASELINE_LEGADO = 2024
_FONTE_BASELINE_LEGADO = "dimensao_baseline_legado"


def _baseline_id(rede_id: str, ies: str) -> uuid.UUID:
    return uuid.uuid5(uuid.NAMESPACE_DNS, f"dimensao_baseline:{rede_id}:{ies}")


def _agrupar_baselines(rede_id: str, itens: list[DimensaoBaselineItem]) -> list[dict[str, Any]]:
    por_ies: dict[str, list[int]] = {}
    for it in itens:
        if it.ies not in por_ies:
            por_ies[it.ies] = [0] * 7
        if 1 <= int(it.dimensao) <= 7 and it.valor is not None:
            por_ies[it.ies][int(it.dimensao) - 1] = int(round(float(it.valor)))
    return [
        {
            "id": _baseline_id(rede_id, ies),
            "rede_id": rede_id,
            "ies": ies,
            "label": ies,
            "vals": vals,
            "ordem": idx,
        }
        for idx, (ies, vals) in enumerate(sorted(por_ies.items()), start=1)
    ]


def listar_baselines(
    db: Session,
    rede_id: str,
    ies: str | None = None,
) -> list[dict[str, Any]]:
    """Lista os baselines (0-100 por dimensão) da rede a partir de dimensao_baseline_item."""
    query = db.query(DimensaoBaselineItem).filter(
        DimensaoBaselineItem.rede_id == rede_id,
        DimensaoBaselineItem.subdimensao_codigo == _SUBDIMENSAO_LEGADO,
    )
    if ies:
        query = query.filter(DimensaoBaselineItem.ies == ies)
    itens = query.order_by(DimensaoBaselineItem.ies, DimensaoBaselineItem.dimensao).all()
    return _agrupar_baselines(rede_id, itens)


def obter_baseline(db: Session, rede_id: str, baseline_id: str) -> dict[str, Any]:
    """Recupera um baseline específico (por UUID determinístico, ID de item ou sigla da IES) ou lança 404."""
    alvo = str(baseline_id)
    for bl in listar_baselines(db, rede_id):
        if str(bl["id"]) == alvo or bl["ies"] == alvo:
            return bl

    try:
        item_uuid = uuid.UUID(alvo)
    except ValueError:
        item_uuid = None

    if item_uuid is not None:
        item = (
            db.query(DimensaoBaselineItem)
            .filter(
                DimensaoBaselineItem.rede_id == rede_id,
                DimensaoBaselineItem.subdimensao_codigo == _SUBDIMENSAO_LEGADO,
                DimensaoBaselineItem.id == item_uuid,
            )
            .first()
        )
        if item:
            encontrados = listar_baselines(db, rede_id, ies=item.ies)
            if encontrados:
                return encontrados[0]

    raise HTTPException(
        status_code=404, detail=f"Baseline '{baseline_id}' não encontrado na rede '{rede_id}'."
    )


def _gravar_vals_baseline(db: Session, rede_id: str, ies: str, vals: list[int] | None) -> None:
    existentes = {
        int(it.dimensao): it
        for it in db.query(DimensaoBaselineItem)
        .filter(
            DimensaoBaselineItem.rede_id == rede_id,
            DimensaoBaselineItem.ies == ies,
            DimensaoBaselineItem.subdimensao_codigo == _SUBDIMENSAO_LEGADO,
        )
        .all()
    }
    lista = list(vals or [])
    for idx in range(7):
        dim = idx + 1
        valor = int(lista[idx]) if idx < len(lista) and lista[idx] is not None else None
        atual = existentes.get(dim)
        if valor is None:
            continue
        if atual:
            atual.valor = valor
        else:
            db.add(
                DimensaoBaselineItem(
                    id=uuid.uuid4(),
                    rede_id=rede_id,
                    ies=ies,
                    dimensao=dim,
                    subdimensao_codigo=_SUBDIMENSAO_LEGADO,
                    ano_referencia=_ANO_BASELINE_LEGADO,
                    valor=valor,
                    fonte=_FONTE_BASELINE_LEGADO,
                )
            )


def salvar_baseline(db: Session, rede_id: str, dados: DimensaoBaselineCreate) -> dict[str, Any]:
    """Cria ou atualiza (upsert) um registro de baseline por IES em dimensao_baseline_item."""
    _gravar_vals_baseline(db, rede_id, dados.ies, dados.vals)
    db.commit()
    encontrados = listar_baselines(db, rede_id, ies=dados.ies)
    if encontrados:
        bl = encontrados[0]
        if dados.label:
            bl["label"] = dados.label
        if dados.ordem is not None:
            bl["ordem"] = dados.ordem
        return bl
    return {
        "id": _baseline_id(rede_id, dados.ies),
        "rede_id": rede_id,
        "ies": dados.ies,
        "label": dados.label or dados.ies,
        "vals": [0] * 7,
        "ordem": dados.ordem if dados.ordem is not None else 1,
    }


def atualizar_baseline(
    db: Session, rede_id: str, baseline_id: str, dados: DimensaoBaselineUpdate
) -> dict[str, Any]:
    """Atualização parcial de um baseline existente."""
    bl = obter_baseline(db, rede_id, baseline_id)
    if dados.vals is not None:
        _gravar_vals_baseline(db, rede_id, bl["ies"], dados.vals)
        db.commit()
    atualizado = obter_baseline(db, rede_id, bl["ies"])
    if dados.label is not None:
        atualizado["label"] = dados.label
    if dados.ordem is not None:
        atualizado["ordem"] = dados.ordem
    return atualizado


def deletar_baseline(db: Session, rede_id: str, baseline_id: str) -> bool:
    """Exclui os itens de baseline de uma IES."""
    bl = obter_baseline(db, rede_id, baseline_id)
    db.query(DimensaoBaselineItem).filter(
        DimensaoBaselineItem.rede_id == rede_id,
        DimensaoBaselineItem.ies == bl["ies"],
        DimensaoBaselineItem.subdimensao_codigo == _SUBDIMENSAO_LEGADO,
    ).delete(synchronize_session=False)
    db.commit()
    return True


def _serializar_baseline_item(it: DimensaoBaselineItem) -> dict[str, Any]:
    return {
        "id": str(it.id),
        "rede_id": it.rede_id,
        "ies": it.ies,
        "dimensao": it.dimensao,
        "subdimensao_codigo": it.subdimensao_codigo,
        "ano_referencia": it.ano_referencia,
        "valor": float(it.valor) if it.valor is not None else None,
        "unidade": it.unidade,
        "fonte": it.fonte,
        "arquivo_id": str(it.arquivo_id) if it.arquivo_id else None,
    }


def _buscar_baseline_item_or_404(
    db: Session, rede_id: str, item_id: uuid.UUID
) -> DimensaoBaselineItem:
    item = (
        db.query(DimensaoBaselineItem)
        .filter(DimensaoBaselineItem.rede_id == rede_id, DimensaoBaselineItem.id == item_id)
        .first()
    )
    if not item:
        raise HTTPException(
            status_code=404,
            detail=f"Item de baseline '{item_id}' não encontrado na rede '{rede_id}'.",
        )
    return item


def obter_baseline_item(db: Session, rede_id: str, item_id: uuid.UUID) -> dict[str, Any]:
    return _serializar_baseline_item(_buscar_baseline_item_or_404(db, rede_id, item_id))


def criar_baseline_item(db: Session, rede_id: str, dados: Any) -> dict[str, Any]:
    existente = (
        db.query(DimensaoBaselineItem)
        .filter(
            DimensaoBaselineItem.rede_id == rede_id,
            DimensaoBaselineItem.ies == dados.ies,
            DimensaoBaselineItem.dimensao == dados.dimensao,
            DimensaoBaselineItem.subdimensao_codigo == dados.subdimensao_codigo,
            DimensaoBaselineItem.ano_referencia == dados.ano_referencia,
        )
        .first()
    )
    if existente:
        existente.valor = dados.valor
        existente.unidade = dados.unidade
        existente.fonte = dados.fonte or existente.fonte or "manual"
        existente.arquivo_id = dados.arquivo_id
        db.commit()
        db.refresh(existente)
        return _serializar_baseline_item(existente)

    novo = DimensaoBaselineItem(
        id=uuid.uuid4(),
        rede_id=rede_id,
        ies=dados.ies,
        dimensao=dados.dimensao,
        subdimensao_codigo=dados.subdimensao_codigo,
        ano_referencia=dados.ano_referencia,
        valor=dados.valor,
        unidade=dados.unidade,
        fonte=dados.fonte or "manual",
        arquivo_id=dados.arquivo_id,
    )
    db.add(novo)
    db.commit()
    db.refresh(novo)
    return _serializar_baseline_item(novo)


def atualizar_baseline_item(
    db: Session, rede_id: str, item_id: uuid.UUID, dados: Any
) -> dict[str, Any]:
    item = _buscar_baseline_item_or_404(db, rede_id, item_id)
    for campo, valor in dados.model_dump(exclude_unset=True).items():
        if hasattr(item, campo):
            setattr(item, campo, valor)
    db.commit()
    db.refresh(item)
    return _serializar_baseline_item(item)


def deletar_baseline_item(db: Session, rede_id: str, item_id: uuid.UUID) -> None:
    item = _buscar_baseline_item_or_404(db, rede_id, item_id)
    db.delete(item)
    db.commit()


# ── Onda 4: Painel Analítico Consolidado, Temas e Assimetrias Regionais ─────


def obter_assimetrias_regionais(
    db: Session, rede_id: str, ies: str | None = None
) -> list[dict[str, Any]]:
    """Consulta vw_analitico_assimetrias_regionais (com fallback ORM) para medir redução de assimetrias."""
    from sqlalchemy import text as sa_text

    try:
        sql = "SELECT * FROM vw_analitico_assimetrias_regionais WHERE rede_id = :r"
        params: dict[str, Any] = {"r": rede_id}
        if ies:
            sql += " AND UPPER(ies) = UPPER(:ies)"
            params["ies"] = ies
        rows = db.execute(sa_text(sql), params).mappings().all()
        return [
            {
                "rede_id": r["rede_id"],
                "ies": r["ies"],
                "papel": r["papel"],
                "regiao": r["regiao"],
                "uf": r["uf"],
                "media_baseline_2017_2024": float(r["media_baseline_2017_2024"] or 0),
                "total_producoes": int(r["total_producoes"] or 0),
                "total_bolsas_mobilidade": int(r["total_bolsas_mobilidade"] or 0),
                "total_acordos": int(r["total_acordos"] or 0),
                "media_atingimento_metas": float(r["media_atingimento_metas"] or 0),
                "delta_evolucao_baseline": float(r["delta_evolucao_baseline"] or 0),
            }
            for r in rows
        ]
    except Exception:
        from app.models import (
            AcordoCooperacao,
            BolsaMobilidade,
            DiagnosticoIes,
            ProducaoIntelectual,
        )

        ies_q = db.query(DiagnosticoIes).filter(DiagnosticoIes.rede_id == rede_id)
        if ies:
            ies_q = ies_q.filter(DiagnosticoIes.ies == ies)
        resultado = []
        for d in ies_q.all():
            bl_itens = (
                db.query(DimensaoBaselineItem)
                .filter(
                    DimensaoBaselineItem.rede_id == rede_id,
                    DimensaoBaselineItem.ies == d.ies,
                    DimensaoBaselineItem.subdimensao_codigo == _SUBDIMENSAO_LEGADO,
                )
                .all()
            )
            media_bl = (
                round(sum(float(x.valor or 0) for x in bl_itens) / 7.0, 2) if bl_itens else 0.0
            )
            inds = (
                db.query(DimensaoIndicador)
                .filter(DimensaoIndicador.rede_id == rede_id, DimensaoIndicador.ies == d.ies)
                .all()
            )
            pcts = [
                min((float(i.valor or 0) / float(i.meta)) * 100.0, 100.0)
                for i in inds
                if i.meta and float(i.meta) > 0
            ]
            media_ind = round(sum(pcts) / len(pcts), 2) if pcts else 0.0
            resultado.append(
                {
                    "rede_id": rede_id,
                    "ies": d.ies,
                    "papel": d.papel,
                    "regiao": getattr(d, "regiao", None),
                    "uf": d.uf,
                    "media_baseline_2017_2024": media_bl,
                    "total_producoes": db.query(ProducaoIntelectual)
                    .filter(
                        ProducaoIntelectual.rede_id == rede_id,
                        ProducaoIntelectual.instituicao_id == d.ies,
                    )
                    .count(),
                    "total_bolsas_mobilidade": db.query(BolsaMobilidade)
                    .filter(
                        BolsaMobilidade.rede_id == rede_id,
                        BolsaMobilidade.instituicao_id == d.ies,
                    )
                    .count(),
                    "total_acordos": db.query(AcordoCooperacao)
                    .filter(
                        AcordoCooperacao.rede_id == rede_id,
                        AcordoCooperacao.instituicao_id == d.ies,
                    )
                    .count(),
                    "media_atingimento_metas": media_ind,
                    "delta_evolucao_baseline": round(media_ind - media_bl, 2),
                }
            )
        return resultado


def obter_consolidado_temas(
    db: Session, rede_id: str, tema_id: str | None = None
) -> list[dict[str, Any]]:
    """Consulta vw_analitico_temas_estrategicos (com fallback ORM)."""
    from sqlalchemy import text as sa_text

    from app.services.filtros_service import buscar_tema_por_ref

    tema_obj = None
    if tema_id and str(tema_id).strip() and str(tema_id).strip().lower() not in ("todos", "todas"):
        tema_obj = buscar_tema_por_ref(db, rede_id, tema_id)
        if not tema_obj:
            return []

    try:
        sql = "SELECT * FROM vw_analitico_temas_estrategicos WHERE rede_id = :r"
        params: dict[str, Any] = {"r": rede_id}
        if tema_obj:
            sql += " AND tema_id = :t"
            params["t"] = tema_obj.id
        sql += " ORDER BY numero NULLS LAST, tema_nome"
        rows = db.execute(sa_text(sql), params).mappings().all()
        return [
            {
                "rede_id": r["rede_id"],
                "tema_id": str(r["tema_id"]) if r.get("tema_id") else None,
                "tema_nome": r["tema_nome"],
                "numero": r["numero"],
                "total_acoes": int(r["total_acoes"] or 0),
                "progresso_medio_acoes": float(r["progresso_medio_acoes"] or 0),
                "orcamento_aprovado": float(r["orcamento_aprovado"] or 0),
                "orcamento_executado": float(r["orcamento_executado"] or 0),
                "total_producoes": int(r["total_producoes"] or 0),
                "total_destaques": int(r["total_destaques"] or 0),
                "total_bolsas_mobilidade": int(r["total_bolsas_mobilidade"] or 0),
                "total_acordos_cooperacao": int(r["total_acordos_cooperacao"] or 0),
                "total_entregas_impacto": int(r["total_entregas_impacto"] or 0),
            }
            for r in rows
        ]
    except Exception:
        from app.models import Tema

        temas_q = db.query(Tema).filter(Tema.rede_id == rede_id)
        if tema_obj:
            temas_q = temas_q.filter(Tema.id == tema_obj.id)
        return [
            {
                "rede_id": rede_id,
                "tema_id": str(t.id),
                "tema_nome": t.nome,
                "numero": t.numero,
                "total_acoes": 0,
                "progresso_medio_acoes": 0.0,
                "orcamento_aprovado": 0.0,
                "orcamento_executado": 0.0,
                "total_producoes": 0,
                "total_destaques": 0,
                "total_bolsas_mobilidade": 0,
                "total_acordos_cooperacao": 0,
                "total_entregas_impacto": 0,
            }
            for t in temas_q.all()
        ]


def _contar_com_filtros(
    db: Session,
    rede_id: str,
    modelo,
    ies: str | None = None,
    tema_id: str | None = None,
    ano: int | None = None,
    condicoes_extras: tuple = (),
) -> int:
    from app.services.filtros_service import aplicar_filtros_cruzados

    q = db.query(modelo).filter(modelo.rede_id == rede_id)
    for cond in condicoes_extras:
        q = q.filter(cond)
    q = aplicar_filtros_cruzados(q, db, rede_id, modelo, ies=ies, tema_id=tema_id, ano=ano)
    return q.count()


def obter_resumo_dimensoes(
    db: Session,
    rede_id: str,
    ies: str | None = None,
    tema_id: str | None = None,
    ano: int | None = None,
) -> dict[str, Any]:
    """
    Agrega indicadores e quantitativos SSOT das 7 Dimensões (Anexo III do Edital 13/2025),
    evolução anual comparativa e cumprimento da Regra de 80% (2º e 5º ano).
    """
    from app.models import (
        AcaoComunicacao,
        AcolhimentoIah,
        AcordoCooperacao,
        BancaInternacional,
        BolsaMobilidade,
        CompartilhamentoInfraestrutura,
        CotutelaDuplaTitulacao,
        DisciplinaIoc,
        EventoIaH,
        GovernancaIes,
        IniciativaIoc,
        MarcoGovernanca,
        MissaoTrabalho,
        ParceiroNaoAcademico,
        PresencaEstrangeiro,
        ProducaoImpactoSociedade,
        ProducaoIntelectual,
        ProjetoCooperacaoAcademica,
        PropriedadeIntelectual,
        RedeInternacional,
    )

    d1 = {
        "governanca_ies": _contar_com_filtros(
            db, rede_id, GovernancaIes, ies=ies, tema_id=tema_id, ano=ano
        ),
        "compartilhamentos_infraestrutura": _contar_com_filtros(
            db, rede_id, CompartilhamentoInfraestrutura, ies=ies, tema_id=tema_id, ano=ano
        ),
        "marcos_governanca": _contar_com_filtros(
            db, rede_id, MarcoGovernanca, ies=ies, tema_id=tema_id, ano=ano
        ),
        "acoes_comunicacao": _contar_com_filtros(
            db, rede_id, AcaoComunicacao, ies=ies, tema_id=tema_id, ano=ano
        ),
    }
    d2 = {
        "acordos_cooperacao": _contar_com_filtros(
            db, rede_id, AcordoCooperacao, ies=ies, tema_id=tema_id, ano=ano
        ),
        "projetos_cooperacao": _contar_com_filtros(
            db, rede_id, ProjetoCooperacaoAcademica, ies=ies, tema_id=tema_id, ano=ano
        ),
        "redes_internacionais": _contar_com_filtros(
            db, rede_id, RedeInternacional, ies=ies, tema_id=tema_id, ano=ano
        ),
        "bancas_internacionais": _contar_com_filtros(
            db, rede_id, BancaInternacional, ies=ies, tema_id=tema_id, ano=ano
        ),
    }
    d3 = {
        "disciplinas_ioc": _contar_com_filtros(
            db, rede_id, DisciplinaIoc, ies=ies, tema_id=tema_id, ano=ano
        ),
        "iniciativas_curriculares": _contar_com_filtros(
            db,
            rede_id,
            IniciativaIoc,
            ies=ies,
            tema_id=tema_id,
            ano=ano,
            condicoes_extras=(
                IniciativaIoc.tipo.in_(
                    (
                        "PLE_PLA_ESTRANGEIROS",
                        "REFORMA_MATRIZ_CURRICULAR",
                        "COIL_MODULO_INTERNACIONAL",
                    )
                ),
            ),
        ),
        "cotutelas_dupla_titulacao": _contar_com_filtros(
            db, rede_id, CotutelaDuplaTitulacao, ies=ies, tema_id=tema_id, ano=ano
        ),
    }
    d4 = {
        "eventos_iah": _contar_com_filtros(
            db, rede_id, EventoIaH, ies=ies, tema_id=tema_id, ano=ano
        ),
        "acolhimento_iah": _contar_com_filtros(
            db, rede_id, AcolhimentoIah, ies=ies, tema_id=tema_id, ano=ano
        ),
        "capacitacoes_interculturais": _contar_com_filtros(
            db,
            rede_id,
            IniciativaIoc,
            ies=ies,
            tema_id=tema_id,
            ano=ano,
            condicoes_extras=(
                IniciativaIoc.tipo.in_(("LINGUA_ESTRANGEIRA", "INTERCULTURALIDADE", "GESTAO_RI")),
            ),
        ),
        "presencas_estrangeiros_sem_bolsa": _contar_com_filtros(
            db,
            rede_id,
            PresencaEstrangeiro,
            ies=ies,
            tema_id=tema_id,
            ano=ano,
            condicoes_extras=(PresencaEstrangeiro.is_mobilidade_formal.is_(False),),
        ),
    }
    d5 = {
        "bolsas_out": _contar_com_filtros(
            db,
            rede_id,
            BolsaMobilidade,
            ies=ies,
            tema_id=tema_id,
            ano=ano,
            condicoes_extras=(BolsaMobilidade.tipo_fluxo == "OUT",),
        ),
        "bolsas_in": _contar_com_filtros(
            db,
            rede_id,
            BolsaMobilidade,
            ies=ies,
            tema_id=tema_id,
            ano=ano,
            condicoes_extras=(BolsaMobilidade.tipo_fluxo == "IN",),
        ),
        "missoes_trabalho": _contar_com_filtros(
            db, rede_id, MissaoTrabalho, ies=ies, tema_id=tema_id, ano=ano
        ),
    }
    d6 = {
        "producoes_intelectuais": _contar_com_filtros(
            db, rede_id, ProducaoIntelectual, ies=ies, tema_id=tema_id, ano=ano
        ),
        "producoes_destaque": _contar_com_filtros(
            db,
            rede_id,
            ProducaoIntelectual,
            ies=ies,
            tema_id=tema_id,
            ano=ano,
            condicoes_extras=(ProducaoIntelectual.is_destaque_impacto.is_(True),),
        ),
        "propriedade_intelectual": _contar_com_filtros(
            db, rede_id, PropriedadeIntelectual, ies=ies, tema_id=tema_id, ano=ano
        ),
    }
    d7 = {
        "parceiros_nao_academicos": _contar_com_filtros(
            db, rede_id, ParceiroNaoAcademico, ies=ies, tema_id=tema_id, ano=ano
        ),
        "producoes_impacto_sociedade": _contar_com_filtros(
            db, rede_id, ProducaoImpactoSociedade, ies=ies, tema_id=tema_id, ano=ano
        ),
    }

    alertas_metas = obter_resumo_alertas_metas(
        db=db, rede_id=rede_id, ies=ies, tema_id=tema_id, ano=ano
    )
    return {
        "rede_id": rede_id,
        "filtros": {"ies": ies, "tema_id": tema_id, "ano": ano},
        "dimensoes": {
            "D1_governanca": d1,
            "D2_cooperacao": d2,
            "D3_curriculo_ioc": d3,
            "D4_em_casa_iah": d4,
            "D5_mobilidade": d5,
            "D6_producao_intelectual": d6,
            "D7_setor_nao_academico": d7,
        },
        "regra_80_porcento": alertas_metas,
    }


def obter_painel_consolidado(
    db: Session,
    rede_id: str,
    ies: str | None = None,
    tema_id: str | None = None,
    ano: int | None = None,
    brics_excludente: bool = False,
) -> dict[str, Any]:
    """Endpoint SSOT consolidado para o Painel Geral, Dimensões, Orçamento e Relatórios."""
    from app.services import orcamento_service

    alertas_metas = obter_resumo_alertas_metas(
        db=db, rede_id=rede_id, ies=ies, tema_id=tema_id, ano=ano
    )
    resumo_fin = orcamento_service.obter_resumo_financeiro(
        db=db, rede_id=rede_id, exercicio=ano, ies=ies, tema_id=tema_id, ano=ano
    )
    contrapartidas_gaia = orcamento_service.obter_resumo_contrapartidas_gaia(
        db=db, rede_id=rede_id, exercicio=ano
    )
    assimetrias = obter_assimetrias_regionais(db=db, rede_id=rede_id, ies=ies)
    por_tema = obter_consolidado_temas(db=db, rede_id=rede_id, tema_id=tema_id)
    resumo_dimensoes = obter_resumo_dimensoes(
        db=db, rede_id=rede_id, ies=ies, tema_id=tema_id, ano=ano
    )["dimensoes"]

    return {
        "rede_id": rede_id,
        "filtros": {
            "ies": ies,
            "tema_id": tema_id,
            "ano": ano,
            "brics_excludente": brics_excludente,
        },
        "financeiro": resumo_fin.model_dump(),
        "contrapartidas_gaia": contrapartidas_gaia,
        "metas_80": alertas_metas,
        "por_tema": por_tema,
        "assimetrias_regionais": assimetrias,
        "dimensoes": resumo_dimensoes,
    }


def obter_equidade_ppg_ies(db: Session, rede_id: str) -> list[dict[str, Any]]:
    """Retorna a distribuição equitativa ponderada por PPGs a partir de vw_equidade_ppg_ies (MET-13 / Onda 5.7)."""
    try:
        rows = db.execute(
            text(
                "SELECT ies, papel, qtd_ppgs, orcamento_aprovado, orcamento_executado, "
                "aprovado_por_ppg, executado_por_ppg "
                "FROM vw_equidade_ppg_ies WHERE rede_id = :r ORDER BY ies"
            ),
            {"r": rede_id},
        ).fetchall()
        return [
            {
                "ies": r[0],
                "papel": r[1],
                "qtd_ppgs": int(r[2] or 0),
                "total_ppgs": int(r[2] or 0),
                "orcamento_aprovado": float(r[3] or 0),
                "orcamento_executado": float(r[4] or 0),
                "aprovado_por_ppg": float(r[5] or 0),
                "executado_por_ppg": float(r[6] or 0),
                "valor_alocado": float(r[3] or 0),
                "valor_executado": float(r[4] or 0),
                "alocado_por_ppg": float(r[5] or 0),
            }
            for r in rows
        ]
    except Exception:
        return []


def obter_cobertura_beneficiarios_ies(
    db: Session,
    rede_id: str,
    ies: str | None = None,
    tema_id: str | None = None,
) -> list[dict[str, Any]]:
    """Consome diretamente `vw_cobertura_beneficiarios_ies` por IES e Tema (K-02)."""
    conds = ["rede_id = :r"]
    params: dict[str, Any] = {"r": rede_id}
    if ies and ies.strip() and ies.strip().lower() not in ("todos", "todas"):
        conds.append("LOWER(TRIM(COALESCE(instituicao_id, ''))) = :ies")
        params["ies"] = ies.strip().lower()
    if tema_id and tema_id.strip() and tema_id.strip().lower() not in ("todos", "todas"):
        from app.services.filtros_service import buscar_tema_por_ref

        tema_obj = buscar_tema_por_ref(db, rede_id, tema_id)
        if not tema_obj:
            return []
        conds.append("tema_id = :tema")
        params["tema"] = tema_obj.id

    rows = (
        db.execute(
            text(
                f"SELECT rede_id, instituicao_id, tema_id, bolsas, missoes, "
                f"beneficiarios_distintos, bolsas_in, bolsas_out, missoes_in, missoes_out, total_acoes "
                f"FROM vw_cobertura_beneficiarios_ies WHERE {' AND '.join(conds)} "
                f"ORDER BY instituicao_id NULLS LAST, tema_id NULLS LAST"
            ),
            params,
        )
        .mappings()
        .all()
    )
    return [
        {
            "rede_id": r["rede_id"],
            "instituicao_id": r["instituicao_id"],
            "tema_id": r["tema_id"],
            "bolsas": int(r["bolsas"] or 0),
            "missoes": int(r["missoes"] or 0),
            "beneficiarios_distintos": int(r["beneficiarios_distintos"] or 0),
            "bolsas_in": int(r["bolsas_in"] or 0),
            "bolsas_out": int(r["bolsas_out"] or 0),
            "missoes_in": int(r["missoes_in"] or 0),
            "missoes_out": int(r["missoes_out"] or 0),
            "total_acoes": int(r["total_acoes"] or 0),
        }
        for r in rows
    ]


def obter_cobertura_item_14_5(db: Session, rede_id: str) -> CoberturaDistribuicaoEquitativaResponse:
    """Verifica se todas as IES possuem beneficiários em missões e bolsas (FIN-009 / item 14.5 / K-02)."""
    ies_rede = sorted(
        {r.ies for r in db.query(DiagnosticoIes).filter(DiagnosticoIes.rede_id == rede_id).all()}
    )
    bolsas = db.query(BolsaMobilidade).filter(BolsaMobilidade.rede_id == rede_id).all()
    missoes = db.query(MissaoTrabalho).filter(MissaoTrabalho.rede_id == rede_id).all()
    temas = db.query(Tema).filter(Tema.rede_id == rede_id).all()

    ies_bolsa = {b.instituicao_id for b in bolsas if b.instituicao_id}
    ies_missao = {m.instituicao_id for m in missoes if m.instituicao_id}

    sem_bolsa = [ies for ies in ies_rede if ies not in ies_bolsa]
    sem_missao = [ies for ies in ies_rede if ies not in ies_missao]

    temas_descobertos: list[dict[str, Any]] = []
    for t in temas:
        ies_no_tema = {
            b.instituicao_id for b in bolsas if b.tema_id == t.nome and b.instituicao_id
        } | {m.instituicao_id for m in missoes if m.tema_id == t.nome and m.instituicao_id}
        faltantes = [ies for ies in ies_rede if ies not in ies_no_tema]
        if faltantes:
            temas_descobertos.append({"tema": t.nome, "ies_descobertas": faltantes})

    agreg_ies: dict[str, dict[str, int]] = {}
    try:
        rows_view = db.execute(
            text(
                "SELECT instituicao_id, "
                "SUM(bolsas) AS bolsas, SUM(missoes) AS missoes, "
                "SUM(beneficiarios_distintos) AS beneficiarios_distintos, "
                "SUM(bolsas_in) AS bolsas_in, SUM(bolsas_out) AS bolsas_out, "
                "SUM(missoes_in) AS missoes_in, SUM(missoes_out) AS missoes_out, "
                "SUM(total_acoes) AS total_acoes "
                "FROM vw_cobertura_beneficiarios_ies WHERE rede_id = :r "
                "GROUP BY instituicao_id ORDER BY instituicao_id"
            ),
            {"r": rede_id},
        ).mappings()
        for rv in rows_view:
            sigla = (rv["instituicao_id"] or "").strip() or "NAO_INFORMADA"
            agreg_ies[sigla] = {
                "bolsas": int(rv["bolsas"] or 0),
                "missoes": int(rv["missoes"] or 0),
                "beneficiarios_distintos": int(rv["beneficiarios_distintos"] or 0),
                "bolsas_in": int(rv["bolsas_in"] or 0),
                "bolsas_out": int(rv["bolsas_out"] or 0),
                "missoes_in": int(rv["missoes_in"] or 0),
                "missoes_out": int(rv["missoes_out"] or 0),
                "total_acoes": int(rv["total_acoes"] or 0),
            }
    except Exception:
        agreg_ies = {}

    for ies_sigla in ies_rede:
        agreg_ies.setdefault(
            ies_sigla,
            {
                "bolsas": 0,
                "missoes": 0,
                "beneficiarios_distintos": 0,
                "bolsas_in": 0,
                "bolsas_out": 0,
                "missoes_in": 0,
                "missoes_out": 0,
                "total_acoes": 0,
            },
        )

    por_ies = [
        CoberturaIesItem(instituicao_id=ies_k, **agreg_ies[ies_k])
        for ies_k in sorted(agreg_ies.keys())
    ]

    return CoberturaDistribuicaoEquitativaResponse(
        rede_id=rede_id,
        ies_sem_beneficiario_missao=sem_missao,
        ies_sem_beneficiario_bolsa=sem_bolsa,
        temas_com_ies_descoberta=temas_descobertos,
        atende_item_14_5=not sem_missao and not sem_bolsa,
        por_ies=por_ies,
    )


def _numero_meta(valor: Any) -> float | None:
    """Converte '1.234,5', '12', 3 ou 2.5 em número; texto qualitativo vira None."""
    if valor is None or valor == "":
        return None
    if isinstance(valor, int | float):
        return float(valor)
    texto_val = str(valor).strip()
    if "," in texto_val:
        texto_val = texto_val.replace(".", "").replace(",", ".")
    try:
        return float(texto_val)
    except ValueError:
        return None


def _indicadores_da_acao(acao: Any) -> list[dict[str, Any]]:
    """Indicadores da ação nos dois formatos gravados hoje.

    `indicadores_metas` (importação): titulo, tipo, situacao_atual, meta_2_ano, meta_final.
    `indicadores` (formulário): nome, natureza, situacao_atual|valor, meta_intermediaria, meta_final.
    """
    saida: list[dict[str, Any]] = []
    for item in deserializar_campo(getattr(acao, "indicadores_metas", None), []) or []:
        if not isinstance(item, dict):
            continue
        saida.append(
            {
                "nome": item.get("titulo") or item.get("nome") or "",
                "qualitativo": "quali"
                in str(item.get("tipo") or item.get("natureza") or "").lower(),
                "atual": item.get("situacao_atual"),
                "meta2": item.get("meta_2_ano", item.get("meta_intermediaria")),
                "meta_final": item.get("meta_final"),
                "cumprida2": item.get("cumprida_2_ano") is True,
                "cumprida_final": item.get("cumprida_final") is True,
            }
        )
    for item in deserializar_campo(getattr(acao, "indicadores", None), []) or []:
        if not isinstance(item, dict):
            continue
        valor = item.get("valor")
        saida.append(
            {
                "nome": item.get("nome") or item.get("titulo") or "",
                "qualitativo": str(item.get("natureza") or "").lower() == "qualitativo",
                "atual": valor if valor not in (None, "") else item.get("situacao_atual"),
                "meta2": item.get("meta_intermediaria", item.get("meta_2_ano")),
                "meta_final": item.get("meta_final", item.get("meta_5_ano")),
                "cumprida2": item.get("cumprida_2_ano") is True,
                "cumprida_final": item.get("cumprida_final") is True,
            }
        )
    return saida


def _meta_cumprida(ind: dict[str, Any], final: bool) -> bool | None:
    """True/False se o indicador entra na conta; None se não entra.

    Quantitativo: meta numérica > 0, cumprida quando a situação atual alcança a meta.
    Qualitativo: entra quando há meta escrita; só é cumprido quando marcado
    (`cumprida_2_ano` / `cumprida_final` = true no indicador).
    """
    meta = ind["meta_final"] if final else ind["meta2"]
    if ind["qualitativo"]:
        if meta is None or str(meta).strip() == "":
            return None
        return ind["cumprida_final"] if final else ind["cumprida2"]
    meta_num = _numero_meta(meta)
    if meta_num is None or meta_num <= 0:
        return None
    return (_numero_meta(ind["atual"]) or 0.0) >= meta_num


def contar_metas_das_acoes(acoes: list[Any], marco: str) -> tuple[int, int, list[dict[str, Any]]]:
    """Conta as metas do marco (quantitativas com meta > 0 e qualitativas com meta escrita).

    Marcos do 2º ano (ano_1, ano_2, ano_2_intermediario, ano_3) comparam com a meta do
    2º ano; ano_5/final, com a meta final. Documentos de plano (`plano_estrategico`)
    não são ações e ficam fora.
    """
    final = "5" in str(marco) or "final" in str(marco).lower()
    estipuladas = 0
    cumpridas = 0
    nao_cumpridas: list[dict[str, Any]] = []
    for a in acoes:
        if str(getattr(a, "tipo", "") or "") == "plano_estrategico":
            continue
        for ind in _indicadores_da_acao(a):
            ok = _meta_cumprida(ind, final)
            if ok is None:
                continue
            estipuladas += 1
            if ok:
                cumpridas += 1
            else:
                nao_cumpridas.append(
                    {
                        "id": str(getattr(a, "id", "")),
                        "titulo": getattr(a, "titulo", None),
                        "tema_nome": getattr(a, "tema_nome", None),
                        "indicador": ind["nome"],
                        "qualitativo": ind["qualitativo"],
                        "atual": ind["atual"],
                        "meta": ind["meta_final"] if final else ind["meta2"],
                    }
                )
    return estipuladas, cumpridas, nao_cumpridas


def obter_cumprimento_metas_marco(
    db: Session,
    rede_id: str,
    marco: str,
    tema_id: str | None = None,
) -> CumprimentoMetasMarcoResponse:
    """Cumprimento das metas dos indicadores do Plano de Ação em um marco, com recorte por tema (Edital 27.6 / M-01)."""
    acoes_todas = db.query(PlanoAcao).filter(PlanoAcao.rede_id == rede_id).all()

    tema_obj = None
    tema_filtro_norm: str | None = None
    if tema_id and tema_id.strip() and tema_id.strip().lower() not in ("todos", "todas"):
        from app.services.filtros_service import buscar_tema_por_ref

        tema_obj = buscar_tema_por_ref(db, rede_id, tema_id)
        tema_filtro_norm = tema_id.strip().lower()
        if not tema_obj:
            tema_match = db.query(Tema).filter(Tema.rede_id == rede_id).all()
            for t in tema_match:
                if (t.nome or "").strip().lower() == tema_filtro_norm or (
                    t.numero is not None and str(t.numero) == tema_filtro_norm
                ):
                    tema_obj = t
                    break
        if tema_obj:
            tema_filtro_norm = (tema_obj.nome or "").strip().lower()

    acoes = [
        a
        for a in acoes_todas
        if tema_filtro_norm is None
        or (tema_obj is not None and getattr(a, "tema_id", None) == tema_obj.id)
        or (getattr(a, "tema_nome", None) or "").strip().lower() == tema_filtro_norm
    ]

    estipuladas, cumpridas, nao_cumpridas = contar_metas_das_acoes(acoes, marco)

    acoes_por_tema: dict[str, list[Any]] = {}
    for a in acoes:
        if str(getattr(a, "tipo", "") or "") == "plano_estrategico":
            continue
        chave_tema = (getattr(a, "tema_nome", None) or "Sem tema").strip() or "Sem tema"
        acoes_por_tema.setdefault(chave_tema, []).append(a)

    por_tema: list[CumprimentoMetasTemaItem] = []
    for t_nome, t_acoes in sorted(acoes_por_tema.items()):
        t_est, t_cump, _ = contar_metas_das_acoes(t_acoes, marco)
        t_pct = round((t_cump / t_est) * 100.0, 2) if t_est > 0 else 0.0
        t_atende = t_pct >= 80.0 if t_est > 0 else False
        por_tema.append(
            CumprimentoMetasTemaItem(
                tema_nome=t_nome,
                metas_estipuladas=t_est,
                metas_cumpridas=t_cump,
                percentual=t_pct,
                atende_80_porcento=t_atende,
            )
        )

    pct_global = round((cumpridas / estipuladas) * 100.0, 2) if estipuladas > 0 else 0.0
    # Sem metas cadastradas não há como afirmar que a rede atende aos 80%.
    atende = pct_global >= 80.0 if estipuladas > 0 else False

    alerta_ano_2 = None
    eh_ano_2 = "2" in str(marco) or "intermediar" in str(marco).lower()
    if eh_ano_2 and not atende:
        if estipuladas == 0:
            alerta_ano_2 = (
                "Alerta preventivo Avaliação Intermediária (2º ano): nenhuma meta estipulada "
                "encontrada para demonstrar o cumprimento mínimo de 80% (Edital 13/2025 item 27.3)."
            )
        else:
            alerta_ano_2 = (
                f"Alerta preventivo Avaliação Intermediária (2º ano): cumprimento atual de {pct_global:.1f}% "
                f"({cumpridas}/{estipuladas}) está abaixo do mínimo de 80% exigido para continuidade "
                "(Edital 13/2025 item 27.3 / 27.6)."
            )

    return CumprimentoMetasMarcoResponse(
        rede_id=rede_id,
        marco=marco,
        tema_id=tema_id,
        metas_estipuladas=estipuladas,
        metas_cumpridas=cumpridas,
        percentual_global=pct_global,
        atende_80_porcento=atende,
        metas_nao_cumpridas=nao_cumpridas,
        justificativa_obrigatoria=not atende,
        por_tema=por_tema,
        alerta_preventivo_ano_2=alerta_ano_2,
    )


def _agregar_por_eixo_tema(db: Session, rede_id: str, eixo: str) -> AgregadoOdsPoliticaResponse:
    temas = db.query(Tema).filter(Tema.rede_id == rede_id).all()
    acoes = db.query(PlanoAcao).filter(PlanoAcao.rede_id == rede_id).all()

    acoes_por_tema: dict[str, list[PlanoAcao]] = {}
    for a in acoes:
        chave_tema = str(getattr(a, "tema_nome", None) or getattr(a, "tema_id", None) or "")
        acoes_por_tema.setdefault(chave_tema, []).append(a)

    grupos: dict[str, dict[str, Any]] = {}
    for t in temas:
        codigos = (t.ods or []) if eixo == "ods" else (t.politicas or [])
        acoes_t = acoes_por_tema.get(t.nome, [])
        for cod in codigos:
            k = str(cod)
            if k not in grupos:
                grupos[k] = {"temas": set(), "acoes": 0, "soma_prog": 0.0}
            grupos[k]["temas"].add(t.nome)
            grupos[k]["acoes"] += len(acoes_t)
            grupos[k]["soma_prog"] += sum(float(a.progresso or 0) for a in acoes_t)

    itens = [
        AgregadoOdsPoliticaItem(
            codigo=k,
            total_temas=len(v["temas"]),
            total_acoes=v["acoes"],
            progresso_medio=round(v["soma_prog"] / v["acoes"], 2) if v["acoes"] > 0 else 0.0,
        )
        for k, v in sorted(grupos.items())
    ]
    return AgregadoOdsPoliticaResponse(rede_id=rede_id, eixo=eixo, itens=itens)


def agregar_por_ods(db: Session, rede_id: str) -> AgregadoOdsPoliticaResponse:
    return _agregar_por_eixo_tema(db, rede_id, "ods")


def agregar_por_politica(db: Session, rede_id: str) -> AgregadoOdsPoliticaResponse:
    return _agregar_por_eixo_tema(db, rede_id, "politica")
