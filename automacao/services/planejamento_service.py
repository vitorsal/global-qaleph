# -*- coding: utf-8 -*-
"""
planejamento_service.py — Regras de negócio e persistência de Temas, Planos de Ação e PEI.
"""

import json
import uuid
from typing import Optional, List, Dict, Any
from uuid import UUID
from fastapi import HTTPException
from sqlalchemy.orm import Session

from automacao.models import Tema, PlanoAcao, PlanoAcaoPei
from automacao.schemas.planejamento import (
    TemaCreate,
    TemaUpdate,
    PlanoAcaoCreate,
    PlanoAcaoUpdate,
    PlanoAcaoPeiCreate,
    PlanoAcaoPeiUpdate,
)


def deserializar_campo(valor: Any, padrao: Any = None) -> Any:
    """Garante a desserialização de listas/dicionários que possam vir como JSON string ou array de caracteres."""
    if valor is None:
        return padrao
    if isinstance(valor, list) and valor and valor[0] == "[" and valor[-1] == "]":
        try:
            return json.loads("".join(valor))
        except Exception:
            pass
    if isinstance(valor, str):
        try:
            return json.loads(valor)
        except Exception:
            return padrao if padrao is not None else valor
    return valor


def serializar_tema(t: Tema, progresso_medio: float = 0.0, total_acoes: int = 0) -> Dict[str, Any]:
    """Serializa a entidade Tema para formato compatível com TemaResponse."""
    return {
        "nome": t.nome,
        "rede_id": t.rede_id,
        "numero": t.numero,
        "coordenador": t.coordenador,
        "ods": deserializar_campo(t.ods, []),
        "politicas": deserializar_campo(t.politicas, []),
        "coordenadores": deserializar_campo(t.coordenadores, None),
        "grandes_areas": deserializar_campo(t.grandes_areas, []),
        "ies_participantes": deserializar_campo(t.ies_participantes, []),
        "justificativa": t.justificativa,
        "objetivos": t.objetivos,
        "ppgs": deserializar_campo(t.ppgs, None),
        "progresso_medio": round(progresso_medio, 1),
        "total_acoes": total_acoes,
    }


def serializar_plano(p: PlanoAcao) -> Dict[str, Any]:
    """Serializa a entidade PlanoAcao para formato compatível com PlanoAcaoResponse."""
    return {
        "id": p.id,
        "rede_id": p.rede_id,
        "tema_nome": p.tema_nome,
        "ies": p.ies,
        "numero": p.numero,
        "titulo": p.titulo,
        "descricao": p.descricao,
        "tipo": p.tipo,
        "responsavel": p.responsavel,
        "parceiro": p.parceiro,
        "status": p.status,
        "progresso": p.progresso or 0,
        "data_inicio": p.data_inicio,
        "data_fim": p.data_fim,
        "prazo": p.prazo,
        "orcamento": float(p.orcamento) if p.orcamento is not None else None,
        "ods": deserializar_campo(p.ods, []),
        "politicas": deserializar_campo(p.politicas, []),
        "reduz_assimetrias": bool(p.reduz_assimetrias),
        "justificativa_nao_execucao": p.justificativa_nao_execucao,
        "indicadores": deserializar_campo(p.indicadores, None),
    }


def serializar_pei(pei: PlanoAcaoPei) -> Dict[str, Any]:
    """Serializa a entidade PlanoAcaoPei para formato compatível com PlanoAcaoPeiResponse."""
    return {
        "id": pei.id,
        "rede_id": pei.rede_id,
        "ies": pei.ies,
        "papel": pei.papel,
        "status": pei.status,
        "data_envio": pei.data_envio,
        "arquivo": pei.arquivo,
        "tamanho": pei.tamanho,
        "alinhamento_pdi": deserializar_campo(pei.alinhamento_pdi, None),
        "anuencia": deserializar_campo(pei.anuencia, None),
        "pdi_referencia": deserializar_campo(pei.pdi_referencia, None),
    }


# ── 1. Temas Estratégicos ───────────────────────────────────────────────────
def listar_temas(db: Session, rede_id: str) -> List[Dict[str, Any]]:
    """Lista todos os temas estratégicos da rede calculando o progresso percentual agregado."""
    temas = db.query(Tema).filter(Tema.rede_id == rede_id).order_by(Tema.numero.asc()).all()
    resultado = []

    for t in temas:
        acoes = db.query(PlanoAcao).filter(
            PlanoAcao.rede_id == rede_id,
            PlanoAcao.tema_nome == t.nome,
        ).all()

        total = len(acoes)
        progresso = sum(a.progresso or 0 for a in acoes) / total if total > 0 else 0.0
        resultado.append(serializar_tema(t, progresso_medio=progresso, total_acoes=total))

    return resultado


