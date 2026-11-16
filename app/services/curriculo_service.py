# -*- coding: utf-8 -*-
"""
curriculo_service.py — Serviços e regras de negócio para a Dimensão 3 (Currículo Internacional - IoC).
Inclui CRUD enxuto de Disciplinas e Iniciativas, além do cálculo da média de matriculados
segundo as diretrizes da CAPES (FAQ Q26).
"""

from collections import defaultdict
from datetime import UTC, datetime
from uuid import UUID

from fastapi import HTTPException, status
from sqlalchemy.orm import Session

from app.models import DisciplinaIoc, IniciativaIoc
from app.schemas.curriculo import (
    DisciplinaIocCreate,
    DisciplinaIocUpdate,
    EstatisticasIniciativasResponse,
    IniciativaIocCreate,
    IniciativaIocResponse,
    IniciativaIocUpdate,
    MediaMatriculadosResponse,
    PeriodoMatriculadosDetalhe,
)
from app.services.filtros_service import aplicar_filtros_cruzados


# ── 1. Disciplinas em Língua Estrangeira ───────────────────────────────────────


def listar_disciplinas(
    db: Session,
    rede_id: str,
    ppg_id: str | None = None,
    ano_letivo: int | None = None,
    ies: str | None = None,
    tema_id: str | None = None,
    ano: int | None = None,
) -> list[DisciplinaIoc]:
    """Lista disciplinas em língua estrangeira filtradas opcionalmente por PPG, IES, Tema ou ano."""
    query = db.query(DisciplinaIoc).filter(DisciplinaIoc.rede_id == rede_id)
    if ppg_id:
        query = query.filter(DisciplinaIoc.ppg_id == ppg_id)
    query = aplicar_filtros_cruzados(
        query,
        db,
        rede_id,
        DisciplinaIoc,
        ies=ies,
        tema_id=tema_id,
        ano=ano if ano is not None else ano_letivo,
    )
    return query.order_by(
        DisciplinaIoc.ano_letivo.desc(), DisciplinaIoc.semestre.desc(), DisciplinaIoc.nome
    ).all()


def obter_disciplina(db: Session, rede_id: str, disciplina_id: UUID) -> DisciplinaIoc:
    """Busca disciplina por UUID e rede_id ou lança 404."""
    disciplina = (
        db.query(DisciplinaIoc)
        .filter(
            DisciplinaIoc.id == disciplina_id,
            DisciplinaIoc.rede_id == rede_id,
        )
        .first()
    )
    if not disciplina:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Disciplina '{disciplina_id}' não encontrada na rede '{rede_id}'.",
        )
    return disciplina


def criar_disciplina(db: Session, rede_id: str, dados: DisciplinaIocCreate) -> DisciplinaIoc:
    """Cadastra nova disciplina ministrada em língua estrangeira."""
    nova = DisciplinaIoc(
        rede_id=rede_id,
        ppg_id=dados.ppg_id,
        nome=dados.nome,
        idioma=dados.idioma,
        ano_letivo=dados.ano_letivo,
        semestre=dados.semestre,
        matriculados=dados.matriculados,
        instituicao_id=dados.instituicao_id,
        tema_id=dados.tema_id,
        arquivo_id=dados.arquivo_id,
        criado_em=datetime.now(UTC),
        atualizado_em=datetime.now(UTC),
    )
    db.add(nova)
    db.commit()
    db.refresh(nova)
    return nova


def atualizar_disciplina(
    db: Session,
    rede_id: str,
    disciplina_id: UUID,
    dados: DisciplinaIocUpdate,
) -> DisciplinaIoc:
    """Atualização parcial de dados da disciplina."""
    disciplina = obter_disciplina(db, rede_id, disciplina_id)
    update_data = dados.model_dump(exclude_unset=True)

    for campo, valor in update_data.items():
        setattr(disciplina, campo, valor)

    disciplina.atualizado_em = datetime.now(UTC)
    db.commit()
    db.refresh(disciplina)
    return disciplina


