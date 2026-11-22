# -*- coding: utf-8 -*-
"""
casa_service.py — Serviços e regras de negócio para a Dimensão 4: Internacionalização em Casa (IaH).
Gerencia Eventos Internacionais no Campus, Presença de Estrangeiros (com exclusão estrita de mobilidade formal)
e Projetos de Cooperação Internacional na Pós-Graduação.
"""

from collections import defaultdict
from datetime import UTC, date, datetime
from uuid import UUID

from fastapi import HTTPException, status
from sqlalchemy.orm import Session

from app.models import (
    AcolhimentoIah,
    BolsaMobilidade,
    EventoIaH,
    PresencaEstrangeiro,
    ProjetoCooperacaoAcademica,
)
from app.schemas.casa import (
    CAMPOS_EXTRAS_ACOLHIMENTO,
    AcolhimentoIahCreate,
    AcolhimentoIahUpdate,
    ContagemEstrangeirosResponse,
    EstatisticasEventosIaHResponse,
    EstatisticasProjetosCooperacaoResponse,
    EventoIaHCreate,
    EventoIaHResponse,
    EventoIaHUpdate,
    PresencaEstrangeiroCreate,
    PresencaEstrangeiroResponse,
    PresencaEstrangeiroUpdate,
    ProjetoCooperacaoAcademicaCreate,
    ProjetoCooperacaoAcademicaResponse,
    ProjetoCooperacaoAcademicaUpdate,
)
from app.services.filtros_service import aplicar_filtros_cruzados


# ── 1. Eventos Internacionais no Campus ────────────────────────────────────────


def formatar_evento_response(evento: EventoIaH) -> EventoIaHResponse:
    """Calcula flags temporais e converte ORM para response."""
    ano = evento.data_realizacao.year
    return EventoIaHResponse(
        id=evento.id,
        rede_id=evento.rede_id,
        instituicao_id=evento.instituicao_id,
        titulo=evento.titulo,
        tipo_evento=evento.tipo_evento,
        data_realizacao=evento.data_realizacao,
        descricao=evento.descricao,
        publico_estimado=evento.publico_estimado or 0,
        publico_internacional=evento.publico_internacional or 0,
        tema_id=evento.tema_id,
        ano=evento.ano if evento.ano is not None else ano,
        arquivo_id=evento.arquivo_id,
        is_seminario_anual_rede=bool(getattr(evento, "is_seminario_anual_rede", False)),
        is_periodo_historico=2017 <= ano <= 2024,
        is_vigencia_edital=ano >= 2026,
        criado_em=evento.criado_em,
        atualizado_em=evento.atualizado_em,
    )


def listar_eventos(
    db: Session,
    rede_id: str,
    instituicao_id: str | None = None,
    tipo_evento: str | None = None,
    ies: str | None = None,
    tema_id: str | None = None,
    ano: int | None = None,
) -> list[EventoIaHResponse]:
    """Lista eventos internacionais no campus filtrados por IES, tema, ano ou tipo."""
    query = db.query(EventoIaH).filter(EventoIaH.rede_id == rede_id)
    if tipo_evento:
        query = query.filter(EventoIaH.tipo_evento == tipo_evento)
    query = aplicar_filtros_cruzados(
        query,
        db,
        rede_id,
        EventoIaH,
        ies=ies or instituicao_id,
        tema_id=tema_id,
        ano=ano,
    )

    eventos = query.order_by(EventoIaH.data_realizacao.desc(), EventoIaH.titulo).all()
    return [formatar_evento_response(e) for e in eventos]


def obter_evento(db: Session, rede_id: str, evento_id: UUID) -> EventoIaH:
    """Busca evento acadêmico no campus por UUID ou lança 404."""
    evento = (
        db.query(EventoIaH)
        .filter(
            EventoIaH.id == evento_id,
            EventoIaH.rede_id == rede_id,
        )
        .first()
    )
    if not evento:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Evento '{evento_id}' não encontrado na rede '{rede_id}'.",
        )
    return evento


