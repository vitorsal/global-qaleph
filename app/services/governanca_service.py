# -*- coding: utf-8 -*-
"""
governanca_service.py — Serviço e regras de negócio para Governança e Gestão da Rede.
Gerencia Comitês (Gestor e Administrativo), Membros, Instrumentos de Gestão e Marcos de Entrega dos 5 anos.
"""

import calendar
import uuid
from datetime import UTC, date, datetime, timedelta
from typing import Any

from fastapi import HTTPException, status
from sqlalchemy import func, text
from sqlalchemy.orm import Session

from app.models import (
    AcaoComunicacao,
    ComiteRede,
    CompartilhamentoInfraestrutura,
    DiagnosticoIes,
    MarcoGovernanca,
    MembroComite,
    PlanoGovernanca,
    Rede,
)
from app.schemas.governanca import (
    AcaoComunicacaoCreate,
    AcaoComunicacaoUpdate,
    ComiteCreate,
    CompartilhamentoInfraestruturaCreate,
    CompartilhamentoInfraestruturaUpdate,
    EstatisticasCompartilhamentoResponse,
    MarcoGovernancaCreate,
    MarcoGovernancaResponse,
    MarcoGovernancaUpdate,
    MembroComiteCreate,
    ParidadeComiteGestorResponse,
    ParidadeIesComiteItem,
    PlanoGovernancaUpdate,
    TipoMarcoEnum,
)
from app.services.filtros_service import aplicar_filtros_cruzados


# ── 1. Auxiliares e Identificação da IES Coordenadora ────────────────────────


def obter_ies_coordenadora(db: Session, rede_id: str) -> str | None:
    """Recupera a sigla da Instituição Coordenadora da Rede."""
    # 1. Consulta em diagnostico_ies
    ies_coord = (
        db.query(DiagnosticoIes.ies)
        .filter(
            DiagnosticoIes.rede_id == rede_id,
            (DiagnosticoIes.is_coordenadora.is_(True))
            | (func.lower(DiagnosticoIes.papel) == "coordenadora"),
        )
        .scalar()
    )
    if ies_coord:
        return ies_coord

    # 2. Consulta em redes
    try:
        coord_config = db.execute(
            text("SELECT ies_coordenadora FROM redes WHERE id = :r"),
            {"r": rede_id},
        ).scalar()
        if coord_config:
            return coord_config
    except Exception:
        pass

    return None


# ── 2. Gestão de Comitês e Membros ──────────────────────────────────────────


def obter_destinatarios_comites(db: Session, rede_id: str) -> list[dict[str, str]]:
    """
    Extrai e-mails e nomes de todos os membros ativos pertencentes ao Comitê Gestor
    e Comitê Administrativo de uma determinada Rede.
    """
    destinatarios: list[dict[str, str]] = []
    emails_vistos = set()

    # 1. Consulta membros na tabela relacional membros_comite / comites
    membros_relacionais = (
        db.query(MembroComite, ComiteRede)
        .join(ComiteRede, MembroComite.comite_id == ComiteRede.id)
        .filter(
            ComiteRede.rede_id == rede_id,
            ComiteRede.tipo_comite.in_(["GESTOR", "ADMINISTRATIVO"]),
        )
        .all()
    )

    for membro, comite in membros_relacionais:
        if membro.email and "@" in membro.email:
            email_lower = membro.email.strip().lower()
            if email_lower not in emails_vistos:
                emails_vistos.add(email_lower)
                destinatarios.append(
                    {
                        "nome": membro.nome_representante,
                        "email": email_lower,
                        "cargo": membro.cargo_institucional or "Representante",
                        "papel": membro.papel_comite,
                        "tipo_comite": comite.tipo_comite,
                        "instituicao_id": membro.instituicao_id,
                    }
                )

    # 2. Consulta os vínculos de acesso da rede (membros_rede)
    try:
        from app.services import membros_repo

        for d in membros_repo.listar_dicts(db, rede_id):
            papel = str(d.get("papel") or "").lower()
            ativo = str(d.get("ativo", "true")).lower() != "false"
            email = (d.get("email") or "").strip().lower()
            if (
                ativo
                and email
                and "@" in email
                and papel in ("comite_gestor", "comite_administrativo", "gestor", "administrativo")
                and email not in emails_vistos
            ):
                emails_vistos.add(email)
                destinatarios.append(
                    {
                        "nome": d.get("nome") or email,
                        "email": email,
                        "cargo": d.get("cargo") or "Membro Comitê",
                        "papel": papel.upper(),
                        "tipo_comite": "GESTOR" if "gestor" in papel else "ADMINISTRATIVO",
                        "instituicao_id": d.get("ies_origem") or "REDE",
                    }
                )
    except Exception:
        pass

    return destinatarios


def extrair_emails_membros_comites(db: Session, rede_id: str) -> list[str]:
    """
    Extrai apenas os endereços de e-mail de todos os membros ativos cujos cargos
    pertençam ao Comitê Gestor e ao Comitê Administrativo da Rede afetada.
    """
    membros = obter_destinatarios_comites(db, rede_id)
    return [m["email"] for m in membros if m.get("email")]


class GovernancaRepository:
    """Repositório de dados para Governança e Gestão da Rede."""

    @staticmethod
    def extrair_emails_membros_comites(db: Session, rede_id: str) -> list[str]:
        return extrair_emails_membros_comites(db, rede_id)

    @staticmethod
    def obter_destinatarios_comites(db: Session, rede_id: str) -> list[dict[str, str]]:
        return obter_destinatarios_comites(db, rede_id)


def listar_comites(db: Session, rede_id: str) -> list[ComiteRede]:
    """Lista todos os comitês da rede e seus respectivos membros."""
    return db.query(ComiteRede).filter(ComiteRede.rede_id == rede_id).all()


def obter_comite(db: Session, comite_id: uuid.UUID, rede_id: str | None = None) -> ComiteRede:
    """Recupera comitê por UUID."""
    query = db.query(ComiteRede).filter(ComiteRede.id == comite_id)
    if rede_id:
        query = query.filter(ComiteRede.rede_id == rede_id)
    comite = query.first()
    if not comite:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Comitê '{comite_id}' não encontrado.",
        )
    return comite


def criar_comite(db: Session, rede_id: str, dados: ComiteCreate) -> ComiteRede:
    """Cria um novo comitê da rede (Gestor ou Administrativo)."""
    tipo = (
        dados.tipo_comite.value
        if hasattr(dados.tipo_comite, "value")
        else str(dados.tipo_comite).upper()
    )

    comite = ComiteRede(
        id=uuid.uuid4(),
        rede_id=rede_id,
        tipo_comite=tipo,
        descricao=dados.descricao,
        criado_em=datetime.now(UTC),
        atualizado_em=datetime.now(UTC),
    )
    db.add(comite)
    db.commit()
    db.refresh(comite)

    if dados.membros:
        for m in dados.membros:
            adicionar_membro_comite(db=db, comite_id=comite.id, dados=m, rede_id=rede_id)

    db.refresh(comite)
    return comite


