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
from collections import defaultdict
from datetime import UTC, datetime
from typing import Any

from fastapi import HTTPException, status
from sqlalchemy.orm import Session

from app.core.geografia import derivar_continente_por_pais, is_pais_brics
from app.models import (
    AcordoCooperacao,
    BancaInternacional,
    CotutelaDuplaTitulacao,
    ProjetoCooperacaoAcademica,
    RedeInternacional,
    VisibilidadeInternacional,
)
from app.schemas.cooperacao import (
    AcordoCooperacaoCreate,
    AcordoCooperacaoUpdate,
    BancaInternacionalCreate,
    BancaInternacionalUpdate,
    CotutelaDuplaTitulacaoCreate,
    CotutelaDuplaTitulacaoUpdate,
    EstatisticasAcordosResponse,
    EstatisticasProjetosCooperacaoResponse,
    EstatisticasRedesInternacionaisResponse,
    EstatisticasVisibilidadeInternacionalResponse,
    ProjetoCooperacaoAcademicaCreate,
    ProjetoCooperacaoAcademicaResponse,
    ProjetoCooperacaoAcademicaUpdate,
    RedeInternacionalCreate,
    RedeInternacionalUpdate,
    ResumoCotutelaPpgItem,
    ResumoCotutelasResponse,
    VisibilidadeInternacionalCreate,
    VisibilidadeInternacionalUpdate,
    _derivar_regiao_e_brics_por_pais,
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


def acordo_e_cotutela(acordo: AcordoCooperacao) -> bool:
    return (acordo.finalidade or "").upper() == "COTUTELA_DUPLA_TITULACAO" or (
        acordo.instrumento or ""
    ).upper() == "COTUTELA_DUPLA"


def preencher_cotutela_do_acordo(
    db: Session, rede_id: str, acordo: AcordoCooperacao
) -> AcordoCooperacao:
    """Copia modalidade e nº de discentes da tabela de cotutelas para a resposta do acordo.

    Esses dados vivem em cotutelas_dupla_titulacao; sem isto a edição abria vazia.
    Os atributos são só da instância (não há colunas no acordo).
    """
    if not acordo_e_cotutela(acordo) or not acordo.ppg_id:
        return acordo
    cot = (
        db.query(CotutelaDuplaTitulacao)
        .filter(
            CotutelaDuplaTitulacao.rede_id == rede_id,
            CotutelaDuplaTitulacao.ppg_id == str(acordo.ppg_id).strip(),
            CotutelaDuplaTitulacao.ies_estrangeira == acordo.nome_parceiro,
        )
        .order_by(CotutelaDuplaTitulacao.atualizado_em.desc())
        .first()
    )
    if cot:
        acordo.tipo_titulacao = cot.tipo_titulacao
        acordo.qtd_alunos_beneficiados = cot.qtd_alunos_beneficiados
    return acordo


def _sincronizar_cotutela_do_acordo(
    db: Session,
    rede_id: str,
    acordo: AcordoCooperacao,
    ppg_id: str | None,
    tipo_titulacao: Any,
    qtd_alunos_beneficiados: int | None,
) -> None:
    """Sincroniza registro em cotutelas_dupla_titulacao quando o acordo é de cotutela
    (finalidade COTUTELA_DUPLA_TITULACAO ou tipo de vínculo COTUTELA_DUPLA)."""
    if not acordo_e_cotutela(acordo):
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
    from app.services.filtros_service import resolver_tema_id

    tema_uuid = resolver_tema_id(db, rede_id, dados.tema_id, obrigatorio=False)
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
        tema_id=tema_uuid,
        ppg_id=dados.ppg_id,
        nivel_abrangencia=dados.nivel_abrangencia or "institucional",
        data_inicio=dados.data_inicio,
        data_fim=dados.data_fim,
        status=dados.status or "ativo",
        descricao=dados.descricao,
        ano=dados.ano,
        instrumento=dados.instrumento,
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
    from app.tasks.lib.ingestao import disparar_coleta_reativa

    disparar_coleta_reativa(
        db,
        rede_id=rede_id,
        modulos=("instituicoes_ror", "dimensoes_calcular"),
        motivo="cadastro_acordo",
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
    if "tema_id" in update_data:
        from app.services.filtros_service import resolver_tema_id

        update_data["tema_id"] = resolver_tema_id(
            db, rede_id, update_data["tema_id"], obrigatorio=False
        )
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
    from app.tasks.lib.ingestao import disparar_coleta_reativa

    disparar_coleta_reativa(
        db,
        rede_id=rede_id,
        modulos=("instituicoes_ror", "dimensoes_calcular"),
        motivo="cadastro_acordo",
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
    from app.services.filtros_service import resolver_tema_id

    tema_uuid = resolver_tema_id(db, rede_id, dados.tema_id, obrigatorio=False)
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
        tema_id=tema_uuid,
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
    if "tema_id" in update_data:
        from app.services.filtros_service import resolver_tema_id

        update_data["tema_id"] = resolver_tema_id(
            db, rede_id, update_data["tema_id"], obrigatorio=False
        )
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


# ── 3. Produção Intelectual Relevante ───────────────────────────────────────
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
    from app.services.filtros_service import resolver_tema_id

    tema_uuid = resolver_tema_id(db, rede_id, dados.tema_id, obrigatorio=False)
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
        # Derivados do país pelo schema; antes eram calculados e descartados.
        regiao_geografica=dados.regiao_geografica,
        is_brics=bool(dados.is_brics),
        data_defesa=dados.data_defesa,
        formato=dados.formato.value if hasattr(dados.formato, "value") else str(dados.formato),
        tipo_participacao=dados.tipo_participacao or "examinador_externo",
        instituicao_id=dados.instituicao_id,
        tema_id=tema_uuid,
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
    mudancas = dados.model_dump(exclude_unset=True)
    if "tema_id" in mudancas:
        from app.services.filtros_service import resolver_tema_id

        mudancas["tema_id"] = resolver_tema_id(db, rede_id, mudancas["tema_id"], obrigatorio=False)
    for campo, valor in mudancas.items():
        if hasattr(banca, campo):
            if hasattr(valor, "value"):
                valor = valor.value
            setattr(banca, campo, valor)
    # Região/BRICS acompanham o país; o ano acompanha a data (filtro de ano do painel).
    if mudancas.get("pais_estrangeiro"):
        _derivar_regiao_e_brics_por_pais(banca, "pais_estrangeiro")
    if mudancas.get("data_defesa") and "ano" not in mudancas:
        banca.ano = banca.data_defesa.year
    banca.atualizado_em = datetime.now(UTC)
    db.commit()
    db.refresh(banca)
    return banca


def deletar_banca(db: Session, rede_id: str, banca_id: uuid.UUID) -> None:
    banca = obter_banca(db, rede_id, banca_id)
    db.delete(banca)
    db.commit()


# ── 6. Projetos de Cooperação Acadêmica (Anexo III 6.2.4) ───────────────────


def formatar_projeto_cooperacao_response(
    proj: ProjetoCooperacaoAcademica,
) -> ProjetoCooperacaoAcademicaResponse:
    """Converte ORM para response determinando data de referência e cortes temporais."""
    data_ref = proj.data_inicio or proj.data_assinatura
    ano_ref = data_ref.year if data_ref else (proj.ano or proj.ano_inicio or 0)

    return ProjetoCooperacaoAcademicaResponse(
        id=proj.id,
        rede_id=proj.rede_id,
        instituicao_id=proj.instituicao_id,
        ppg_id=proj.ppg_id,
        nome_projeto=proj.nome_projeto,
        fomento=proj.fomento,
        ies_estrangeira_parceira=proj.ies_estrangeira_parceira,
        pais_parceiro=proj.pais_parceiro,
        regiao_geografica=proj.regiao_geografica,
        is_brics=bool(proj.is_brics),
        data_inicio=proj.data_inicio,
        data_assinatura=proj.data_assinatura,
        data_fim=proj.data_fim,
        descricao=proj.descricao,
        tema_id=proj.tema_id,
        ano=proj.ano or (data_ref.year if data_ref else None),
        ano_inicio=proj.ano_inicio or (proj.data_inicio.year if proj.data_inicio else None),
        status=proj.status or "ativo",
        valor_captado=float(proj.valor_captado) if proj.valor_captado is not None else None,
        moeda=proj.moeda or "BRL",
        arquivo_id=proj.arquivo_id,
        data_referencia=data_ref,
        is_periodo_historico=2017 <= ano_ref <= 2024,
        is_vigencia_edital=ano_ref >= 2026,
        criado_em=proj.criado_em,
        atualizado_em=proj.atualizado_em,
    )


def listar_projetos_cooperacao(
    db: Session,
    rede_id: str,
    instituicao_id: str | None = None,
    fomento: str | None = None,
    ies: str | None = None,
    tema_id: str | None = None,
    ano: int | None = None,
) -> list[ProjetoCooperacaoAcademicaResponse]:
    """Lista projetos de cooperação internacional na pós-graduação."""
    query = db.query(ProjetoCooperacaoAcademica).filter(
        ProjetoCooperacaoAcademica.rede_id == rede_id
    )
    if fomento:
        query = query.filter(ProjetoCooperacaoAcademica.fomento == fomento)
    query = aplicar_filtros_cruzados(
        query,
        db,
        rede_id,
        ProjetoCooperacaoAcademica,
        ies=ies or instituicao_id,
        tema_id=tema_id,
        ano=ano,
    )
    projetos = query.order_by(
        ProjetoCooperacaoAcademica.data_inicio.desc().nullslast(),
        ProjetoCooperacaoAcademica.data_assinatura.desc().nullslast(),
        ProjetoCooperacaoAcademica.nome_projeto,
    ).all()
    return [formatar_projeto_cooperacao_response(p) for p in projetos]


def obter_projeto_cooperacao(
    db: Session, rede_id: str, projeto_id: uuid.UUID
) -> ProjetoCooperacaoAcademica:
    projeto = (
        db.query(ProjetoCooperacaoAcademica)
        .filter(
            ProjetoCooperacaoAcademica.id == projeto_id,
            ProjetoCooperacaoAcademica.rede_id == rede_id,
        )
        .first()
    )
    if not projeto:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Projeto de cooperação acadêmica '{projeto_id}' não encontrado na rede '{rede_id}'.",
        )
    return projeto


def criar_projeto_cooperacao(
    db: Session,
    rede_id: str,
    dados: ProjetoCooperacaoAcademicaCreate,
) -> ProjetoCooperacaoAcademicaResponse:
    data_ref = dados.data_inicio or dados.data_assinatura
    ano_calc = dados.ano or dados.ano_inicio or (data_ref.year if data_ref else None)
    from app.services.filtros_service import resolver_tema_id

    tema_uuid = resolver_tema_id(db, rede_id, dados.tema_id, obrigatorio=False)
    novo = ProjetoCooperacaoAcademica(
        rede_id=rede_id,
        instituicao_id=dados.instituicao_id,
        ppg_id=dados.ppg_id,
        nome_projeto=dados.nome_projeto,
        fomento=dados.fomento,
        ies_estrangeira_parceira=dados.ies_estrangeira_parceira,
        pais_parceiro=dados.pais_parceiro,
        regiao_geografica=dados.regiao_geografica,
        is_brics=bool(dados.is_brics),
        data_inicio=dados.data_inicio,
        data_assinatura=dados.data_assinatura,
        data_fim=dados.data_fim,
        descricao=dados.descricao,
        tema_id=tema_uuid,
        ano=ano_calc,
        ano_inicio=dados.ano_inicio or (dados.data_inicio.year if dados.data_inicio else None),
        status=dados.status,
        valor_captado=dados.valor_captado,
        moeda=dados.moeda or "BRL",
        arquivo_id=dados.arquivo_id,
        criado_em=datetime.now(UTC),
        atualizado_em=datetime.now(UTC),
    )
    db.add(novo)
    db.commit()
    db.refresh(novo)
    return formatar_projeto_cooperacao_response(novo)


def atualizar_projeto_cooperacao(
    db: Session,
    rede_id: str,
    projeto_id: uuid.UUID,
    dados: ProjetoCooperacaoAcademicaUpdate,
) -> ProjetoCooperacaoAcademicaResponse:
    projeto = obter_projeto_cooperacao(db, rede_id, projeto_id)
    mudancas = dados.model_dump(exclude_unset=True)
    if "tema_id" in mudancas:
        from app.services.filtros_service import resolver_tema_id

        mudancas["tema_id"] = resolver_tema_id(db, rede_id, mudancas["tema_id"], obrigatorio=False)
    for campo, valor in mudancas.items():
        if hasattr(projeto, campo):
            setattr(projeto, campo, valor)
    if not projeto.data_inicio and not projeto.data_assinatura:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="O projeto de cooperação deve possuir ao menos 'data_inicio' ou 'data_assinatura'.",
        )
    data_ref = projeto.data_inicio or projeto.data_assinatura
    if projeto.data_fim and data_ref and projeto.data_fim < data_ref:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="A data de término não pode ser anterior à data de início.",
        )
    if "pais_parceiro" in mudancas:
        if projeto.pais_parceiro:
            _derivar_regiao_e_brics_por_pais(projeto, "pais_parceiro")
        else:
            projeto.regiao_geografica = None
            projeto.is_brics = False
    if "data_inicio" in mudancas or "data_assinatura" in mudancas:
        if "ano" not in mudancas and data_ref:
            projeto.ano = data_ref.year
        if "ano_inicio" not in mudancas:
            projeto.ano_inicio = projeto.data_inicio.year if projeto.data_inicio else None
    if "moeda" in mudancas and not projeto.moeda:
        projeto.moeda = "BRL"
    projeto.atualizado_em = datetime.now(UTC)
    db.commit()
    db.refresh(projeto)
    return formatar_projeto_cooperacao_response(projeto)


