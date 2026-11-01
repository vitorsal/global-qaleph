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
from typing import Optional, List, Dict, Any
from datetime import datetime, timezone
from fastapi import HTTPException, status
from sqlalchemy.orm import Session

from automacao.models import (
    ParceiroNaoAcademico,
    ProducaoImpactoSociedade,
    DiagnosticoIes,
)
from automacao.schemas.impacto import (
    ParceiroNaoAcademicoCreate,
    ParceiroNaoAcademicoUpdate,
    ProducaoImpactoSociedadeCreate,
    ProducaoImpactoSociedadeUpdate,
    ConsolidadoImpactoResponse,
    IesImpactoItem,
)


# ── 1. Parcerias Estratégicas Não Acadêmicas ────────────────────────────────

def listar_parceiros(
    db: Session,
    rede_id: str,
    instituicao_id: Optional[str] = None,
    tema_id: Optional[str] = None,
    tipo_entidade: Optional[str] = None,
) -> List[ParceiroNaoAcademico]:
    """Lista parcerias não acadêmicas da rede com filtros opcionais."""
    query = db.query(ParceiroNaoAcademico).filter(ParceiroNaoAcademico.rede_id == rede_id)
    if instituicao_id:
        query = query.filter(ParceiroNaoAcademico.instituicao_id == instituicao_id)
    if tema_id:
        query = query.filter(ParceiroNaoAcademico.tema_id == tema_id)
    if tipo_entidade:
        query = query.filter(ParceiroNaoAcademico.tipo_entidade == tipo_entidade.upper())
    return query.order_by(ParceiroNaoAcademico.criado_em.desc()).all()


def obter_parceiro(db: Session, rede_id: str, parceiro_id: uuid.UUID) -> ParceiroNaoAcademico:
    """Recupera entidade não acadêmica pelo UUID."""
    p = db.query(ParceiroNaoAcademico).filter(
        ParceiroNaoAcademico.id == parceiro_id,
        ParceiroNaoAcademico.rede_id == rede_id,
    ).first()
    if not p:
        raise HTTPException(status_code=404, detail=f"Parceiro não acadêmico '{parceiro_id}' não encontrado na rede '{rede_id}'.")
    return p


def criar_parceiro(
    db: Session,
    rede_id: str,
    dados: ParceiroNaoAcademicoCreate,
) -> ParceiroNaoAcademico:
    """Cadastra parceiro não acadêmico sem qualquer exigência de upload de documentos no cadastro inicial."""
    tipo = dados.tipo_entidade.value if hasattr(dados.tipo_entidade, "value") else str(dados.tipo_entidade).upper()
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
        criado_em=datetime.now(timezone.utc),
        atualizado_em=datetime.now(timezone.utc),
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
    parceiro.atualizado_em = datetime.now(timezone.utc)
    db.commit()
    db.refresh(parceiro)
    return parceiro


def deletar_parceiro(db: Session, rede_id: str, parceiro_id: uuid.UUID) -> None:
    """Remove um parceiro não acadêmico."""
    parceiro = obter_parceiro(db, rede_id, parceiro_id)
    db.delete(parceiro)
    db.commit()


# ── 2. Produção Intelectual de Impacto na Sociedade (Travas por IES) ─────────

def verificar_limite_producoes_ies(
    db: Session,
    rede_id: str,
    instituicao_id: str,
    producao_id_ignorar: Optional[uuid.UUID] = None,
) -> None:
    """
    Trava estrita do Edital CAPES:
    Nenhuma IES pode cadastrar mais de 3 produções de impacto nesta modalidade.
    Retorna HTTP 400 se tentar cadastrar a 4ª.
    """
    query = db.query(ProducaoImpactoSociedade).filter(
        ProducaoImpactoSociedade.rede_id == rede_id,
        ProducaoImpactoSociedade.instituicao_id == instituicao_id,
    )
    if producao_id_ignorar:
        query = query.filter(ProducaoImpactoSociedade.id != producao_id_ignorar)

    qtd_cadastrada = query.count()
    if qtd_cadastrada >= 3:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=(
                f"Limite do Edital CAPES atingido: nenhuma IES pode cadastrar mais de 3 produções "
                f"de impacto na sociedade (a IES '{instituicao_id}' já possui {qtd_cadastrada} produções cadastradas)."
            ),
        )


def listar_producoes_impacto(
    db: Session,
    rede_id: str,
    instituicao_id: Optional[str] = None,
    tema_id: Optional[str] = None,
) -> List[ProducaoImpactoSociedade]:
    """Lista produções intelectuais de impacto na sociedade da rede."""
    query = db.query(ProducaoImpactoSociedade).filter(ProducaoImpactoSociedade.rede_id == rede_id)
    if instituicao_id:
        query = query.filter(ProducaoImpactoSociedade.instituicao_id == instituicao_id)
    if tema_id:
        query = query.filter(ProducaoImpactoSociedade.tema_id == tema_id)
    return query.order_by(ProducaoImpactoSociedade.instituicao_id, ProducaoImpactoSociedade.criado_em.desc()).all()


def obter_producao_impacto(db: Session, rede_id: str, producao_id: uuid.UUID) -> ProducaoImpactoSociedade:
    """Recupera produção de impacto pelo UUID."""
    p = db.query(ProducaoImpactoSociedade).filter(
        ProducaoImpactoSociedade.id == producao_id,
        ProducaoImpactoSociedade.rede_id == rede_id,
    ).first()
    if not p:
        raise HTTPException(status_code=404, detail=f"Produção de impacto '{producao_id}' não encontrada na rede '{rede_id}'.")
    return p