def adicionar_membro_comite(
    db: Session,
    comite_id: uuid.UUID,
    dados: MembroComiteCreate,
    rede_id: str | None = None,
) -> MembroComite:
    """
    Adiciona membro a um comitê com validação estrita:
    - Se Comitê for GESTOR e papel for PRESIDENTE: restrito à IES Coordenadora.
    - Cada comitê só pode ter 1 PRESIDENTE ativo.
    """
    comite = obter_comite(db=db, comite_id=comite_id, rede_id=rede_id)
    tipo_comite_str = str(comite.tipo_comite).upper()
    papel_str = (
        dados.papel_comite.value
        if hasattr(dados.papel_comite, "value")
        else str(dados.papel_comite).upper()
    )

    # Validação 1: Presidência no Comitê Gestor exclusiva da IES Coordenadora
    if tipo_comite_str == "GESTOR" and papel_str == "PRESIDENTE":
        ies_coord = obter_ies_coordenadora(db, comite.rede_id)
        if ies_coord and dados.instituicao_id.strip().upper() != ies_coord.strip().upper():
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
                detail=(
                    f"No Comitê Gestor, a presidência (PRESIDENTE) é privativa da Instituição Coordenadora "
                    f"da Rede ('{ies_coord}'). A instituição '{dados.instituicao_id}' não pode presidir o Comitê Gestor."
                ),
            )

    # Validação 1b (DOC-14): Pró-Reitor estrangeiro exige visto permanente
    if papel_str in ("PRESIDENTE", "MEMBRO_PRO_REITORIA"):
        nac = (getattr(dados, "nacionalidade", None) or "").strip().lower()
        if (
            nac
            and nac not in ("brasileira", "brasileiro", "brasil", "br")
            and not getattr(dados, "possui_visto_permanente", False)
        ):
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
                detail="Pró-Reitor estrangeiro exige visto permanente (Edital 11.1.2 / DOC-14).",
            )

    # Validação 1c (DOC-15): Membro do Comitê Administrativo exige ato de indicação em reunião do CG
    if tipo_comite_str == "ADMINISTRATIVO" and not getattr(dados, "indicado_por_reuniao_id", None):
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
            detail="Membro do Comitê Administrativo exige indicação registrada em reunião do CG (DOC-15).",
        )

    # Validação 2: Apenas um presidente por comitê
    if papel_str == "PRESIDENTE":
        pres_existente = (
            db.query(MembroComite)
            .filter(
                MembroComite.comite_id == comite.id,
                MembroComite.papel_comite == "PRESIDENTE",
                MembroComite.status == "ativo",
            )
            .first()
        )
        if pres_existente:
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
                detail=(
                    f"O comitê já possui um Presidente designado ('{pres_existente.nome_representante}', "
                    f"IES: {pres_existente.instituicao_id})."
                ),
            )

    ies_norm = dados.instituicao_id.strip().upper()
    status_norm = (dados.status or "ativo").strip().lower()

    # Validação 3: Paridade do Comitê Gestor (Edital 10.1: 1 PRPG + 1 RI ativo por IES)
    if tipo_comite_str == "GESTOR" and status_norm == "ativo":
        if papel_str in ("PRESIDENTE", "MEMBRO_PRO_REITORIA"):
            prpg_existente = (
                db.query(MembroComite)
                .filter(
                    MembroComite.comite_id == comite.id,
                    func.upper(MembroComite.instituicao_id) == ies_norm,
                    MembroComite.papel_comite.in_(["PRESIDENTE", "MEMBRO_PRO_REITORIA"]),
                    MembroComite.status == "ativo",
                )
                .first()
            )
            if prpg_existente:
                raise HTTPException(
                    status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
                    detail=(
                        f"A IES '{ies_norm}' já possui representante de Pró-Reitoria (PRPG/Presidente) "
                        f"ativo no Comitê Gestor ('{prpg_existente.nome_representante}')."
                    ),
                )
        elif papel_str == "MEMBRO_RI":
            ri_existente = (
                db.query(MembroComite)
                .filter(
                    MembroComite.comite_id == comite.id,
                    func.upper(MembroComite.instituicao_id) == ies_norm,
                    MembroComite.papel_comite == "MEMBRO_RI",
                    MembroComite.status == "ativo",
                )
                .first()
            )
            if ri_existente:
                raise HTTPException(
                    status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
                    detail=(
                        f"A IES '{ies_norm}' já possui representante de Relações Internacionais (RI) "
                        f"ativo no Comitê Gestor ('{ri_existente.nome_representante}')."
                    ),
                )

    from app.services.filtros_service import resolver_tema_id

    tema_uuid = resolver_tema_id(db, comite.rede_id, dados.tema_id, obrigatorio=False)
    membro = MembroComite(
        id=uuid.uuid4(),
        comite_id=comite.id,
        instituicao_id=ies_norm,
        nome_representante=dados.nome_representante.strip(),
        cargo_institucional=dados.cargo_institucional,
        papel_comite=papel_str,
        email=dados.email,
        tema_id=tema_uuid,
        ppg_id=dados.ppg_id,
        funcao_rede=dados.funcao_rede,
        data_inicio=dados.data_inicio,
        data_fim=dados.data_fim,
        status=status_norm,
        motivo_saida=dados.motivo_saida,
        portaria_arquivo_id=dados.portaria_arquivo_id,
        criado_em=datetime.now(UTC),
        atualizado_em=datetime.now(UTC),
    )
    db.add(membro)
    db.commit()
    db.refresh(membro)
    return membro


def remover_membro_comite(
    db: Session,
    comite_id: uuid.UUID,
    membro_id: uuid.UUID,
    rede_id: str | None = None,
) -> None:
    """Remove membro de um comitê."""
    comite = obter_comite(db=db, comite_id=comite_id, rede_id=rede_id)
    membro = (
        db.query(MembroComite)
        .filter(
            MembroComite.id == membro_id,
            MembroComite.comite_id == comite.id,
        )
        .first()
    )
    if not membro:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Membro '{membro_id}' não encontrado no comitê '{comite_id}'.",
        )
    db.delete(membro)
    db.commit()


# ── 3. Plano de Governança (Instrumentos Operacionais) ──────────────────────


def obter_plano_governanca(db: Session, rede_id: str) -> PlanoGovernanca:
    """Recupera o plano de governança (cria registro vazio inicial se não existir)."""
    plano = db.query(PlanoGovernanca).filter(PlanoGovernanca.rede_id == rede_id).first()
    if not plano:
        plano = PlanoGovernanca(
            id=uuid.uuid4(),
            rede_id=rede_id,
            criado_em=datetime.now(UTC),
            atualizado_em=datetime.now(UTC),
        )
        db.add(plano)
        db.commit()
        db.refresh(plano)
    return plano


def atualizar_plano_governanca(
    db: Session,
    rede_id: str,
    dados: PlanoGovernancaUpdate,
) -> PlanoGovernanca:
    """Atualiza as estratégias e instrumentos qualitativos de governança da Rede."""
    plano = obter_plano_governanca(db=db, rede_id=rede_id)
    update_data = dados.model_dump(exclude_unset=True)

    for campo, valor in update_data.items():
        if hasattr(plano, campo):
            setattr(plano, campo, valor)

    plano.atualizado_em = datetime.now(UTC)
    db.commit()
    db.refresh(plano)
    return plano