def criar_evento(db: Session, rede_id: str, dados: EventoIaHCreate) -> EventoIaHResponse:
    """Cadastra novo evento internacional sediado no campus."""
    novo = EventoIaH(
        rede_id=rede_id,
        instituicao_id=dados.instituicao_id,
        titulo=dados.titulo,
        tipo_evento=dados.tipo_evento,
        data_realizacao=dados.data_realizacao,
        descricao=dados.descricao,
        publico_estimado=dados.publico_estimado,
        publico_internacional=dados.publico_internacional,
        tema_id=dados.tema_id,
        ano=dados.ano if dados.ano is not None else dados.data_realizacao.year,
        arquivo_id=dados.arquivo_id,
        is_seminario_anual_rede=bool(dados.is_seminario_anual_rede),
        criado_em=datetime.now(UTC),
        atualizado_em=datetime.now(UTC),
    )
    db.add(novo)
    db.commit()
    db.refresh(novo)
    return formatar_evento_response(novo)


def atualizar_evento(
    db: Session,
    rede_id: str,
    evento_id: UUID,
    dados: EventoIaHUpdate,
) -> EventoIaHResponse:
    """Atualização parcial de dados do evento no campus."""
    evento = obter_evento(db, rede_id, evento_id)
    update_data = dados.model_dump(exclude_unset=True)

    for campo, valor in update_data.items():
        setattr(evento, campo, valor)

    if (
        evento.publico_estimado is not None
        and evento.publico_internacional is not None
        and evento.publico_estimado > 0
        and evento.publico_internacional > evento.publico_estimado
    ):
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="O público internacional não pode ser maior que o público total estimado.",
        )

    if "data_realizacao" in update_data and "ano" not in update_data and evento.data_realizacao:
        evento.ano = evento.data_realizacao.year

    evento.atualizado_em = datetime.now(UTC)
    db.commit()
    db.refresh(evento)
    return formatar_evento_response(evento)


def remover_evento(db: Session, rede_id: str, evento_id: UUID) -> bool:
    """Remove evento cadastrado."""
    evento = obter_evento(db, rede_id, evento_id)
    db.delete(evento)
    db.commit()
    return True


def obter_estatisticas_eventos(
    db: Session,
    rede_id: str,
    ies: str | None = None,
    tema_id: str | None = None,
    ano: int | None = None,
) -> EstatisticasEventosIaHResponse:
    """Consolida estatísticas e público de eventos no campus."""
    query = db.query(EventoIaH).filter(EventoIaH.rede_id == rede_id)
    query = aplicar_filtros_cruzados(
        query, db, rede_id, EventoIaH, ies=ies, tema_id=tema_id, ano=ano
    )
    eventos = query.all()

    por_tipo = defaultdict(int)
    por_periodo = {"historico_2017_2024": 0, "vigencia_2026_mais": 0, "outros": 0}
    total_publico = 0
    total_inter = 0

    for e in eventos:
        por_tipo[e.tipo_evento] += 1
        ano = e.data_realizacao.year
        if 2017 <= ano <= 2024:
            por_periodo["historico_2017_2024"] += 1
        elif ano >= 2026:
            por_periodo["vigencia_2026_mais"] += 1
        else:
            por_periodo["outros"] += 1

        total_publico += e.publico_estimado or 0
        total_inter += e.publico_internacional or 0

    return EstatisticasEventosIaHResponse(
        rede_id=rede_id,
        total_eventos=len(eventos),
        por_tipo=dict(por_tipo),
        por_periodo=por_periodo,
        total_publico=total_publico,
        total_publico_internacional=total_inter,
    )


# ── 2. Presença de Estrangeiros (Não-Mobilidade) ───────────────────────────────


def formatar_presenca_response(presenca: PresencaEstrangeiro) -> PresencaEstrangeiroResponse:
    """Calcula flags temporais e converte modelo de presença para response."""
    ano = presenca.data_inicio.year
    hoje = date.today()
    em_andamento = presenca.data_fim is None or presenca.data_fim >= hoje

    return PresencaEstrangeiroResponse(
        id=presenca.id,
        rede_id=presenca.rede_id,
        instituicao_id=presenca.instituicao_id,
        identificador=presenca.identificador,
        nome=presenca.nome,
        categoria=presenca.categoria,
        pais_origem=presenca.pais_origem,
        tipo_vinculo=presenca.tipo_vinculo,
        is_mobilidade_formal=presenca.is_mobilidade_formal,
        ppg_id=presenca.ppg_id,
        tema_id=presenca.tema_id,
        ano=presenca.ano if presenca.ano is not None else ano,
        arquivo_id=presenca.arquivo_id,
        data_inicio=presenca.data_inicio,
        data_fim=presenca.data_fim,
        observacao=presenca.observacao,
        is_periodo_historico=2017 <= ano <= 2024,
        is_vigencia_edital=ano >= 2026,
        em_andamento=em_andamento,
        criado_em=presenca.criado_em,
        atualizado_em=presenca.atualizado_em,
    )


