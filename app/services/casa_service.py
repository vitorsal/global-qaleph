# -*- coding: utf-8 -*-
"""
casa_service.py — Serviços e regras de negócio para a Dimensão 4: Internacionalização em Casa (IaH).
Gerencia Eventos Internacionais no Campus, Presença de Estrangeiros (com exclusão estrita de mobilidade formal)
e Acolhimento Institucional em Casa.
"""

from collections import defaultdict
from datetime import UTC, date, datetime
from typing import Any
from uuid import UUID

from fastapi import HTTPException, status
from sqlalchemy.orm import Session

from app.core.security import papeis_do_contexto, valores_escopo_do_papel
from app.models import (
    AcolhimentoIah,
    BolsaMobilidade,
    EventoIaH,
    PresencaEstrangeiro,
)
from app.schemas.casa import (
    CAMPOS_EXTRAS_ACOLHIMENTO,
    AcolhimentoIahCreate,
    AcolhimentoIahUpdate,
    ContagemEstrangeirosResponse,
    EstatisticasEventosIaHResponse,
    EventoIaHCreate,
    EventoIaHResponse,
    EventoIaHUpdate,
    PresencaEstrangeiroCreate,
    PresencaEstrangeiroResponse,
    PresencaEstrangeiroUpdate,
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
    from app.services.filtros_service import resolver_tema_id

    tema_uuid = resolver_tema_id(db, rede_id, dados.tema_id, obrigatorio=False)
    novo = EventoIaH(
        rede_id=rede_id,
        instituicao_id=dados.instituicao_id,
        titulo=dados.titulo,
        tipo_evento=dados.tipo_evento,
        data_realizacao=dados.data_realizacao,
        descricao=dados.descricao,
        publico_estimado=dados.publico_estimado,
        publico_internacional=dados.publico_internacional,
        tema_id=tema_uuid,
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
    if "tema_id" in update_data:
        from app.services.filtros_service import resolver_tema_id

        update_data["tema_id"] = resolver_tema_id(
            db, rede_id, update_data["tema_id"], obrigatorio=False
        )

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


# 2.3 (mascaramento LGPD): passaporte, matrícula e SIAPE completos só para os Comitês, a
# Plataforma, o gestor da IES (Representante de Programa) e o gestor do Tema/Projeto
# (Coordenador de Tema / Coordenador de Projeto) para conferência documental.
PAPEIS_IDENTIFICADOR_COMPLETO = ("comite_administrativo", "comite_gestor", "plataforma")
MASCARA_IDENTIFICADOR = "•••"


def pode_ver_identificador(
    ctx: dict,
    instituicao_id: str | None,
    *,
    tema_id: Any = None,
    projeto_id: Any = None,
    projetos_permitidos: set[str] | None = None,
) -> bool:
    papeis = papeis_do_contexto(ctx)
    if ctx.get("plataforma") or (papeis & set(PAPEIS_IDENTIFICADOR_COMPLETO)):
        return True
    if "representante_programa" in papeis:
        ies_reg = str(instituicao_id or "").strip().lower()
        ies_permitidas = {
            i.lower() for i in valores_escopo_do_papel(ctx, "representante_programa", "ies_origem")
        }
        if bool(ies_reg) and ies_reg in ies_permitidas:
            return True
    if "coord_tema" in papeis and tema_id is not None:
        tema_reg = str(tema_id).strip().lower()
        temas_permitidos = {
            t.strip().lower() for t in valores_escopo_do_papel(ctx, "coord_tema", "tema_id") if t
        }
        if tema_reg and tema_reg in temas_permitidos:
            return True
    if "responsavel_plano_acao" in papeis and projeto_id is not None:
        proj_reg = str(projeto_id).strip().lower()
        projs = {
            str(p).strip().lower()
            for p in valores_escopo_do_papel(ctx, "responsavel_plano_acao", "projeto_id")
            if p
        }
        if projetos_permitidos:
            projs |= {str(p).strip().lower() for p in projetos_permitidos if p}
        if proj_reg and proj_reg in projs:
            return True
    return False


def mascarar_identificador(valor: str | None) -> str | None:
    if not valor:
        return valor
    texto = str(valor)
    return MASCARA_IDENTIFICADOR + (texto[-3:] if len(texto) > 6 else "")


def aplicar_mascara_presencas(
    ctx: dict,
    itens: list[PresencaEstrangeiroResponse],
    *,
    db: Session | None = None,
    rede_id: str | None = None,
) -> list[PresencaEstrangeiroResponse]:
    """Oculta o identificador dos registros fora do escopo de gestão de quem consulta."""
    papeis = papeis_do_contexto(ctx)
    projetos_coord: set[str] | None = None
    mapa_projeto_temas: dict[str, str] = {}
    if db is not None and rede_id:
        if "responsavel_plano_acao" in papeis:
            from app.services import orcamento_service

            projetos_coord = orcamento_service.projetos_do_coordenador(db, rede_id, ctx)
        if "coord_tema" in papeis and any(
            getattr(item, "tema_id", None) is None and getattr(item, "projeto_id", None)
            for item in itens
        ):
            from app.models.rede import Projeto

            for pid, tid in (
                db.query(Projeto.id, Projeto.tema_id)
                .filter(Projeto.rede_id == rede_id, Projeto.tema_id.isnot(None))
                .all()
            ):
                mapa_projeto_temas[str(pid)] = str(tid)

    for item in itens:
        proj_id = getattr(item, "projeto_id", None)
        tema_eff = getattr(item, "tema_id", None) or (
            mapa_projeto_temas.get(str(proj_id)) if proj_id else None
        )
        if item.identificador and not pode_ver_identificador(
            ctx,
            item.instituicao_id,
            tema_id=tema_eff,
            projeto_id=proj_id,
            projetos_permitidos=projetos_coord,
        ):
            item.identificador = mascarar_identificador(str(item.identificador))
    return itens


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
        projeto_id=b.projeto_id,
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
    from app.services.filtros_service import resolver_tema_id

    tema_uuid = resolver_tema_id(db, rede_id, dados.tema_id, obrigatorio=False)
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
        tema_id=tema_uuid,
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
    if str(update_data.get("identificador") or "").startswith(MASCARA_IDENTIFICADOR):
        # Formulário reenviou o valor mascarado: preserva o identificador gravado.
        update_data.pop("identificador")
    if "tema_id" in update_data:
        from app.services.filtros_service import resolver_tema_id

        update_data["tema_id"] = resolver_tema_id(
            db, rede_id, update_data["tema_id"], obrigatorio=False
        )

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


# ── 3. Acolhimento Institucional em Casa (acolhimento_iah) ─────────────────────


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
    from app.services.filtros_service import resolver_tema_id

    payload = dados.model_dump()
    if "tema_id" in payload:
        payload["tema_id"] = resolver_tema_id(db, rede_id, payload["tema_id"], obrigatorio=False)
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
    if "tema_id" in mudancas:
        from app.services.filtros_service import resolver_tema_id

        mudancas["tema_id"] = resolver_tema_id(db, rede_id, mudancas["tema_id"], obrigatorio=False)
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
