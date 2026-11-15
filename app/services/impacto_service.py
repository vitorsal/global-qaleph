# -*- coding: utf-8 -*-
"""
impacto_service.py — Regras de negócio e travas de edital para a Dimensão:
Setor Não Acadêmico e Impacto Social/Tecnológico.

Travas e validações:
1. Parcerias Estratégicas Não Acadêmicas sem exigência de upload de contratos/arquivos.
2. Produções de Impacto na Sociedade com trava estrita de até 3 produções por IES (HTTP 400 ao tentar a 4ª).
3. Consulta consolidada da Rede com cálculo do teto global (total de IES ativas * 3).
"""

import uuid
from datetime import UTC, datetime

from fastapi import HTTPException
from sqlalchemy.orm import Session

from app.models import (
    DiagnosticoIes,
    ParceiroNaoAcademico,
    ProducaoImpactoSociedade,
)
from app.schemas.impacto import (
    ConsolidadoImpactoResponse,
    IesImpactoItem,
    ParceiroNaoAcademicoCreate,
    ParceiroNaoAcademicoUpdate,
    ProducaoImpactoSociedadeCreate,
    ProducaoImpactoSociedadeUpdate,
)
from app.services.filtros_service import aplicar_filtros_cruzados


# ── 1. Parcerias Estratégicas Não Acadêmicas ────────────────────────────────


def listar_parceiros(
    db: Session,
    rede_id: str,
    instituicao_id: str | None = None,
    tema_id: str | None = None,
    tipo_entidade: str | None = None,
    ies: str | None = None,
    ano: int | None = None,
) -> list[ParceiroNaoAcademico]:
    """Lista parcerias não acadêmicas da rede com filtros opcionais."""
    query = db.query(ParceiroNaoAcademico).filter(ParceiroNaoAcademico.rede_id == rede_id)
    if tipo_entidade:
        query = query.filter(ParceiroNaoAcademico.tipo_entidade == tipo_entidade.upper())
    query = aplicar_filtros_cruzados(
        query,
        db,
        rede_id,
        ParceiroNaoAcademico,
        ies=ies or instituicao_id,
        tema_id=tema_id,
        ano=ano,
    )
    return query.order_by(ParceiroNaoAcademico.criado_em.desc()).all()


def obter_parceiro(db: Session, rede_id: str, parceiro_id: uuid.UUID) -> ParceiroNaoAcademico:
    """Recupera entidade não acadêmica pelo UUID."""
    p = (
        db.query(ParceiroNaoAcademico)
        .filter(
            ParceiroNaoAcademico.id == parceiro_id,
            ParceiroNaoAcademico.rede_id == rede_id,
        )
        .first()
    )
    if not p:
        raise HTTPException(
            status_code=404,
            detail=f"Parceiro não acadêmico '{parceiro_id}' não encontrado na rede '{rede_id}'.",
        )
    return p


def criar_parceiro(
    db: Session,
    rede_id: str,
    dados: ParceiroNaoAcademicoCreate,
) -> ParceiroNaoAcademico:
    """Cadastra parceiro não acadêmico sem qualquer exigência de upload de documentos no cadastro inicial."""
    tipo = (
        dados.tipo_entidade.value
        if hasattr(dados.tipo_entidade, "value")
        else str(dados.tipo_entidade).upper()
    )
    parceiro = ParceiroNaoAcademico(
        id=uuid.uuid4(),
        rede_id=rede_id,
        instituicao_id=dados.instituicao_id,
        tema_id=dados.tema_id,
        nome_entidade=dados.nome_entidade,
        tipo_entidade=tipo,
        justificativa=dados.justificativa,
        data_inicio=dados.data_inicio,
        data_fim=dados.data_fim,
        status=dados.status or "ativo",
        criado_em=datetime.now(UTC),
        atualizado_em=datetime.now(UTC),
    )
    db.add(parceiro)
    db.commit()
    db.refresh(parceiro)
    return parceiro


def atualizar_parceiro(
    db: Session,
    rede_id: str,
    parceiro_id: uuid.UUID,
    dados: ParceiroNaoAcademicoUpdate,
) -> ParceiroNaoAcademico:
    """Atualização cadastral de parceiro não acadêmico."""
    parceiro = obter_parceiro(db, rede_id, parceiro_id)
    update_data = dados.model_dump(exclude_unset=True)
    for campo, valor in update_data.items():
        if hasattr(parceiro, campo):
            if campo == "tipo_entidade" and valor is not None:
                valor = valor.value if hasattr(valor, "value") else str(valor).upper()
            setattr(parceiro, campo, valor)
    parceiro.atualizado_em = datetime.now(UTC)
    db.commit()
    db.refresh(parceiro)
    return parceiro