def obter_tema(db: Session, rede_id: str, tema_nome: str) -> Dict[str, Any]:
    """Recupera um tema estratégico com todas as suas ações vinculadas."""
    t = db.query(Tema).filter(
        Tema.rede_id == rede_id,
        Tema.nome == tema_nome,
    ).first()

    if not t:
        raise HTTPException(status_code=404, detail=f"Tema '{tema_nome}' não encontrado na rede '{rede_id}'.")

    acoes = db.query(PlanoAcao).filter(
        PlanoAcao.rede_id == rede_id,
        PlanoAcao.tema_nome == tema_nome,
    ).order_by(PlanoAcao.numero.asc()).all()

    total = len(acoes)
    progresso = sum(a.progresso or 0 for a in acoes) / total if total > 0 else 0.0

    tema_dict = serializar_tema(t, progresso_medio=progresso, total_acoes=total)
    tema_dict["acoes"] = [serializar_plano(a) for a in acoes]
    return tema_dict


def criar_tema(db: Session, rede_id: str, dados: TemaCreate) -> Dict[str, Any]:
    """Cadastra um novo tema estratégico na rede."""
    existente = db.query(Tema).filter(
        Tema.rede_id == rede_id,
        Tema.nome == dados.nome,
    ).first()

    if existente:
        raise HTTPException(status_code=409, detail=f"Tema com o nome '{dados.nome}' já existe nesta rede.")

    novo_tema = Tema(
        nome=dados.nome,
        rede_id=rede_id,
        numero=dados.numero,
        coordenador=dados.coordenador,
        ods=dados.ods,
        politicas=dados.politicas,
        coordenadores=dados.coordenadores,
        grandes_areas=dados.grandes_areas,
        ies_participantes=dados.ies_participantes,
        justificativa=dados.justificativa,
        objetivos=dados.objetivos,
        ppgs=dados.ppgs,
    )
    db.add(novo_tema)
    db.commit()
    db.refresh(novo_tema)
    return serializar_tema(novo_tema)


def atualizar_tema(db: Session, rede_id: str, tema_nome: str, dados: TemaUpdate) -> Dict[str, Any]:
    """Atualiza atributos do tema estratégico (o nome permanece imutável)."""
    tema = db.query(Tema).filter(
        Tema.rede_id == rede_id,
        Tema.nome == tema_nome,
    ).first()

    if not tema:
        raise HTTPException(status_code=404, detail=f"Tema '{tema_nome}' não encontrado.")

    update_dict = dados.model_dump(exclude_unset=True)
    for campo, valor in update_dict.items():
        if hasattr(tema, campo):
            setattr(tema, campo, valor)

    db.commit()
    db.refresh(tema)

    acoes = db.query(PlanoAcao).filter(
        PlanoAcao.rede_id == rede_id,
        PlanoAcao.tema_nome == tema_nome,
    ).all()
    total = len(acoes)
    progresso = sum(a.progresso or 0 for a in acoes) / total if total > 0 else 0.0

    return serializar_tema(tema, progresso_medio=progresso, total_acoes=total)


def deletar_tema(db: Session, rede_id: str, tema_nome: str) -> bool:
    """Exclui o tema e suas ações em cascata para preservar integridade relacional."""
    tema = db.query(Tema).filter(
        Tema.rede_id == rede_id,
        Tema.nome == tema_nome,
    ).first()

    if not tema:
        raise HTTPException(status_code=404, detail=f"Tema '{tema_nome}' não encontrado.")

    db.query(PlanoAcao).filter(
        PlanoAcao.rede_id == rede_id,
        PlanoAcao.tema_nome == tema_nome,
    ).delete()

    db.delete(tema)
    db.commit()
    return True


# ── 2. Planos de Ação ───────────────────────────────────────────────────────
def listar_planos_acao(
    db: Session,
    rede_id: str,
    tema_nome: Optional[str] = None,
    ies: Optional[str] = None,
    status: Optional[str] = None,
) -> List[Dict[str, Any]]:
    """Lista ações dos planos aplicando filtros opcionais."""
    query = db.query(PlanoAcao).filter(PlanoAcao.rede_id == rede_id)

    if tema_nome:
        query = query.filter(PlanoAcao.tema_nome == tema_nome)
    if ies:
        query = query.filter(PlanoAcao.ies == ies)
    if status:
        query = query.filter(PlanoAcao.status == status)

    planos = query.order_by(PlanoAcao.numero.asc(), PlanoAcao.data_inicio.asc()).all()
    return [serializar_plano(p) for p in planos]


def obter_plano_acao(db: Session, rede_id: str, plano_id: UUID) -> Dict[str, Any]:
    """Recupera uma ação específica por UUID."""
    plano = db.query(PlanoAcao).filter(
        PlanoAcao.rede_id == rede_id,
        PlanoAcao.id == plano_id,
    ).first()

    if not plano:
        raise HTTPException(status_code=404, detail=f"Ação do plano '{plano_id}' não encontrada.")
    return serializar_plano(plano)