def remover_projeto_cooperacao(db: Session, rede_id: str, projeto_id: uuid.UUID) -> bool:
    projeto = obter_projeto_cooperacao(db, rede_id, projeto_id)
    db.delete(projeto)
    db.commit()
    return True


def obter_estatisticas_projetos_cooperacao(
    db: Session,
    rede_id: str,
    ies: str | None = None,
    tema_id: str | None = None,
    ano: int | None = None,
) -> EstatisticasProjetosCooperacaoResponse:
    query = db.query(ProjetoCooperacaoAcademica).filter(
        ProjetoCooperacaoAcademica.rede_id == rede_id
    )
    query = aplicar_filtros_cruzados(
        query, db, rede_id, ProjetoCooperacaoAcademica, ies=ies, tema_id=tema_id, ano=ano
    )
    projetos = query.all()

    por_fomento: dict[str, int] = defaultdict(int)
    por_periodo = {"historico_2017_2024": 0, "vigencia_2026_mais": 0, "outros": 0}
    ies_parceiras: set[str] = set()

    for p in projetos:
        por_fomento[p.fomento] += 1
        data_ref = p.data_inicio or p.data_assinatura
        if data_ref:
            ano_p = data_ref.year
            if 2017 <= ano_p <= 2024:
                por_periodo["historico_2017_2024"] += 1
            elif ano_p >= 2026:
                por_periodo["vigencia_2026_mais"] += 1
            else:
                por_periodo["outros"] += 1
        if p.ies_estrangeira_parceira:
            ies_parceiras.add(p.ies_estrangeira_parceira.strip().lower())

    return EstatisticasProjetosCooperacaoResponse(
        rede_id=rede_id,
        total_projetos=len(projetos),
        por_fomento=dict(por_fomento),
        por_periodo=por_periodo,
        ies_parceiras_distintas=len(ies_parceiras),
    )


