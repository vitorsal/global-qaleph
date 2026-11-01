# -*- coding: utf-8 -*-
"""
mobilidade_service.py — Serviços e regras de negócio para a Dimensão 5: Mobilidade (IN/OUT).
Gerencia Diagnóstico de Mobilidade Agregado (2017-2024), Bolsas Futuras e Missões de Trabalho Internacionais.
"""

from collections import defaultdict
from datetime import datetime, timezone
from typing import Optional, List, Dict, Any
from uuid import UUID
from fastapi import HTTPException, status
from sqlalchemy.orm import Session

from automacao.models import DiagnosticoMobilidade, BolsaMobilidade, MissaoTrabalho
from automacao.schemas.mobilidade import (
    DiagnosticoMobilidadeCreate,
    DiagnosticoMobilidadeUpdate,
    DiagnosticoMobilidadeResponse,
    ResumoDiagnosticoMobilidadeResponse,
    BolsaMobilidadeCreate,
    BolsaMobilidadeUpdate,
    BolsaMobilidadeResponse,
    EstatisticasBolsasResponse,
    MissaoTrabalhoCreate,
    MissaoTrabalhoUpdate,
    MissaoTrabalhoResponse,
    EstatisticasMissoesResponse,
)


# ── 1. Diagnóstico de Mobilidade (Linha de Base 2017-2024) ──────────────────────

def listar_diagnosticos(
    db: Session,
    rede_id: str,
    instituicao_id: Optional[str] = None,
    tipo_fluxo: Optional[str] = None,
    continente: Optional[str] = None,
) -> List[DiagnosticoMobilidade]:
    """Lista linhas de diagnóstico agregado de mobilidade."""
    query = db.query(DiagnosticoMobilidade).filter(DiagnosticoMobilidade.rede_id == rede_id)
    if instituicao_id:
        query = query.filter(DiagnosticoMobilidade.instituicao_id == instituicao_id)
    if tipo_fluxo:
        query = query.filter(DiagnosticoMobilidade.tipo_fluxo == tipo_fluxo)
    if continente:
        query = query.filter(DiagnosticoMobilidade.continente == continente)

    return query.order_by(
        DiagnosticoMobilidade.instituicao_id,
        DiagnosticoMobilidade.tipo_fluxo,
        DiagnosticoMobilidade.continente,
    ).all()


def obter_diagnostico(db: Session, rede_id: str, diag_id: UUID) -> DiagnosticoMobilidade:
    """Busca registro de diagnóstico por UUID ou lança 404."""
    diag = db.query(DiagnosticoMobilidade).filter(
        DiagnosticoMobilidade.id == diag_id,
        DiagnosticoMobilidade.rede_id == rede_id,
    ).first()
    if not diag:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Registro de diagnóstico de mobilidade '{diag_id}' não encontrado na rede '{rede_id}'.",
        )
    return diag


def criar_diagnostico(db: Session, rede_id: str, dados: DiagnosticoMobilidadeCreate) -> DiagnosticoMobilidade:
    """Cadastra nova linha agregada de diagnóstico de mobilidade (sem dados nominais)."""
    novo = DiagnosticoMobilidade(
        rede_id=rede_id,
        instituicao_id=dados.instituicao_id,
        continente=dados.continente,
        tipo_fluxo=dados.tipo_fluxo,
        modalidade=dados.modalidade,
        qtd_bolsas=dados.qtd_bolsas,
        ano_referencia=dados.ano_referencia,
        criado_em=datetime.now(timezone.utc),
        atualizado_em=datetime.now(timezone.utc),
    )
    db.add(novo)
    db.commit()
    db.refresh(novo)
    return novo


def atualizar_diagnostico(
    db: Session,
    rede_id: str,
    diag_id: UUID,
    dados: DiagnosticoMobilidadeUpdate,
) -> DiagnosticoMobilidade:
    """Atualização parcial de dados do diagnóstico de mobilidade."""
    diag = obter_diagnostico(db, rede_id, diag_id)
    update_data = dados.model_dump(exclude_unset=True)

    for campo, valor in update_data.items():
        setattr(diag, campo, valor)

    diag.atualizado_em = datetime.now(timezone.utc)
    db.commit()
    db.refresh(diag)
    return diag


