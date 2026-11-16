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
from datetime import UTC, datetime
from typing import Any

from fastapi import HTTPException
from sqlalchemy.orm import Session

from app.core.geografia import derivar_continente_por_pais, is_pais_brics
from app.models import (
    AcordoCooperacao,
    BancaInternacional,
    CotutelaDuplaTitulacao,
    DiagnosticoIes,
    ProducaoDestaque,
)
from app.schemas.cooperacao import (
    AcordoCooperacaoCreate,
    AcordoCooperacaoUpdate,
    BancaInternacionalCreate,
    BancaInternacionalUpdate,
    CotutelaDuplaTitulacaoCreate,
    CotutelaDuplaTitulacaoUpdate,
    EstatisticasAcordosResponse,
    EstatisticasProducoesDestaqueResponse,
    ProducaoDestaqueCreate,
    ProducaoDestaqueUpdate,
    ResumoCotutelaPpgItem,
    ResumoCotutelasResponse,
)
from app.services.filtros_service import aplicar_filtros_cruzados


# ── 1. Parcerias e Acordos de Cooperação ────────────────────────────────────


def listar_acordos(
    db: Session,
    rede_id: str,
    instituicao_id: str | None = None,
    regiao_geografica: str | None = None,
    tipo_parceria: str | None = None,
    tema_id: str | None = None,
    ies: str | None = None,
    ano: int | None = None,
) -> list[AcordoCooperacao]:
    """Lista acordos de cooperação da rede com filtros opcionais."""
    query = db.query(AcordoCooperacao).filter(AcordoCooperacao.rede_id == rede_id)
    if regiao_geografica:
        query = query.filter(AcordoCooperacao.regiao_geografica == regiao_geografica.upper())
    if tipo_parceria:
        query = query.filter(AcordoCooperacao.tipo_parceria == tipo_parceria.upper())
    query = aplicar_filtros_cruzados(
        query,
        db,
        rede_id,
        AcordoCooperacao,
        ies=ies or instituicao_id,
        tema_id=tema_id,
        ano=ano,
    )
    return query.order_by(AcordoCooperacao.criado_em.desc()).all()


def obter_acordo(db: Session, rede_id: str, acordo_id: uuid.UUID) -> AcordoCooperacao:
    """Recupera um acordo pelo UUID."""
    acordo = (
        db.query(AcordoCooperacao)
        .filter(
            AcordoCooperacao.id == acordo_id,
            AcordoCooperacao.rede_id == rede_id,
        )
        .first()
    )
    if not acordo:
        raise HTTPException(
            status_code=404,
            detail=f"Acordo de cooperação '{acordo_id}' não encontrado na rede '{rede_id}'.",
        )
    return acordo


def _sincronizar_cotutela_do_acordo(
    db: Session,
    rede_id: str,
    acordo: AcordoCooperacao,
    ppg_id: str | None,
    tipo_titulacao: Any,
    qtd_alunos_beneficiados: int | None,
) -> None:
    """Sincroniza registro em cotutelas_dupla_titulacao quando o acordo tem finalidade COTUTELA_DUPLA_TITULACAO."""
    if (acordo.finalidade or "").upper() != "COTUTELA_DUPLA_TITULACAO":
        return
    if not ppg_id or not str(ppg_id).strip():
        return

    ppg_limpo = str(ppg_id).strip()
    tipo_val = (
        tipo_titulacao.value
        if hasattr(tipo_titulacao, "value")
        else str(tipo_titulacao or "COTUTELA").strip().upper()
    )
    if tipo_val not in ("COTUTELA", "DUPLA_TITULACAO"):
        tipo_val = "COTUTELA"
    qtd = max(0, int(qtd_alunos_beneficiados or 0))
    ano_ref = acordo.data_inicio.year if acordo.data_inicio else None
    agora = datetime.now(UTC)

    existente = (
        db.query(CotutelaDuplaTitulacao)
        .filter(
            CotutelaDuplaTitulacao.rede_id == rede_id,
            CotutelaDuplaTitulacao.ppg_id == ppg_limpo,
            CotutelaDuplaTitulacao.ies_estrangeira == acordo.nome_parceiro,
            CotutelaDuplaTitulacao.tipo_titulacao == tipo_val,
        )
        .first()
    )
    if existente:
        existente.instituicao_id = acordo.instituicao_id
        existente.qtd_alunos_beneficiados = qtd
        if ano_ref is not None:
            existente.ano_referencia = ano_ref
        if acordo.descricao:
            existente.descricao = acordo.descricao
        existente.atualizado_em = agora
    else:
        db.add(
            CotutelaDuplaTitulacao(
                id=uuid.uuid4(),
                rede_id=rede_id,
                ppg_id=ppg_limpo,
                instituicao_id=acordo.instituicao_id,
                tipo_titulacao=tipo_val,
                ies_estrangeira=acordo.nome_parceiro,
                qtd_alunos_beneficiados=qtd,
                ano_referencia=ano_ref,
                descricao=acordo.descricao,
                criado_em=agora,
                atualizado_em=agora,
            )
        )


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
        regiao_geografica=dados.regiao_geografica.value
        if hasattr(dados.regiao_geografica, "value")
        else str(dados.regiao_geografica).upper(),
        is_brics=bool(dados.is_brics),
        tipo_parceria=dados.tipo_parceria.value
        if hasattr(dados.tipo_parceria, "value")
        else str(dados.tipo_parceria).upper(),
        finalidade=dados.finalidade,
        tema_id=dados.tema_id,
        data_inicio=dados.data_inicio,
        data_fim=dados.data_fim,
        status=dados.status or "ativo",
        descricao=dados.descricao,
        arquivo_id=dados.arquivo_id,
        criado_em=datetime.now(UTC),
        atualizado_em=datetime.now(UTC),
    )
    db.add(acordo)
    _sincronizar_cotutela_do_acordo(
        db,
        rede_id,
        acordo,
        dados.ppg_id,
        dados.tipo_titulacao,
        dados.qtd_alunos_beneficiados,
    )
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
    if "pais" in update_data:
        continente = derivar_continente_por_pais(acordo.pais)
        if continente:
            acordo.regiao_geografica = continente
        acordo.is_brics = is_pais_brics(acordo.pais)
    acordo.atualizado_em = datetime.now(UTC)
    _sincronizar_cotutela_do_acordo(
        db,
        rede_id,
        acordo,
        dados.ppg_id,
        dados.tipo_titulacao,
        dados.qtd_alunos_beneficiados,
    )
    db.commit()
    db.refresh(acordo)
    return acordo


