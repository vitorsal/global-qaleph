# -*- coding: utf-8 -*-
"""
cooperacao_service.py — Regras de negócio e travas de edital para a Dimensão 2:
Cooperação e Visibilidade Internacional.

Inclui:
1. Gestão de Acordos e Parcerias Internacionais (sem anexo obrigatório).
2. Cotutela e Dupla Titulação com linha de base agregada por PPG e contagem de beneficiados.
3. Produção Intelectual Relevante com validação de tetos do Edital CAPES:
   - Máximo de 3 produções por Tema Estratégico.
   - Teto global da Rede: (60 + qtd_associadas * 6), restrito à faixa de 60 a 90 produções.
   - Flag is_impacto_nao_academico para destacar produções com o setor multissetorial.
"""

import uuid
from typing import Optional, List, Dict, Any
from datetime import datetime, timezone
from fastapi import HTTPException
from sqlalchemy.orm import Session
from sqlalchemy import func

from automacao.models import (
    AcordoCooperacao,
    CotutelaDuplaTitulacao,
    ProducaoDestaque,
    DiagnosticoIes,
)
from automacao.schemas.cooperacao import (
    AcordoCooperacaoCreate,
    AcordoCooperacaoUpdate,
    EstatisticasAcordosResponse,
    CotutelaDuplaTitulacaoCreate,
    CotutelaDuplaTitulacaoUpdate,
    ResumoCotutelasResponse,
    ResumoCotutelaPpgItem,
    ProducaoDestaqueCreate,
    ProducaoDestaqueUpdate,
    EstatisticasProducoesDestaqueResponse,
)


# ── 1. Parcerias e Acordos de Cooperação ────────────────────────────────────

def listar_acordos(
    db: Session,
    rede_id: str,
    instituicao_id: Optional[str] = None,
    regiao_geografica: Optional[str] = None,
    tipo_parceria: Optional[str] = None,
    tema_id: Optional[str] = None,
) -> List[AcordoCooperacao]:
    """Lista acordos de cooperação da rede com filtros opcionais."""
    query = db.query(AcordoCooperacao).filter(AcordoCooperacao.rede_id == rede_id)
    if instituicao_id:
        query = query.filter(AcordoCooperacao.instituicao_id == instituicao_id)
    if regiao_geografica:
        query = query.filter(AcordoCooperacao.regiao_geografica == regiao_geografica.upper())
    if tipo_parceria:
        query = query.filter(AcordoCooperacao.tipo_parceria == tipo_parceria.upper())
    if tema_id:
        query = query.filter(AcordoCooperacao.tema_id == tema_id)
    return query.order_by(AcordoCooperacao.criado_em.desc()).all()


def obter_acordo(db: Session, rede_id: str, acordo_id: uuid.UUID) -> AcordoCooperacao:
    """Recupera um acordo pelo UUID."""
    acordo = db.query(AcordoCooperacao).filter(
        AcordoCooperacao.id == acordo_id,
        AcordoCooperacao.rede_id == rede_id,
    ).first()
    if not acordo:
        raise HTTPException(status_code=404, detail=f"Acordo de cooperação '{acordo_id}' não encontrado na rede '{rede_id}'.")
    return acordo


def criar_acordo(
    db: Session,
    rede_id: str,
    dados: AcordoCooperacaoCreate,
) -> AcordoCooperacao:
    """Cadastra um novo acordo/parceria internacional sem exigência de upload de PDF."""
    acordo = AcordoCooperacao(
        id=uuid.uuid4(),
        rede_id=rede_id,
        instituicao_id=dados.instituicao_id,
        nome_parceiro=dados.nome_parceiro,
        pais=dados.pais,
        regiao_geografica=dados.regiao_geografica.value if hasattr(dados.regiao_geografica, "value") else str(dados.regiao_geografica).upper(),
        tipo_parceria=dados.tipo_parceria.value if hasattr(dados.tipo_parceria, "value") else str(dados.tipo_parceria).upper(),
        tema_id=dados.tema_id,
        data_inicio=dados.data_inicio,
        data_fim=dados.data_fim,
        status=dados.status or "ativo",
        descricao=dados.descricao,
        criado_em=datetime.now(timezone.utc),
        atualizado_em=datetime.now(timezone.utc),
    )
    db.add(acordo)
    db.commit()
    db.refresh(acordo)
    return acordo