def _projetar_bolsa_in_como_presenca(b: BolsaMobilidade) -> PresencaEstrangeiroResponse:
    """Projeta uma bolsa de mobilidade IN (Dimensão 5) como presença somente-leitura na Dimensão 4."""
    dt_ini = b.data_inicio or date(b.ano or 2026, 1, 1)
    cat = (b.categoria_beneficiario or "pesquisador").strip().lower()
    if cat not in ("docente", "pesquisador", "tecnico", "pos_graduando"):
        cat = "pesquisador"
    return PresencaEstrangeiroResponse(
        id=b.id,
        rede_id=b.rede_id,
        instituicao_id=b.instituicao_id or "REDE",
        identificador=b.beneficiario_id,
        nome=b.beneficiario_nome or "Bolsista Mobilidade IN",
        categoria=cat,
        pais_origem=b.pais_origem or b.pais_destino or "Exterior",
        tipo_vinculo="mobilidade_formal",
        is_mobilidade_formal=True,
        data_inicio=dt_ini,
        data_fim=b.data_fim,
        observacao=f"Projeção automática da Dimensão 5 ({b.modalidade})",
        ppg_id=b.ppg_id,
        tema_id=b.tema_id,
        ano=b.ano if b.ano is not None else dt_ini.year,
        arquivo_id=b.arquivo_id,
        is_periodo_historico=dt_ini.year <= 2024,
        is_vigencia_edital=dt_ini.year >= 2026,
        em_andamento=b.data_fim is None or b.data_fim >= date.today(),
        somente_leitura=True,
        origem_projecao="MOBILIDADE_FORMAL_D5",
        criado_em=b.criado_em,
        atualizado_em=b.atualizado_em,
    )


def listar_presencas(
    db: Session,
    rede_id: str,
    instituicao_id: str | None = None,
    categoria: str | None = None,
    apenas_nao_mobilidade: bool = True,
    ies: str | None = None,
    tema_id: str | None = None,
    ano: int | None = None,
    incluir_mobilidade_d5: bool = True,
) -> list[PresencaEstrangeiroResponse]:
    """
    Lista registros de estrangeiros presentes na instituição.
    Por padrão (`apenas_nao_mobilidade=True`), exclui cadastros manuais marcados como mobilidade formal
    e projeta automaticamente os registros de `bolsas_mobilidade` (`tipo_fluxo='IN'`) como somente-leitura.
    """
    query = db.query(PresencaEstrangeiro).filter(PresencaEstrangeiro.rede_id == rede_id)
    if apenas_nao_mobilidade:
        query = query.filter(
            PresencaEstrangeiro.is_mobilidade_formal.is_(False),
            PresencaEstrangeiro.tipo_vinculo != "mobilidade_formal",
        )
    if categoria:
        query = query.filter(PresencaEstrangeiro.categoria == categoria)
    query = aplicar_filtros_cruzados(
        query,
        db,
        rede_id,
        PresencaEstrangeiro,
        ies=ies or instituicao_id,
        tema_id=tema_id,
        ano=ano,
    )

    registros = query.order_by(
        PresencaEstrangeiro.data_inicio.desc(), PresencaEstrangeiro.nome
    ).all()
    resultado = [formatar_presenca_response(p) for p in registros]

    if incluir_mobilidade_d5:
        q_mob = db.query(BolsaMobilidade).filter(
            BolsaMobilidade.rede_id == rede_id,
            BolsaMobilidade.tipo_fluxo == "IN",
        )
        if categoria:
            q_mob = q_mob.filter(BolsaMobilidade.categoria_beneficiario == categoria)
        q_mob = aplicar_filtros_cruzados(
            q_mob,
            db,
            rede_id,
            BolsaMobilidade,
            ies=ies or instituicao_id,
            tema_id=tema_id,
            ano=ano,
        )
        for bolsa in q_mob.all():
            resultado.append(_projetar_bolsa_in_como_presenca(bolsa))
        resultado.sort(key=lambda item: (item.data_inicio, item.nome), reverse=True)

    return resultado