def remover_diagnostico(db: Session, rede_id: str, diag_id: UUID) -> bool:
    """Remove linha de diagnóstico."""
    diag = obter_diagnostico(db, rede_id, diag_id)
    db.delete(diag)
    db.commit()
    return True


def obter_resumo_diagnostico(db: Session, rede_id: str) -> ResumoDiagnosticoMobilidadeResponse:
    """Consolidação agregada da linha de base de mobilidade por fluxo, continente e modalidade."""
    registros = db.query(DiagnosticoMobilidade).filter(DiagnosticoMobilidade.rede_id == rede_id).all()

    total_bolsas = 0
    total_in = 0
    total_out = 0
    por_continente = defaultdict(int)
    por_modalidade = defaultdict(int)

    for r in registros:
        qtd = r.qtd_bolsas or 0
        total_bolsas += qtd
        if r.tipo_fluxo == "IN":
            total_in += qtd
        elif r.tipo_fluxo == "OUT":
            total_out += qtd

        por_continente[r.continente] += qtd
        por_modalidade[r.modalidade] += qtd

    return ResumoDiagnosticoMobilidadeResponse(
        rede_id=rede_id,
        total_bolsas=total_bolsas,
        total_in=total_in,
        total_out=total_out,
        por_continente=dict(por_continente),
        por_modalidade=dict(por_modalidade),
    )


# ── 2. Execução de Mobilidade (Bolsas Futuras) ─────────────────────────────────

def listar_bolsas(
    db: Session,
    rede_id: str,
    instituicao_id: Optional[str] = None,
    modalidade: Optional[str] = None,
    tipo_fluxo: Optional[str] = None,
    status_bolsa: Optional[str] = None,
) -> List[BolsaMobilidade]:
    """Lista bolsas cadastradas na rede com filtros opcionais."""
    query = db.query(BolsaMobilidade).filter(BolsaMobilidade.rede_id == rede_id)
    if instituicao_id:
        query = query.filter(BolsaMobilidade.instituicao_id == instituicao_id)
    if modalidade:
        query = query.filter(BolsaMobilidade.modalidade == modalidade)
    if tipo_fluxo:
        query = query.filter(BolsaMobilidade.tipo_fluxo == tipo_fluxo)
    if status_bolsa:
        query = query.filter(BolsaMobilidade.status == status_bolsa)

    return query.order_by(BolsaMobilidade.data_inicio.desc().nullslast(), BolsaMobilidade.modalidade).all()


def obter_bolsa(db: Session, rede_id: str, bolsa_id: UUID) -> BolsaMobilidade:
    """Busca bolsa por UUID ou lança 404."""
    bolsa = db.query(BolsaMobilidade).filter(
        BolsaMobilidade.id == bolsa_id,
        BolsaMobilidade.rede_id == rede_id,
    ).first()
    if not bolsa:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Bolsa de mobilidade '{bolsa_id}' não encontrada na rede '{rede_id}'.",
        )
    return bolsa


def criar_bolsa(db: Session, rede_id: str, dados: BolsaMobilidadeCreate) -> BolsaMobilidade:
    """Cadastra nova concessão ou planejamento de bolsa de mobilidade."""
    nova = BolsaMobilidade(
        rede_id=rede_id,
        instituicao_id=dados.instituicao_id,
        beneficiario_id=dados.beneficiario_id,
        beneficiario_nome=dados.beneficiario_nome,
        modalidade=dados.modalidade,
        duracao_meses=dados.duracao_meses,
        duracao_dias=dados.duracao_dias,
        tipo_fluxo=dados.tipo_fluxo,
        pais_destino=dados.pais_destino,
        data_inicio=dados.data_inicio,
        data_fim=dados.data_fim,
        status=dados.status or "planejada",
        valor_mensal=dados.valor_mensal,
        tema_id=dados.tema_id,
        projeto_id=dados.projeto_id,
        criado_em=datetime.now(timezone.utc),
        atualizado_em=datetime.now(timezone.utc),
    )
    db.add(nova)
    db.commit()
    db.refresh(nova)
    return nova


