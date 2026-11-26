# -*- coding: utf-8 -*-
"""
diagnostico_service.py — Regras de negócio para Diagnóstico por IES, SWOT consolidado
e Governança institucional.
"""

import json
import uuid
from datetime import UTC, date, datetime
from typing import Any

from fastapi import HTTPException
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.models import (
    DiagnosticoBlocoStatus,
    DiagnosticoIes,
    DiagnosticoSwot,
    GovernancaIes,
    TemaPpg,
)
from app.models.plataforma import FilaColetor
from app.schemas.diagnostico import (
    _REGIOES_PRIORITARIAS,
    BlocoDiagnosticoStatusItem,
    DiagnosticoIesCreate,
    DiagnosticoIesUpdate,
    GovernancaIesCreate,
    GovernancaIesUpdate,
    ProgressoDiagnosticoResponse,
    SemearGovernancaPayload,
    ValidacaoComposicaoRedeResponse,
    ValidacaoNotasPpgResponse,
    _resolver_regiao_por_uf,
)
from app.services.redes_service import exigir_pode_gerir_rede
from app.tasks.lib.ingestao import agendar_coleta_nova_ies, disparar_coleta_reativa


# ── Diagnóstico IES ────────────────────────────────────────────────────────


def listar_diagnosticos(db: Session, rede_id: str) -> list[DiagnosticoIes]:
    """Lista todos os diagnósticos da rede."""
    return (
        db.query(DiagnosticoIes)
        .filter(DiagnosticoIes.rede_id == rede_id)
        .order_by(DiagnosticoIes.ies)
        .all()
    )


def obter_diagnostico(db: Session, rede_id: str, ies: str) -> DiagnosticoIes:
    """Recupera o diagnóstico de uma IES ou lança 404."""
    diag = (
        db.query(DiagnosticoIes)
        .filter(
            DiagnosticoIes.rede_id == rede_id,
            DiagnosticoIes.ies == ies,
        )
        .first()
    )
    if not diag:
        raise HTTPException(
            status_code=404,
            detail=f"Diagnóstico da IES '{ies}' não encontrado na rede '{rede_id}'.",
        )
    return diag


def _validar_regras_edital_ies(db: Session, rede_id: str, ies: str, is_coordenadora: bool):
    """
    Valida as regras definitivas do Edital CAPES para a composição da rede:
    - Limite de 1 Instituição Coordenadora.
    - Limite de no máximo 5 Instituições Associadas (totalizando no máximo 6 IES).
    """
    outras_ies = (
        db.query(DiagnosticoIes)
        .filter(
            DiagnosticoIes.rede_id == rede_id,
            DiagnosticoIes.ies != ies,
        )
        .all()
    )

    # Limite total de 6 IES na rede (1 Coordenadora + até 5 Associadas)
    if len(outras_ies) >= 6:
        raise HTTPException(
            status_code=400,
            detail="O Edital CAPES permite no máximo 6 Instituições participantes por rede (1 Coordenadora e até 5 Associadas).",
        )

    if is_coordenadora:
        coord_existente = next(
            (
                i
                for i in outras_ies
                if i.is_coordenadora or (i.papel and i.papel.lower() == "coordenadora")
            ),
            None,
        )
        if coord_existente:
            raise HTTPException(
                status_code=400,
                detail=f"A rede já possui a Instituição Coordenadora '{coord_existente.ies}'. O Edital CAPES permite apenas 1 Coordenadora por rede.",
            )
    else:
        associadas = [
            i
            for i in outras_ies
            if not i.is_coordenadora and (not i.papel or i.papel.lower() != "coordenadora")
        ]
        if len(associadas) >= 5:
            raise HTTPException(
                status_code=400,
                detail="O Edital CAPES permite no máximo 5 Instituições Associadas por rede.",
            )


