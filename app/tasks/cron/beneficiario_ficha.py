# -*- coding: utf-8 -*-
"""
beneficiario_ficha.py — Lembra o beneficiário de completar a ficha.

Equivalente a lembrarBeneficiarioDaFicha (onSchedule) em notificarCadastros.ts.
Horário: terça-feira 10:00 BRT (13:00 UTC).

Usa sendEmail direto, NÃO notificar(): beneficiário não é membro da rede.
"""

import logging

from sqlalchemy import text

from app.core.database import SessionLocal
from app.services.email_service import send_email
from app.services.email_templates import (
    build_html,
    com_rede,
    destaque,
    paragrafo,
    url_modulo,
)
from app.services.notificacao_service import beneficiario_eh_inbound, get_rede_info
from app.tasks.lib.contexto_db import redes_ativas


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
                        "SELECT id, email, nome FROM beneficiarios "
                        "WHERE rede_id = :r AND cadastro_completo IS NOT TRUE"
                    ),
                    {"r": rede},
                ).fetchall()

                enviados = 0
                for ben_id, email_b, nome_b in rows:
                    dados = {"email": email_b, "nome": nome_b}
                    email = str(dados.get("email") or "").strip()
                    if not email:
                        continue

                    eh_inbound = beneficiario_eh_inbound(
                        db, rede, beneficiario_id=ben_id, email=email
                    )
                    nome = dados.get("nome")
                    primeiro = str(nome).split(" ")[0] if nome else ""
                    saudacao = f"{primeiro}, v" if primeiro else "V"
                    url = url_modulo(rede, "meus-dados")
                    assunto_f = f"Complete o seu cadastro — Rede {sigla}"
                    titulo_f = "Complete o seu cadastro"
                    corpo_f = (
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
                        )
                    )
                    if eh_inbound:
                        saudacao_en = f"{primeiro}, you" if primeiro else "You"
                        assunto_f += f" / Complete your registration — {sigla}"
                        titulo_f += " / Complete your registration"
                        corpo_f += (
                            '<hr style="border:none;border-top:1px solid #d9d9d9;margin:28px 0;">'
                            + paragrafo(
                                f"{saudacao_en} have been registered as a beneficiary in "
                                f"{nome_rede} (CAPES-Global.edu program)."
                            )
                            + destaque(
                                "How to sign in",
                                f"<p style='margin:0'>Open the link below and sign in using "
                                f"this same e-mail address ({email}).</p>",
                                "ok",
                            )
                            + paragrafo(
                                "There you can view your record and follow requests submitted in your name."
                            )
                        )

                    send_email(
                        email,
                        assunto_f,
                        build_html(titulo_f, corpo_f, url, bilingue=eh_inbound),
                    )
                    enviados += 1

                if enviados:
                    logger.info("[beneficiario] %s: %d ficha(s) incompleta(s)", rede, enviados)
            except Exception:
                logger.error("[beneficiario] falha em %s", rede, exc_info=True)
    finally:
        db.close()