def remover_disciplina(db: Session, rede_id: str, disciplina_id: UUID) -> bool:
    """Remove disciplina cadastrada."""
    disciplina = obter_disciplina(db, rede_id, disciplina_id)
    db.delete(disciplina)
    db.commit()
    return True


# ── 2. Cálculo da Média de Matriculados (CAPES FAQ Q26) ───────────────────────


def calcular_media_matriculados(
    db: Session,
    rede_id: str,
    agrupar_por: str = "periodo_letivo",
    ies: str | None = None,
    tema_id: str | None = None,
    ano: int | None = None,
) -> MediaMatriculadosResponse:
    """
    Calcula a média de discentes matriculados nos últimos 4 períodos/anos letivos.
    Regra CAPES FAQ Q26: Divisão fixa pelo coeficiente 4.0 nos períodos letivos mais recentes.
    """
    query = db.query(DisciplinaIoc).filter(DisciplinaIoc.rede_id == rede_id)
    query = aplicar_filtros_cruzados(
        query, db, rede_id, DisciplinaIoc, ies=ies, tema_id=tema_id, ano=ano
    )
    disciplinas = query.all()

    if agrupar_por == "ano_letivo":
        # Agrupamento anual
        grupos = defaultdict(lambda: {"matriculados": 0, "nomes": []})
        for d in disciplinas:
            grupos[d.ano_letivo]["matriculados"] += d.matriculados
            grupos[d.ano_letivo]["nomes"].append(d.nome)

        anos_ordenados = sorted(grupos.keys(), reverse=True)
        total_periodos_disponiveis = len(anos_ordenados)
        anos_analisados = anos_ordenados[:4]

        detalhes: list[PeriodoMatriculadosDetalhe] = []
        soma_matriculados = 0
        for ano in anos_analisados:
            matr = grupos[ano]["matriculados"]
            soma_matriculados += matr
            detalhes.append(
                PeriodoMatriculadosDetalhe(
                    ano_letivo=ano,
                    semestre=0,
                    periodo_formatado=str(ano),
                    total_matriculados=matr,
                    total_disciplinas=len(grupos[ano]["nomes"]),
                    disciplinas=grupos[ano]["nomes"],
                )
            )

        divisor = 4.0
        media = round(soma_matriculados / divisor, 2) if total_periodos_disponiveis > 0 else 0.0

        nota = None
        if total_periodos_disponiveis < 4:
            nota = (
                f"Foram identificados apenas {total_periodos_disponiveis} ano(s) letivo(s) registrado(s). "
                f"O divisor da CAPES permanece fixado em 4.0, resultando em média proporcional até o acúmulo de dados."
            )

        return MediaMatriculadosResponse(
            rede_id=rede_id,
            agrupamento="ano_letivo",
            criterio_calculo="Média de discentes matriculados nos 4 anos letivos mais recentes (divisor 4.0)",
            divisor_utilizado=divisor,
            total_periodos_disponiveis=total_periodos_disponiveis,
            periodos_analisados_qtd=len(anos_analisados),
            total_matriculados=soma_matriculados,
            media_matriculados=media,
            periodos_analisados=detalhes,
            nota_explicativa=nota,
        )

    # Agrupamento padrão: períodos letivos semestrais (ano_letivo, semestre)
    grupos_periodo = defaultdict(lambda: {"matriculados": 0, "nomes": []})
    for d in disciplinas:
        chave = (d.ano_letivo, d.semestre)
        grupos_periodo[chave]["matriculados"] += d.matriculados
        grupos_periodo[chave]["nomes"].append(d.nome)

    periodos_ordenados = sorted(grupos_periodo.keys(), key=lambda x: (x[0], x[1]), reverse=True)
    total_periodos_disponiveis = len(periodos_ordenados)
    ultimos_4_periodos = periodos_ordenados[:4]

    detalhes: list[PeriodoMatriculadosDetalhe] = []
    soma_matriculados = 0
    for ano, sem in ultimos_4_periodos:
        info = grupos_periodo[(ano, sem)]
        soma_matriculados += info["matriculados"]
        detalhes.append(
            PeriodoMatriculadosDetalhe(
                ano_letivo=ano,
                semestre=sem,
                periodo_formatado=f"{ano}-{sem}",
                total_matriculados=info["matriculados"],
                total_disciplinas=len(info["nomes"]),
                disciplinas=info["nomes"],
            )
        )

    divisor = 4.0
    media = round(soma_matriculados / divisor, 2) if total_periodos_disponiveis > 0 else 0.0

    nota = None
    if total_periodos_disponiveis < 4:
        nota = (
            f"Há apenas {total_periodos_disponiveis} período(s) letivo(s) registrado(s). "
            f"O divisor da CAPES (FAQ Q26) continua 4.0, resultando em média proporcional até o acúmulo de quatro períodos."
        )

    return MediaMatriculadosResponse(
        rede_id=rede_id,
        agrupamento="periodo_letivo",
        criterio_calculo="Média de discentes matriculados nos 4 períodos letivos mais recentes (divisor fixo 4.0 conforme CAPES FAQ Q26)",
        divisor_utilizado=divisor,
        total_periodos_disponiveis=total_periodos_disponiveis,
        periodos_analisados_qtd=len(ultimos_4_periodos),
        total_matriculados=soma_matriculados,
        media_matriculados=media,
        periodos_analisados=detalhes,
        nota_explicativa=nota,
    )


