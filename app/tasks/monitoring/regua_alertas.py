# -*- coding: utf-8 -*-
"""Régua de alertas por evento (matriz 4.4) com trava de deduplicação por marco.

Cada evento tem seus próprios deslocamentos (D±n relativos à âncora do evento) e
destinatários. O disparo é registrado em `alertas_regua_disparos`; reexecuções no mesmo
dia (ou do marco já avisado) não duplicam o aviso.
"""

from __future__ import annotations

import logging
import uuid
from datetime import date, timedelta
from typing import Any

from sqlalchemy import func
from sqlalchemy.dialects.postgresql import insert as pg_insert
from sqlalchemy.orm import Session

from app.core.config import settings
from app.core.regua_catalogo import (  # noqa: F401 — reexportados para os consumidores do job
    CA,
    CG,
    CT,
    EVENTO_POR_MARCO,
    JANELAS_PADRAO,
    REGUA,
    EventoRegua,
    offsets_do_marco,
)
from app.models.regua_alerta import AlertaReguaDisparo


logger = logging.getLogger(__name__)


def marco_atingido(
    evento: EventoRegua | tuple[int, ...] | None, ancora: date, hoje: date
) -> int | None:
    """Deslocamento (hoje − âncora) se hoje cai num marco da régua; senão None."""
    delta = (hoje - ancora).days
    offsets = evento.offsets if isinstance(evento, EventoRegua) else evento
    if offsets is None:
        return delta if delta >= 0 else None
    return delta if delta in offsets else None


def registrar_disparo(db: Session, rede_id: str, evento: str, entidade_id: str, marco: int) -> bool:
    """True se este (evento, entidade, marco) ainda não havia sido avisado (trava de deduplicação)."""
    stmt = (
        pg_insert(AlertaReguaDisparo)
        .values(rede_id=rede_id, evento=evento, entidade_id=str(entidade_id), marco=marco)
        .on_conflict_do_nothing(constraint="uq_alertas_regua")
        .returning(AlertaReguaDisparo.id)
    )
    novo = db.execute(stmt).first() is not None
    db.commit()
    return novo


# ── Coletores: produzem ocorrências {entidade_id, ancora, nome_peca, pendencia, extras, tema_id} ──


def _coletar_designacao(db: Session, rede_id: str, hoje: date):
    from app.models.acesso import MembroRede

    q = db.query(MembroRede).filter(
        MembroRede.rede_id == rede_id,
        MembroRede.ativo.isnot(False),
        MembroRede.papel.in_((CA, CG, CT)),
    )
    for m in q.all():
        if m.documento not in (None, "", [], {}) or not m.cadastrado_em:
            continue
        yield {
            "entidade_id": str(m.id),
            "ancora": m.cadastrado_em.date(),
            "nome_peca": f"Documento de designação — {m.nome or m.email}",
            "pendencia": "Anexar o ato de designação (prazo de 3 dias após o cadastro).",
            "extras": [{"email": m.email, "uid": m.email}],
            "tema_id": str(m.tema_id) if m.tema_id else None,
        }


def _coletar_pos_retorno(db: Session, rede_id: str, hoje: date):
    from app.models import BolsaMobilidade
    from app.models.onda0_entidades import BeneficiarioRede

    bolsas = (
        db.query(BolsaMobilidade)
        .filter(
            BolsaMobilidade.rede_id == rede_id,
            BolsaMobilidade.tipo_fluxo == "OUT",
            BolsaMobilidade.data_retorno_brasil.isnot(None),
            BolsaMobilidade.beneficiario_id.isnot(None),
        )
        .all()
    )
    for b in bolsas:
        ben = db.query(BeneficiarioRede).filter(BeneficiarioRede.id == b.beneficiario_id).first()
        if ben is None:
            continue
        atualizado = ben.atualizado_em.date() if ben.atualizado_em else None
        if atualizado and atualizado > b.data_retorno_brasil:
            continue  # já atualizou depois do retorno
        yield {
            "entidade_id": str(b.id),
            "ancora": b.data_retorno_brasil,
            "nome_peca": f"Atualização cadastral pós-retorno — {ben.nome}",
            "pendencia": "Atualizar endereço, telefone e e-mail em até 10 dias do retorno (Form 9.9).",
            "extras": [{"email": ben.email, "uid": ben.email}] if ben.email else [],
            "tema_id": None,
        }