def atualizar_bolsa(
    db: Session,
    rede_id: str,
    bolsa_id: UUID,
    dados: BolsaMobilidadeUpdate,
) -> BolsaMobilidade:
    """Atualização parcial de dados da bolsa de mobilidade."""
    bolsa = obter_bolsa(db, rede_id, bolsa_id)
    update_data = dados.model_dump(exclude_unset=True)

    for campo, valor in update_data.items():
        setattr(bolsa, campo, valor)

    bolsa.atualizado_em = datetime.now(timezone.utc)
    db.commit()
    db.refresh(bolsa)
    return bolsa


def remover_bolsa(db: Session, rede_id: str, bolsa_id: UUID) -> bool:
    """Remove bolsa cadastrada."""
    bolsa = obter_bolsa(db, rede_id, bolsa_id)
    db.delete(bolsa)
    db.commit()
    return True


def obter_estatisticas_bolsas(db: Session, rede_id: str) -> EstatisticasBolsasResponse:
    """Consolida estatísticas de bolsas da rede."""
    bolsas = db.query(BolsaMobilidade).filter(BolsaMobilidade.rede_id == rede_id).all()

    por_fluxo = defaultdict(int)
    por_modalidade = defaultdict(int)
    por_status = defaultdict(int)

    for b in bolsas:
        por_fluxo[b.tipo_fluxo] += 1
        por_modalidade[b.modalidade] += 1
        if b.status:
            por_status[b.status] += 1

    return EstatisticasBolsasResponse(
        rede_id=rede_id,
        total_bolsas=len(bolsas),
        por_tipo_fluxo=dict(por_fluxo),
        por_modalidade=dict(por_modalidade),
        por_status=dict(por_status),
    )


# ── 3. Missões de Trabalho Internacionais ─────────────────────────────────────

def formatar_missao_response(missao: MissaoTrabalho) -> MissaoTrabalhoResponse:
    """Determina o nível de alocação ('instituicao', 'tema' ou 'projeto') e monta a response."""
    nivel = "instituicao"
    if missao.tema_id:
        nivel = "tema"
    elif missao.projeto_id:
        nivel = "projeto"

    return MissaoTrabalhoResponse(
        id=missao.id,
        rede_id=missao.rede_id,
        titulo=missao.titulo,
        descricao=missao.descricao,
        membro_nome=missao.membro_nome,
        pais_destino=missao.pais_destino,
        duracao_dias=missao.duracao_dias,
        auxilio_deslocamento=missao.auxilio_deslocamento,
        seguro_viagem=missao.seguro_viagem,
        instituicao_id=missao.instituicao_id,
        tema_id=missao.tema_id,
        projeto_id=missao.projeto_id,
        data_inicio=missao.data_inicio,
        data_fim=missao.data_fim,
        valor_total=missao.valor_total,
        nivel_alocacao=nivel,
        criado_em=missao.criado_em,
        atualizado_em=missao.atualizado_em,
    )


def listar_missoes(
    db: Session,
    rede_id: str,
    instituicao_id: Optional[str] = None,
    tema_id: Optional[str] = None,
    projeto_id: Optional[str] = None,
) -> List[MissaoTrabalhoResponse]:
    """Lista missões de trabalho internacionais com filtros opcionais por nível."""
    query = db.query(MissaoTrabalho).filter(MissaoTrabalho.rede_id == rede_id)
    if instituicao_id:
        query = query.filter(MissaoTrabalho.instituicao_id == instituicao_id)
    if tema_id:
        query = query.filter(MissaoTrabalho.tema_id == tema_id)
    if projeto_id:
        query = query.filter(MissaoTrabalho.projeto_id == projeto_id)

    missoes = query.order_by(MissaoTrabalho.data_inicio.desc().nullslast(), MissaoTrabalho.titulo).all()
    return [formatar_missao_response(m) for m in missoes]