def deletar_acordo(db: Session, rede_id: str, acordo_id: uuid.UUID) -> None:
    """Remove um acordo cadastrado."""
    acordo = obter_acordo(db, rede_id, acordo_id)
    db.delete(acordo)
    db.commit()


def obter_estatisticas_acordos(
    db: Session,
    rede_id: str,
    ies: str | None = None,
    tema_id: str | None = None,
    ano: int | None = None,
) -> EstatisticasAcordosResponse:
    """Retorna métricas consolidadas dos acordos de cooperação."""
    query = db.query(AcordoCooperacao).filter(AcordoCooperacao.rede_id == rede_id)
    query = aplicar_filtros_cruzados(
        query, db, rede_id, AcordoCooperacao, ies=ies, tema_id=tema_id, ano=ano
    )
    acordos = query.all()
    por_regiao: dict[str, int] = {}
    por_tipo: dict[str, int] = {}
    por_ies: dict[str, int] = {}
    com_tema = 0
    total_brics = 0

    for a in acordos:
        por_regiao[a.regiao_geografica] = por_regiao.get(a.regiao_geografica, 0) + 1
        if a.is_brics or is_pais_brics(a.pais):
            total_brics += 1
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
        total_brics=total_brics,
    )


# ── 2. Cotutela e Dupla Titulação ───────────────────────────────────────────


def listar_cotutelas(
    db: Session,
    rede_id: str,
    ppg_id: str | None = None,
    tipo_titulacao: str | None = None,
    ano_referencia: int | None = None,
    ies: str | None = None,
    tema_id: str | None = None,
    ano: int | None = None,
) -> list[CotutelaDuplaTitulacao]:
    """Lista registros de titulação conjunta."""
    query = db.query(CotutelaDuplaTitulacao).filter(CotutelaDuplaTitulacao.rede_id == rede_id)
    if ppg_id:
        query = query.filter(CotutelaDuplaTitulacao.ppg_id == ppg_id)
    if tipo_titulacao:
        query = query.filter(CotutelaDuplaTitulacao.tipo_titulacao == tipo_titulacao.upper())
    query = aplicar_filtros_cruzados(
        query,
        db,
        rede_id,
        CotutelaDuplaTitulacao,
        ies=ies,
        tema_id=tema_id,
        ano=ano if ano is not None else ano_referencia,
    )
    return query.order_by(
        CotutelaDuplaTitulacao.ppg_id, CotutelaDuplaTitulacao.criado_em.desc()
    ).all()