def deletar_parceiro(db: Session, rede_id: str, parceiro_id: uuid.UUID) -> None:
    """Remove um parceiro não acadêmico."""
    parceiro = obter_parceiro(db, rede_id, parceiro_id)
    db.delete(parceiro)
    db.commit()


# ── 2. Produção Intelectual e Tecnológica de Impacto (Registros Ilimitados) ──


def listar_producoes_impacto(
    db: Session,
    rede_id: str,
    instituicao_id: str | None = None,
    tema_id: str | None = None,
    ies: str | None = None,
    ano: int | None = None,
) -> list[ProducaoImpactoSociedade]:
    """Lista produções intelectuais e tecnológicas de impacto na sociedade da rede."""
    query = db.query(ProducaoImpactoSociedade).filter(ProducaoImpactoSociedade.rede_id == rede_id)
    query = aplicar_filtros_cruzados(
        query,
        db,
        rede_id,
        ProducaoImpactoSociedade,
        ies=ies or instituicao_id,
        tema_id=tema_id,
        ano=ano,
    )
    return query.order_by(
        ProducaoImpactoSociedade.instituicao_id, ProducaoImpactoSociedade.criado_em.desc()
    ).all()


def obter_producao_impacto(
    db: Session, rede_id: str, producao_id: uuid.UUID
) -> ProducaoImpactoSociedade:
    """Recupera produção de impacto pelo UUID."""
    p = (
        db.query(ProducaoImpactoSociedade)
        .filter(
            ProducaoImpactoSociedade.id == producao_id,
            ProducaoImpactoSociedade.rede_id == rede_id,
        )
        .first()
    )
    if not p:
        raise HTTPException(
            status_code=404,
            detail=f"Produção de impacto '{producao_id}' não encontrada na rede '{rede_id}'.",
        )
    return p


def criar_producao_impacto(
    db: Session,
    rede_id: str,
    dados: ProducaoImpactoSociedadeCreate,
) -> ProducaoImpactoSociedade:
    """
    Cadastra produção intelectual/tecnológica de impacto em modo de Acompanhamento e Gestão.
    Registros 100% livres e ilimitados por IES e por Tema (sem travas numéricas).
    """
    # Sincroniza campos equivalentes
    titulo = dados.titulo_producao or dados.titulo
    impacto = dados.descricao_impacto or dados.impacto_gerado
    parceiro_nome = dados.parceiro_envolvido or dados.nome_parceiro

    # Se informado parceiro_id, valida existência e herda nome se não preenchido
    if dados.parceiro_id and not parceiro_nome:
        parceiro = (
            db.query(ParceiroNaoAcademico)
            .filter(
                ParceiroNaoAcademico.id == dados.parceiro_id,
                ParceiroNaoAcademico.rede_id == rede_id,
            )
            .first()
        )
        if parceiro:
            parceiro_nome = parceiro.nome_entidade

    producao = ProducaoImpactoSociedade(
        id=uuid.uuid4(),
        rede_id=rede_id,
        instituicao_id=dados.instituicao_id,
        tema_id=dados.tema_id,
        parceiro_id=dados.parceiro_id,
        nome_parceiro=parceiro_nome,
        parceiro_envolvido=parceiro_nome,
        titulo=titulo,
        titulo_producao=titulo,
        tipo_producao=dados.tipo_producao or "tecnica",
        impacto_gerado=impacto,
        descricao_impacto=impacto,
        ano=dados.ano,
        autores=dados.autores,
        detalhes=dados.detalhes,
        criado_em=datetime.now(UTC),
        atualizado_em=datetime.now(UTC),
    )
    db.add(producao)
    db.commit()
    db.refresh(producao)
    return producao


