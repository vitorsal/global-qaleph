# -*- coding: utf-8 -*-
"""
chamado_hooks.py — Notifica quando um chamado é resolvido.

Equivalente a onChamadoResolvido.ts.
Registrado via core/events.on("chamados", ...).
"""

import json
import logging
from typing import Optional

from sqlalchemy import text
from sqlalchemy.orm import Session

from automacao.services.notificacao_service import (
    AlvoNotificacao, Mensagem, notificar,
)
from automacao.services.email_templates import (
    esc, paragrafo, paragrafo_html, tabela, url_modulo,
)

logger = logging.getLogger(__name__)


def on_chamado_resolvido(db: Session, _rede: str, chamado_id: str,
                         antes: Optional[dict], depois: Optional[dict]) -> None:
    if not depois:
        return

    era_aberto = str((antes or {}).get("status", "")) == "aberto"
    agora_resolvido = str(depois.get("status", "")) == "resolvido"
    if not era_aberto or not agora_resolvido:
        return

    if depois.get("avisado_em"):
        return

    uid_autor = str(depois.get("criadoPor") or depois.get("uid") or "").strip()
    email_autor = str(depois.get("email") or "").strip()
    nome_autor = str(depois.get("nome") or email_autor or uid_autor).strip()
    assunto_chamado = str(depois.get("assunto") or depois.get("titulo") or "").strip()
    resposta = str(depois.get("resposta") or "").strip()
    rede = str(depois.get("rede") or "").strip()
    link = url_modulo(rede, "capes-chamados", {"chamado": chamado_id}) if rede else ""

    corpo = (
        paragrafo("Seu chamado foi analisado e marcado como resolvido.")
        + tabela([
            ("Chamado", chamado_id),
            ("Assunto", assunto_chamado or "—"),
        ])
    )
    if resposta:
        from automacao.services.email_templates import destaque
        corpo += destaque("Resposta da equipe", paragrafo(resposta))
    corpo += paragrafo("Se o problema persistir, reabra o chamado pelo sistema.")

    extras = []
    if uid_autor or email_autor:
        extras.append({"uid": uid_autor or None, "nome": nome_autor, "email": email_autor})

    notificar(
        db,
        AlvoNotificacao(rede=rede or "__global__", extras=extras),
        Mensagem(
            tipo="chamado_resolvido",
            titulo="Chamado resolvido",
            assunto=f"Chamado #{chamado_id} resolvido",
            resumo=f"Seu chamado #{chamado_id} foi resolvido.",
            corpo_html=corpo,
            link=link,
            meta={"chamado_id": chamado_id},
        ),
    )

    try:
        from datetime import datetime, timezone
        agora = datetime.now(timezone.utc).isoformat()
        db.execute(
            text(
                "UPDATE colecoes_documentos SET dados = jsonb_set(dados, '{avisado_em}', CAST(:ts AS jsonb)), "
                "atualizado_em = NOW() "
                "WHERE colecao = 'chamados' AND doc_id = :id"
            ),
            {"id": chamado_id, "ts": json.dumps(agora)},
        )
        db.commit()
    except Exception:
        logger.error("[chamado] avisado_em não gravado para %s", chamado_id, exc_info=True)
        db.rollback()