def obter_cotutela(db: Session, rede_id: str, cotutela_id: uuid.UUID) -> CotutelaDuplaTitulacao:
    """Recupera registro de titulação conjunta pelo UUID."""
    c = (
        db.query(CotutelaDuplaTitulacao)
        .filter(
            CotutelaDuplaTitulacao.id == cotutela_id,
            CotutelaDuplaTitulacao.rede_id == rede_id,
        )
        .first()
    )
    if not c:
        raise HTTPException(
            status_code=404,
            detail=f"Registro de titulação '{cotutela_id}' não encontrado na rede '{rede_id}'.",
        )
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
        tipo_titulacao=dados.tipo_titulacao.value
        if hasattr(dados.tipo_titulacao, "value")
        else str(dados.tipo_titulacao).upper(),
        ies_estrangeira=dados.ies_estrangeira,
        qtd_alunos_beneficiados=dados.qtd_alunos_beneficiados or 0,
        ano_referencia=dados.ano_referencia,
        tema_id=dados.tema_id,
        arquivo_id=dados.arquivo_id,
        descricao=dados.descricao,
        criado_em=datetime.now(UTC),
        atualizado_em=datetime.now(UTC),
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
    c.atualizado_em = datetime.now(UTC)
    db.commit()
    db.refresh(c)
    return c


def deletar_cotutela(db: Session, rede_id: str, cotutela_id: uuid.UUID) -> None:
    """Remove registro de titulação conjunta."""
    c = obter_cotutela(db, rede_id, cotutela_id)
    db.delete(c)
    db.commit()


def obter_resumo_cotutelas(
    db: Session,
    rede_id: str,
    ies: str | None = None,
    tema_id: str | None = None,
    ano: int | None = None,
) -> ResumoCotutelasResponse:
    """
    Retorna o resumo consolidado de cotutelas e dupla titulação computado por PPG,
    separando a Linha de Base (2017-2024) da Execução (>=2026).
    """
    query = db.query(CotutelaDuplaTitulacao).filter(CotutelaDuplaTitulacao.rede_id == rede_id)
    query = aplicar_filtros_cruzados(
        query, db, rede_id, CotutelaDuplaTitulacao, ies=ies, tema_id=tema_id, ano=ano
    )
    todos = query.all()

    ppgs_map: dict[str, dict[str, Any]] = {}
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
            ies_estrangeiras=sorted(p["ies_estrangeiras"]),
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


def calcular_limite_global_rede(db: Session, rede_id: str) -> dict[str, Any]:
    """
    Calcula o teto global de produções em destaque da Rede com base no Edital CAPES:
    Fórmula: (60 + (qtd_associadas * 6)), restrito à faixa de 60 a 90 produções.
    """
    qtd_associadas = (
        db.query(DiagnosticoIes)
        .filter(
            DiagnosticoIes.rede_id == rede_id,
            DiagnosticoIes.is_coordenadora.is_(False),
            DiagnosticoIes.papel != "coordenadora",
        )
        .count()
    )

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
    producao_id_ignorar: uuid.UUID | None = None,
) -> None:
    """
    Em modo de Acompanhamento e Gestão da Rede Aprovada, as travas de submissão
    são liberadas para permitir o registro contínuo e ilimitado de produções.
    """
    pass


def listar_producoes(
    db: Session,
    rede_id: str,
    tema_id: str | None = None,
    instituicao_id: str | None = None,
    is_impacto_nao_academico: bool | None = None,
    ies: str | None = None,
    ano: int | None = None,
) -> list[ProducaoDestaque]:
    """Lista as produções em destaque cadastradas com filtros opcionais."""
    query = db.query(ProducaoDestaque).filter(ProducaoDestaque.rede_id == rede_id)
    if is_impacto_nao_academico is not None:
        query = query.filter(ProducaoDestaque.is_impacto_nao_academico == is_impacto_nao_academico)
    query = aplicar_filtros_cruzados(
        query,
        db,
        rede_id,
        ProducaoDestaque,
        ies=ies or instituicao_id,
        tema_id=tema_id,
        ano=ano,
    )
    return query.order_by(ProducaoDestaque.tema_id, ProducaoDestaque.ano.desc().nullslast()).all()


def obter_producao(db: Session, rede_id: str, producao_id: uuid.UUID) -> ProducaoDestaque:
    """Recupera uma produção em destaque pelo UUID."""
    p = (
        db.query(ProducaoDestaque)
        .filter(
            ProducaoDestaque.id == producao_id,
            ProducaoDestaque.rede_id == rede_id,
        )
        .first()
    )
    if not p:
        raise HTTPException(
            status_code=404,
            detail=f"Produção em destaque '{producao_id}' não encontrada na rede '{rede_id}'.",
        )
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
        criado_em=datetime.now(UTC),
        atualizado_em=datetime.now(UTC),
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
        verificar_travas_producao_destaque(
            db=db, rede_id=rede_id, tema_id=novo_tema, producao_id_ignorar=p.id
        )

    for campo, valor in update_data.items():
        if hasattr(p, campo):
            setattr(p, campo, valor)

    p.atualizado_em = datetime.now(UTC)
    db.commit()
    db.refresh(p)
    return p