def obter_presenca(db: Session, rede_id: str, presenca_id: UUID) -> PresencaEstrangeiro:
    """Busca registro de presença por UUID ou lança 404."""
    presenca = (
        db.query(PresencaEstrangeiro)
        .filter(
            PresencaEstrangeiro.id == presenca_id,
            PresencaEstrangeiro.rede_id == rede_id,
        )
        .first()
    )
    if not presenca:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Registro de presença '{presenca_id}' não encontrado na rede '{rede_id}'.",
        )
    return presenca


def criar_presenca(
    db: Session, rede_id: str, dados: PresencaEstrangeiroCreate
) -> PresencaEstrangeiroResponse:
    """Cadastra presença de estrangeiro."""
    nova = PresencaEstrangeiro(
        rede_id=rede_id,
        instituicao_id=dados.instituicao_id,
        identificador=dados.identificador,
        nome=dados.nome,
        categoria=dados.categoria,
        pais_origem=dados.pais_origem,
        tipo_vinculo=dados.tipo_vinculo,
        is_mobilidade_formal=dados.is_mobilidade_formal,
        data_inicio=dados.data_inicio,
        data_fim=dados.data_fim,
        observacao=dados.observacao,
        ppg_id=dados.ppg_id,
        tema_id=dados.tema_id,
        ano=dados.ano if dados.ano is not None else dados.data_inicio.year,
        arquivo_id=dados.arquivo_id,
        criado_em=datetime.now(UTC),
        atualizado_em=datetime.now(UTC),
    )
    db.add(nova)
    db.commit()
    db.refresh(nova)
    return formatar_presenca_response(nova)


def atualizar_presenca(
    db: Session,
    rede_id: str,
    presenca_id: UUID,
    dados: PresencaEstrangeiroUpdate,
) -> PresencaEstrangeiroResponse:
    """Atualização parcial de dados de presença de estrangeiro."""
    presenca = obter_presenca(db, rede_id, presenca_id)
    update_data = dados.model_dump(exclude_unset=True)

    for campo, valor in update_data.items():
        setattr(presenca, campo, valor)

    if (
        presenca.data_fim is not None
        and presenca.data_inicio is not None
        and presenca.data_fim < presenca.data_inicio
    ):
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="A data de término não pode ser anterior à data de início.",
        )

    if "data_inicio" in update_data and "ano" not in update_data and presenca.data_inicio:
        presenca.ano = presenca.data_inicio.year

    # Re-sincroniza flag se tipo_vinculo tiver sido alterado
    if presenca.tipo_vinculo and presenca.tipo_vinculo.strip().lower() in (
        "mobilidade_formal",
        "mobilidade",
    ):
        presenca.is_mobilidade_formal = True

    presenca.atualizado_em = datetime.now(UTC)
    db.commit()
    db.refresh(presenca)
    return formatar_presenca_response(presenca)


def remover_presenca(db: Session, rede_id: str, presenca_id: UUID) -> bool:
    """Remove registro de presença."""
    presenca = obter_presenca(db, rede_id, presenca_id)
    db.delete(presenca)
    db.commit()
    return True