def salvar_diagnostico(db: Session, rede_id: str, dados: DiagnosticoIesCreate) -> DiagnosticoIes:
    """Cria ou atualiza (upsert) o diagnóstico de uma IES respeitando limites do Edital CAPES."""
    # Sincronização estrita de is_coordenadora e papel
    is_coord = dados.is_coordenadora
    if dados.papel and dados.papel.lower() == "coordenadora":
        is_coord = True
        dados.is_coordenadora = True
    elif is_coord:
        dados.papel = "coordenadora"
    elif not dados.papel:
        dados.papel = "associada"
    dados.is_coordenadora = bool(is_coord)

    _validar_regras_edital_ies(
        db=db, rede_id=rede_id, ies=dados.ies, is_coordenadora=dados.is_coordenadora
    )

    diag = (
        db.query(DiagnosticoIes)
        .filter(
            DiagnosticoIes.rede_id == rede_id,
            DiagnosticoIes.ies == dados.ies,
        )
        .first()
    )
    eh_nova_ies = diag is None

    if not diag:
        diag = DiagnosticoIes(ies=dados.ies, rede_id=rede_id)
        db.add(diag)

    update_dict = dados.model_dump(exclude_unset=True, exclude={"ies"})
    for campo, valor in update_dict.items():
        if hasattr(diag, campo):
            setattr(diag, campo, valor)

    db.commit()
    db.refresh(diag)
    if eh_nova_ies:
        agendar_coleta_nova_ies(rede_id=rede_id, ies=diag.ies, db=db)
    return diag


def submeter_diagnostico(db: Session, rede_id: str, ies: str) -> DiagnosticoIes:
    """Marca o diagnóstico como enviado, registrando a data de submissão."""
    diag = obter_diagnostico(db, rede_id, ies)
    if diag.status == "enviado":
        raise HTTPException(status_code=400, detail=f"Diagnóstico da IES '{ies}' já foi submetido.")
    diag.status = "enviado"
    diag.data_envio = date.today()
    db.commit()
    db.refresh(diag)
    return diag


def atualizar_diagnostico(
    db: Session, rede_id: str, ies: str, dados: DiagnosticoIesUpdate
) -> DiagnosticoIes:
    """Atualização parcial do diagnóstico de uma IES com validação de limites do edital."""
    diag = obter_diagnostico(db, rede_id, ies)

    novo_is_coord = dados.is_coordenadora
    novo_papel = dados.papel
    if novo_papel is not None and novo_papel.lower() == "coordenadora":
        novo_is_coord = True
    elif novo_is_coord is not None:
        novo_papel = "coordenadora" if novo_is_coord else "associada"

    if novo_is_coord is not None or novo_papel is not None:
        efetivo_is_coord = bool(
            novo_is_coord if novo_is_coord is not None else diag.is_coordenadora
        )
        _validar_regras_edital_ies(
            db=db, rede_id=rede_id, ies=ies, is_coordenadora=efetivo_is_coord
        )

    update_dict = dados.model_dump(exclude_unset=True)
    if novo_is_coord is not None:
        update_dict["is_coordenadora"] = novo_is_coord
    if novo_papel is not None:
        update_dict["papel"] = novo_papel

    for campo, valor in update_dict.items():
        if hasattr(diag, campo):
            setattr(diag, campo, valor)
    precisa_coleta_ies = any(k in update_dict for k in ("nome_completo", "ror_id", "openalex_id"))
    disparar_coleta_reativa(
        db,
        rede_id=rede_id,
        modulos=(
            ("sucupira_observatorio", "openalex_ies", "dimensoes_calcular")
            if precisa_coleta_ies
            else ("dimensoes_calcular",)
        ),
        ies=diag.ies if precisa_coleta_ies else None,
        motivo="atualizar_diagnostico_ies",
    )
    db.commit()
    db.refresh(diag)
    return diag


