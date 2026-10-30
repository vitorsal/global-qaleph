# -*- coding: utf-8 -*-
"""
diagnostico_service.py — Regras de negócio para Diagnóstico por IES, SWOT consolidado
e Governança institucional.
"""

import json
import uuid
from datetime import date, datetime, timezone
from typing import Optional, List, Dict, Any
from fastapi import HTTPException
from sqlalchemy import text
from sqlalchemy.orm import Session

from automacao.models import DiagnosticoIes, GovernancaIes
from automacao.schemas.diagnostico import (
    DiagnosticoIesCreate,
    DiagnosticoIesUpdate,
    GovernancaIesCreate,
    GovernancaIesUpdate,
    SemearGovernancaPayload,
)
from automacao.services.redes_service import exigir_pode_gerir_rede


# ── Diagnóstico IES ────────────────────────────────────────────────────────

def listar_diagnosticos(db: Session, rede_id: str) -> List[DiagnosticoIes]:
    """Lista todos os diagnósticos da rede."""
    return (
        db.query(DiagnosticoIes)
        .filter(DiagnosticoIes.rede_id == rede_id)
        .order_by(DiagnosticoIes.ies)
        .all()
    )


def obter_diagnostico(db: Session, rede_id: str, ies: str) -> DiagnosticoIes:
    """Recupera o diagnóstico de uma IES ou lança 404."""
    diag = db.query(DiagnosticoIes).filter(
        DiagnosticoIes.rede_id == rede_id,
        DiagnosticoIes.ies == ies,
    ).first()
    if not diag:
        raise HTTPException(status_code=404, detail=f"Diagnóstico da IES '{ies}' não encontrado na rede '{rede_id}'.")
    return diag


def salvar_diagnostico(db: Session, rede_id: str, dados: DiagnosticoIesCreate) -> DiagnosticoIes:
    """Cria ou atualiza (upsert) o diagnóstico de uma IES."""
    diag = db.query(DiagnosticoIes).filter(
        DiagnosticoIes.rede_id == rede_id,
        DiagnosticoIes.ies == dados.ies,
    ).first()

    if not diag:
        diag = DiagnosticoIes(ies=dados.ies, rede_id=rede_id)
        db.add(diag)

    update_dict = dados.model_dump(exclude_unset=True, exclude={"ies"})
    for campo, valor in update_dict.items():
        if hasattr(diag, campo):
            setattr(diag, campo, valor)

    db.commit()
    db.refresh(diag)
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


def atualizar_diagnostico(db: Session, rede_id: str, ies: str, dados: DiagnosticoIesUpdate) -> DiagnosticoIes:
    """Atualização parcial do diagnóstico de uma IES."""
    diag = obter_diagnostico(db, rede_id, ies)
    update_dict = dados.model_dump(exclude_unset=True)
    for campo, valor in update_dict.items():
        if hasattr(diag, campo):
            setattr(diag, campo, valor)
    db.commit()
    db.refresh(diag)
    return diag


# ── Governança IES ─────────────────────────────────────────────────────────

def listar_governanca(
    db: Session,
    rede_id: str,
    ies: Optional[str] = None,
    ano: Optional[int] = None,
) -> List[GovernancaIes]:
    """Lista registros de governança com filtros opcionais."""
    query = db.query(GovernancaIes).filter(GovernancaIes.rede_id == rede_id)
    if ies:
        query = query.filter(GovernancaIes.ies == ies)
    if ano:
        query = query.filter(GovernancaIes.ano == ano)
    return query.order_by(GovernancaIes.ies, GovernancaIes.ano).all()


def obter_governanca(db: Session, rede_id: str, governanca_id: str) -> GovernancaIes:
    """Recupera um registro de governança ou lança 404."""
    gov = db.query(GovernancaIes).filter(
        GovernancaIes.rede_id == rede_id,
        GovernancaIes.id == governanca_id,
    ).first()
    if not gov:
        raise HTTPException(status_code=404, detail=f"Registro de governança '{governanca_id}' não encontrado.")
    return gov


def salvar_governanca(db: Session, rede_id: str, dados: GovernancaIesCreate) -> GovernancaIes:
    """Cria ou atualiza um registro de governança para IES/ano."""
    existente = db.query(GovernancaIes).filter(
        GovernancaIes.rede_id == rede_id,
        GovernancaIes.ies == dados.ies,
        GovernancaIes.ano == dados.ano,
    ).first()

    if existente:
        update_dict = dados.model_dump(exclude_unset=True, exclude={"ies", "ano"})
        for campo, valor in update_dict.items():
            if hasattr(existente, campo):
                setattr(existente, campo, valor)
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

    db.add(gov)
    db.commit()
    db.refresh(gov)
    return gov