def contabilizar_estrangeiros(
    db: Session,
    rede_id: str,
    ies: str | None = None,
    tema_id: str | None = None,
    ano: int | None = None,
) -> ContagemEstrangeirosResponse:
    """
    Contabiliza os números da dimensão IaH aplicando estritamente as regras da CAPES:
    - Exclui integralmente mobilidade formal (evita dupla contagem com Dimensão 5).
    - Quantifica pessoas distintas (evita contar a mesma pessoa múltiplas vezes em anos diferentes).
    - Agrupa por categoria de atuação e por corte temporal.
    """
    query = db.query(PresencaEstrangeiro).filter(PresencaEstrangeiro.rede_id == rede_id)
    query = aplicar_filtros_cruzados(
        query, db, rede_id, PresencaEstrangeiro, ies=ies, tema_id=tema_id, ano=ano
    )
    todos = query.all()

    excluidos_mobilidade = [
        p
        for p in todos
        if p.is_mobilidade_formal
        or (p.tipo_vinculo and p.tipo_vinculo.lower() == "mobilidade_formal")
    ]
    computados = [
        p
        for p in todos
        if not p.is_mobilidade_formal
        and (not p.tipo_vinculo or p.tipo_vinculo.lower() != "mobilidade_formal")
    ]

    por_categoria = defaultdict(int)
    por_periodo = {"historico_2017_2024": 0, "vigencia_2026_mais": 0, "outros": 0}
    chaves_pessoas = set()

    for p in computados:
        por_categoria[p.categoria] += 1
        ano = p.data_inicio.year
        if 2017 <= ano <= 2024:
            por_periodo["historico_2017_2024"] += 1
        elif ano >= 2026:
            por_periodo["vigencia_2026_mais"] += 1
        else:
            por_periodo["outros"] += 1

        # Identificador único: matrícula/passaporte se houver, ou nome normalizado + país
        chave = (
            p.identificador.strip().lower()
            if p.identificador
            else f"{p.nome.strip().lower()}_{p.pais_origem.strip().lower()}"
        )
        chaves_pessoas.add(chave)

    return ContagemEstrangeirosResponse(
        rede_id=rede_id,
        criterio="Presença de docentes internacionais, pesquisadores e técnicos estrangeiros na IES/IP (exceto mobilidade internacional - CAPES Anexo III 6.2.9)",
        total_presencas_computadas=len(computados),
        pessoas_distintas=len(chaves_pessoas),
        por_categoria=dict(por_categoria),
        por_periodo=por_periodo,
        total_mobilidade_formal_excluida=len(excluidos_mobilidade),
        nota_auditoria="Registros classificados com 'is_mobilidade_formal=True' ou tipo 'mobilidade_formal' foram excluídos da apuração para conformidade estrita com o Anexo III da CAPES.",
    )


# ── 3. Projetos de Cooperação na Pós-Graduação (Anexo III 6.2.4) ──────────────


def formatar_projeto_cooperacao_response(
    proj: ProjetoCooperacaoAcademica,
) -> ProjetoCooperacaoAcademicaResponse:
    """Converte ORM para response determinando data de referência e cortes temporais."""
    data_ref = proj.data_inicio or proj.data_assinatura
    ano = data_ref.year if data_ref else 0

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
        data_referencia=data_ref,
        is_periodo_historico=2017 <= ano <= 2024,
        is_vigencia_edital=ano >= 2026,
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
    db: Session, rede_id: str, projeto_id: UUID
) -> ProjetoCooperacaoAcademica:
    """Busca projeto de cooperação acadêmica por UUID ou lança 404."""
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
    """Cadastra novo projeto de cooperação acadêmica internacional na pós-graduação."""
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
    projeto_id: UUID,
    dados: ProjetoCooperacaoAcademicaUpdate,
) -> ProjetoCooperacaoAcademicaResponse:
    """Atualização parcial de dados do projeto de cooperação acadêmica."""
    projeto = obter_projeto_cooperacao(db, rede_id, projeto_id)
    update_data = dados.model_dump(exclude_unset=True)

    for campo, valor in update_data.items():
        setattr(projeto, campo, valor)

    if not projeto.data_inicio and not projeto.data_assinatura:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="O projeto de cooperação deve possuir ao menos 'data_inicio' ou 'data_assinatura'.",
        )

    projeto.atualizado_em = datetime.now(UTC)
    db.commit()
    db.refresh(projeto)
    return formatar_projeto_cooperacao_response(projeto)


def remover_projeto_cooperacao(db: Session, rede_id: str, projeto_id: UUID) -> bool:
    """Remove projeto de cooperação acadêmica."""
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
    """Consolida métricas de projetos de cooperação por fomento e parceiros."""
    query = db.query(ProjetoCooperacaoAcademica).filter(
        ProjetoCooperacaoAcademica.rede_id == rede_id
    )
    query = aplicar_filtros_cruzados(
        query, db, rede_id, ProjetoCooperacaoAcademica, ies=ies, tema_id=tema_id, ano=ano
    )
    projetos = query.all()

    por_fomento = defaultdict(int)
    por_periodo = {"historico_2017_2024": 0, "vigencia_2026_mais": 0, "outros": 0}
    ies_parceiras = set()

    for p in projetos:
        por_fomento[p.fomento] += 1
        data_ref = p.data_inicio or p.data_assinatura
        if data_ref:
            ano = data_ref.year
            if 2017 <= ano <= 2024:
                por_periodo["historico_2017_2024"] += 1
            elif ano >= 2026:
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