def atualizar_acordo(
    db: Session,
    rede_id: str,
    acordo_id: uuid.UUID,
    dados: AcordoCooperacaoUpdate,
) -> AcordoCooperacao:
    """Atualização cadastral de um acordo/parceria internacional."""
    acordo = obter_acordo(db, rede_id, acordo_id)
    update_data = dados.model_dump(exclude_unset=True)
    for campo, valor in update_data.items():
        if hasattr(acordo, campo):
            if campo in ("regiao_geografica", "tipo_parceria") and valor is not None:
                valor = valor.value if hasattr(valor, "value") else str(valor).upper()
            setattr(acordo, campo, valor)
    acordo.atualizado_em = datetime.now(timezone.utc)
    db.commit()
    db.refresh(acordo)
    return acordo


def deletar_acordo(db: Session, rede_id: str, acordo_id: uuid.UUID) -> None:
    """Remove um acordo cadastrado."""
    acordo = obter_acordo(db, rede_id, acordo_id)
    db.delete(acordo)
    db.commit()


def obter_estatisticas_acordos(db: Session, rede_id: str) -> EstatisticasAcordosResponse:
    """Retorna métricas consolidadas dos acordos de cooperação."""
    acordos = db.query(AcordoCooperacao).filter(AcordoCooperacao.rede_id == rede_id).all()
    por_regiao: Dict[str, int] = {}
    por_tipo: Dict[str, int] = {}
    por_ies: Dict[str, int] = {}
    com_tema = 0

    for a in acordos:
        por_regiao[a.regiao_geografica] = por_regiao.get(a.regiao_geografica, 0) + 1
        por_tipo[a.tipo_parceria] = por_tipo.get(a.tipo_parceria, 0) + 1
        por_ies[a.instituicao_id] = por_ies.get(a.instituicao_id, 0) + 1
        if a.tema_id:
            com_tema += 1

    return EstatisticasAcordosResponse(
        rede_id=rede_id,
        total_acordos=len(acordos),
        por_regiao=por_regiao,
        por_tipo=por_tipo,
        por_instituicao=por_ies,
        acordos_com_tema=com_tema,
    )


# ── 2. Cotutela e Dupla Titulação ───────────────────────────────────────────

def listar_cotutelas(
    db: Session,
    rede_id: str,
    ppg_id: Optional[str] = None,
    tipo_titulacao: Optional[str] = None,
    ano_referencia: Optional[int] = None,
) -> List[CotutelaDuplaTitulacao]:
    """Lista registros de titulação conjunta."""
    query = db.query(CotutelaDuplaTitulacao).filter(CotutelaDuplaTitulacao.rede_id == rede_id)
    if ppg_id:
        query = query.filter(CotutelaDuplaTitulacao.ppg_id == ppg_id)
    if tipo_titulacao:
        query = query.filter(CotutelaDuplaTitulacao.tipo_titulacao == tipo_titulacao.upper())
    if ano_referencia is not None:
        query = query.filter(CotutelaDuplaTitulacao.ano_referencia == ano_referencia)
    return query.order_by(CotutelaDuplaTitulacao.ppg_id, CotutelaDuplaTitulacao.criado_em.desc()).all()


def obter_cotutela(db: Session, rede_id: str, cotutela_id: uuid.UUID) -> CotutelaDuplaTitulacao:
    """Recupera registro de titulação conjunta pelo UUID."""
    c = db.query(CotutelaDuplaTitulacao).filter(
        CotutelaDuplaTitulacao.id == cotutela_id,
        CotutelaDuplaTitulacao.rede_id == rede_id,
    ).first()
    if not c:
        raise HTTPException(status_code=404, detail=f"Registro de titulação '{cotutela_id}' não encontrado na rede '{rede_id}'.")
    return c


def criar_cotutela(
    db: Session,
    rede_id: str,
    dados: CotutelaDuplaTitulacaoCreate,
) -> CotutelaDuplaTitulacao:
    """Cria novo registro de cotutela ou dupla titulação por PPG."""
    c = CotutelaDuplaTitulacao(
        id=uuid.uuid4(),
        rede_id=rede_id,
        ppg_id=dados.ppg_id,
        instituicao_id=dados.instituicao_id,
        tipo_titulacao=dados.tipo_titulacao.value if hasattr(dados.tipo_titulacao, "value") else str(dados.tipo_titulacao).upper(),
        ies_estrangeira=dados.ies_estrangeira,
        qtd_alunos_beneficiados=dados.qtd_alunos_beneficiados or 0,
        ano_referencia=dados.ano_referencia,
        descricao=dados.descricao,
        criado_em=datetime.now(timezone.utc),
        atualizado_em=datetime.now(timezone.utc),
    )
    db.add(c)
    db.commit()
    db.refresh(c)
    return c