def criar_producao_impacto(
    db: Session,
    rede_id: str,
    dados: ProducaoImpactoSociedadeCreate,
) -> ProducaoImpactoSociedade:
    """Cadastra produção de impacto aplicando a trava de no máximo 3 produções por IES (HTTP 400 na 4ª)."""
    verificar_limite_producoes_ies(db=db, rede_id=rede_id, instituicao_id=dados.instituicao_id)

    # Se informado parceiro_id, valida existência e herda nome se não preenchido
    nome_parceiro = dados.nome_parceiro
    if dados.parceiro_id:
        parceiro = db.query(ParceiroNaoAcademico).filter(
            ParceiroNaoAcademico.id == dados.parceiro_id,
            ParceiroNaoAcademico.rede_id == rede_id,
        ).first()
        if parceiro and not nome_parceiro:
            nome_parceiro = parceiro.nome_entidade

    producao = ProducaoImpactoSociedade(
        id=uuid.uuid4(),
        rede_id=rede_id,
        instituicao_id=dados.instituicao_id,
        tema_id=dados.tema_id,
        parceiro_id=dados.parceiro_id,
        nome_parceiro=nome_parceiro,
        titulo=dados.titulo,
        tipo_producao=dados.tipo_producao,
        impacto_gerado=dados.impacto_gerado,
        ano=dados.ano,
        autores=dados.autores,
        detalhes=dados.detalhes,
        criado_em=datetime.now(timezone.utc),
        atualizado_em=datetime.now(timezone.utc),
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
    """Atualiza produção de impacto, revalidando a trava caso haja troca da IES."""
    p = obter_producao_impacto(db, rede_id, producao_id)
    update_data = dados.model_dump(exclude_unset=True)

    nova_ies = update_data.get("instituicao_id")
    if nova_ies and nova_ies != p.instituicao_id:
        verificar_limite_producoes_ies(db=db, rede_id=rede_id, instituicao_id=nova_ies, producao_id_ignorar=p.id)

    for campo, valor in update_data.items():
        if hasattr(p, campo):
            setattr(p, campo, valor)

    p.atualizado_em = datetime.now(timezone.utc)
    db.commit()
    db.refresh(p)
    return p


def deletar_producao_impacto(db: Session, rede_id: str, producao_id: uuid.UUID) -> None:
    """Remove uma produção de impacto."""
    p = obter_producao_impacto(db, rede_id, producao_id)
    db.delete(p)
    db.commit()


# ── 3. Consulta Consolidada da Rede ──────────────────────────────────────────

def obter_consolidado_impacto(db: Session, rede_id: str) -> ConsolidadoImpactoResponse:
    """
    Retorna a visão consolidada da Rede para a dimensão de Impacto Social/Tecnológico:
    - Total de IES ativas na rede.
    - Teto global da rede: (quantidade de IES ativas na rede * 3).
    - Status de preenchimento por IES (limite 3).
    - Distribuição dos parceiros não acadêmicos cadastrados.
    """
    # 1. Identificar IES da rede
    ies_records = db.query(DiagnosticoIes.ies).filter(DiagnosticoIes.rede_id == rede_id).all()
    siglas_ies = set(r[0] for r in ies_records)

    # Coletar produções existentes
    producoes = db.query(ProducaoImpactoSociedade).filter(ProducaoImpactoSociedade.rede_id == rede_id).all()
    for prod in producoes:
        siglas_ies.add(prod.instituicao_id)

    total_ies_ativas = max(1, len(siglas_ies))
    teto_global_rede = total_ies_ativas * 3
    total_producoes = len(producoes)

    # Contagem por IES
    contagem_por_ies: Dict[str, int] = {}
    for prod in producoes:
        contagem_por_ies[prod.instituicao_id] = contagem_por_ies.get(prod.instituicao_id, 0) + 1

    itens_ies = []
    for sigla in sorted(siglas_ies):
        qtd = contagem_por_ies.get(sigla, 0)
        itens_ies.append(IesImpactoItem(
            instituicao_id=sigla,
            total_cadastradas=qtd,
            limite_ies=3,
            vagas_restantes=max(0, 3 - qtd),
            atingiu_limite=(qtd >= 3),
        ))

    # Parceiros não acadêmicos
    parceiros = db.query(ParceiroNaoAcademico).filter(ParceiroNaoAcademico.rede_id == rede_id).all()
    parceiros_por_tipo: Dict[str, int] = {}
    for parc in parceiros:
        parceiros_por_tipo[parc.tipo_entidade] = parceiros_por_tipo.get(parc.tipo_entidade, 0) + 1

    vagas_restantes_rede = max(0, teto_global_rede - total_producoes)

    return ConsolidadoImpactoResponse(
        rede_id=rede_id,
        total_producoes_cadastradas=total_producoes,
        total_ies_ativas=total_ies_ativas,
        teto_global_rede=teto_global_rede,
        vagas_restantes_rede=vagas_restantes_rede,
        is_teto_global_atingido=(total_producoes >= teto_global_rede),
        por_ies=itens_ies,
        total_parceiros_nao_academicos=len(parceiros),
        parceiros_por_tipo=parceiros_por_tipo,
    )