# ── 7. Redes e Consórcios Internacionais (Dimensão 2) ───────────────────────


def listar_redes_internacionais(
    db: Session,
    rede_id: str,
    ies: str | None = None,
    tema_id: str | None = None,
    ano: int | None = None,
) -> list[RedeInternacional]:
    query = db.query(RedeInternacional).filter(RedeInternacional.rede_id == rede_id)
    query = aplicar_filtros_cruzados(
        query, db, rede_id, RedeInternacional, ies=ies, tema_id=tema_id, ano=ano
    )
    return query.order_by(RedeInternacional.criado_em.desc()).all()


def obter_rede_internacional(db: Session, rede_id: str, item_id: uuid.UUID) -> RedeInternacional:
    item = (
        db.query(RedeInternacional)
        .filter(RedeInternacional.id == item_id, RedeInternacional.rede_id == rede_id)
        .first()
    )
    if not item:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Rede internacional '{item_id}' não encontrada na rede '{rede_id}'.",
        )
    return item


def criar_rede_internacional(
    db: Session, rede_id: str, dados: RedeInternacionalCreate
) -> RedeInternacional:
    regiao = dados.regiao_geografica or (
        derivar_continente_por_pais(dados.pais_sede) if dados.pais_sede else None
    )
    brics = dados.is_brics or (is_pais_brics(dados.pais_sede) if dados.pais_sede else False)
    from app.services.filtros_service import resolver_tema_id

    tema_uuid = resolver_tema_id(db, rede_id, dados.tema_id, obrigatorio=False)
    item = RedeInternacional(
        id=uuid.uuid4(),
        rede_id=rede_id,
        instituicao_id=dados.instituicao_id.strip().upper(),
        ppg_id=dados.ppg_id,
        tema_id=tema_uuid,
        nome_rede=dados.nome_rede.strip(),
        sigla=dados.sigla,
        pais_sede=dados.pais_sede,
        regiao_geografica=regiao,
        is_brics=bool(brics),
        papel_ies=dados.papel_ies,
        qtd_paises=dados.qtd_paises,
        ano_ingresso=dados.ano_ingresso,
        ano=dados.ano or dados.ano_ingresso,
        status=dados.status,
        evidencia_arquivo_id=dados.evidencia_arquivo_id,
        criado_em=datetime.now(UTC),
        atualizado_em=datetime.now(UTC),
    )
    db.add(item)
    from app.tasks.lib.ingestao import disparar_coleta_reativa

    disparar_coleta_reativa(
        db,
        rede_id=rede_id,
        modulos=("instituicoes_ror", "dimensoes_calcular"),
        motivo="cadastro_rede_internacional",
    )
    db.commit()
    db.refresh(item)
    return item