# ── 4. Marcos e Entregas (Checklist e Monitoramento de Prazos) ──────────────


def _enriquecer_marco_response(marco: MarcoGovernanca) -> MarcoGovernancaResponse:
    """Calcula prazos restantes, situação de atraso e alerta descritivo."""
    hoje = date.today()
    dias_restantes = (marco.data_limite_capes - hoje).days
    atrasado = hoje > marco.data_limite_capes and marco.status_entrega == "PENDENTE"

    if marco.status_entrega in ("ENTREGUE", "APROVADA_CAPES"):
        alerta = f"Entregue com sucesso ({marco.status_entrega})"
    elif atrasado:
        alerta = f"ALERTA CRÍTICO: Marco vencido há {abs(dias_restantes)} dias! Risco de suspensão de recursos pela CAPES."
    elif marco.tipo_marco == "ATA_INICIAL_60_DIAS":
        alerta = f"Prazo inicial de 60 dias correndo: restam {dias_restantes} dias para envio da Ata à CAPES."
    else:
        alerta = f"Prazo regular correndo: restam {dias_restantes} dias para a entrega do marco."

    return MarcoGovernancaResponse(
        id=marco.id,
        rede_id=marco.rede_id,
        tipo_marco=marco.tipo_marco,
        data_limite_capes=marco.data_limite_capes,
        data_entrega_efetiva=marco.data_entrega_efetiva,
        status_entrega=marco.status_entrega,
        percentual_cumprimento_metas=marco.percentual_cumprimento_metas,
        arquivo_comprobatorio_id=marco.arquivo_comprobatorio_id,
        observacoes=marco.observacoes,
        ies=getattr(marco, "ies", None),
        tema_id=getattr(marco, "tema_id", None),
        ano_referencia=getattr(marco, "ano_referencia", None),
        projeto_id=getattr(marco, "projeto_id", None),
        reuniao_id=getattr(marco, "reuniao_id", None),
        liberacao_recursos_suspensa=bool(getattr(marco, "liberacao_recursos_suspensa", False)),
        protocolo_sei=marco.protocolo_sei,
        justificativa_nao_execucao=marco.justificativa_nao_execucao,
        dias_restantes=dias_restantes,
        atrasado=atrasado,
        alerta_prazo=alerta,
        criado_em=marco.criado_em,
        atualizado_em=marco.atualizado_em,
    )


def listar_marcos(db: Session, rede_id: str) -> list[MarcoGovernancaResponse]:
    """Lista todos os marcos cadastrados com checklist de prazos e alertas."""
    marcos = (
        db.query(MarcoGovernanca)
        .filter(
            MarcoGovernanca.rede_id == rede_id,
        )
        .order_by(MarcoGovernanca.data_limite_capes.asc())
        .all()
    )

    return [_enriquecer_marco_response(m) for m in marcos]


def obter_marco(db: Session, marco_id: uuid.UUID, rede_id: str | None = None) -> MarcoGovernanca:
    """Recupera marco por UUID."""
    query = db.query(MarcoGovernanca).filter(MarcoGovernanca.id == marco_id)
    if rede_id:
        query = query.filter(MarcoGovernanca.rede_id == rede_id)
    marco = query.first()
    if not marco:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Marco de governança '{marco_id}' não encontrado.",
        )
    return marco


def criar_marco(db: Session, rede_id: str, dados: MarcoGovernancaCreate) -> MarcoGovernancaResponse:
    """Cadastra um marco de governança individual."""
    tipo_str = (
        dados.tipo_marco.value
        if hasattr(dados.tipo_marco, "value")
        else str(dados.tipo_marco).upper()
    )
    status_str = (
        dados.status_entrega.value
        if hasattr(dados.status_entrega, "value")
        else str(dados.status_entrega).upper()
    )

    from app.services.filtros_service import resolver_tema_id

    tema_uuid = resolver_tema_id(db, rede_id, dados.tema_id, obrigatorio=False)
    marco = MarcoGovernanca(
        id=uuid.uuid4(),
        rede_id=rede_id,
        tipo_marco=tipo_str,
        data_limite_capes=dados.data_limite_capes,
        data_entrega_efetiva=dados.data_entrega_efetiva,
        status_entrega=status_str,
        percentual_cumprimento_metas=dados.percentual_cumprimento_metas,
        arquivo_comprobatorio_id=dados.arquivo_comprobatorio_id,
        observacoes=dados.observacoes,
        ies=dados.ies,
        tema_id=tema_uuid,
        ano_referencia=dados.ano_referencia,
        projeto_id=dados.projeto_id,
        reuniao_id=dados.reuniao_id,
        liberacao_recursos_suspensa=bool(dados.liberacao_recursos_suspensa),
        protocolo_sei=(dados.protocolo_sei or "").strip() or None,
        justificativa_nao_execucao=(dados.justificativa_nao_execucao or "").strip() or None,
        criado_em=datetime.now(UTC),
        atualizado_em=datetime.now(UTC),
    )
    db.add(marco)
    db.commit()
    db.refresh(marco)
    return _enriquecer_marco_response(marco)


def adicionar_meses(data_ref: date, meses: int) -> date:
    """Soma um número inteiro de meses preservando o último dia válido do mês."""
    total_meses = data_ref.month - 1 + meses
    ano = data_ref.year + total_meses // 12
    mes = total_meses % 12 + 1
    dia = min(data_ref.day, calendar.monthrange(ano, mes)[1])
    return date(ano, mes, dia)


def parse_data_config(valor: Any, fallback: date) -> date:
    """Converte Date ou string 'YYYY-MM-DD' / 'YYYY-MM' em date."""
    if isinstance(valor, datetime):
        return valor.date()
    if isinstance(valor, date):
        return valor
    if isinstance(valor, str) and valor.strip():
        s = valor.strip()
        if len(s) == 7 and "-" in s:
            s = f"{s}-01"
        try:
            return date.fromisoformat(s[:10])
        except ValueError:
            return fallback
    return fallback


def _obter_data_base_outorga_cg(
    config: Rede | None,
    db: Session | None = None,
    rede_id: str | None = None,
) -> date | None:
    """Data-base dos prazos da rede (Form 10.6): Termo de Outorga da Rede (Comitê Gestor).

    Usa exclusivamente o termo `outorga_comite_gestor`: vale a data de assinatura mais
    antiga; se o termo ainda não tem assinatura mas já foi enviado à CAPES, vale
    `data_envio_capes`. Sem termo usa-se `painel_config.data_assinatura_termo_outorga`.
    Sem nenhum dos dois devolve None (nunca a data de hoje nem a adesão da coordenadora).
    """
    if db is not None and rede_id:
        row = db.execute(
            text(
                "SELECT MIN(COALESCE(data_assinatura, data_envio_capes)) FROM termos "
                "WHERE rede_id = :r AND tipo = 'outorga_comite_gestor' "
                "AND COALESCE(data_assinatura, data_envio_capes) IS NOT NULL"
            ),
            {"r": rede_id},
        ).fetchone()
        if row and row[0]:
            return row[0]
    if config and config.data_assinatura_termo_outorga:
        valor = parse_data_config(config.data_assinatura_termo_outorga, date.min)
        if valor != date.min:
            return valor
    return None


