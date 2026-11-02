# -*- coding: utf-8 -*-
"""
beneficiario_ficha.py — Lembra o beneficiário de completar a ficha.

Equivalente a lembrarBeneficiarioDaFicha (onSchedule) em notificarCadastros.ts.
Horário: terça-feira 10:00 BRT (13:00 UTC).

Usa sendEmail direto, NÃO notificar(): beneficiário não é membro da rede.
"""

import logging

from sqlalchemy import text

from automacao.core.database import SessionLocal
from automacao.tasks.lib.contexto_db import redes_ativas
from automacao.services.email_service import send_email
from automacao.services.email_templates import (
    build_html, com_rede, destaque, paragrafo, url_modulo,
)
from automacao.services.notificacao_service import get_rede_info

logger = logging.getLogger(__name__)


def executar():
    """Entry point chamado pelo scheduler."""
    db = SessionLocal()
    try:
        for rede in redes_ativas():
            try:
                info = get_rede_info(db, rede)
                sigla = info.get("sigla", rede.upper())
                nome_rede = info.get("nome") or rede

                rows = db.execute(
                    text(
                        "SELECT doc_id, dados FROM colecoes_documentos "
                        "WHERE rede_id = :r AND colecao = 'beneficiarios' "
                        "AND (dados->>'cadastro_completo')::boolean IS NOT TRUE"
                    ),
                    {"r": rede},
                ).fetchall()

                enviados = 0
                for _, dados in rows:
                    if not isinstance(dados, dict):
                        continue
                    email = str(dados.get("email") or "").strip()
                    if not email:
                        continue

                    nome = dados.get("nome")
                    primeiro = str(nome).split(" ")[0] if nome else ""
                    saudacao = f"{primeiro}, v" if primeiro else "V"
                    url = url_modulo(rede, "meus-dados")

                    send_email(
                        email,
                        f"Complete o seu cadastro — Rede {sigla}",
                        build_html(
                            "Complete o seu cadastro",
                            paragrafo(
                                f"{saudacao}ocê foi cadastrado como beneficiário "
                                f"na {com_rede(nome_rede)}, do programa CAPES-Global.edu, "
                                "por quem coordena o seu tema ou projeto."
                            )
                            + paragrafo(
                                "Faltam dados que só você pode informar. Alguns são exigidos na "
                                "prestação de contas; os de diversidade são opcionais, e existem "
                                "porque o programa mede inclusão — você declara só o que quiser."
                            )
                            + destaque(
                                "Como entrar",
                                f"<p style='margin:0'>Abra o endereço abaixo e peça o link de "
                                f"acesso para este mesmo e-mail ({email}). Não há senha.</p>",
                                "ok",
                            )
                            + paragrafo(
                                "Lá você vê a sua ficha e acompanha os pedidos feitos em seu "
                                "nome. Pedir é de quem coordena; aprovar é do Comitê "
                                "Administrativo."
                            ),
                            url,
                        ),
                    )
                    enviados += 1

                if enviados:
                    logger.info("[beneficiario] %s: %d ficha(s) incompleta(s)", rede, enviados)
            except Exception:
                logger.error("[beneficiario] falha em %s", rede, exc_info=True)
    finally:
        db.close()
