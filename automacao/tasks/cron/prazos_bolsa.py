# -*- coding: utf-8 -*-
"""
prazos_bolsa.py — Avisa prazos do termo de outorga que geram devolução.

Equivalente a prazosDaBolsa (onSchedule) em notificarCadastros.ts.
Horário: diário 08:00 BRT (11:00 UTC).

Dois prazos: apólice de seguro-saúde em 30 dias da chegada, e retorno
ao Brasil com antecedência da defesa (6 meses doutorado, 4 mestrado).
"""

import logging
import re
from dataclasses import dataclass
from datetime import datetime, timedelta, timezone

from sqlalchemy import text

from automacao.core.database import SessionLocal
from automacao.tasks.lib.contexto_db import redes_ativas
from automacao.services.notificacao_service import (
    AlvoNotificacao, Mensagem, notificar, get_rede_info,
)
from automacao.services.email_templates import (
    fmt_data, grade, paragrafo, url_modulo,
)

logger = logging.getLogger(__name__)

PRAZO_APOLICE_DIAS = 30
ANTECEDENCIA_RETORNO_MESES = {"doutorado": 6, "mestrado": 4}
SITUACOES_INATIVAS = {"encerrada", "cancelada", "desistencia"}


def _hoje_sp() -> str:
    from zoneinfo import ZoneInfo
    return datetime.now(ZoneInfo("America/Sao_Paulo")).strftime("%Y-%m-%d")


def _eh_data(v) -> bool:
    return isinstance(v, str) and bool(re.match(r"^\d{4}-\d{2}-\d{2}$", v))


def _dias_entre(de_iso: str, ate_iso: str) -> int:
    try:
        a = datetime.strptime(de_iso, "%Y-%m-%d").replace(tzinfo=timezone.utc)
        b = datetime.strptime(ate_iso, "%Y-%m-%d").replace(tzinfo=timezone.utc)
        return (b - a).days
    except (ValueError, TypeError):
        return 999999


@dataclass
class Pendencia:
    bolsa: str
    quem: str
    oque: str
    prazo: str
    dias: int


def pendencias_da_bolsa(b: dict, hoje: str) -> list[Pendencia]:
    fora: list[Pendencia] = []
    quem = str(b.get("beneficiario_nome") or b.get("beneficiario_id") or "bolsista")
    rotulo = str(b.get("tipo") or "bolsa")

    seguro = b.get("seguro_saude") or {}
    chegada = b.get("data_chegada_destino")
    if _eh_data(chegada) and not (isinstance(seguro, dict) and seguro.get("comprovante_arquivo")):
        dt_chegada = datetime.strptime(chegada, "%Y-%m-%d").replace(tzinfo=timezone.utc)
        limite = (dt_chegada + timedelta(days=PRAZO_APOLICE_DIAS)).strftime("%Y-%m-%d")
        dias = _dias_entre(hoje, limite)
        if dias <= 10:
            fora.append(Pendencia(
                bolsa=rotulo, quem=quem, prazo=limite, dias=dias,
                oque="Enviar o comprovante da apólice de seguro-saúde",
            ))

    defesa = b.get("data_prevista_defesa")
    retorno = b.get("data_retorno_brasil")
    if _eh_data(defesa) and not _eh_data(retorno):
        nivel = str(b.get("nivel_formacao") or "").lower()
        meses = ANTECEDENCIA_RETORNO_MESES.get(nivel)
        if meses:
            dt_defesa = datetime.strptime(defesa, "%Y-%m-%d").replace(tzinfo=timezone.utc)
            mes = dt_defesa.month - meses
            ano = dt_defesa.year
            while mes < 1:
                mes += 12
                ano -= 1
            limite = f"{ano:04d}-{mes:02d}-{dt_defesa.day:02d}"
            dias = _dias_entre(hoje, limite)
            if dias <= 60:
                fora.append(Pendencia(
                    bolsa=rotulo, quem=quem, prazo=limite, dias=dias,
                    oque=f"Retornar ao Brasil ({meses} meses antes da defesa prevista)",
                ))
    return fora


def executar():
    """Entry point chamado pelo scheduler."""
    hoje = _hoje_sp()
    db = SessionLocal()
    try:
        for rede in redes_ativas():
            try:
                info = get_rede_info(db, rede)
                sigla = info.get("sigla", rede.upper())

                rows = db.execute(
                    text(
                        "SELECT doc_id, dados FROM colecoes_documentos "
                        "WHERE rede_id = :r AND colecao = 'bolsas'"
                    ),
                    {"r": rede},
                ).fetchall()

                por_ies: dict[str, list[Pendencia]] = {}
                for _, dados in rows:
                    if not isinstance(dados, dict):
                        continue
                    if str(dados.get("situacao", "")) in SITUACOES_INATIVAS:
                        continue
                    p = pendencias_da_bolsa(dados, hoje)
                    if not p:
                        continue
                    ies = str(dados.get("ies") or "")
                    por_ies.setdefault(ies, []).extend(p)

                if not por_ies:
                    continue

                for ies, pendencias in por_ies.items():
                    vencidas = [p for p in pendencias if p.dias < 0]
                    notificar(
                        db,
                        AlvoNotificacao(rede=rede, papeis=["comite_administrativo", "comite_gestor"]),
                        Mensagem(
                            tipo="prazo_bolsa",
                            titulo="Prazo de bolsa VENCIDO" if vencidas else "Prazo de bolsa a vencer",
                            assunto=(
                                f"{len(pendencias)} prazo(s) de bolsa"
                                + (f" — {ies}" if ies else "")
                                + f" — Rede {sigla}"
                            ),
                            resumo=f"{len(pendencias)} prazo(s) de bolsa exigem providência.",
                            corpo_html=(
                                paragrafo(
                                    "Estes prazos vêm do termo de outorga e têm consequência "
                                    "financeira: a apólice em atraso suspende o pagamento, e o "
                                    "retorno fora do prazo gera devolução proporcional."
                                )
                                + grade(
                                    ["Bolsista", "Modalidade", "O que fazer", "Até", "Situação"],
                                    [
                                        [
                                            p.quem, p.bolsa, p.oque, fmt_data(p.prazo),
                                            f"vencido há {-p.dias} dia(s)" if p.dias < 0
                                            else f"faltam {p.dias} dia(s)",
                                        ]
                                        for p in pendencias
                                    ],
                                )
                            ),
                            link=url_modulo(rede, "mobilidade"),
                        ),
                    )
            except Exception:
                logger.error("[prazos-bolsa] falha em %s", rede, exc_info=True)
    finally:
        db.close()
