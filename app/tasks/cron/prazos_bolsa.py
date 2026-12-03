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
from datetime import UTC, datetime

from app.core.database import SessionLocal
from app.core.duracao_canonica import sofre_intersticio
from app.services.email_templates import (
    fmt_data,
    grade,
    paragrafo,
    url_modulo,
)
from app.services.notificacao_service import (
    AlvoNotificacao,
    Mensagem,
    get_rede_info,
    notificar,
)
from app.tasks.lib.contexto_db import hoje_sp, redes_ativas


logger = logging.getLogger(__name__)

PRAZO_APOLICE_DIAS = 30
PRAZO_RETORNO_POS_FIM_DIAS = 60
ANTECEDENCIA_RETORNO_MESES = {"doutorado": 6, "mestrado": 4}
SITUACOES_INATIVAS = {"encerrada", "cancelada", "desistencia", "finalizada"}


def _eh_data(v) -> bool:
    return isinstance(v, str) and bool(re.match(r"^\d{4}-\d{2}-\d{2}$", v))


def _dias_entre(de_iso: str, ate_iso: str) -> int:
    try:
        a = datetime.strptime(de_iso, "%Y-%m-%d").replace(tzinfo=UTC)
        b = datetime.strptime(ate_iso, "%Y-%m-%d").replace(tzinfo=UTC)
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

    # Seguro-saúde (D+15/25/30) e retorno 60d pós-bolsa: eventos da régua 4.4
    # (`app.tasks.monitoring.regua_alertas`), sem duplicar o aviso aqui.
    retorno = b.get("data_retorno_brasil")
    defesa = b.get("data_prevista_defesa")
    if _eh_data(defesa) and not _eh_data(retorno):
        nivel = str(b.get("nivel_formacao") or "").lower()
        meses = ANTECEDENCIA_RETORNO_MESES.get(nivel)
        if meses:
            dt_defesa = datetime.strptime(defesa, "%Y-%m-%d").replace(tzinfo=UTC)
            mes = dt_defesa.month - meses
            ano = dt_defesa.year
            while mes < 1:
                mes += 12
                ano -= 1
            limite = f"{ano:04d}-{mes:02d}-{dt_defesa.day:02d}"
            dias = _dias_entre(hoje, limite)
            if dias <= 60:
                fora.append(
                    Pendencia(
                        bolsa=rotulo,
                        quem=quem,
                        prazo=limite,
                        dias=dias,
                        oque=f"Retornar ao Brasil ({meses} meses antes da defesa prevista)",
                    )
                )

    # Regra BOL-005 / F-17: prestação de contas de chegada em 30 dias (data_inicio + 30)
    prazo_chegada = b.get("prazo_pc_chegada")
    if _eh_data(prazo_chegada) and not b.get("chegada_comprovada"):
        dias_chegada = _dias_entre(hoje, prazo_chegada)
        if dias_chegada <= 30:
            fora.append(
                Pendencia(
                    bolsa=rotulo,
                    quem=quem,
                    prazo=prazo_chegada,
                    dias=dias_chegada,
                    oque="Enviar prestação de contas de chegada (30 dias — Portaria 289/2018)",
                )
            )

    # Regra BOL-005: acompanhamento de interstício em curso (considerando adiamento — FIN-29)
    # Interstício vale exclusivamente para bolsas OUT (4.1 A.4); IN nunca é cobrada.
    eh_out = sofre_intersticio(b.get("tipo_fluxo"))
    intersticio_fim = b.get("intersticio_adiado_ate") or b.get("intersticio_fim")
    status_bolsa = str(b.get("status") or b.get("situacao") or "").lower()
    if eh_out and _eh_data(intersticio_fim) and status_bolsa not in SITUACOES_INATIVAS:
        dias_intersticio = _dias_entre(hoje, intersticio_fim)
        if dias_intersticio <= 30:
            fora.append(
                Pendencia(
                    bolsa=rotulo,
                    quem=quem,
                    prazo=intersticio_fim,
                    dias=dias_intersticio,
                    oque="Acompanhar término do período de interstício no Brasil",
                )
            )

    # Regra BOL-005 / F-15: prazo máximo de 60 meses para integralizar o interstício
    intersticio_limite_60m = b.get("intersticio_prazo_limite")
    if (
        eh_out
        and _eh_data(intersticio_limite_60m)
        and status_bolsa not in (SITUACOES_INATIVAS | {"concluida"})
    ):
        dias_limite_60m = _dias_entre(hoje, intersticio_limite_60m)
        if dias_limite_60m <= 30:
            fora.append(
                Pendencia(
                    bolsa=rotulo,
                    quem=quem,
                    prazo=intersticio_limite_60m,
                    dias=dias_limite_60m,
                    oque="Prazo máximo de 60 meses para integralizar o interstício (Portaria 289/2018)",
                )
            )

    return fora