def _coletar_afastamento_coordenador(db: Session, rede_id: str, hoje: date):
    from app.models.ocorrencia import OcorrenciaBolsa

    q = db.query(OcorrenciaBolsa).filter(
        OcorrenciaBolsa.rede_id == rede_id,
        OcorrenciaBolsa.tipo == "afastamento_coordenador_projeto",
        OcorrenciaBolsa.resolvida_em.is_(None),
    )
    for o in q.all():
        yield {
            "entidade_id": str(o.id),
            "ancora": o.data_ocorrencia,
            "nome_peca": f"Afastamento de coordenador de projeto ({o.vinculo_id})",
            "pendencia": (
                "Indicar substituto (com anuência CAPES) ou devolver o saldo remanescente; "
                "comunicação em até 15 dias da ocorrência."
            ),
            "extras": [],
            "tema_id": None,
        }


def _coletar_desistencia_rede(db: Session, rede_id: str, hoje: date):
    from app.models.onda0_entidades import TermoOutorga

    q = db.query(TermoOutorga).filter(
        TermoOutorga.rede_id == rede_id,
        TermoOutorga.data_envio_capes.isnot(None),
        func.lower(func.coalesce(TermoOutorga.tipo, "")).like("%outorga%"),
        func.lower(func.coalesce(TermoOutorga.status, "vigente")).notin_(
            ("desistencia", "cancelado")
        ),
    )
    for t in q.all():
        yield {
            "entidade_id": str(t.id),
            "ancora": t.data_envio_capes + timedelta(days=30),
            "nome_peca": "Prazo de desistência formal da Rede (30 dias do Termo de Outorga)",
            "pendencia": "Eventual desistência exige ofício assinado com ciência de todos os membros.",
            "extras": [],
            "tema_id": None,
        }


def _coletar_prestacao_repasses(db: Session, rede_id: str, hoje: date):
    from app.models.governanca import ComiteRede, MembroComite
    from app.models.onda0_entidades import RepasseRecurso

    # 4.1 A.1 (item 17.5): ex-Pró-Reitor que encerrou o mandato com a prestação de contas
    # pendente é cobrado todo mês (D+1 de cada ciclo de 30 dias) até a regularização.
    pendentes = (
        db.query(MembroComite)
        .join(ComiteRede, ComiteRede.id == MembroComite.comite_id)
        .filter(
            ComiteRede.rede_id == rede_id,
            MembroComite.situacao_prestacao_contas == "pendente",
            MembroComite.data_fim.isnot(None),
        )
        .all()
    )
    for mc in pendentes:
        ciclo = max(0, (hoje - mc.data_fim).days - 1) // 30
        yield {
            "entidade_id": f"fim_mandato:{mc.id}:{ciclo}",
            "ancora": mc.data_fim + timedelta(days=30 * ciclo),
            "nome_peca": f"Prestação de contas de fim de mandato — {mc.nome_representante}",
            "pendencia": (
                "Registrar a prestação de contas dos repasses sob responsabilidade do "
                "ex-Pró-Reitor (Edital, item 17.5; Portaria 37/2026)."
            ),
            "extras": [{"email": mc.email, "uid": mc.email}] if mc.email else [],
            "tema_id": None,
        }

    q = db.query(RepasseRecurso).filter(RepasseRecurso.rede_id == rede_id)
    for r in q.all():
        prazo = r.prazo_prestacao_contas or r.vigencia_fim
        sit = (r.situacao or "").lower()
        if not prazo or any(k in sit for k in ("prestad", "encerr", "conclu", "aprovad")):
            continue
        yield {
            "entidade_id": str(r.id),
            "ancora": prazo,
            "nome_peca": f"Prestação de contas — {r.tipo_instrumento or 'repasse'} {r.numero_auxpe or ''}".strip(),
            "pendencia": "Entregar a prestação de contas do instrumento (Portaria 37/2026).",
            "extras": _extras_pro_reitor_da_ies(db, rede_id, r.ies),
            "tema_id": str(r.tema_id) if r.tema_id else None,
        }