# ── 3. Iniciativas de Multilinguismo e Capacitação ────────────────────────────


def formatar_iniciativa_response(iniciativa: IniciativaIoc) -> IniciativaIocResponse:
    """Converte modelo ORM para response schema computando total e cortes temporais."""
    ano = iniciativa.data_inicio.year
    total_part = (
        (iniciativa.docentes or 0) + (iniciativa.discentes or 0) + (iniciativa.tecnicos or 0)
    )
    return IniciativaIocResponse(
        id=iniciativa.id,
        rede_id=iniciativa.rede_id,
        instituicao_id=iniciativa.instituicao_id,
        nome=iniciativa.nome,
        tipo=iniciativa.tipo,
        data_inicio=iniciativa.data_inicio,
        docentes=iniciativa.docentes,
        discentes=iniciativa.discentes,
        tecnicos=iniciativa.tecnicos,
        tema_id=iniciativa.tema_id,
        ano=iniciativa.ano if iniciativa.ano is not None else ano,
        arquivo_id=iniciativa.arquivo_id,
        total_participantes=total_part,
        is_periodo_historico=2017 <= ano <= 2024,
        is_vigencia_edital=ano >= 2026,
        criado_em=iniciativa.criado_em,
        atualizado_em=iniciativa.atualizado_em,
    )


def listar_iniciativas(
    db: Session,
    rede_id: str,
    instituicao_id: str | None = None,
    tipo: str | None = None,
    ies: str | None = None,
    tema_id: str | None = None,
    ano: int | None = None,
) -> list[IniciativaIocResponse]:
    """Lista iniciativas de multilinguismo e capacitação filtradas por IES, tema, ano ou tipo."""
    query = db.query(IniciativaIoc).filter(IniciativaIoc.rede_id == rede_id)
    if tipo:
        query = query.filter(IniciativaIoc.tipo == tipo)
    query = aplicar_filtros_cruzados(
        query,
        db,
        rede_id,
        IniciativaIoc,
        ies=ies or instituicao_id,
        tema_id=tema_id,
        ano=ano,
    )

    iniciativas = query.order_by(IniciativaIoc.data_inicio.desc(), IniciativaIoc.nome).all()
    return [formatar_iniciativa_response(i) for i in iniciativas]