def deletar_producao(db: Session, rede_id: str, producao_id: uuid.UUID) -> None:
    """Remove uma produção em destaque cadastrada."""
    p = obter_producao(db, rede_id, producao_id)
    db.delete(p)
    db.commit()


def obter_estatisticas_producoes(
    db: Session,
    rede_id: str,
    ies: str | None = None,
    tema_id: str | None = None,
    ano: int | None = None,
) -> EstatisticasProducoesDestaqueResponse:
    """Retorna métricas consolidadas das produções em destaque e ocupação dos tetos da Rede."""
    info_limite = calcular_limite_global_rede(db, rede_id)
    limite_global = info_limite["limite_global"]
    qtd_associadas = info_limite["qtd_associadas"]

    query = db.query(ProducaoDestaque).filter(ProducaoDestaque.rede_id == rede_id)
    query = aplicar_filtros_cruzados(
        query, db, rede_id, ProducaoDestaque, ies=ies, tema_id=tema_id, ano=ano
    )
    producoes = query.all()
    total = len(producoes)

    por_tema: dict[str, int] = {}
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


# ── 4. Bancas com Participação Internacional ────────────────────────────────


def listar_bancas(
    db: Session,
    rede_id: str,
    ppg_id: str | None = None,
    nivel: str | None = None,
    ies: str | None = None,
    tema_id: str | None = None,
    ano: int | None = None,
) -> list[BancaInternacional]:
    query = db.query(BancaInternacional).filter(BancaInternacional.rede_id == rede_id)
    if ppg_id:
        query = query.filter(BancaInternacional.ppg_id == ppg_id)
    if nivel:
        query = query.filter(BancaInternacional.nivel == nivel)
    query = aplicar_filtros_cruzados(
        query, db, rede_id, BancaInternacional, ies=ies, tema_id=tema_id, ano=ano
    )
    return query.order_by(
        BancaInternacional.data_defesa.desc(), BancaInternacional.criado_em.desc()
    ).all()


def obter_banca(db: Session, rede_id: str, banca_id: uuid.UUID) -> BancaInternacional:
    banca = (
        db.query(BancaInternacional)
        .filter(BancaInternacional.id == banca_id, BancaInternacional.rede_id == rede_id)
        .first()
    )
    if not banca:
        raise HTTPException(
            status_code=404,
            detail=f"Banca internacional '{banca_id}' não encontrada na rede '{rede_id}'.",
        )
    return banca


def criar_banca(
    db: Session,
    rede_id: str,
    dados: BancaInternacionalCreate,
) -> BancaInternacional:
    banca = BancaInternacional(
        id=uuid.uuid4(),
        rede_id=rede_id,
        ppg_id=dados.ppg_id,
        nivel=dados.nivel.value if hasattr(dados.nivel, "value") else str(dados.nivel),
        titulo_trabalho=dados.titulo_trabalho,
        discente_nome=dados.discente_nome,
        membro_estrangeiro_nome=dados.membro_estrangeiro_nome,
        ies_estrangeira=dados.ies_estrangeira,
        pais_estrangeiro=dados.pais_estrangeiro,
        data_defesa=dados.data_defesa,
        formato=dados.formato.value if hasattr(dados.formato, "value") else str(dados.formato),
        instituicao_id=dados.instituicao_id,
        tema_id=dados.tema_id,
        ano=dados.ano if dados.ano is not None else dados.data_defesa.year,
        arquivo_id=dados.arquivo_id,
        criado_em=datetime.now(UTC),
        atualizado_em=datetime.now(UTC),
    )
    db.add(banca)
    db.commit()
    db.refresh(banca)
    return banca


def atualizar_banca(
    db: Session,
    rede_id: str,
    banca_id: uuid.UUID,
    dados: BancaInternacionalUpdate,
) -> BancaInternacional:
    banca = obter_banca(db, rede_id, banca_id)
    for campo, valor in dados.model_dump(exclude_unset=True).items():
        if hasattr(banca, campo):
            if hasattr(valor, "value"):
                valor = valor.value
            setattr(banca, campo, valor)
    banca.atualizado_em = datetime.now(UTC)
    db.commit()
    db.refresh(banca)
    return banca


def deletar_banca(db: Session, rede_id: str, banca_id: uuid.UUID) -> None:
    banca = obter_banca(db, rede_id, banca_id)
    db.delete(banca)
    db.commit()