def atualizar_governanca(db: Session, rede_id: str, governanca_id: str, dados: GovernancaIesUpdate) -> GovernancaIes:
    """Atualização parcial de um registro de governança."""
    gov = obter_governanca(db, rede_id, governanca_id)
    update_dict = dados.model_dump(exclude_unset=True)
    for campo, valor in update_dict.items():
        if hasattr(gov, campo):
            setattr(gov, campo, valor)
    db.commit()
    db.refresh(gov)
    return gov


def semear_governanca(db: Session, rede_id: str, payload: SemearGovernancaPayload) -> List[GovernancaIes]:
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
        raise HTTPException(status_code=404, detail=f"Nenhum registro de governança encontrado para o ano {payload.ano_origem}.")

    criados = []
    for fonte in fontes:
        existente = db.query(GovernancaIes).filter(
            GovernancaIes.rede_id == rede_id,
            GovernancaIes.ies == fonte.ies,
            GovernancaIes.ano == payload.ano_destino,
        ).first()
        if existente:
            continue

        novo = GovernancaIes(
            id=uuid.uuid4(),
            rede_id=rede_id,
            ies=fonte.ies,
            ano=payload.ano_destino,
            pei_publicado=fonte.pei_publicado,
            pei_arquivo=fonte.pei_arquivo,
            unidade_ri=fonte.unidade_ri,
            centro_linguistico=fonte.centro_linguistico,
            recursos=fonte.recursos,
            recursos_descricao=fonte.recursos_descricao,
            sem_recursos=fonte.sem_recursos,
            ppgs_nota_5=fonte.ppgs_nota_5,
            ppgs_nota_6=fonte.ppgs_nota_6,
            ppgs_nota_7=fonte.ppgs_nota_7,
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


def salvar_diagnostico_swot(db: Session, rede_id: str, dados: Dict[str, Any], user: dict) -> Dict[str, Any]:
    """SWOT é peça consolidada da rede (documento único, id 'rede'). Exige abrangência de rede."""
    exigir_pode_gerir_rede(db, user, rede_id)

    valores: Dict[str, Any] = {}
    for campo in dados:
        if campo not in CAMPOS_SWOT:
            raise HTTPException(400, f"Campo desconhecido: {campo}. Aceitos: {', '.join(sorted(CAMPOS_SWOT))}.")
        v = str(dados[campo] or "").strip()
        if len(v) > SWOT_MAX_LEN:
            raise HTTPException(400, f"{campo}: texto com {len(v)} caracteres; o limite é {SWOT_MAX_LEN}.")
        valores[campo] = v or None

    if not any(valores.values()):
        raise HTTPException(400, "Nada a salvar. Informe ao menos um de: forças, fraquezas, oportunidades, ameaças.")

    doc_id = "rede"
    row = db.execute(
        text("SELECT dados FROM colecoes_documentos WHERE rede_id = :r AND colecao = 'diagnostico_swot' AND doc_id = :id"),
        {"r": rede_id, "id": doc_id},
    ).fetchone()

    atual = row[0] if row and isinstance(row[0], dict) else {}
    criado = not bool(row)

    campos_alterados = [c for c in valores if json.dumps(atual.get(c)) != json.dumps(valores[c])]
    if not criado and not campos_alterados:
        return {"ok": True, "rede": rede_id, "id": doc_id, "criado": False, "alterado": False, "campos": []}

    agora = datetime.now(timezone.utc).isoformat()
    uid = user.get("sub") or user.get("email")
    nome = user.get("nome") or user.get("email")

    patch = {**atual, **valores}
    patch["atualizado_em"] = agora
    patch["atualizado_por"] = uid
    patch["atualizado_por_nome"] = nome

    historico = patch.get("historico") if isinstance(patch.get("historico"), list) else []
    historico.append({
        "acao": "criado" if criado else "atualizado",
        "por": uid,
        "por_nome": nome,
        "em": agora,
        "campos": campos_alterados,
    })
    patch["historico"] = historico

    if criado:
        patch["criado_em"] = agora
        patch["criado_por"] = uid
        patch["criado_por_nome"] = nome

    db.execute(
        text("""
            INSERT INTO colecoes_documentos (rede_id, colecao, doc_id, dados, criado_em, atualizado_em)
            VALUES (:r, 'diagnostico_swot', :id, CAST(:dados AS jsonb), NOW(), NOW())
            ON CONFLICT (rede_id, colecao, doc_id) DO UPDATE SET dados = CAST(:dados AS jsonb), atualizado_em = NOW()
        """),
        {"r": rede_id, "id": doc_id, "dados": json.dumps(patch, default=str)},
    )
    db.commit()

    return {"ok": True, "rede": rede_id, "id": doc_id, "criado": criado, "alterado": True, "campos": campos_alterados}