def atualizar_producao_impacto(
    db: Session,
    rede_id: str,
    producao_id: uuid.UUID,
    dados: ProducaoImpactoSociedadeUpdate,
) -> ProducaoImpactoSociedade:
    """Atualiza produção de impacto sem restrições ou limites numéricos."""
    p = obter_producao_impacto(db, rede_id, producao_id)
    update_data = dados.model_dump(exclude_unset=True)

    # Sincroniza campos equivalentes no payload
    if "titulo_producao" in update_data and "titulo" not in update_data:
        update_data["titulo"] = update_data["titulo_producao"]
    elif "titulo" in update_data and "titulo_producao" not in update_data:
        update_data["titulo_producao"] = update_data["titulo"]

    if "descricao_impacto" in update_data and "impacto_gerado" not in update_data:
        update_data["impacto_gerado"] = update_data["descricao_impacto"]
    elif "impacto_gerado" in update_data and "descricao_impacto" not in update_data:
        update_data["descricao_impacto"] = update_data["impacto_gerado"]

    if "parceiro_envolvido" in update_data and "nome_parceiro" not in update_data:
        update_data["nome_parceiro"] = update_data["parceiro_envolvido"]
    elif "nome_parceiro" in update_data and "parceiro_envolvido" not in update_data:
        update_data["parceiro_envolvido"] = update_data["nome_parceiro"]

    for campo, valor in update_data.items():
        if hasattr(p, campo):
            setattr(p, campo, valor)

    p.atualizado_em = datetime.now(UTC)
    db.commit()
    db.refresh(p)
    return p


def deletar_producao_impacto(db: Session, rede_id: str, producao_id: uuid.UUID) -> None:
    """Remove uma produção de impacto."""
    p = obter_producao_impacto(db, rede_id, producao_id)
    db.delete(p)
    db.commit()


# ── 3. Consulta Consolidada da Rede ──────────────────────────────────────────


def obter_consolidado_impacto(
    db: Session,
    rede_id: str,
    ies: str | None = None,
    tema_id: str | None = None,
    ano: int | None = None,
) -> ConsolidadoImpactoResponse:
    """
    Retorna a visão consolidada da Rede para a dimensão de Impacto Social/Tecnológico
    em modo de Acompanhamento e Gestão:
    - Total de produções registradas.
    - Distribuição livre de produções por IES.
    - Total e distribuição dos parceiros não acadêmicos cadastrados.
    """
    # Identificar IES da rede
    q_ies = db.query(DiagnosticoIes.ies).filter(DiagnosticoIes.rede_id == rede_id)
    if ies and ies.strip():
        q_ies = q_ies.filter(DiagnosticoIes.ies.ilike(ies.strip()))
    ies_records = q_ies.all()
    siglas_ies = {r[0] for r in ies_records}

    # Coletar produções existentes
    q_prod = db.query(ProducaoImpactoSociedade).filter(ProducaoImpactoSociedade.rede_id == rede_id)
    q_prod = aplicar_filtros_cruzados(
        q_prod, db, rede_id, ProducaoImpactoSociedade, ies=ies, tema_id=tema_id, ano=ano
    )
    producoes = q_prod.all()
    for prod in producoes:
        siglas_ies.add(prod.instituicao_id)

    total_ies_ativas = max(1, len(siglas_ies))
    total_producoes = len(producoes)

    # Contagem por IES
    contagem_por_ies: dict[str, int] = {}
    for prod in producoes:
        contagem_por_ies[prod.instituicao_id] = contagem_por_ies.get(prod.instituicao_id, 0) + 1

    itens_ies = [
        IesImpactoItem(
            instituicao_id=sigla,
            total_cadastradas=contagem_por_ies.get(sigla, 0),
        )
        for sigla in sorted(siglas_ies)
    ]

    # Parceiros não acadêmicos
    q_parc = db.query(ParceiroNaoAcademico).filter(ParceiroNaoAcademico.rede_id == rede_id)
    q_parc = aplicar_filtros_cruzados(
        q_parc, db, rede_id, ParceiroNaoAcademico, ies=ies, tema_id=tema_id, ano=ano
    )
    parceiros = q_parc.all()
    parceiros_por_tipo: dict[str, int] = {}
    for parc in parceiros:
        parceiros_por_tipo[parc.tipo_entidade] = parceiros_por_tipo.get(parc.tipo_entidade, 0) + 1

    return ConsolidadoImpactoResponse(
        rede_id=rede_id,
        total_producoes_cadastradas=total_producoes,
        total_ies_ativas=total_ies_ativas,
        por_ies=itens_ies,
        total_parceiros_nao_academicos=len(parceiros),
        parceiros_por_tipo=parceiros_por_tipo,
    )