def obter_iniciativa(db: Session, rede_id: str, iniciativa_id: UUID) -> IniciativaIoc:
    """Busca iniciativa por UUID ou lança 404."""
    iniciativa = (
        db.query(IniciativaIoc)
        .filter(
            IniciativaIoc.id == iniciativa_id,
            IniciativaIoc.rede_id == rede_id,
        )
        .first()
    )
    if not iniciativa:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Iniciativa '{iniciativa_id}' não encontrada na rede '{rede_id}'.",
        )
    return iniciativa


def criar_iniciativa(
    db: Session, rede_id: str, dados: IniciativaIocCreate
) -> IniciativaIocResponse:
    """Cadastra nova iniciativa ou capacitação linguística/curricular."""
    nova = IniciativaIoc(
        rede_id=rede_id,
        instituicao_id=dados.instituicao_id,
        nome=dados.nome,
        tipo=dados.tipo,
        data_inicio=dados.data_inicio,
        docentes=dados.docentes,
        discentes=dados.discentes,
        tecnicos=dados.tecnicos,
        tema_id=dados.tema_id,
        ano=dados.ano if dados.ano is not None else dados.data_inicio.year,
        arquivo_id=dados.arquivo_id,
        criado_em=datetime.now(UTC),
        atualizado_em=datetime.now(UTC),
    )
    db.add(nova)
    db.commit()
    db.refresh(nova)
    return formatar_iniciativa_response(nova)


def atualizar_iniciativa(
    db: Session,
    rede_id: str,
    iniciativa_id: UUID,
    dados: IniciativaIocUpdate,
) -> IniciativaIocResponse:
    """Atualização parcial de dados da iniciativa."""
    iniciativa = obter_iniciativa(db, rede_id, iniciativa_id)
    update_data = dados.model_dump(exclude_unset=True)

    for campo, valor in update_data.items():
        setattr(iniciativa, campo, valor)

    iniciativa.atualizado_em = datetime.now(UTC)
    db.commit()
    db.refresh(iniciativa)
    return formatar_iniciativa_response(iniciativa)


def remover_iniciativa(db: Session, rede_id: str, iniciativa_id: UUID) -> bool:
    """Remove iniciativa cadastrada."""
    iniciativa = obter_iniciativa(db, rede_id, iniciativa_id)
    db.delete(iniciativa)
    db.commit()
    return True


def obter_estatisticas_iniciativas(
    db: Session,
    rede_id: str,
    ies: str | None = None,
    tema_id: str | None = None,
    ano: int | None = None,
) -> EstatisticasIniciativasResponse:
    """Consolida estatísticas e contagem de participantes por cortes e categorias."""
    query = db.query(IniciativaIoc).filter(IniciativaIoc.rede_id == rede_id)
    query = aplicar_filtros_cruzados(
        query, db, rede_id, IniciativaIoc, ies=ies, tema_id=tema_id, ano=ano
    )
    iniciativas = query.all()

    por_tipo = defaultdict(int)
    por_periodo = {"historico_2017_2024": 0, "vigencia_2026_mais": 0, "outros": 0}
    total_doc = 0
    total_disc = 0
    total_tec = 0

    for i in iniciativas:
        por_tipo[i.tipo] += 1
        ano = i.data_inicio.year
        if 2017 <= ano <= 2024:
            por_periodo["historico_2017_2024"] += 1
        elif ano >= 2026:
            por_periodo["vigencia_2026_mais"] += 1
        else:
            por_periodo["outros"] += 1

        total_doc += i.docentes or 0
        total_disc += i.discentes or 0
        total_tec += i.tecnicos or 0

    total_participantes = total_doc + total_disc + total_tec

    return EstatisticasIniciativasResponse(
        rede_id=rede_id,
        total_iniciativas=len(iniciativas),
        por_tipo=dict(por_tipo),
        por_periodo=por_periodo,
        total_docentes=total_doc,
        total_discentes=total_disc,
        total_tecnicos=total_tec,
        total_participantes=total_participantes,
    )