def remover_diagnostico(db: Session, rede_id: str, ies: str) -> bool:
    """Remove o diagnóstico (vínculo da IES) da rede, bloqueando se houver registros dependentes."""
    diag = obter_diagnostico(db, rede_id, ies)
    sigla_upper = diag.ies.strip().upper()
    try:
        db.query(DiagnosticoBlocoStatus).filter(
            DiagnosticoBlocoStatus.rede_id == rede_id,
            DiagnosticoBlocoStatus.ies == diag.ies,
        ).delete(synchronize_session=False)
        db.query(FilaColetor).filter(
            FilaColetor.rede_id == rede_id,
            FilaColetor.ies == sigla_upper,
            FilaColetor.status == "pendente",
        ).delete(synchronize_session=False)
        db.delete(diag)
        db.commit()
    except IntegrityError as exc:
        db.rollback()
        raise HTTPException(
            status_code=409,
            detail=(
                "Não é possível remover a instituição pois existem registros vinculados a ela "
                "(PPGs, termos, orçamento, membros ou ações)."
            ),
        ) from exc
    return True


# ── Governança IES ─────────────────────────────────────────────────────────


def listar_governanca(
    db: Session,
    rede_id: str,
    ies: str | None = None,
    ano: int | None = None,
    tema_id: str | None = None,
) -> list[GovernancaIes]:
    """Lista registros de governança com filtros opcionais."""
    from app.services.filtros_service import aplicar_filtros_cruzados

    query = db.query(GovernancaIes).filter(GovernancaIes.rede_id == rede_id)
    query = aplicar_filtros_cruzados(
        query, db, rede_id, GovernancaIes, ies=ies, tema_id=tema_id, ano=ano
    )
    return query.order_by(GovernancaIes.ies, GovernancaIes.ano).all()


def obter_governanca(db: Session, rede_id: str, governanca_id: str) -> GovernancaIes:
    """Recupera um registro de governança ou lança 404."""
    gov = (
        db.query(GovernancaIes)
        .filter(
            GovernancaIes.rede_id == rede_id,
            GovernancaIes.id == governanca_id,
        )
        .first()
    )
    if not gov:
        raise HTTPException(
            status_code=404, detail=f"Registro de governança '{governanca_id}' não encontrado."
        )
    return gov


def _calcular_porte_ppgs(gov: GovernancaIes) -> int:
    return sum(
        int(getattr(gov, col, 0) or 0)
        for col in ("ppgs_nota_3", "ppgs_nota_4", "ppgs_nota_5", "ppgs_nota_6", "ppgs_nota_7")
    )


def salvar_governanca(db: Session, rede_id: str, dados: GovernancaIesCreate) -> GovernancaIes:
    """Cria ou atualiza um registro de governança para IES/ano."""
    existente = (
        db.query(GovernancaIes)
        .filter(
            GovernancaIes.rede_id == rede_id,
            GovernancaIes.ies == dados.ies,
            GovernancaIes.ano == dados.ano,
        )
        .first()
    )

    if existente:
        update_dict = dados.model_dump(exclude_unset=True, exclude={"ies", "ano"})
        for campo, valor in update_dict.items():
            if hasattr(existente, campo):
                setattr(existente, campo, valor)
        existente.ppgs_total_porte = _calcular_porte_ppgs(existente)
        db.commit()
        db.refresh(existente)
        return existente

    gov = GovernancaIes(
        id=uuid.uuid4(),
        rede_id=rede_id,
        ies=dados.ies,
        ano=dados.ano,
        semeado_de=dados.semeado_de,
    )
    for campo, valor in dados.model_dump(exclude={"ies", "ano", "semeado_de"}).items():
        if hasattr(gov, campo) and valor is not None:
            setattr(gov, campo, valor)
    gov.ppgs_total_porte = _calcular_porte_ppgs(gov)

    db.add(gov)
    db.commit()
    db.refresh(gov)
    return gov


def atualizar_governanca(
    db: Session, rede_id: str, governanca_id: str, dados: GovernancaIesUpdate
) -> GovernancaIes:
    """Atualização parcial de um registro de governança."""
    gov = obter_governanca(db, rede_id, governanca_id)
    update_dict = dados.model_dump(exclude_unset=True)
    for campo, valor in update_dict.items():
        if hasattr(gov, campo):
            setattr(gov, campo, valor)
    gov.ppgs_total_porte = _calcular_porte_ppgs(gov)
    db.commit()
    db.refresh(gov)
    return gov