def sincronizar_ata_inicial(db: Session, rede_id: str) -> bool:
    """Marca o marco da ata inicial como entregue quando a 1ª reunião já está registrada.

    A sincronização feita ao salvar a reunião não acontece se os marcos ainda não
    existiam naquele momento; esta função cobre esse caso.
    """
    row = db.execute(
        text(
            "SELECT id, data FROM reunioes WHERE rede_id = :r AND primeira_reuniao IS TRUE "
            "ORDER BY data ASC NULLS LAST LIMIT 1"
        ),
        {"r": rede_id},
    ).fetchone()
    if not row:
        return False
    marco = (
        db.query(MarcoGovernanca)
        .filter(
            MarcoGovernanca.rede_id == rede_id,
            MarcoGovernanca.tipo_marco == TipoMarcoEnum.ATA_INICIAL_60_DIAS.value,
        )
        .first()
    )
    if not marco or str(marco.status_entrega or "").upper() == "ENTREGUE":
        return False
    sincronizar_marco_automatico(
        db=db,
        rede_id=rede_id,
        tipo_marco=TipoMarcoEnum.ATA_INICIAL_60_DIAS.value,
        data_entrega=row[1],
        reuniao_id=row[0],
    )
    return True


def calcular_datas_marcos_capes(
    config: Rede | None,
    db: Session | None = None,
    rede_id: str | None = None,
) -> dict[str, Any]:
    """Calcula os prazos normativos dos marcos (GC-011 / MET-11 / M-03 / D-03):
    60d da outorga, relatórios anuais/intermediário/final, prestações de contas anuais (+60d)
    e final (+60d), relatório final de projeto (vigencia_fim + 30d) e desistência (+30d).
    """
    data_outorga = _obter_data_base_outorga_cg(config, db=db, rede_id=rede_id)
    if data_outorga is None:
        raise HTTPException(
            status.HTTP_422_UNPROCESSABLE_CONTENT,
            "Cadastre o Termo de Outorga da Rede (Comitê Gestor) com data de assinatura "
            "ou envio à CAPES para calcular os prazos normativos.",
        )
    periodo_inicio = (
        parse_data_config(config.periodo_inicio, data_outorga)
        if (config and config.periodo_inicio)
        else data_outorga
    )
    periodo_fim = (
        parse_data_config(config.periodo_fim, adicionar_meses(periodo_inicio, 60))
        if (config and config.periodo_fim)
        else adicionar_meses(periodo_inicio, 60)
    )

    prestacoes_anuais: list[dict[str, Any]] = []
    for idx_ano in range(1, 6):
        fim_ano = adicionar_meses(periodo_inicio, 12 * idx_ano)
        ano_ref = fim_ano.year - 1
        ano_ref_valido = ano_ref if 2026 <= ano_ref <= 2031 else None
        prestacoes_anuais.append(
            {
                "indice": idx_ano,
                "ano_referencia": ano_ref_valido,
                "data_limite": fim_ano + timedelta(days=60),
            }
        )

    relatorios_projetos: list[dict[str, Any]] = []
    desistencias_termo: list[dict[str, Any]] = []
    if db is not None and rede_id and hasattr(db, "query"):
        from app.models.onda0_entidades import TermoOutorga
        from app.models.rede import Projeto

        rows_proj = (
            db.query(Projeto.id, Projeto.titulo, Projeto.vigencia_fim)
            .filter(Projeto.rede_id == rede_id, Projeto.vigencia_fim.isnot(None))
            .order_by(Projeto.vigencia_fim.asc())
            .all()
        )
        for row_p in rows_proj:
            relatorios_projetos.append(
                {
                    "projeto_id": str(row_p[0]),
                    "titulo": row_p[1],
                    "data_limite": row_p[2] + timedelta(days=30),
                }
            )
        rows_term = (
            db.query(TermoOutorga.id, TermoOutorga.data_envio_pela_capes)
            .filter(
                TermoOutorga.rede_id == rede_id,
                TermoOutorga.data_envio_pela_capes.isnot(None),
            )
            .order_by(TermoOutorga.data_envio_pela_capes.asc())
            .all()
        )
        for row_t in rows_term:
            desistencias_termo.append(
                {
                    "termo_id": str(row_t[0]),
                    "data_limite": row_t[1] + timedelta(days=30),
                }
            )

    rel_proj_padrao = (
        relatorios_projetos[0]["data_limite"]
        if relatorios_projetos
        else periodo_fim + timedelta(days=30)
    )
    desist_padrao = (
        desistencias_termo[0]["data_limite"]
        if desistencias_termo
        else data_outorga + timedelta(days=30)
    )

    return {
        TipoMarcoEnum.ATA_INICIAL_60_DIAS.value: data_outorga + timedelta(days=60),
        TipoMarcoEnum.RELATORIO_ANO_1.value: adicionar_meses(periodo_inicio, 12),
        TipoMarcoEnum.AVALIACAO_INTERMEDIARIA_ANO_2.value: adicionar_meses(periodo_inicio, 24),
        TipoMarcoEnum.RELATORIO_ANO_3.value: adicionar_meses(periodo_inicio, 36),
        TipoMarcoEnum.AVALIACAO_FINAL_ANO_5.value: periodo_fim + timedelta(days=90),
        TipoMarcoEnum.INDICADORES_EVOLUCAO.value: adicionar_meses(periodo_inicio, 12),
        TipoMarcoEnum.PRESTACAO_CONTAS_ANUAL.value: prestacoes_anuais[0]["data_limite"],
        TipoMarcoEnum.PRESTACAO_CONTAS_FINAL.value: periodo_fim + timedelta(days=60),
        TipoMarcoEnum.RELATORIO_FINAL_PROJETO_30_DIAS.value: rel_proj_padrao,
        TipoMarcoEnum.RELATORIO_PARCIAL_PROJETO.value: adicionar_meses(periodo_inicio, 30),
        TipoMarcoEnum.DESISTENCIA_30_DIAS.value: desist_padrao,
        "_periodo_inicio": periodo_inicio,
        "_periodo_fim": periodo_fim,
        "_prestacoes_anuais": prestacoes_anuais,
        "_relatorios_projetos": relatorios_projetos,
        "_desistencias_termo": desistencias_termo,
    }