def _extras_pro_reitor_da_ies(db: Session, rede_id: str, ies: str | None) -> list[dict[str, str]]:
    """Portador do AUXPE / Pró-Reitor ativo da IES do repasse (matriz 4.4, prestação de contas)."""
    from app.models.governanca import MembroComite

    if not ies:
        return []
    membros = (
        db.query(MembroComite)
        .filter(
            MembroComite.rede_id == rede_id,
            MembroComite.papel_comite == "MEMBRO_PRO_REITORIA",
            MembroComite.status == "ativo",
            MembroComite.instituicao_id == ies,
            MembroComite.email.isnot(None),
        )
        .all()
    )
    return [{"email": m.email, "uid": m.email} for m in membros if m.email]


def _coletar_prestacao_individual(db: Session, rede_id: str, hoje: date):
    """Pedidos (custeio, missão, indicação) com a prestação de contas ainda não enviada.

    Âncora = término da ação; marcos D+1, D+15, D+25 e D+30 (matriz 4.4). Avisa o
    solicitante/beneficiário (extras) e o Comitê Administrativo (papéis do evento).
    """
    from app.services import pedidos_repo
    from app.services.hooks.pedido_hooks import fim_da_acao
    from app.services.inadimplencia_service import STATUS_PRESTACAO_EM_ABERTO

    for st in STATUS_PRESTACAO_EM_ABERTO:
        for p in pedidos_repo.listar_dicts(db, rede_id, status=st):
            fim = fim_da_acao(p)
            if not fim:
                continue
            extras = []
            for chave in ("beneficiario_email", "solicitante_email"):
                email = str(p.get(chave) or "").strip().lower()
                if email and all(e["email"] != email for e in extras):
                    extras.append({"email": email, "uid": email})
            quem = p.get("beneficiario") or p.get("solicitante_nome") or "solicitante"
            yield {
                "entidade_id": str(p["id"]),
                "ancora": date.fromisoformat(fim),
                "nome_peca": f"Prestação de contas — pedido {str(p['id'])[:8]} ({quem})",
                "pendencia": (
                    "Enviar a prestação de contas (Form 9.10) em até 30 dias do término da ação. "
                    "Em atraso, novas concessões ficam bloqueadas."
                ),
                "extras": extras,
                "tema_id": str(p["tema_id"]) if p.get("tema_id") else None,
            }


def _extras_bolsa(db: Session, b: Any) -> list[dict[str, str]]:
    """Beneficiário e Coord. de Projeto da bolsa (e-mail + uid → alerta in-app e e-mail)."""
    from app.models.onda0_entidades import BeneficiarioRede
    from app.models.rede import Projeto

    ids = []
    if b.beneficiario_id:
        ids.append(b.beneficiario_id)
    if b.projeto_id:
        try:
            proj = db.query(Projeto).filter(Projeto.id == uuid.UUID(str(b.projeto_id))).first()
        except ValueError:
            proj = None
        if proj is not None and proj.coordenador_beneficiario_id:
            ids.append(proj.coordenador_beneficiario_id)
    extras: list[dict[str, str]] = []
    if not ids:
        return extras
    for ben in db.query(BeneficiarioRede).filter(BeneficiarioRede.id.in_(ids)).all():
        email = str(ben.email or "").strip().lower()
        if email and all(e["email"] != email for e in extras):
            extras.append({"email": email, "uid": email})
    return extras


def _bolsas_ativas(db: Session, rede_id: str):
    from app.models import BolsaMobilidade

    inativas = ("encerrada", "cancelada", "desistencia", "finalizada")
    return (
        db.query(BolsaMobilidade)
        .filter(
            BolsaMobilidade.rede_id == rede_id,
            func.lower(func.coalesce(BolsaMobilidade.status, "")).notin_(inativas),
        )
        .all()
    )