def executar():
    """Entry point chamado pelo scheduler."""
    hoje = hoje_sp()
    db = SessionLocal()
    try:
        for rede in redes_ativas():
            try:
                info = get_rede_info(db, rede)
                sigla = info.get("sigla", rede.upper())

                por_ies: dict[str, list[Pendencia]] = {}

                # Bolsas relacionais (`bolsas_mobilidade`): fim, retorno 60d e interstício
                try:
                    from app.models.mobilidade import BolsaMobilidade

                    bolsas_rel = (
                        db.query(BolsaMobilidade).filter(BolsaMobilidade.rede_id == rede).all()
                    )
                    for br in bolsas_rel:
                        st = str(getattr(br, "status", "") or "").lower()
                        if st in SITUACOES_INATIVAS:
                            continue
                        dados_rel = {
                            "beneficiario_nome": getattr(br, "beneficiario_nome", None),
                            "tipo": getattr(br, "modalidade", None) or "bolsa",
                            "status": st,
                            "data_fim": br.data_fim.isoformat()
                            if getattr(br, "data_fim", None)
                            else None,
                            "data_retorno_previsto": (
                                br.data_retorno_previsto.isoformat()
                                if getattr(br, "data_retorno_previsto", None)
                                else None
                            ),
                            "situacao_retorno": getattr(br, "situacao_retorno", None),
                            "data_retorno_brasil": (
                                br.data_retorno_brasil.isoformat()
                                if getattr(br, "data_retorno_brasil", None)
                                else None
                            ),
                            "intersticio_fim": (
                                br.intersticio_fim.isoformat()
                                if getattr(br, "intersticio_fim", None)
                                else None
                            ),
                            "intersticio_adiado_ate": (
                                br.intersticio_adiado_ate.isoformat()
                                if getattr(br, "intersticio_adiado_ate", None)
                                else None
                            ),
                            "prazo_pc_chegada": (
                                br.prazo_pc_chegada.isoformat()
                                if getattr(br, "prazo_pc_chegada", None)
                                else None
                            ),
                            "intersticio_prazo_limite": (
                                br.intersticio_prazo_limite.isoformat()
                                if getattr(br, "intersticio_prazo_limite", None)
                                else None
                            ),
                            "tipo_fluxo": getattr(br, "tipo_fluxo", None),
                            "ies": getattr(br, "instituicao_id", None) or "",
                        }
                        p_rel = pendencias_da_bolsa(dados_rel, hoje)
                        if p_rel:
                            ies_rel = str(dados_rel.get("ies") or "")
                            por_ies.setdefault(ies_rel, []).extend(p_rel)
                except Exception as exc:
                    logger.debug("[prazos_bolsa] Falha ao consultar bolsas_mobilidade: %s", exc)

                if not por_ies:
                    continue

                for ies, pendencias in por_ies.items():
                    vencidas = [p for p in pendencias if p.dias < 0]
                    notificar(
                        db,
                        AlvoNotificacao(
                            rede=rede, papeis=["comite_administrativo", "comite_gestor"]
                        ),
                        Mensagem(
                            tipo="prazo_bolsa",
                            titulo="Prazo de bolsa VENCIDO"
                            if vencidas
                            else "Prazo de bolsa a vencer",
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
                                            p.quem,
                                            p.bolsa,
                                            p.oque,
                                            fmt_data(p.prazo),
                                            f"vencido há {-p.dias} dia(s)"
                                            if p.dias < 0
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
