# -*- coding: utf-8 -*-
"""Régua de alertas por evento (matriz 4.4) com trava de deduplicação por marco.

Cada evento tem seus próprios deslocamentos (D±n relativos à âncora do evento) e
destinatários. O disparo é registrado em `alertas_regua_disparos`; reexecuções no mesmo
dia (ou do marco já avisado) não duplicam o aviso.
"""

from __future__ import annotations

import logging
from dataclasses import dataclass
from datetime import date, timedelta
from typing import Any

from sqlalchemy import func
from sqlalchemy.dialects.postgresql import insert as pg_insert
from sqlalchemy.orm import Session

from app.core.config import settings
from app.models.regua_alerta import AlertaReguaDisparo

logger = logging.getLogger(__name__)

# `None` em `offsets` = alerta diário a partir da âncora (D+0 em diante) até a resolução.


@dataclass(frozen=True)
class EventoRegua:
    chave: str
    titulo: str
    base_legal: str
    ancora: str
    offsets: tuple[int, ...] | None
    papeis: tuple[str, ...]


CG, CA, CT = "comite_gestor", "comite_administrativo", "coord_tema"

REGUA: dict[str, EventoRegua] = {
    e.chave: e
    for e in (
        EventoRegua("DESIGNACAO_MEMBRO", "Documento de designação de membro", "Form 10.8",
                    "cadastro do membro", (1, 3), (CA,)),
        EventoRegua("ATUALIZACAO_POS_RETORNO", "Atualização cadastral pós-retorno (OUT)",
                    "Anexo XI, Cl. 6ª, XXV", "retorno ao Brasil", (5, 10), (CA,)),
        EventoRegua("AFASTAMENTO_COORDENADOR", "Afastamento/impedimento de coordenador de projeto",
                    "Anexo X, Cl. 8ª", "data da ocorrência", None, (CG, CA)),
        EventoRegua("DESISTENCIA_REDE", "Desistência formal da Rede", "Edital 25.4",
                    "fim dos 30 dias do Termo de Outorga", (-10, -3), (CG,)),
        EventoRegua("SEGURO_SAUDE", "Apólice de seguro-saúde", "Anexos XI e XII",
                    "chegada ao destino", (15, 25, 30), (CT, CA)),
        EventoRegua("VIAGEM_FORA_DO_PLANO", "Viagem/afastamento fora do plano", "Anexos XI e XII",
                    "envio do Form 9.12", (0,), (CT, CA)),
        EventoRegua("CASO_FORTUITO_INTERRUPCAO", "Caso fortuito, força maior ou interrupção",
                    "Anexos X, XI e XII", "data da ocorrência", (15, 25, 30), (CT, CA)),
        EventoRegua("RELATORIO_FINAL_PROJETO", "Relatório final de projeto", "Portaria 08/2018",
                    "prazo do relatório", (-15, -5, 1), (CT, CA)),
        EventoRegua("PRESTACAO_CONTAS_INDIVIDUAL", "Prestação de contas individual", "Portaria 37/2026",
                    "término da ação", (1, 15, 25, 30), (CA,)),
        EventoRegua("ATA_PRIMEIRA_REUNIAO", "Ata da 1ª reunião do Comitê Gestor", "Edital 25.3",
                    "prazo de 60 dias do Termo", (-30, -15, -5, 1), (CG, CA)),
        EventoRegua("RETORNO_BOLSA", "Retorno ao Brasil / país de origem", "Anexos XI e XII",
                    "fim da bolsa", (-30, 30, 45, 60), (CT, CA)),
        EventoRegua("RELATORIO_ANUAL_INTERMEDIARIA", "Relatórios anuais e Avaliação Intermediária",
                    "Edital 27.3, I e II", "fim do ano de vigência", (-60, -30, -10), (CG, CA, CT)),
        EventoRegua("AVALIACAO_FINAL", "Avaliação Final da Rede", "Edital 27.3, III",
                    "prazo de 90 dias pós-vigência", (-60, -30, -10), (CG, CA)),
        EventoRegua("PRESTACAO_CONTAS_REPASSES", "Prestação de contas de repasses", "Portaria 37/2026",
                    "fim do instrumento", (-60, -30, -15, 1), (CA,)),
    )
}

# Marco de governança → evento da régua (offsets relativos a `data_limite_capes`).
EVENTO_POR_MARCO = {
    "RELATORIO_ANO_1": "RELATORIO_ANUAL_INTERMEDIARIA",
    "AVALIACAO_INTERMEDIARIA_ANO_2": "RELATORIO_ANUAL_INTERMEDIARIA",
    "RELATORIO_ANO_3": "RELATORIO_ANUAL_INTERMEDIARIA",
    "AVALIACAO_FINAL_ANO_5": "AVALIACAO_FINAL",
    "ATA_INICIAL_60_DIAS": "ATA_PRIMEIRA_REUNIAO",
    "RELATORIO_FINAL_PROJETO_30_DIAS": "RELATORIO_FINAL_PROJETO",
    "PRESTACAO_CONTAS_ANUAL": "PRESTACAO_CONTAS_REPASSES",
    "PRESTACAO_CONTAS_FINAL": "PRESTACAO_CONTAS_REPASSES",
    "DESISTENCIA_30_DIAS": "DESISTENCIA_REDE",
}
JANELAS_PADRAO = (-30, -15, -7)  # fallback para marcos sem evento próprio


def offsets_do_marco(tipo_marco: str) -> tuple[int, ...]:
    ev = REGUA.get(EVENTO_POR_MARCO.get(tipo_marco, ""))
    return ev.offsets if ev and ev.offsets else JANELAS_PADRAO


def marco_atingido(evento: EventoRegua | tuple[int, ...] | None, ancora: date, hoje: date) -> int | None:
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
            "extras": [{"email": ben.email}] if ben.email else [],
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
        func.lower(func.coalesce(TermoOutorga.status, "vigente")).notin_(("desistencia", "cancelado")),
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
    from app.models.onda0_entidades import RepasseRecurso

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
            "extras": [],
            "tema_id": str(r.tema_id) if r.tema_id else None,
        }


COLETORES = {
    "DESIGNACAO_MEMBRO": _coletar_designacao,
    "ATUALIZACAO_POS_RETORNO": _coletar_pos_retorno,
    "AFASTAMENTO_COORDENADOR": _coletar_afastamento_coordenador,
    "DESISTENCIA_REDE": _coletar_desistencia_rede,
    "PRESTACAO_CONTAS_REPASSES": _coletar_prestacao_repasses,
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
            if not dry_run and not forcar and not registrar_disparo(
                db, rede_id, chave, oc["entidade_id"], marco
            ):
                continue  # marco já avisado
            alertas.append(disparar_evento(db, rede_id, nome_rede, evento, oc, marco, dry_run=dry_run))
    return alertas