def atualizar_rede_internacional(
    db: Session, rede_id: str, item_id: uuid.UUID, dados: RedeInternacionalUpdate
) -> RedeInternacional:
    item = obter_rede_internacional(db, rede_id, item_id)
    mudancas = dados.model_dump(exclude_unset=True)
    if "tema_id" in mudancas:
        from app.services.filtros_service import resolver_tema_id

        mudancas["tema_id"] = resolver_tema_id(db, rede_id, mudancas["tema_id"], obrigatorio=False)
    for campo, valor in mudancas.items():
        if hasattr(item, campo):
            setattr(item, campo, valor)
    if "pais_sede" in mudancas:
        if item.pais_sede:
            _derivar_regiao_e_brics_por_pais(item, "pais_sede")
        else:
            item.regiao_geografica = None
            item.is_brics = False
    if "ano_ingresso" in mudancas and "ano" not in mudancas:
        item.ano = item.ano_ingresso
    item.atualizado_em = datetime.now(UTC)
    from app.tasks.lib.ingestao import disparar_coleta_reativa

    disparar_coleta_reativa(
        db,
        rede_id=rede_id,
        modulos=("instituicoes_ror", "dimensoes_calcular"),
        motivo="cadastro_rede_internacional",
    )
    db.commit()
    db.refresh(item)
    return item