def recalcular_marcos_pendentes(db: Session, rede_id: str) -> int:
    """Recalcula `data_limite_capes` dos marcos pendentes ao alterar a configuração da rede (MET-11)."""
    config = db.query(Rede).filter(Rede.id == rede_id).first()
    try:
        datas = calcular_datas_marcos_capes(config, db=db, rede_id=rede_id)
    except HTTPException:
        return 0  # sem termo de outorga do CG ainda não há prazo a recalcular
    prest_por_ano = {
        p["ano_referencia"]: p["data_limite"]
        for p in datas.get("_prestacoes_anuais", [])
        if p.get("ano_referencia") is not None
    }
    proj_por_id = {p["projeto_id"]: p["data_limite"] for p in datas.get("_relatorios_projetos", [])}
    marcos = (
        db.query(MarcoGovernanca)
        .filter(
            MarcoGovernanca.rede_id == rede_id,
            MarcoGovernanca.status_entrega.in_(["PENDENTE", "EM_ELABORACAO"]),
        )
        .all()
    )
    atualizados = 0
    for marco in marcos:
        nova_data = None
        if (
            marco.tipo_marco == TipoMarcoEnum.PRESTACAO_CONTAS_ANUAL.value
            and marco.ano_referencia in prest_por_ano
        ):
            nova_data = prest_por_ano[marco.ano_referencia]
        elif (
            marco.tipo_marco == TipoMarcoEnum.RELATORIO_FINAL_PROJETO_30_DIAS.value
            and marco.projeto_id in proj_por_id
        ):
            nova_data = proj_por_id[marco.projeto_id]
        else:
            nova_data = datas.get(marco.tipo_marco)
        if nova_data and marco.data_limite_capes != nova_data:
            marco.data_limite_capes = nova_data
            marco.atualizado_em = datetime.now(UTC)
            atualizados += 1
    if atualizados:
        db.commit()
    return atualizados


def inicializar_marcos_padrao(db: Session, rede_id: str) -> list[MarcoGovernancaResponse]:
    """
    Inicializa os marcos obrigatórios do Edital CAPES para os 5 anos de vigência da Rede,
    incluindo prestações de contas anuais e final, relatórios de projeto e termos com envio CAPES.
    """
    config = db.query(Rede).filter(Rede.id == rede_id).first()
    datas_marcos = calcular_datas_marcos_capes(config, db=db, rede_id=rede_id)

    marcos_config = [
        (
            TipoMarcoEnum.ATA_INICIAL_60_DIAS,
            "Envio da Ata da 1ª Reunião do Comitê Gestor (prazo improrrogável de 60 dias)",
        ),
        (TipoMarcoEnum.RELATORIO_ANO_1, "Relatório Técnico e Prestação de Contas do Ano 1"),
        (
            TipoMarcoEnum.AVALIACAO_INTERMEDIARIA_ANO_2,
            "Avaliação Intermediária de Metas do Ano 2 (Exigência >= 80% de cumprimento)",
        ),
        (TipoMarcoEnum.RELATORIO_ANO_3, "Relatório Técnico e Prestação de Contas do Ano 3"),
        (
            TipoMarcoEnum.AVALIACAO_FINAL_ANO_5,
            "Avaliação Final e Relatório Conclusivo do Ano 5 (Exigência >= 80% de cumprimento)",
        ),
        (
            TipoMarcoEnum.INDICADORES_EVOLUCAO,
            "Atualização Anual do Painel de Indicadores das 7 Dimensões",
        ),
        (
            TipoMarcoEnum.PRESTACAO_CONTAS_FINAL,
            "Prestação de Contas Final da Rede (vigência encerrada + 60 dias)",
        ),
    ]

    for tipo, obs in marcos_config:
        tipo_str = tipo.value
        existe = (
            db.query(MarcoGovernanca)
            .filter(
                MarcoGovernanca.rede_id == rede_id,
                MarcoGovernanca.tipo_marco == tipo_str,
            )
            .first()
        )
        if not existe:
            db.add(
                MarcoGovernanca(
                    id=uuid.uuid4(),
                    rede_id=rede_id,
                    tipo_marco=tipo_str,
                    data_limite_capes=datas_marcos[tipo_str],
                    status_entrega="PENDENTE",
                    observacoes=obs,
                    criado_em=datetime.now(UTC),
                    atualizado_em=datetime.now(UTC),
                )
            )

    for prest in datas_marcos.get("_prestacoes_anuais", []):
        ano_ref = prest["ano_referencia"]
        idx_ano = prest["indice"]
        obs_prest = f"Prestação de Contas Anual - Ano {idx_ano} (exercício + 60 dias)"
        q_prest = db.query(MarcoGovernanca).filter(
            MarcoGovernanca.rede_id == rede_id,
            MarcoGovernanca.tipo_marco == TipoMarcoEnum.PRESTACAO_CONTAS_ANUAL.value,
        )
        if ano_ref is not None:
            q_prest = q_prest.filter(MarcoGovernanca.ano_referencia == ano_ref)
        else:
            q_prest = q_prest.filter(MarcoGovernanca.observacoes == obs_prest)
        if not q_prest.first():
            db.add(
                MarcoGovernanca(
                    id=uuid.uuid4(),
                    rede_id=rede_id,
                    tipo_marco=TipoMarcoEnum.PRESTACAO_CONTAS_ANUAL.value,
                    ano_referencia=ano_ref,
                    data_limite_capes=prest["data_limite"],
                    status_entrega="PENDENTE",
                    observacoes=obs_prest,
                    criado_em=datetime.now(UTC),
                    atualizado_em=datetime.now(UTC),
                )
            )

    for rel_p in datas_marcos.get("_relatorios_projetos", []):
        pid = rel_p["projeto_id"]
        existe_p = (
            db.query(MarcoGovernanca)
            .filter(
                MarcoGovernanca.rede_id == rede_id,
                MarcoGovernanca.tipo_marco == TipoMarcoEnum.RELATORIO_FINAL_PROJETO_30_DIAS.value,
                MarcoGovernanca.projeto_id == pid,
            )
            .first()
        )
        if not existe_p:
            db.add(
                MarcoGovernanca(
                    id=uuid.uuid4(),
                    rede_id=rede_id,
                    tipo_marco=TipoMarcoEnum.RELATORIO_FINAL_PROJETO_30_DIAS.value,
                    projeto_id=pid,
                    data_limite_capes=rel_p["data_limite"],
                    status_entrega="PENDENTE",
                    observacoes=f"Relatório Final do Projeto '{rel_p['titulo']}' (vigência + 30 dias)",
                    criado_em=datetime.now(UTC),
                    atualizado_em=datetime.now(UTC),
                )
            )

    for des in datas_marcos.get("_desistencias_termo", []):
        obs_des = (
            f"Prazo para comunicação/desistência após envio pela CAPES (termo {des['termo_id']})"
        )
        existe_d = (
            db.query(MarcoGovernanca)
            .filter(
                MarcoGovernanca.rede_id == rede_id,
                MarcoGovernanca.tipo_marco == TipoMarcoEnum.DESISTENCIA_30_DIAS.value,
                MarcoGovernanca.observacoes == obs_des,
            )
            .first()
        )
        if not existe_d:
            db.add(
                MarcoGovernanca(
                    id=uuid.uuid4(),
                    rede_id=rede_id,
                    tipo_marco=TipoMarcoEnum.DESISTENCIA_30_DIAS.value,
                    data_limite_capes=des["data_limite"],
                    status_entrega="PENDENTE",
                    observacoes=obs_des,
                    criado_em=datetime.now(UTC),
                    atualizado_em=datetime.now(UTC),
                )
            )

    db.commit()
    # Marcos que já existiam podem ter sido gravados com uma data-base errada.
    recalcular_marcos_pendentes(db, rede_id)
    try:
        sincronizar_ata_inicial(db, rede_id)
    except Exception:
        db.rollback()
    return listar_marcos(db=db, rede_id=rede_id)