def semear_governanca(
    db: Session, rede_id: str, payload: SemearGovernancaPayload
) -> list[GovernancaIes]:
    """
    Copia os registros de governança de um ano origem para um ano destino.
    Preserva a rastreabilidade via campo semeado_de.
    """
    fontes = db.query(GovernancaIes).filter(
        GovernancaIes.rede_id == rede_id,
        GovernancaIes.ano == payload.ano_origem,
    )
    if payload.ies_lista:
        fontes = fontes.filter(GovernancaIes.ies.in_(payload.ies_lista))
    fontes = fontes.all()

    if not fontes:
        raise HTTPException(
            status_code=404,
            detail=f"Nenhum registro de governança encontrado para o ano {payload.ano_origem}.",
        )

    criados = []
    for fonte in fontes:
        existente = (
            db.query(GovernancaIes)
            .filter(
                GovernancaIes.rede_id == rede_id,
                GovernancaIes.ies == fonte.ies,
                GovernancaIes.ano == payload.ano_destino,
            )
            .first()
        )
        if existente:
            continue

        novo = GovernancaIes(
            id=uuid.uuid4(),
            rede_id=rede_id,
            ies=fonte.ies,
            ano=payload.ano_destino,
            unidade_ri=fonte.unidade_ri,
            centro_linguistico=fonte.centro_linguistico,
            recursos=fonte.recursos,
            recursos_descricao=fonte.recursos_descricao,
            sem_recursos=fonte.sem_recursos,
            ppgs_nota_3=fonte.ppgs_nota_3,
            ppgs_nota_4=fonte.ppgs_nota_4,
            ppgs_nota_5=fonte.ppgs_nota_5,
            ppgs_nota_6=fonte.ppgs_nota_6,
            ppgs_nota_7=fonte.ppgs_nota_7,
            ppgs_total_porte=_calcular_porte_ppgs(fonte),
            observacoes=fonte.observacoes,
            semeado_de=fonte.ies,
        )
        db.add(novo)
        criados.append(novo)

    db.commit()
    for c in criados:
        db.refresh(c)
    return criados


# ── SWOT consolidado da rede ──────────────────────────────────────────────

CAMPOS_SWOT = {"forcas", "fraquezas", "oportunidades", "ameacas"}
SWOT_MAX_LEN = 20000


def salvar_diagnostico_swot(
    db: Session, rede_id: str, dados: dict[str, Any], user: dict
) -> dict[str, Any]:
    """SWOT é peça consolidada da rede (documento único, id 'rede'). Exige abrangência de rede."""
    exigir_pode_gerir_rede(db, user, rede_id)

    valores: dict[str, Any] = {}
    for campo in dados:
        if campo not in CAMPOS_SWOT:
            raise HTTPException(
                400, f"Campo desconhecido: {campo}. Aceitos: {', '.join(sorted(CAMPOS_SWOT))}."
            )
        v = str(dados[campo] or "").strip()
        if len(v) > SWOT_MAX_LEN:
            raise HTTPException(
                400, f"{campo}: texto com {len(v)} caracteres; o limite é {SWOT_MAX_LEN}."
            )
        valores[campo] = v or None

    if not any(valores.values()):
        raise HTTPException(
            400, "Nada a salvar. Informe ao menos um de: forças, fraquezas, oportunidades, ameaças."
        )

    doc_id = "rede"
    swot = (
        db.query(DiagnosticoSwot)
        .filter(DiagnosticoSwot.rede_id == rede_id)
        .order_by(DiagnosticoSwot.criado_em.asc())
        .first()
    )
    criado = swot is None
    atual = (
        {c: getattr(swot, c) for c in ("forcas", "fraquezas", "oportunidades", "ameacas")}
        if swot
        else {}
    )

    campos_alterados = [c for c in valores if json.dumps(atual.get(c)) != json.dumps(valores[c])]
    if not criado and not campos_alterados:
        return {
            "ok": True,
            "rede": rede_id,
            "id": doc_id,
            "criado": False,
            "alterado": False,
            "campos": [],
        }

    agora = datetime.now(UTC).isoformat()
    uid = user.get("sub") or user.get("email")
    nome = user.get("nome") or user.get("email")

    if criado:
        swot = DiagnosticoSwot(
            id=uuid.uuid5(uuid.NAMESPACE_DNS, f"{rede_id}:diagnostico_swot:rede"),
            rede_id=rede_id,
            criado_por=uid,
            historico=[],
        )
        db.add(swot)
    for campo, valor in valores.items():
        setattr(swot, campo, valor)
    swot.atualizado_por = uid
    historico = list(swot.historico or [])
    historico.append(
        {
            "acao": "criado" if criado else "atualizado",
            "por": uid,
            "por_nome": nome,
            "em": agora,
            "campos": campos_alterados,
        }
    )
    swot.historico = historico
    db.commit()

    return {
        "ok": True,
        "rede": rede_id,
        "id": doc_id,
        "criado": criado,
        "alterado": True,
        "campos": campos_alterados,
    }


