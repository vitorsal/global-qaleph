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
from sqlalchemy.exc import IntegrityError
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


def _eixos_para_lista(eixos) -> list[str]:
    """Converte a lista de eixos (enum ou str) para os códigos persistidos, sem duplicatas."""
    vistos: list[str] = []
    for e in eixos or []:
        cod = e.value if hasattr(e, "value") else str(e).strip().lower()
        if cod and cod not in vistos:
            vistos.append(cod)
    return vistos


def _eh_internacional(pais: str | None, informado: bool | None) -> bool:
    """Entidade sediada fora do Brasil é sempre internacional; no Brasil vale o informado
    (ex.: UNESCO/ACNUR atuando no país continuam internacionais)."""
    p = (pais or "").strip().lower()
    if p and p not in ("brasil", "brazil", "br"):
        return True
    return bool(informado)


def _commit_parceiro(db: Session) -> None:
    """Persiste alterações da dimensão de impacto traduzindo violações de constraint em HTTP 422."""
    try:
        db.commit()
    except IntegrityError as exc:
        db.rollback()
        msg = str(getattr(exc, "orig", exc))
        if "ck_parceiros_tipo" in msg:
            detail = "Classificação da entidade inválida."
        elif "tema_id" in msg:
            detail = "Tema estratégico não encontrado na rede."
        elif "instituicao_id" in msg:
            detail = "Instituição (IES) não encontrada no diagnóstico da rede."
        elif "parceiro_id" in msg:
            detail = "Parceria não acadêmica informada não foi encontrada."
        else:
            detail = "Dados inválidos para cadastro na dimensão Setor Não Acadêmico."
        raise HTTPException(status_code=422, detail=detail) from exc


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
    ano = (
        dados.ano
        if dados.ano is not None
        else (dados.data_inicio.year if dados.data_inicio else None)
    )
    inst_form = (dados.instrumento_formalizacao or "").strip() or None
    pais = (dados.pais or "").strip() or "Brasil"

    from app.services.filtros_service import resolver_tema_id

    tema_uuid = resolver_tema_id(db, rede_id, dados.tema_id, obrigatorio=True)

    parceiro = ParceiroNaoAcademico(
        id=uuid.uuid4(),
        rede_id=rede_id,
        instituicao_id=dados.instituicao_id,
        tema_id=tema_uuid,
        nome_entidade=dados.nome_entidade,
        tipo_entidade=tipo,
        eixos_atuacao=_eixos_para_lista(dados.eixos_atuacao),
        justificativa=dados.justificativa,
        data_inicio=dados.data_inicio,
        data_fim=dados.data_fim,
        status=dados.status or "ativa",
        pais=pais,
        is_internacional=_eh_internacional(pais, dados.is_internacional),
        instrumento_formalizacao=inst_form,
        ano=ano,
        arquivo_id=dados.arquivo_id,
        criado_em=datetime.now(UTC),
        atualizado_em=datetime.now(UTC),
    )
    db.add(parceiro)
    from app.tasks.lib.ingestao import disparar_coleta_reativa

    disparar_coleta_reativa(
        db,
        rede_id=rede_id,
        modulos=("instituicoes_ror", "dimensoes_calcular"),
        motivo="cadastro_parceiro",
    )
    _commit_parceiro(db)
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
            if campo == "tema_id" and valor is not None:
                from app.services.filtros_service import resolver_tema_id

                valor = resolver_tema_id(db, rede_id, valor, obrigatorio=True)
            elif campo == "tipo_entidade" and valor is not None:
                valor = valor.value if hasattr(valor, "value") else str(valor).upper()
            elif campo == "eixos_atuacao":
                valor = _eixos_para_lista(valor)
            elif campo == "instrumento_formalizacao":
                valor = (valor or "").strip() or None
            setattr(parceiro, campo, valor)

    if parceiro.data_inicio and parceiro.data_fim and parceiro.data_fim < parceiro.data_inicio:
        raise HTTPException(
            status_code=422,
            detail="A data de fim da parceria não pode ser anterior à data de início.",
        )

    if "data_inicio" in update_data and "ano" not in update_data and parceiro.data_inicio:
        parceiro.ano = parceiro.data_inicio.year

    if "pais" in update_data or "is_internacional" in update_data:
        parceiro.is_internacional = _eh_internacional(
            parceiro.pais, update_data.get("is_internacional", parceiro.is_internacional)
        )
    parceiro.atualizado_em = datetime.now(UTC)
    from app.tasks.lib.ingestao import disparar_coleta_reativa

    disparar_coleta_reativa(
        db,
        rede_id=rede_id,
        modulos=("instituicoes_ror", "dimensoes_calcular"),
        motivo="cadastro_parceiro",
    )
    _commit_parceiro(db)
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
    parceiro_nome = (dados.nome_parceiro or "").strip() or None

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

    from app.services.filtros_service import resolver_tema_id

    tema_uuid = resolver_tema_id(db, rede_id, dados.tema_id, obrigatorio=False)

    producao = ProducaoImpactoSociedade(
        id=uuid.uuid4(),
        rede_id=rede_id,
        instituicao_id=dados.instituicao_id,
        tema_id=tema_uuid,
        parceiro_id=dados.parceiro_id,
        nome_parceiro=parceiro_nome,
        titulo=dados.titulo,
        tipo_producao=dados.tipo_producao or "tecnica",
        impacto_gerado=(dados.impacto_gerado or "").strip() or None,
        ano=dados.ano,
        autores=(dados.autores or "").strip() or None,
        arquivo_id=dados.arquivo_id,
        criado_em=datetime.now(UTC),
        atualizado_em=datetime.now(UTC),
    )
    db.add(producao)
    _commit_parceiro(db)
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

    for campo, valor in update_data.items():
        if hasattr(p, campo):
            if campo == "tema_id":
                from app.services.filtros_service import resolver_tema_id

                valor = resolver_tema_id(db, rede_id, valor, obrigatorio=False) if valor else None
            elif campo in ("nome_parceiro", "autores", "impacto_gerado") and isinstance(valor, str):
                valor = valor.strip() or None
            setattr(p, campo, valor)

    if "parceiro_id" in update_data and p.parceiro_id and not p.nome_parceiro:
        parceiro = (
            db.query(ParceiroNaoAcademico)
            .filter(
                ParceiroNaoAcademico.id == p.parceiro_id,
                ParceiroNaoAcademico.rede_id == rede_id,
            )
            .first()
        )
        if parceiro:
            p.nome_parceiro = parceiro.nome_entidade

    p.atualizado_em = datetime.now(UTC)
    _commit_parceiro(db)
    db.refresh(p)
    return p