def _coletar_seguro_saude(db: Session, rede_id: str, hoje: date):
    """Apólice de seguro-saúde pendente: âncora = chegada ao destino (D+15, D+25, D+30)."""
    from app.models.onda0_entidades import DocumentoRede

    for b in _bolsas_ativas(db, rede_id):
        chegada = getattr(b, "data_chegada_destino", None) or b.data_inicio
        if not chegada:
            continue
        entregues = {
            str(d.tipo or "").lower()
            for d in db.query(DocumentoRede)
            .filter(DocumentoRede.rede_id == rede_id, DocumentoRede.bolsa_id == b.id)
            .all()
            if str(d.status or "").lower() in ("entregue", "aprovado")
            or getattr(d, "data_envio", None) is not None
        }
        if {"comprovante_chegada", "apolice_seguro"} & entregues:
            continue
        yield {
            "entidade_id": str(b.id),
            "ancora": chegada,
            "nome_peca": f"Apólice de seguro-saúde — {b.beneficiario_nome or 'bolsista'}",
            "pendencia": (
                "Enviar o comprovante da apólice de seguro-saúde em até 30 dias da chegada "
                "ao destino (Anexos XI e XII)."
            ),
            "extras": _extras_bolsa(db, b),
            "tema_id": str(b.tema_id) if b.tema_id else None,
        }


def _coletar_caso_fortuito(db: Session, rede_id: str, hoje: date):
    """Caso fortuito/força maior/interrupção sem comprovação: D+15, D+25, D+30 da ocorrência."""
    from app.models import BolsaMobilidade
    from app.models.ocorrencia import OcorrenciaBolsa

    q = db.query(OcorrenciaBolsa).filter(
        OcorrenciaBolsa.rede_id == rede_id,
        OcorrenciaBolsa.tipo.in_(("caso_fortuito_forca_maior", "interrupcao_desistencia")),
        OcorrenciaBolsa.resolvida_em.is_(None),
        OcorrenciaBolsa.arquivo_id.is_(None),
    )
    for o in q.all():
        extras: list[dict[str, str]] = []
        tema_id = None
        if o.vinculo_tipo == "bolsa":
            try:
                b = (
                    db.query(BolsaMobilidade)
                    .filter(BolsaMobilidade.id == uuid.UUID(str(o.vinculo_id)))
                    .first()
                )
            except ValueError:
                b = None
            if b is not None:
                extras = _extras_bolsa(db, b)
                tema_id = str(b.tema_id) if b.tema_id else None
        yield {
            "entidade_id": str(o.id),
            "ancora": o.data_ocorrencia,
            "nome_peca": f"Comprovação de ocorrência ({o.tipo.replace('_', ' ')})",
            "pendencia": (
                "Anexar a documentação comprobatória e regularizar a ocorrência em até 30 dias "
                "(Anexos X, XI e XII)."
            ),
            "extras": extras,
            "tema_id": tema_id,
        }


def _coletar_retorno_bolsa(db: Session, rede_id: str, hoje: date):
    """Retorno ao Brasil/origem: âncora = fim da bolsa (D-30, D+30, D+45, D+60)."""
    for b in _bolsas_ativas(db, rede_id):
        if not b.data_fim or b.data_retorno_brasil is not None:
            continue
        if str(b.situacao_retorno or "").lower() == "regularizado":
            continue
        yield {
            "entidade_id": str(b.id),
            "ancora": b.data_fim,
            "nome_peca": f"Retorno ao Brasil (60 dias) — {b.beneficiario_nome or 'bolsista'}",
            "pendencia": (
                "Registrar a data de retorno ao Brasil em até 60 dias do término da bolsa "
                f"(limite {(b.data_retorno_previsto or b.data_fim + timedelta(days=60)).isoformat()})."
            ),
            "extras": _extras_bolsa(db, b),
            "tema_id": str(b.tema_id) if b.tema_id else None,
        }