def atualizar_cotutela(
    db: Session,
    rede_id: str,
    cotutela_id: uuid.UUID,
    dados: CotutelaDuplaTitulacaoUpdate,
) -> CotutelaDuplaTitulacao:
    """Atualização parcial de cotutela ou dupla titulação."""
    c = obter_cotutela(db, rede_id, cotutela_id)
    update_data = dados.model_dump(exclude_unset=True)
    for campo, valor in update_data.items():
        if hasattr(c, campo):
            if campo == "tipo_titulacao" and valor is not None:
                valor = valor.value if hasattr(valor, "value") else str(valor).upper()
            setattr(c, campo, valor)
    c.atualizado_em = datetime.now(timezone.utc)
    db.commit()
    db.refresh(c)
    return c


def deletar_cotutela(db: Session, rede_id: str, cotutela_id: uuid.UUID) -> None:
    """Remove registro de titulação conjunta."""
    c = obter_cotutela(db, rede_id, cotutela_id)
    db.delete(c)
    db.commit()


def obter_resumo_cotutelas(db: Session, rede_id: str) -> ResumoCotutelasResponse:
    """
    Retorna o resumo consolidado de cotutelas e dupla titulação computado por PPG,
    separando a Linha de Base (2017-2024) da Execução (>=2026).
    """
    todos = db.query(CotutelaDuplaTitulacao).filter(CotutelaDuplaTitulacao.rede_id == rede_id).all()

    ppgs_map: Dict[str, Dict[str, Any]] = {}
    lb_ppgs = set()
    lb_cotutelas = 0
    lb_dupla = 0
    lb_beneficiados = 0

    ex_ppgs = set()
    ex_cotutelas = 0
    ex_dupla = 0
    ex_beneficiados = 0

    for reg in todos:
        ppg = reg.ppg_id
        if ppg not in ppgs_map:
            ppgs_map[ppg] = {
                "ppg_id": ppg,
                "instituicao_id": reg.instituicao_id,
                "total_programas": 1,
                "total_cotutelas": 0,
                "total_dupla_titulacao": 0,
                "alunos_cotutela": 0,
                "alunos_dupla_titulacao": 0,
                "total_beneficiados": 0,
                "ies_estrangeiras": set(),
            }

        p_info = ppgs_map[ppg]
        p_info["ies_estrangeiras"].add(reg.ies_estrangeira)
        qtd = reg.qtd_alunos_beneficiados or 0
        p_info["total_beneficiados"] += qtd

        if reg.tipo_titulacao == "COTUTELA":
            p_info["total_cotutelas"] += 1
            p_info["alunos_cotutela"] += qtd
        else:
            p_info["total_dupla_titulacao"] += 1
            p_info["alunos_dupla_titulacao"] += qtd

        # Separação temporal
        ano = reg.ano_referencia
        if ano is None or ano <= 2024:
            lb_ppgs.add(ppg)
            lb_beneficiados += qtd
            if reg.tipo_titulacao == "COTUTELA":
                lb_cotutelas += 1
            else:
                lb_dupla += 1
        else:
            ex_ppgs.add(ppg)
            ex_beneficiados += qtd
            if reg.tipo_titulacao == "COTUTELA":
                ex_cotutelas += 1
            else:
                ex_dupla += 1

    lista_ppgs = [
        ResumoCotutelaPpgItem(
            ppg_id=p["ppg_id"],
            instituicao_id=p["instituicao_id"],
            total_programas=1,
            total_cotutelas=p["total_cotutelas"],
            total_dupla_titulacao=p["total_dupla_titulacao"],
            alunos_cotutela=p["alunos_cotutela"],
            alunos_dupla_titulacao=p["alunos_dupla_titulacao"],
            total_beneficiados=p["total_beneficiados"],
            ies_estrangeiras=sorted(list(p["ies_estrangeiras"])),
        )
        for p in sorted(ppgs_map.values(), key=lambda x: x["ppg_id"])
    ]

    total_beneficiados_global = sum(p.total_beneficiados for p in lista_ppgs)
    total_cotutelas_global = sum(p.total_cotutelas for p in lista_ppgs)
    total_dupla_global = sum(p.total_dupla_titulacao for p in lista_ppgs)

    return ResumoCotutelasResponse(
        rede_id=rede_id,
        total_programas=len(ppgs_map),
        total_cotutelas=total_cotutelas_global,
        total_dupla_titulacao=total_dupla_global,
        total_alunos_beneficiados=total_beneficiados_global,
        linha_base_2017_2024={
            "total_programas": len(lb_ppgs),
            "total_cotutelas": lb_cotutelas,
            "total_dupla_titulacao": lb_dupla,
            "total_alunos_beneficiados": lb_beneficiados,
        },
        execucao_2026_em_diante={
            "total_programas": len(ex_ppgs),
            "total_cotutelas": ex_cotutelas,
            "total_dupla_titulacao": ex_dupla,
            "total_alunos_beneficiados": ex_beneficiados,
        },
        por_ppg=lista_ppgs,
    )