def remover_rede_internacional(db: Session, rede_id: str, item_id: uuid.UUID) -> None:
    item = obter_rede_internacional(db, rede_id, item_id)
    db.delete(item)
    db.commit()


def obter_estatisticas_redes_internacionais(
    db: Session,
    rede_id: str,
    ies: str | None = None,
    tema_id: str | None = None,
    ano: int | None = None,
) -> EstatisticasRedesInternacionaisResponse:
    redes = listar_redes_internacionais(db, rede_id, ies=ies, tema_id=tema_id, ano=ano)
    por_papel: dict[str, int] = {}
    por_regiao: dict[str, int] = {}
    ativas = 0
    total_brics = 0
    for r in redes:
        if r.status == "ativa":
            ativas += 1
        if r.is_brics:
            total_brics += 1
        por_papel[r.papel_ies] = por_papel.get(r.papel_ies, 0) + 1
        if r.regiao_geografica:
            por_regiao[r.regiao_geografica] = por_regiao.get(r.regiao_geografica, 0) + 1
    return EstatisticasRedesInternacionaisResponse(
        rede_id=rede_id,
        total_redes=len(redes),
        redes_ativas=ativas,
        por_papel=por_papel,
        por_regiao=por_regiao,
        total_brics=total_brics,
    )


# ── 8. Eventos no Exterior & Visibilidade Internacional (Dimensão 2) ─────────