COLETORES = {
    "DESIGNACAO_MEMBRO": _coletar_designacao,
    "ATUALIZACAO_POS_RETORNO": _coletar_pos_retorno,
    "AFASTAMENTO_COORDENADOR": _coletar_afastamento_coordenador,
    "DESISTENCIA_REDE": _coletar_desistencia_rede,
    "PRESTACAO_CONTAS_REPASSES": _coletar_prestacao_repasses,
    "PRESTACAO_CONTAS_INDIVIDUAL": _coletar_prestacao_individual,
    "SEGURO_SAUDE": _coletar_seguro_saude,
    "CASO_FORTUITO_INTERRUPCAO": _coletar_caso_fortuito,
    "RETORNO_BOLSA": _coletar_retorno_bolsa,
}


def disparar_evento(
    db: Session,
    rede_id: str,
    nome_rede: str,
    evento: EventoRegua,
    ocorrencia: dict[str, Any],
    marco: int,
    *,
    dry_run: bool = False,
) -> dict[str, Any]:
    """Notifica (in-app + e-mail) os destinatários do evento e devolve o registro do alerta."""
    from app.services.email_service import gerar_template_alerta_prazo
    from app.services.notificacao_service import AlvoNotificacao, Mensagem, notificar

    ancora: date = ocorrencia["ancora"]
    link = f"{settings.SITE_URL}/redes/{rede_id}/painel"
    assunto, corpo = gerar_template_alerta_prazo(
        rede_nome=nome_rede,
        nome_peca=ocorrencia["nome_peca"],
        dias_restantes=-marco,
        data_limite=ancora,
        completude_pct=0.0,
        itens_pendentes=[ocorrencia["pendencia"]],
        link_acesso=link,
    )
    enviados = 0
    if not dry_run:
        alvo = AlvoNotificacao(
            rede=rede_id,
            papeis=list(evento.papeis),
            extras=ocorrencia.get("extras") or [],
            tema_id=ocorrencia.get("tema_id"),
        )
        msg = Mensagem(
            tipo=f"regua_{evento.chave.lower()}",
            titulo=ocorrencia["nome_peca"],
            resumo=ocorrencia["pendencia"],
            corpo_html=corpo,
            link=link,
            assunto=assunto,
            meta={"evento": evento.chave, "marco": marco, "base_legal": evento.base_legal},
        )
        try:
            enviados = notificar(db, alvo, msg)
        except Exception as exc:  # não derruba a varredura
            logger.error("[regua] falha ao notificar %s: %s", evento.chave, exc)
    return {
        "rede_id": rede_id,
        "rede_nome": nome_rede,
        "categoria": evento.chave,
        "tipo_relatorio": evento.chave,
        "nome_peca": ocorrencia["nome_peca"],
        "data_limite": ancora.isoformat(),
        "dias_restantes": -marco,
        "itens_pendentes": [ocorrencia["pendencia"]],
        "destinatarios": list(evento.papeis),
        "assunto": assunto,
        "email_enviado": bool(enviados),
        "preview_html": corpo,
    }


def executar_regua(
    db: Session,
    rede_id: str,
    nome_rede: str,
    hoje: date,
    *,
    dry_run: bool = False,
    forcar: bool = False,
) -> list[dict[str, Any]]:
    """Varre os eventos com coletor próprio e dispara os que caem em um marco da régua."""
    alertas: list[dict[str, Any]] = []
    for chave, coletor in COLETORES.items():
        evento = REGUA[chave]
        try:
            ocorrencias = list(coletor(db, rede_id, hoje))
        except Exception as exc:
            logger.warning("[regua] coletor %s falhou em %s: %s", chave, rede_id, exc)
            db.rollback()
            continue
        for oc in ocorrencias:
            marco = marco_atingido(evento, oc["ancora"], hoje)
            if marco is None and forcar:
                marco = (hoje - oc["ancora"]).days
            if marco is None:
                continue
            if (
                not dry_run
                and not forcar
                and not registrar_disparo(db, rede_id, chave, oc["entidade_id"], marco)
            ):
                continue  # marco já avisado
            alertas.append(
                disparar_evento(db, rede_id, nome_rede, evento, oc, marco, dry_run=dry_run)
            )
    return alertas