# ── 4. Acolhimento Institucional em Casa (acolhimento_iah) ─────────────────────


def listar_acolhimento(
    db: Session,
    rede_id: str,
    ies: str | None = None,
    tema_id: str | None = None,
    ano: int | None = None,
) -> list[AcolhimentoIah]:
    """Lista ações de acolhimento institucional em casa da rede."""
    query = db.query(AcolhimentoIah).filter(AcolhimentoIah.rede_id == rede_id)
    query = aplicar_filtros_cruzados(
        query, db, rede_id, AcolhimentoIah, ies=ies, tema_id=tema_id, ano=ano
    )
    return query.order_by(AcolhimentoIah.criado_em.desc()).all()


def obter_acolhimento(db: Session, rede_id: str, acolhimento_id: UUID) -> AcolhimentoIah:
    """Obtém uma ação de acolhimento pelo ID."""
    reg = (
        db.query(AcolhimentoIah)
        .filter(
            AcolhimentoIah.id == acolhimento_id,
            AcolhimentoIah.rede_id == rede_id,
        )
        .first()
    )
    if not reg:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Registro de acolhimento não encontrado.",
        )
    return reg


def criar_acolhimento(db: Session, rede_id: str, dados: AcolhimentoIahCreate) -> AcolhimentoIah:
    """Cria nova ação de acolhimento na tabela acolhimento_iah."""
    payload = dados.model_dump()
    extras = {k: payload.pop(k) for k in CAMPOS_EXTRAS_ACOLHIMENTO if k in payload}
    extras = {k: v for k, v in extras.items() if v not in (None, "", [])}
    if extras:
        payload["dados_extras"] = extras
    if not payload.get("instituicao_id") and payload.get("ies"):
        payload["instituicao_id"] = payload["ies"]
    if not payload.get("ies") and payload.get("instituicao_id"):
        payload["ies"] = payload["instituicao_id"]
    if payload.get("ano") is None and payload.get("data_inicio") is not None:
        payload["ano"] = payload["data_inicio"].year
    reg = AcolhimentoIah(rede_id=rede_id, **payload)
    db.add(reg)
    db.commit()
    db.refresh(reg)
    return reg


def atualizar_acolhimento(
    db: Session, rede_id: str, acolhimento_id: UUID, dados: AcolhimentoIahUpdate
) -> AcolhimentoIah:
    """Atualiza parcialmente uma ação de acolhimento."""
    reg = obter_acolhimento(db, rede_id, acolhimento_id)
    mudancas = dados.model_dump(exclude_unset=True)
    if "instituicao_id" in mudancas and "ies" not in mudancas:
        mudancas["ies"] = mudancas["instituicao_id"]
    elif "ies" in mudancas and "instituicao_id" not in mudancas:
        mudancas["instituicao_id"] = mudancas["ies"]
    extras = dict(reg.dados_extras or {})
    for k in CAMPOS_EXTRAS_ACOLHIMENTO:
        if k in mudancas:
            extras[k] = mudancas.pop(k)
    reg.dados_extras = {k: v for k, v in extras.items() if v not in (None, "", [])} or None
    for k, v in mudancas.items():
        setattr(reg, k, v)
    if reg.data_fim is not None and reg.data_inicio is not None and reg.data_fim < reg.data_inicio:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="A data de término não pode ser anterior à data de início.",
        )
    if "data_inicio" in mudancas and "ano" not in mudancas and reg.data_inicio is not None:
        reg.ano = reg.data_inicio.year
    reg.atualizado_em = datetime.now(UTC)
    db.commit()
    db.refresh(reg)
    return reg


def remover_acolhimento(db: Session, rede_id: str, acolhimento_id: UUID) -> None:
    """Remove uma ação de acolhimento."""
    reg = obter_acolhimento(db, rede_id, acolhimento_id)
    db.delete(reg)
    db.commit()