def validar_composicao_diagnostico(db: Session, rede_id: str) -> ValidacaoComposicaoRedeResponse:
    """Valida composição da rede (GC-001: 4-6 IES, 1 coordenadora, 3/4 regiões, N/NE/CO)."""
    ies_lista = db.query(DiagnosticoIes).filter(DiagnosticoIes.rede_id == rede_id).all()
    qtd = len(ies_lista)
    pendencias: list[str] = []

    if qtd < 4 or qtd > 6:
        pendencias.append(
            f"Quantidade de IES/IP ({qtd}) fora da faixa permitida (4 a 6 instituições, item 4.1)."
        )

    coordenadoras = sum(
        1
        for i in ies_lista
        if bool(i.is_coordenadora) or str(i.papel or "").strip().lower() == "coordenadora"
    )
    if coordenadoras != 1:
        pendencias.append(
            f"A rede deve possuir exatamente 1 IES coordenadora (encontradas: {coordenadoras})."
        )

    regioes: set[str] = set()
    for i in ies_lista:
        reg = i.regiao
        if not reg:
            uf_ref = i.uf_sede or i.uf
            if uf_ref:
                try:
                    r_enum = _resolver_regiao_por_uf(uf_ref)
                    reg = r_enum.value if r_enum else None
                except ValueError:
                    reg = None
        if reg:
            regioes.add(str(reg).strip().upper())

    regioes_minimas = 3 if qtd <= 4 else 4
    if len(regioes) < regioes_minimas:
        pendencias.append(
            f"Rede com {qtd} IES exige pelo menos {regioes_minimas} regiões distintas (encontradas: {len(regioes)})."
        )

    possui_n_ne_co = bool(regioes & _REGIOES_PRIORITARIAS)
    if not possui_n_ne_co:
        pendencias.append(
            "É obrigatória a presença de pelo menos uma instituição das regiões Norte, Nordeste ou Centro-Oeste (item 4.5)."
        )

    return ValidacaoComposicaoRedeResponse(
        rede_id=rede_id,
        qtd_ies=qtd,
        qtd_coordenadoras=coordenadoras,
        regioes_distintas=sorted(regioes),
        regioes_minimas_exigidas=regioes_minimas,
        possui_n_ne_co=possui_n_ne_co,
        atende_regra=len(pendencias) == 0,
        pendencias=pendencias,
    )