# ── 3. Produção Intelectual Relevante (Com Travas de Edital) ────────────────

def calcular_limite_global_rede(db: Session, rede_id: str) -> Dict[str, Any]:
    """
    Calcula o teto global de produções em destaque da Rede com base no Edital CAPES:
    Fórmula: (60 + (qtd_associadas * 6)), restrito à faixa de 60 a 90 produções.
    """
    qtd_associadas = db.query(DiagnosticoIes).filter(
        DiagnosticoIes.rede_id == rede_id,
        DiagnosticoIes.is_coordenadora == False,
        DiagnosticoIes.papel != 'coordenadora',
    ).count()

    limite_bruto = 60 + (qtd_associadas * 6)
    limite_global = min(90, max(60, limite_bruto))
    return {
        "qtd_associadas": qtd_associadas,
        "limite_global": limite_global,
    }


def verificar_travas_producao_destaque(
    db: Session,
    rede_id: str,
    tema_id: str,
    producao_id_ignorar: Optional[uuid.UUID] = None,
) -> None:
    """
    Aplica as travas estritas do Edital CAPES para produções em destaque:
    1. Teto de no máximo 3 produções por Tema Estratégico.
    2. Teto global da Rede calculado por 60 + (qtd_associadas * 6), faixa 60 a 90.
    """
    # Trava 1: No máximo 3 por tema
    query_tema = db.query(ProducaoDestaque).filter(
        ProducaoDestaque.rede_id == rede_id,
        ProducaoDestaque.tema_id == tema_id,
    )
    if producao_id_ignorar:
        query_tema = query_tema.filter(ProducaoDestaque.id != producao_id_ignorar)

    qtd_no_tema = query_tema.count()
    if qtd_no_tema >= 3:
        raise HTTPException(
            status_code=422,
            detail=(
                f"Teto do Edital CAPES atingido: limite de no máximo 3 produções em destaque "
                f"por Tema Estratégico (o tema '{tema_id}' já possui {qtd_no_tema} produções cadastradas)."
            ),
        )

    # Trava 2: Teto global da rede
    info_limite = calcular_limite_global_rede(db, rede_id)
    limite_global = info_limite["limite_global"]
    qtd_associadas = info_limite["qtd_associadas"]

    query_rede = db.query(ProducaoDestaque).filter(ProducaoDestaque.rede_id == rede_id)
    if producao_id_ignorar:
        query_rede = query_rede.filter(ProducaoDestaque.id != producao_id_ignorar)

    total_rede = query_rede.count()
    if total_rede >= limite_global:
        raise HTTPException(
            status_code=422,
            detail=(
                f"Teto global da Rede atingido: limite de {limite_global} produções em destaque "
                f"(fórmula do edital: 60 + {qtd_associadas} associadas x 6, máximo 90). "
                f"A rede já possui {total_rede} produções cadastradas."
            ),
        )