inicializar_marcos = inicializar_marcos_padrao


def atualizar_marco(
    db: Session,
    marco_id: uuid.UUID,
    dados: MarcoGovernancaUpdate,
    rede_id: str | None = None,
) -> MarcoGovernancaResponse:
    """
    Atualiza marco de governança com validação obrigatória de cumprimento de metas (>= 80%)
    para avaliação intermediária e avaliação final.
    """
    marco = obter_marco(db=db, marco_id=marco_id, rede_id=rede_id)
    update_data = dados.model_dump(exclude_unset=True)

    novo_status = update_data.get("status_entrega", marco.status_entrega)
    if hasattr(novo_status, "value"):
        novo_status = novo_status.value
    if isinstance(novo_status, str):
        novo_status = novo_status.upper()

    novo_metas = update_data.get("percentual_cumprimento_metas", marco.percentual_cumprimento_metas)

    # Validação estrita da CAPES
    marcos_avaliacao = ("AVALIACAO_INTERMEDIARIA_ANO_2", "AVALIACAO_FINAL_ANO_5")
    if marco.tipo_marco in marcos_avaliacao and novo_status in ("ENTREGUE", "APROVADA_CAPES"):
        if novo_metas is None:
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
                detail=(
                    f"O percentual de cumprimento de metas é obrigatório para o marco '{marco.tipo_marco}' "
                    f"quando o status for '{novo_status}'."
                ),
            )
        if float(novo_metas) < 80.0:
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
                detail=(
                    f"O cumprimento de metas para '{marco.tipo_marco}' deve ser de no mínimo 80.0% "
                    f"(conforme exigência do Edital CAPES para liberação das parcelas seguintes). "
                    f"Percentual informado: {novo_metas}%."
                ),
            )

    for campo, valor in update_data.items():
        if hasattr(marco, campo):
            if campo == "status_entrega" and valor is not None:
                valor = valor.value if hasattr(valor, "value") else str(valor).upper()
            elif campo == "arquivo_comprobatorio_id" and valor is not None:
                try:
                    valor = uuid.UUID(str(valor))
                except (ValueError, TypeError):
                    valor = None
            setattr(marco, campo, valor)

    # Se status for alterado para ENTREGUE e data_entrega_efetiva não foi passada, preenche com data atual
    if marco.status_entrega in ("ENTREGUE", "APROVADA_CAPES") and not marco.data_entrega_efetiva:
        marco.data_entrega_efetiva = date.today()

    marco.atualizado_em = datetime.now(UTC)
    db.commit()
    db.refresh(marco)
    return _enriquecer_marco_response(marco)


# ── 5. Comunicação e Divulgação Científica (Subdomínio de Governança) ────────


def listar_acoes_comunicacao(
    db: Session,
    rede_id: str,
    ies: str | None = None,
    tema_id: str | None = None,
    ano: int | None = None,
) -> list[AcaoComunicacao]:
    """Lista ações de comunicação ordenadas por data de publicação decrescente."""
    q = db.query(AcaoComunicacao).filter(AcaoComunicacao.rede_id == rede_id)
    if ies:
        q = q.filter(AcaoComunicacao.instituicao_id == ies)
    if tema_id and str(tema_id).strip() and str(tema_id).strip().lower() not in ("todos", "todas"):
        from app.services.filtros_service import buscar_tema_por_ref

        tema_obj = buscar_tema_por_ref(db, rede_id, tema_id)
        if not tema_obj:
            return []
        q = q.filter(AcaoComunicacao.tema_id == tema_obj.id)
    if ano is not None:
        q = q.filter(
            (AcaoComunicacao.ano == ano)
            | (func.extract("year", AcaoComunicacao.data_publicacao) == ano)
        )
    return q.order_by(
        AcaoComunicacao.data_publicacao.desc(),
        AcaoComunicacao.criado_em.desc(),
    ).all()


def obter_acao_comunicacao(db: Session, rede_id: str, acao_id: uuid.UUID) -> AcaoComunicacao:
    """Recupera uma ação de comunicação por UUID."""
    acao = (
        db.query(AcaoComunicacao)
        .filter(
            AcaoComunicacao.id == acao_id,
            AcaoComunicacao.rede_id == rede_id,
        )
        .first()
    )
    if not acao:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Ação de comunicação '{acao_id}' não encontrada na rede '{rede_id}'.",
        )
    return acao


def criar_acao_comunicacao(
    db: Session,
    rede_id: str,
    dados: AcaoComunicacaoCreate,
) -> AcaoComunicacao:
    """Registra uma nova ação de comunicação/divulgação da rede."""
    tipo_midia_str = (
        dados.tipo_midia.value
        if hasattr(dados.tipo_midia, "value")
        else str(dados.tipo_midia).upper()
    )
    idioma_str = dados.idioma.value if hasattr(dados.idioma, "value") else str(dados.idioma).upper()

    from app.services.filtros_service import resolver_tema_id

    tema_uuid = resolver_tema_id(db, rede_id, dados.tema_id, obrigatorio=False)
    acao = AcaoComunicacao(
        id=uuid.uuid4(),
        rede_id=rede_id,
        data_publicacao=dados.data_publicacao,
        tipo_midia=tipo_midia_str,
        idioma=idioma_str,
        titulo_acao=dados.titulo_acao.strip(),
        url_comprovacao=dados.url_comprovacao.strip() if dados.url_comprovacao else None,
        cita_capes=bool(dados.cita_capes),
        citacao_capes_texto=(dados.citacao_capes_texto or "").strip() or None,
        instituicao_id=dados.instituicao_id,
        tema_id=tema_uuid,
        ano=dados.ano if dados.ano is not None else dados.data_publicacao.year,
        arquivo_id=dados.arquivo_id,
        canal=(dados.canal or "").strip() or None,
        autor=(dados.autor or "").strip() or None,
        destaque=bool(dados.destaque),
        resumo=(dados.resumo or "").strip() or None,
        criado_em=datetime.now(UTC),
        atualizado_em=datetime.now(UTC),
    )
    db.add(acao)
    from app.tasks.lib.ingestao import disparar_coleta_reativa

    disparar_coleta_reativa(
        db,
        rede_id=rede_id,
        modulos=("comunicacao_link", "dimensoes_calcular")
        if acao.url_comprovacao
        else ("dimensoes_calcular",),
        motivo="cadastro_comunicacao",
    )
    db.commit()
    db.refresh(acao)
    return acao


def _marcar_link_manualmente(acao: AcaoComunicacao, valor: str) -> None:
    """Marcação manual do status do link (Form 1.6 / item 5.3).

    `link_ok` só muda em transição real de `link_situacao`; 'nao_verificado' limpa o status
    e devolve o link à verificação automática. A trilha (antes/depois, usuário, IP) sai da
    auditoria automática de mutações; o autor da marcação fica no próprio registro.
    """
    from app.db.session import get_audit_context

    nova = None if valor == "nao_verificado" else valor
    if nova != acao.link_situacao:
        acao.link_situacao = nova
        acao.link_ok = None if nova is None else nova == "ativo"
        acao.link_falhas_consecutivas = 0
    if nova is None:
        acao.link_origem_status = "automatico"
        acao.link_marcado_manualmente_em = None
        acao.link_marcado_manualmente_por = None
        return
    acao.link_origem_status = "manual"
    acao.link_marcado_manualmente_em = datetime.now(UTC)
    ctx = get_audit_context()
    acao.link_marcado_manualmente_por = ctx.get("usuario_label") or (
        str(ctx["usuario_id"]) if ctx.get("usuario_id") else None
    )