def criar_plano_acao(db: Session, rede_id: str, dados: PlanoAcaoCreate) -> Dict[str, Any]:
    """Cria uma nova ação associada a um tema estratégico válido."""
    tema = db.query(Tema).filter(
        Tema.rede_id == rede_id,
        Tema.nome == dados.tema_nome,
    ).first()

    if not tema:
        raise HTTPException(
            status_code=400,
            detail=f"Não é possível criar ação: tema '{dados.tema_nome}' não existe na rede '{rede_id}'."
        )

    novo_plano = PlanoAcao(
        id=uuid.uuid4(),
        rede_id=rede_id,
        tema_nome=dados.tema_nome,
        ies=dados.ies,
        numero=dados.numero,
        titulo=dados.titulo,
        descricao=dados.descricao,
        tipo=dados.tipo,
        responsavel=dados.responsavel,
        parceiro=dados.parceiro,
        status=dados.status,
        progresso=dados.progresso,
        data_inicio=dados.data_inicio,
        data_fim=dados.data_fim,
        prazo=dados.prazo,
        orcamento=dados.orcamento,
        ods=dados.ods,
        politicas=dados.politicas,
        reduz_assimetrias=dados.reduz_assimetrias,
        justificativa_nao_execucao=dados.justificativa_nao_execucao,
        indicadores=dados.indicadores,
    )
    db.add(novo_plano)
    db.commit()
    db.refresh(novo_plano)
    return serializar_plano(novo_plano)


def atualizar_plano_acao(
    db: Session,
    rede_id: str,
    plano_id: UUID,
    dados: PlanoAcaoUpdate,
) -> Dict[str, Any]:
    """Atualiza atributos da ação do plano."""
    plano = db.query(PlanoAcao).filter(
        PlanoAcao.rede_id == rede_id,
        PlanoAcao.id == plano_id,
    ).first()

    if not plano:
        raise HTTPException(status_code=404, detail=f"Ação do plano '{plano_id}' não encontrada.")

    update_dict = dados.model_dump(exclude_unset=True)
    for campo, valor in update_dict.items():
        if hasattr(plano, campo):
            setattr(plano, campo, valor)

    db.commit()
    db.refresh(plano)
    return serializar_plano(plano)


def deletar_plano_acao(db: Session, rede_id: str, plano_id: UUID) -> bool:
    """Exclui uma ação do plano."""
    plano = db.query(PlanoAcao).filter(
        PlanoAcao.rede_id == rede_id,
        PlanoAcao.id == plano_id,
    ).first()

    if not plano:
        raise HTTPException(status_code=404, detail=f"Ação do plano '{plano_id}' não encontrada.")

    db.delete(plano)
    db.commit()
    return True


# ── 3. Plano de Ação PEI (Plano Estratégico de Internacionalização) ─────────
def listar_peis(db: Session, rede_id: str) -> List[Dict[str, Any]]:
    """Lista todos os registros de PEI por IES na rede."""
    peis = db.query(PlanoAcaoPei).filter(PlanoAcaoPei.rede_id == rede_id).order_by(PlanoAcaoPei.ies.asc()).all()
    return [serializar_pei(p) for p in peis]


def obter_pei(db: Session, rede_id: str, ies: str) -> Dict[str, Any]:
    """Recupera o PEI da IES solicitada."""
    pei = db.query(PlanoAcaoPei).filter(
        PlanoAcaoPei.rede_id == rede_id,
        PlanoAcaoPei.ies == ies,
    ).first()

    if not pei:
        raise HTTPException(status_code=404, detail=f"PEI da IES '{ies}' não encontrado.")
    return serializar_pei(pei)


def salvar_pei(db: Session, rede_id: str, dados: PlanoAcaoPeiCreate) -> Dict[str, Any]:
    """Cadastra ou atualiza o status e arquivos do PEI da IES."""
    pei = db.query(PlanoAcaoPei).filter(
        PlanoAcaoPei.rede_id == rede_id,
        PlanoAcaoPei.ies == dados.ies,
    ).first()

    if not pei:
        pei = PlanoAcaoPei(
            id=uuid.uuid4(),
            rede_id=rede_id,
            ies=dados.ies,
            papel=dados.papel,
            status=dados.status,
            data_envio=dados.data_envio,
            arquivo=dados.arquivo,
            tamanho=dados.tamanho,
            alinhamento_pdi=dados.alinhamento_pdi,
            anuencia=dados.anuencia,
            pdi_referencia=dados.pdi_referencia,
        )
        db.add(pei)
    else:
        pei.papel = dados.papel
        pei.status = dados.status
        pei.data_envio = dados.data_envio
        if dados.arquivo:
            pei.arquivo = dados.arquivo
        if dados.tamanho:
            pei.tamanho = dados.tamanho
        if dados.alinhamento_pdi:
            pei.alinhamento_pdi = dados.alinhamento_pdi
        if dados.anuencia:
            pei.anuencia = dados.anuencia
        if dados.pdi_referencia:
            pei.pdi_referencia = dados.pdi_referencia

    db.commit()
    db.refresh(pei)
    return serializar_pei(pei)