def listar_producoes(
    db: Session,
    rede_id: str,
    tema_id: Optional[str] = None,
    instituicao_id: Optional[str] = None,
    is_impacto_nao_academico: Optional[bool] = None,
) -> List[ProducaoDestaque]:
    """Lista as produções em destaque cadastradas com filtros opcionais."""
    query = db.query(ProducaoDestaque).filter(ProducaoDestaque.rede_id == rede_id)
    if tema_id:
        query = query.filter(ProducaoDestaque.tema_id == tema_id)
    if instituicao_id:
        query = query.filter(ProducaoDestaque.instituicao_id == instituicao_id)
    if is_impacto_nao_academico is not None:
        query = query.filter(ProducaoDestaque.is_impacto_nao_academico == is_impacto_nao_academico)
    return query.order_by(ProducaoDestaque.tema_id, ProducaoDestaque.ano.desc().nullslast()).all()


def obter_producao(db: Session, rede_id: str, producao_id: uuid.UUID) -> ProducaoDestaque:
    """Recupera uma produção em destaque pelo UUID."""
    p = db.query(ProducaoDestaque).filter(
        ProducaoDestaque.id == producao_id,
        ProducaoDestaque.rede_id == rede_id,
    ).first()
    if not p:
        raise HTTPException(status_code=404, detail=f"Produção em destaque '{producao_id}' não encontrada na rede '{rede_id}'.")
    return p


def criar_producao(
    db: Session,
    rede_id: str,
    dados: ProducaoDestaqueCreate,
) -> ProducaoDestaque:
    """Cadastra produção em destaque após validação dos tetos por tema e global."""
    verificar_travas_producao_destaque(db=db, rede_id=rede_id, tema_id=dados.tema_id)

    p = ProducaoDestaque(
        id=uuid.uuid4(),
        rede_id=rede_id,
        tema_id=dados.tema_id,
        instituicao_id=dados.instituicao_id,
        titulo=dados.titulo,
        tipo_producao=dados.tipo_producao,
        ano=dados.ano,
        doi=dados.doi,
        veiculo=dados.veiculo,
        autores=dados.autores,
        is_impacto_nao_academico=bool(dados.is_impacto_nao_academico),
        detalhes_impacto=dados.detalhes_impacto,
        criado_em=datetime.now(timezone.utc),
        atualizado_em=datetime.now(timezone.utc),
    )
    db.add(p)
    db.commit()
    db.refresh(p)
    return p


def atualizar_producao(
    db: Session,
    rede_id: str,
    producao_id: uuid.UUID,
    dados: ProducaoDestaqueUpdate,
) -> ProducaoDestaque:
    """Atualiza produção em destaque, revalidando tetos caso haja alteração de Tema."""
    p = obter_producao(db, rede_id, producao_id)
    update_data = dados.model_dump(exclude_unset=True)

    novo_tema = update_data.get("tema_id")
    if novo_tema and novo_tema != p.tema_id:
        verificar_travas_producao_destaque(db=db, rede_id=rede_id, tema_id=novo_tema, producao_id_ignorar=p.id)

    for campo, valor in update_data.items():
        if hasattr(p, campo):
            setattr(p, campo, valor)

    p.atualizado_em = datetime.now(timezone.utc)
    db.commit()
    db.refresh(p)
    return p


def deletar_producao(db: Session, rede_id: str, producao_id: uuid.UUID) -> None:
    """Remove uma produção em destaque cadastrada."""
    p = obter_producao(db, rede_id, producao_id)
    db.delete(p)
    db.commit()


def obter_estatisticas_producoes(db: Session, rede_id: str) -> EstatisticasProducoesDestaqueResponse:
    """Retorna métricas consolidadas das produções em destaque e ocupação dos tetos da Rede."""
    info_limite = calcular_limite_global_rede(db, rede_id)
    limite_global = info_limite["limite_global"]
    qtd_associadas = info_limite["qtd_associadas"]

    producoes = db.query(ProducaoDestaque).filter(ProducaoDestaque.rede_id == rede_id).all()
    total = len(producoes)

    por_tema: Dict[str, int] = {}
    com_impacto = 0
    for prod in producoes:
        por_tema[prod.tema_id] = por_tema.get(prod.tema_id, 0) + 1
        if prod.is_impacto_nao_academico:
            com_impacto += 1

    vagas_restantes = max(0, limite_global - total)
    return EstatisticasProducoesDestaqueResponse(
        rede_id=rede_id,
        total_cadastradas=total,
        limite_global_rede=limite_global,
        qtd_associadas=qtd_associadas,
        vagas_restantes_rede=vagas_restantes,
        is_teto_rede_atingido=(total >= limite_global),
        por_tema=por_tema,
        com_impacto_nao_academico=com_impacto,
    )
