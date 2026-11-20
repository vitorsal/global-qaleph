# -*- coding: utf-8 -*-
"""
chamado_hooks.py — Notifica quando um chamado é resolvido.

Equivalente a onChamadoResolvido.ts.
Registrado via core/events.on("chamados", ...).
"""

import logging
from datetime import UTC

from sqlalchemy.orm import Session

from app.services.email_templates import (
    paragrafo,
    tabela,
    url_modulo,
)
from app.services.notificacao_service import (
    AlvoNotificacao,
    Mensagem,
    notificar,
)


logger = logging.getLogger(__name__)


def on_chamado_resolvido(
    db: Session, _rede: str, chamado_id: str, antes: dict | None, depois: dict | None
) -> None:
    if not depois:
        return

    era_aberto = (
        str((antes or {}).get("situacao") or (antes or {}).get("status") or "") != "resolvido"
    )
    agora_resolvido = str(depois.get("situacao") or depois.get("status") or "") == "resolvido"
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

    corpo = paragrafo("Seu chamado foi analisado e marcado como resolvido.") + tabela(
        [
            ("Chamado", chamado_id),
            ("Assunto", assunto_chamado or "—"),
        ]
    )
    if resposta:
        from app.services.email_templates import destaque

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
        import uuid as _uuid
        from datetime import datetime

        from app.models.plataforma import Chamado

        db.query(Chamado).filter(Chamado.id == _uuid.UUID(str(chamado_id))).update(
            {"avisado_em": datetime.now(UTC)}, synchronize_session=False
        )
        db.commit()
    except Exception:
        logger.error("[chamado] avisado_em não gravado para %s", chamado_id, exc_info=True)
        db.rollback()