_TIPOS_PRODUCAO_D7 = {
    "patente",
    "software",
    "artigo",
    "relatorio_tecnico",
    "politica_publica",
}


def espelhar_producao_d6(db: Session, producao) -> None:
    """Espelha na D7 produção da D6 com destaque de impacto ou parceiro não acadêmico.

    Idempotente (chave `producao_origem_id`): cria/atualiza o espelho quando a produção
    qualifica e remove o espelho quando deixa de qualificar. Não faz commit.
    """
    espelho = (
        db.query(ProducaoImpactoSociedade)
        .filter(ProducaoImpactoSociedade.producao_origem_id == producao.id)
        .first()
    )
    if not (producao.is_destaque_impacto or producao.parceiro_id):
        if espelho:
            db.delete(espelho)
        return

    nome_parceiro = None
    if producao.parceiro_id:
        parceiro = (
            db.query(ParceiroNaoAcademico)
            .filter(
                ParceiroNaoAcademico.id == producao.parceiro_id,
                ParceiroNaoAcademico.rede_id == producao.rede_id,
            )
            .first()
        )
        nome_parceiro = parceiro.nome_entidade if parceiro else None
    subtipo = (producao.subtipo or "").strip().lower()
    campos = {
        "instituicao_id": producao.instituicao_id,
        "tema_id": producao.tema_id,
        "parceiro_id": producao.parceiro_id,
        "nome_parceiro": nome_parceiro,
        "titulo": producao.titulo,
        "tipo_producao": subtipo if subtipo in _TIPOS_PRODUCAO_D7 else "tecnica",
        "impacto_gerado": producao.impactos_obtidos_esperados or producao.descricao,
        "ano": producao.ano,
        "arquivo_id": producao.arquivo_id,
    }
    if espelho is None:
        db.add(
            ProducaoImpactoSociedade(
                id=uuid.uuid4(),
                rede_id=producao.rede_id,
                producao_origem_id=producao.id,
                criado_em=datetime.now(UTC),
                atualizado_em=datetime.now(UTC),
                **campos,
            )
        )
        return
    for k, v in campos.items():
        setattr(espelho, k, v)
    espelho.atualizado_em = datetime.now(UTC)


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