def listar_visibilidade_internacional(
    db: Session,
    rede_id: str,
    ies: str | None = None,
    tema_id: str | None = None,
    ano: int | None = None,
    tipo_registro: str | None = None,
) -> list[VisibilidadeInternacional]:
    query = db.query(VisibilidadeInternacional).filter(VisibilidadeInternacional.rede_id == rede_id)
    if tipo_registro:
        query = query.filter(
            VisibilidadeInternacional.tipo_registro == tipo_registro.strip().lower()
        )
    query = aplicar_filtros_cruzados(
        query, db, rede_id, VisibilidadeInternacional, ies=ies, tema_id=tema_id, ano=ano
    )
    return query.order_by(
        VisibilidadeInternacional.data_evento.desc().nullslast(),
        VisibilidadeInternacional.criado_em.desc(),
    ).all()


def obter_visibilidade_internacional(
    db: Session, rede_id: str, item_id: uuid.UUID
) -> VisibilidadeInternacional:
    item = (
        db.query(VisibilidadeInternacional)
        .filter(
            VisibilidadeInternacional.id == item_id,
            VisibilidadeInternacional.rede_id == rede_id,
        )
        .first()
    )
    if not item:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Registro de visibilidade internacional '{item_id}' não encontrado na rede '{rede_id}'.",
        )
    return item


