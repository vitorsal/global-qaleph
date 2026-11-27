# -*- coding: utf-8 -*-
"""
contrato_vencer.py — Avisa quando o contrato de uma rede está para vencer.

Equivalente a avisarContratoAVencer (onSchedule) em notificarCadastros.ts.
Horário: diário 07:00 BRT (10:00 UTC).

Avisa faltando 30, 15, 7 e 1 dia — e no dia da suspensão.
"""

import logging
import re
from datetime import UTC, datetime
from typing import Any

from sqlalchemy import text

from app.core.database import SessionLocal
from app.services.email_templates import destaque, paragrafo, url_modulo
from app.services.notificacao_service import (
    AlvoNotificacao,
    Mensagem,
    get_rede_info,
    notificar,
)
from app.tasks.lib.contexto_db import hoje_sp


logger = logging.getLogger(__name__)

MARCOS_CONTRATO = {30, 15, 7, 1, 0}


def _dias_de_contrato(contrato_fim: Any, hoje: str) -> int | None:
    if not contrato_fim:
        return None
    fim_iso = (
        contrato_fim.isoformat()[:10]
        if hasattr(contrato_fim, "isoformat")
        else str(contrato_fim)[:10]
    )
    if not re.match(r"^\d{4}-\d{2}-\d{2}$", fim_iso):
        return None
    try:
        diff = datetime.strptime(fim_iso, "%Y-%m-%d").replace(tzinfo=UTC) - datetime.strptime(
            hoje, "%Y-%m-%d"
        ).replace(tzinfo=UTC)
        return diff.days
    except (ValueError, TypeError):
        return None


def executar():
    """Entry point chamado pelo scheduler."""
    hoje = hoje_sp()
    db = SessionLocal()
    try:
        rows = db.execute(
            text("SELECT id, contrato_fim FROM redes WHERE contrato_fim IS NOT NULL")
        ).fetchall()
        for rede_id, contrato_fim in rows:
            try:
                dias = _dias_de_contrato(contrato_fim, hoje)
                if dias is None:
                    continue
                if dias not in MARCOS_CONTRATO:
                    continue

                info = get_rede_info(db, rede_id)
                sigla = info.get("sigla", rede_id.upper())
                suspendeu = dias <= 0
                fim = contrato_fim.isoformat()[:10] if hasattr(contrato_fim, "isoformat") else str(contrato_fim)[:10]

                if suspendeu:
                    titulo = "Acesso suspenso — contrato vencido"
                    assunto = f"Acesso suspenso — Rede {sigla}"
                    resumo = "O acesso ao sistema está suspenso até a renovação."
                    corpo = (
                        destaque(
                            "O acesso está suspenso",
                            f"<p style='margin:0'>O contrato venceu em {fim} e o "
                            "acesso ao sistema foi suspenso.</p>",
                            "alerta",
                        )
                        + paragrafo(
                            "Nada foi apagado. Os dados da Rede continuam inteiros, no "
                            "mesmo lugar: o que parou foi o acesso. Assim que o contrato "
                            "for renovado, tudo volta como estava, sem restaurar nada e "
                            "sem recadastrar ninguém."
                        )
                        + paragrafo("Para renovar, fale com contato@qaleph.com.")
                    )
                else:
                    titulo = f"Contrato vence em {dias} dia(s)"
                    assunto = f"Contrato vence em {dias} dia(s) — Rede {sigla}"
                    resumo = f"O contrato do sistema vence em {dias} dia(s)."
                    tom = "alerta" if dias <= 7 else "aviso"
                    corpo = (
                        destaque(
                            f"Faltam {dias} dia(s)",
                            f"<p style='margin:0'>O contrato do sistema vence em {fim}. "
                            "Um dia depois disso o acesso é suspenso.</p>",
                            tom,
                        )
                        + paragrafo(
                            "Suspensão não apaga nada: os dados da Rede continuam "
                            "inteiros, e o acesso volta assim que o contrato for "
                            "renovado. Mas enquanto durar, ninguém da Rede consegue "
                            "abrir o sistema — inclusive para prestar contas à CAPES."
                        )
                        + paragrafo("Para renovar, fale com contato@qaleph.com.")
                    )

                notificar(
                    db,
                    AlvoNotificacao(
                        rede=rede_id, papeis=["comite_administrativo", "comite_gestor"]
                    ),
                    Mensagem(
                        tipo="contrato_a_vencer",
                        titulo=titulo,
                        assunto=assunto,
                        resumo=resumo,
                        corpo_html=corpo,
                        link=url_modulo(rede_id, "painel"),
                    ),
                )
                logger.info("[contrato] %s: aviso de %d dia(s)", rede_id, dias)
            except Exception:
                logger.error("[contrato] falha em %s", rede_id, exc_info=True)
    finally:
        db.close()