def atualizar_acao_comunicacao(
    db: Session,
    rede_id: str,
    acao_id: uuid.UUID,
    dados: AcaoComunicacaoUpdate,
) -> AcaoComunicacao:
    """Atualiza uma ação de comunicação existente."""
    acao = obter_acao_comunicacao(db=db, rede_id=rede_id, acao_id=acao_id)
    if dados.data_publicacao is not None:
        acao.data_publicacao = dados.data_publicacao
    if dados.tipo_midia is not None:
        acao.tipo_midia = (
            dados.tipo_midia.value
            if hasattr(dados.tipo_midia, "value")
            else str(dados.tipo_midia).upper()
        )
    if dados.idioma is not None:
        acao.idioma = (
            dados.idioma.value if hasattr(dados.idioma, "value") else str(dados.idioma).upper()
        )
    if dados.titulo_acao is not None:
        acao.titulo_acao = dados.titulo_acao.strip()
    if dados.url_comprovacao is not None:
        acao.url_comprovacao = dados.url_comprovacao.strip() or None
    if dados.cita_capes is not None:
        acao.cita_capes = bool(dados.cita_capes)
    if dados.citacao_capes_texto is not None:
        acao.citacao_capes_texto = dados.citacao_capes_texto.strip() or None
    if dados.instituicao_id is not None:
        acao.instituicao_id = dados.instituicao_id
    if dados.tema_id is not None:
        from app.services.filtros_service import resolver_tema_id

        acao.tema_id = resolver_tema_id(db, rede_id, dados.tema_id, obrigatorio=False)
    if dados.ano is not None:
        acao.ano = dados.ano
    elif dados.data_publicacao is not None:
        acao.ano = dados.data_publicacao.year
    if dados.arquivo_id is not None:
        acao.arquivo_id = dados.arquivo_id
    # canal/autor/resumo/destaque: antes eram aceitos na tela e descartados aqui.
    if dados.canal is not None:
        acao.canal = dados.canal.strip() or None
    if dados.autor is not None:
        acao.autor = dados.autor.strip() or None
    if dados.resumo is not None:
        acao.resumo = dados.resumo.strip() or None
    if dados.destaque is not None:
        acao.destaque = bool(dados.destaque)
    if dados.link_situacao is not None:
        _marcar_link_manualmente(acao, dados.link_situacao)
    acao.atualizado_em = datetime.now(UTC)
    from app.tasks.lib.ingestao import disparar_coleta_reativa

    disparar_coleta_reativa(
        db,
        rede_id=rede_id,
        modulos=("comunicacao_link", "dimensoes_calcular")
        if acao.url_comprovacao
        else ("dimensoes_calcular",),
        motivo="cadastro_comunicacao",
    )
    db.commit()
    db.refresh(acao)
    return acao


def deletar_acao_comunicacao(db: Session, rede_id: str, acao_id: uuid.UUID) -> None:
    """Remove o registro de uma ação de comunicação."""
    acao = obter_acao_comunicacao(db=db, rede_id=rede_id, acao_id=acao_id)
    db.delete(acao)
    db.commit()


# ── 6. Paridade do Comitê Gestor (Edital 10.1: 12 membros = PRPG + RI das 6 IES) ─


def validar_paridade_comite_gestor(db: Session, rede_id: str) -> ParidadeComiteGestorResponse:
    """Verifica a paridade obrigatória do Comitê Gestor (1 PRPG + 1 RI ativo por IES)."""
    ies_rows = (
        db.query(DiagnosticoIes.ies)
        .filter(DiagnosticoIes.rede_id == rede_id)
        .order_by(DiagnosticoIes.ies)
        .all()
    )
    ies_lista = [r[0].strip().upper() for r in ies_rows if r[0]]

    comite_gestor = (
        db.query(ComiteRede)
        .filter(ComiteRede.rede_id == rede_id, ComiteRede.tipo_comite == "GESTOR")
        .first()
    )
    membros = (
        db.query(MembroComite)
        .filter(MembroComite.comite_id == comite_gestor.id, MembroComite.status == "ativo")
        .all()
        if comite_gestor
        else []
    )

    # Inclui eventuais IES presentes nos membros caso diagnostico_ies ainda não tenha todas
    for m in membros:
        sigla = (m.instituicao_id or "").strip().upper()
        if sigla and sigla not in ies_lista:
            ies_lista.append(sigla)

    detalhes: list[ParidadeIesComiteItem] = []
    pendencias: list[str] = []

    for ies in ies_lista:
        da_ies = [m for m in membros if (m.instituicao_id or "").strip().upper() == ies]
        possui_prpg = any(m.papel_comite in ("PRESIDENTE", "MEMBRO_PRO_REITORIA") for m in da_ies)
        possui_ri = any(m.papel_comite == "MEMBRO_RI" for m in da_ies)
        completo = possui_prpg and possui_ri
        if not possui_prpg:
            pendencias.append(f"{ies}: falta representante PRPG/Pró-Reitoria no Comitê Gestor.")
        if not possui_ri:
            pendencias.append(
                f"{ies}: falta representante de Relações Internacionais (RI) no Comitê Gestor."
            )
        detalhes.append(
            ParidadeIesComiteItem(
                ies=ies,
                possui_prpg=possui_prpg,
                possui_ri=possui_ri,
                completo=completo,
                qtd_membros_ativos=len(da_ies),
            )
        )

    total_ies = max(len(ies_lista), 6) if ies_lista else 6
    meta_membros = total_ies * 2  # 12 para rede de 6 IES
    paridade_completa = (
        len(ies_lista) >= 6 and len(pendencias) == 0 and all(d.completo for d in detalhes)
    )

    return ParidadeComiteGestorResponse(
        rede_id=rede_id,
        total_ies_rede=len(ies_lista),
        meta_membros_comite_gestor=meta_membros,
        total_membros_ativos=len(membros),
        paridade_completa=paridade_completa,
        detalhes_por_ies=detalhes,
        pendencias=pendencias,
    )


# ── 7. Compartilhamento de Infraestrutura entre IES (Edital 7.2.II) ──────────


def listar_compartilhamentos(
    db: Session,
    rede_id: str,
    ies: str | None = None,
    tema_id: str | None = None,
    ano: int | None = None,
) -> list[CompartilhamentoInfraestrutura]:
    """Lista compartilhamentos de infraestrutura da rede com filtros cruzados."""
    query = db.query(CompartilhamentoInfraestrutura).filter(
        CompartilhamentoInfraestrutura.rede_id == rede_id
    )
    if ies:
        ies_norm = ies.strip().upper()
        query = query.filter(
            (func.upper(CompartilhamentoInfraestrutura.ies_cedente_id) == ies_norm)
            | (func.upper(CompartilhamentoInfraestrutura.ies_beneficiaria_id) == ies_norm)
        )
    query = aplicar_filtros_cruzados(
        query, db, rede_id, CompartilhamentoInfraestrutura, tema_id=tema_id, ano=ano
    )
    return query.order_by(CompartilhamentoInfraestrutura.criado_em.desc()).all()