def validar_notas_ppg_rede(db: Session, rede_id: str) -> ValidacaoNotasPpgResponse:
    """Valida regras dos itens 4.7, 4.7.1, 4.7.2 e 4.7.3 sobre notas dos PPGs (GC-002)."""
    ies_rows = db.query(DiagnosticoIes).filter(DiagnosticoIes.rede_id == rede_id).all()
    gov_rows = db.query(GovernancaIes).filter(GovernancaIes.rede_id == rede_id).all()
    ppgs_tema = db.query(TemaPpg).filter(TemaPpg.rede_id == rede_id).all()

    ies_coord = next(
        (
            i.ies
            for i in ies_rows
            if bool(i.is_coordenadora) or str(i.papel or "").strip().lower() == "coordenadora"
        ),
        None,
    )
    regiao_coord = next((i.regiao for i in ies_rows if i.ies == ies_coord), None)
    regiao_por_ies = {i.ies: i.regiao for i in ies_rows}

    gov_por_ies: dict[str, tuple[int, int]] = {}
    for g in gov_rows:
        n6 = int(g.ppgs_nota_6 or 0)
        n7 = int(g.ppgs_nota_7 or 0)
        prev6, prev7 = gov_por_ies.get(g.ies, (0, 0))
        gov_por_ies[g.ies] = (max(prev6, n6), max(prev7, n7))

    associadas_com_6_ou_7 = 0
    excecoes_4_7_1: list[str] = []
    mesma_regiao: list[str] = []
    for ies_sigla, (n6, n7) in gov_por_ies.items():
        if ies_sigla == ies_coord:
            continue
        total_6_7 = n6 + n7
        if total_6_7 > 0:
            if total_6_7 <= 7:
                excecoes_4_7_1.append(ies_sigla)
            else:
                associadas_com_6_ou_7 += 1
                if regiao_coord and regiao_por_ies.get(ies_sigla) == regiao_coord:
                    mesma_regiao.append(ies_sigla)

    qtd_ies = len(ies_rows)
    limite_permitido = 2 if qtd_ies >= 6 else 1

    coord_ppg_3_4_5 = any(
        (p.is_ies_coordenadora or p.ies == ies_coord) and str(p.nota) in ("3", "4", "5")
        for p in ppgs_tema
    )

    pendencias: list[str] = []
    if associadas_com_6_ou_7 > limite_permitido:
        pendencias.append(
            f"Associadas com PPG nota 6/7 ({associadas_com_6_ou_7}) excede o limite ({limite_permitido}, item 4.7)."
        )
    if mesma_regiao:
        pendencias.append(
            f"Associada(s) com PPG 6/7 na mesma região da coordenadora: {', '.join(mesma_regiao)} (item 4.7.2)."
        )
    if not coord_ppg_3_4_5:
        pendencias.append(
            "A IES coordenadora deve incluir pelo menos um PPG nota 3, 4 ou 5 na proposta (item 4.7.3)."
        )

    return ValidacaoNotasPpgResponse(
        rede_id=rede_id,
        associadas_com_6_ou_7=associadas_com_6_ou_7,
        limite_permitido=limite_permitido,
        excecoes_item_4_7_1=sorted(excecoes_4_7_1),
        associadas_em_regiao_igual_coordenadora=sorted(mesma_regiao),
        coordenadora_possui_ppg_3_4_5=coord_ppg_3_4_5,
        atende_regra=len(pendencias) == 0,
        pendencias=pendencias,
    )


def obter_progresso_diagnostico(db: Session, rede_id: str) -> ProgressoDiagnosticoResponse:
    """Retorna progresso dos 10 blocos do Manual 6.2 por IES (DIM-021)."""
    rows = (
        db.query(DiagnosticoBlocoStatus)
        .filter(DiagnosticoBlocoStatus.rede_id == rede_id)
        .order_by(DiagnosticoBlocoStatus.ies, DiagnosticoBlocoStatus.bloco)
        .all()
    )
    por_ies: dict[str, list[BlocoDiagnosticoStatusItem]] = {}
    concluidos = 0
    for r in rows:
        item = BlocoDiagnosticoStatusItem(
            ies=r.ies,
            bloco=r.bloco,
            nao_possui=bool(r.nao_possui),
            concluido=bool(r.concluido),
        )
        por_ies.setdefault(r.ies, []).append(item)
        if r.concluido or r.nao_possui:
            concluidos += 1

    total_blocos = len(rows) if rows else 0
    pct = round((concluidos / total_blocos) * 100.0, 2) if total_blocos > 0 else 0.0
    return ProgressoDiagnosticoResponse(
        rede_id=rede_id,
        total_blocos_esperados=total_blocos,
        total_concluidos=concluidos,
        percentual_conclusao=pct,
        por_ies=por_ies,
    )