def obter_missao(db: Session, rede_id: str, missao_id: UUID) -> MissaoTrabalho:
    """Busca missão por UUID ou lança 404."""
    missao = db.query(MissaoTrabalho).filter(
        MissaoTrabalho.id == missao_id,
        MissaoTrabalho.rede_id == rede_id,
    ).first()
    if not missao:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Missão de trabalho '{missao_id}' não encontrada na rede '{rede_id}'.",
        )
    return missao


def criar_missao(db: Session, rede_id: str, dados: MissaoTrabalhoCreate) -> MissaoTrabalhoResponse:
    """Cadastra nova missão de trabalho internacional."""
    nova = MissaoTrabalho(
        rede_id=rede_id,
        titulo=dados.titulo,
        descricao=dados.descricao,
        membro_nome=dados.membro_nome,
        pais_destino=dados.pais_destino,
        duracao_dias=dados.duracao_dias,
        auxilio_deslocamento=dados.auxilio_deslocamento,
        seguro_viagem=dados.seguro_viagem,
        instituicao_id=dados.instituicao_id,
        tema_id=dados.tema_id,
        projeto_id=dados.projeto_id,
        data_inicio=dados.data_inicio,
        data_fim=dados.data_fim,
        valor_total=dados.valor_total,
        criado_em=datetime.now(timezone.utc),
        atualizado_em=datetime.now(timezone.utc),
    )
    db.add(nova)
    db.commit()
    db.refresh(nova)
    return formatar_missao_response(nova)


def atualizar_missao(
    db: Session,
    rede_id: str,
    missao_id: UUID,
    dados: MissaoTrabalhoUpdate,
) -> MissaoTrabalhoResponse:
    """Atualização parcial de dados da missão de trabalho."""
    missao = obter_missao(db, rede_id, missao_id)
    update_data = dados.model_dump(exclude_unset=True)

    for campo, valor in update_data.items():
        setattr(missao, campo, valor)

    # Validação do nível exclusivo se algum foi modificado
    niveis = [
        ("instituicao_id", missao.instituicao_id),
        ("tema_id", missao.tema_id),
        ("projeto_id", missao.projeto_id),
    ]
    preenchidos = [nome for nome, val in niveis if val is not None and str(val).strip()]
    if len(preenchidos) != 1:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="A missão deve estar vinculada a EXATAMENTE UM nível: 'instituicao_id', 'tema_id' ou 'projeto_id'.",
        )

    missao.atualizado_em = datetime.now(timezone.utc)
    db.commit()
    db.refresh(missao)
    return formatar_missao_response(missao)


def remover_missao(db: Session, rede_id: str, missao_id: UUID) -> bool:
    """Remove missão cadastrada."""
    missao = obter_missao(db, rede_id, missao_id)
    db.delete(missao)
    db.commit()
    return True


def obter_estatisticas_missoes(db: Session, rede_id: str) -> EstatisticasMissoesResponse:
    """Consolida estatísticas e custos de missões da rede."""
    missoes = db.query(MissaoTrabalho).filter(MissaoTrabalho.rede_id == rede_id).all()

    total_dias = 0
    com_auxilio = 0
    com_seguro = 0
    por_nivel = defaultdict(int)
    por_pais = defaultdict(int)

    for m in missoes:
        total_dias += m.duracao_dias
        if m.auxilio_deslocamento:
            com_auxilio += 1
        if m.seguro_viagem:
            com_seguro += 1

        if m.instituicao_id:
            por_nivel["instituicao"] += 1
        elif m.tema_id:
            por_nivel["tema"] += 1
        elif m.projeto_id:
            por_nivel["projeto"] += 1

        por_pais[m.pais_destino] += 1

    return EstatisticasMissoesResponse(
        rede_id=rede_id,
        total_missoes=len(missoes),
        total_dias_em_missao=total_dias,
        com_auxilio_deslocamento=com_auxilio,
        com_seguro_viagem=com_seguro,
        por_nivel=dict(por_nivel),
        por_pais_destino=dict(por_pais),
    )