def obter_compartilhamento(
    db: Session, rede_id: str, item_id: uuid.UUID
) -> CompartilhamentoInfraestrutura:
    item = (
        db.query(CompartilhamentoInfraestrutura)
        .filter(
            CompartilhamentoInfraestrutura.id == item_id,
            CompartilhamentoInfraestrutura.rede_id == rede_id,
        )
        .first()
    )
    if not item:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Compartilhamento '{item_id}' não encontrado na rede '{rede_id}'.",
        )
    return item


def criar_compartilhamento(
    db: Session, rede_id: str, dados: CompartilhamentoInfraestruturaCreate
) -> CompartilhamentoInfraestrutura:
    from app.services.filtros_service import resolver_tema_id

    tema_uuid = resolver_tema_id(db, rede_id, dados.tema_id, obrigatorio=False)
    item = CompartilhamentoInfraestrutura(
        id=uuid.uuid4(),
        rede_id=rede_id,
        ies_cedente_id=dados.ies_cedente_id.strip().upper(),
        ies_beneficiaria_id=dados.ies_beneficiaria_id.strip().upper(),
        tema_id=tema_uuid,
        tipo_infraestrutura=dados.tipo_infraestrutura,
        descricao_uso=dados.descricao_uso,
        qtd_beneficiarios=dados.qtd_beneficiarios,
        ano=dados.ano,
        evidencia_arquivo_id=dados.evidencia_arquivo_id,
        criado_em=datetime.now(UTC),
        atualizado_em=datetime.now(UTC),
    )
    db.add(item)
    db.commit()
    db.refresh(item)
    return item


def atualizar_compartilhamento(
    db: Session, rede_id: str, item_id: uuid.UUID, dados: CompartilhamentoInfraestruturaUpdate
) -> CompartilhamentoInfraestrutura:
    item = obter_compartilhamento(db, rede_id, item_id)
    if dados.ies_cedente_id is not None:
        item.ies_cedente_id = dados.ies_cedente_id.strip().upper()
    if dados.ies_beneficiaria_id is not None:
        item.ies_beneficiaria_id = dados.ies_beneficiaria_id.strip().upper()
    if item.ies_cedente_id == item.ies_beneficiaria_id:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
            detail="A IES cedente e a IES beneficiária devem ser instituições distintas.",
        )
    if dados.tema_id is not None:
        from app.services.filtros_service import resolver_tema_id

        item.tema_id = resolver_tema_id(db, rede_id, dados.tema_id, obrigatorio=False)
    if dados.tipo_infraestrutura is not None:
        item.tipo_infraestrutura = dados.tipo_infraestrutura
    if dados.descricao_uso is not None:
        item.descricao_uso = dados.descricao_uso
    if dados.qtd_beneficiarios is not None:
        item.qtd_beneficiarios = dados.qtd_beneficiarios
    if dados.ano is not None:
        item.ano = dados.ano
    if dados.evidencia_arquivo_id is not None:
        item.evidencia_arquivo_id = dados.evidencia_arquivo_id
    item.atualizado_em = datetime.now(UTC)
    db.commit()
    db.refresh(item)
    return item


def remover_compartilhamento(db: Session, rede_id: str, item_id: uuid.UUID) -> None:
    item = obter_compartilhamento(db, rede_id, item_id)
    db.delete(item)
    db.commit()


def obter_estatisticas_compartilhamentos(
    db: Session,
    rede_id: str,
    ies: str | None = None,
    tema_id: str | None = None,
    ano: int | None = None,
) -> EstatisticasCompartilhamentoResponse:
    itens = listar_compartilhamentos(db, rede_id, ies=ies, tema_id=tema_id, ano=ano)
    por_tipo: dict[str, int] = {}
    por_cedente: dict[str, int] = {}
    por_benef: dict[str, int] = {}
    total_benef = 0
    for it in itens:
        total_benef += int(it.qtd_beneficiarios or 0)
        por_tipo[it.tipo_infraestrutura] = por_tipo.get(it.tipo_infraestrutura, 0) + 1
        por_cedente[it.ies_cedente_id] = por_cedente.get(it.ies_cedente_id, 0) + 1
        por_benef[it.ies_beneficiaria_id] = por_benef.get(it.ies_beneficiaria_id, 0) + 1
    return EstatisticasCompartilhamentoResponse(
        rede_id=rede_id,
        total_compartilhamentos=len(itens),
        total_beneficiarios=total_benef,
        por_tipo=por_tipo,
        por_ies_cedente=por_cedente,
        por_ies_beneficiaria=por_benef,
    )


_MAPA_MARCO_ANO_AVALIACAO: dict[str, str] = {
    "RELATORIO_ANO_1": "ano_1",
    "AVALIACAO_INTERMEDIARIA_ANO_2": "ano_2_intermediario",
    "RELATORIO_ANO_3": "ano_3",
    "AVALIACAO_FINAL_ANO_5": "ano_5_final",
}


def sincronizar_marco_automatico(
    db: Session,
    rede_id: str,
    tipo_marco: str,
    data_entrega: date | None = None,
    status_entrega: str = "ENTREGUE",
    arquivo_comprobatorio_id: uuid.UUID | None = None,
    reuniao_id: uuid.UUID | str | None = None,
) -> None:
    """
    Sincroniza automaticamente o status de um marco de governança a partir de atas/relatórios,
    grava `percentual_cumprimento_metas` a partir de `vw_cumprimento_metas_marco` (MET-001)
    e vincula `reuniao_id` quando aplicável (GC-011).
    """
    marco = (
        db.query(MarcoGovernanca)
        .filter(
            MarcoGovernanca.rede_id == rede_id,
            MarcoGovernanca.tipo_marco == tipo_marco,
        )
        .first()
    )
    if not marco:
        return
    marco.status_entrega = status_entrega
    if data_entrega is not None:
        marco.data_entrega_efetiva = data_entrega
    elif marco.data_entrega_efetiva is None:
        marco.data_entrega_efetiva = datetime.now(UTC).date()
    if arquivo_comprobatorio_id is not None:
        marco.arquivo_comprobatorio_id = arquivo_comprobatorio_id
    if reuniao_id is not None and hasattr(marco, "reuniao_id"):
        marco.reuniao_id = reuniao_id

    marco_ano = _MAPA_MARCO_ANO_AVALIACAO.get(tipo_marco)
    if marco_ano:
        try:
            row_pct = db.execute(
                text(
                    "SELECT percentual FROM vw_cumprimento_metas_marco "
                    "WHERE rede_id = :r AND marco_ano_avaliacao = :m LIMIT 1"
                ),
                {"r": rede_id, "m": marco_ano},
            ).fetchone()
            if row_pct and row_pct[0] is not None:
                marco.percentual_cumprimento_metas = float(row_pct[0])
        except Exception:
            pass

    marco.atualizado_em = datetime.now(UTC)
    db.commit()