def criar_visibilidade_internacional(
    db: Session, rede_id: str, dados: VisibilidadeInternacionalCreate
) -> VisibilidadeInternacional:
    regiao = dados.regiao_geografica or (
        derivar_continente_por_pais(dados.pais) if dados.pais else None
    )
    brics = dados.is_brics or (is_pais_brics(dados.pais) if dados.pais else False)
    ano_calc = dados.ano or (dados.data_evento.year if dados.data_evento else None)
    from app.services.filtros_service import resolver_tema_id

    tema_uuid = resolver_tema_id(db, rede_id, dados.tema_id, obrigatorio=False)
    item = VisibilidadeInternacional(
        id=uuid.uuid4(),
        rede_id=rede_id,
        instituicao_id=dados.instituicao_id.strip().upper(),
        ppg_id=dados.ppg_id,
        tema_id=tema_uuid,
        tipo_registro=dados.tipo_registro,
        titulo=dados.titulo.strip(),
        entidade_organizadora=dados.entidade_organizadora,
        pais=dados.pais,
        regiao_geografica=regiao,
        is_brics=bool(brics),
        cidade=dados.cidade,
        data_evento=dados.data_evento,
        ano=ano_calc,
        papel_participacao=dados.papel_participacao,
        categoria_participante=dados.categoria_participante,
        publico_estimado=dados.publico_estimado,
        descricao=dados.descricao,
        evidencia_arquivo_id=dados.evidencia_arquivo_id,
        criado_em=datetime.now(UTC),
        atualizado_em=datetime.now(UTC),
    )
    db.add(item)
    from app.tasks.lib.ingestao import disparar_coleta_reativa

    disparar_coleta_reativa(
        db,
        rede_id=rede_id,
        modulos=("dimensoes_calcular",),
        motivo="visibilidade_internacional",
    )
    db.commit()
    db.refresh(item)
    return item


def atualizar_visibilidade_internacional(
    db: Session, rede_id: str, item_id: uuid.UUID, dados: VisibilidadeInternacionalUpdate
) -> VisibilidadeInternacional:
    item = obter_visibilidade_internacional(db, rede_id, item_id)
    mudancas = dados.model_dump(exclude_unset=True)
    if "tema_id" in mudancas:
        from app.services.filtros_service import resolver_tema_id

        mudancas["tema_id"] = resolver_tema_id(db, rede_id, mudancas["tema_id"], obrigatorio=False)
    for campo, valor in mudancas.items():
        if hasattr(item, campo):
            setattr(item, campo, valor)
    if "pais" in mudancas:
        if item.pais:
            _derivar_regiao_e_brics_por_pais(item, "pais")
        else:
            item.regiao_geografica = None
            item.is_brics = False
    if "data_evento" in mudancas and "ano" not in mudancas:
        item.ano = item.data_evento.year if item.data_evento else None
    if "publico_estimado" in mudancas and item.publico_estimado is None:
        item.publico_estimado = 0
    item.atualizado_em = datetime.now(UTC)
    from app.tasks.lib.ingestao import disparar_coleta_reativa

    disparar_coleta_reativa(
        db,
        rede_id=rede_id,
        modulos=("dimensoes_calcular",),
        motivo="visibilidade_internacional",
    )
    db.commit()
    db.refresh(item)
    return item


def remover_visibilidade_internacional(db: Session, rede_id: str, item_id: uuid.UUID) -> None:
    item = obter_visibilidade_internacional(db, rede_id, item_id)
    db.delete(item)
    db.commit()


def obter_estatisticas_visibilidade_internacional(
    db: Session,
    rede_id: str,
    ies: str | None = None,
    tema_id: str | None = None,
    ano: int | None = None,
) -> EstatisticasVisibilidadeInternacionalResponse:
    itens = listar_visibilidade_internacional(db, rede_id, ies=ies, tema_id=tema_id, ano=ano)
    por_tipo: dict[str, int] = {}
    por_regiao: dict[str, int] = {}
    eventos_ext = 0
    marcos = 0
    total_brics = 0
    for it in itens:
        por_tipo[it.tipo_registro] = por_tipo.get(it.tipo_registro, 0) + 1
        if it.tipo_registro == "evento_exterior":
            eventos_ext += 1
        else:
            marcos += 1
        if it.regiao_geografica:
            por_regiao[it.regiao_geografica] = por_regiao.get(it.regiao_geografica, 0) + 1
        if it.is_brics:
            total_brics += 1
    return EstatisticasVisibilidadeInternacionalResponse(
        rede_id=rede_id,
        total_registros=len(itens),
        total_eventos_exterior=eventos_ext,
        total_marcos_visibilidade=marcos,
        por_tipo=por_tipo,
        por_regiao=por_regiao,
        total_brics=total_brics,
    )
