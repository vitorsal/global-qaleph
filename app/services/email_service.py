# -*- coding: utf-8 -*-
"""
email_service.py — Serviço assíncrono de e-mail e transporte de notificações (aiosmtplib & Gmail API).
Inclui templates HTML de alta usabilidade para alertas de prazos e pendências CAPES.
"""

import base64
import logging
import re
from email.message import EmailMessage
from email.mime.text import MIMEText
from typing import Any

from google.oauth2.credentials import Credentials
from googleapiclient.discovery import build

from app.core.config import settings


logger = logging.getLogger(__name__)

CONTATO = "global@qaleph.com"
_gmail_service = None


def _get_gmail_service():
    global _gmail_service
    if _gmail_service is not None:
        return _gmail_service

    if not settings.GMAIL_CLIENT_ID or not settings.GMAIL_REFRESH_TOKEN:
        logger.warning("[mailer] Credenciais Gmail não configuradas — fallback habilitado.")
        return None

    try:
        creds = Credentials(
            token=None,
            refresh_token=settings.GMAIL_REFRESH_TOKEN,
            token_uri="https://oauth2.googleapis.com/token",
            client_id=settings.GMAIL_CLIENT_ID,
            client_secret=settings.GMAIL_CLIENT_SECRET,
        )
        _gmail_service = build("gmail", "v1", credentials=creds, cache_discovery=False)
        return _gmail_service
    except Exception as e:
        logger.warning(f"[mailer] Erro ao instanciar Gmail API: {e}")
        return None


def _sem_quebra(s: str) -> str:
    """Remove CR/LF — proteção contra header injection."""
    return re.sub(r"[\r\n]+", " ", str(s or "")).strip()


async def send_email_async(to: str | list[str], subject: str, html_body: str) -> bool:
    """
    Serviço assíncrono para envio de e-mails usando aiosmtplib (com fallback para Gmail API / dev mock).
    Retorna True se enviado com sucesso ou registrado em log de desenvolvimento.
    """
    if not to:
        return False

    destinatarios = [to] if isinstance(to, str) else to
    destinatarios_limpos = [_sem_quebra(e) for e in destinatarios if e and "@" in e]
    if not destinatarios_limpos:
        return False

    assunto_limpo = _sem_quebra(subject)
    from_header = f"{settings.FROM_NAME} <{settings.FROM_EMAIL}>"

    # Tentativa 1: Envio assíncrono via aiosmtplib (SMTP)
    if settings.SMTP_HOST:
        try:
            import aiosmtplib

            msg = EmailMessage()
            msg["From"] = from_header
            msg["To"] = ", ".join(destinatarios_limpos)
            msg["Subject"] = assunto_limpo
            msg.set_content(re.sub(r"<[^>]+>", "", html_body))
            msg.add_alternative(html_body, subtype="html")

            await aiosmtplib.send(
                msg,
                hostname=settings.SMTP_HOST,
                port=settings.SMTP_PORT,
                username=settings.SMTP_USER or None,
                password=settings.SMTP_PASSWORD or None,
                start_tls=settings.SMTP_USE_TLS and not settings.SMTP_USE_SSL,
                use_tls=settings.SMTP_USE_SSL,
                timeout=15,
            )
            logger.info(
                "[aiosmtplib] E-mail assíncrono enviado com sucesso para %s: %s",
                destinatarios_limpos,
                assunto_limpo,
            )
            return True
        except Exception as e:
            logger.warning("[aiosmtplib] Falha no envio via SMTP: %s. Tentando fallback...", e)

    # Tentativa 2: Fallback via Gmail API síncrona
    try:
        service = _get_gmail_service()
        if service is not None:
            for dest in destinatarios_limpos:
                msg_mime = MIMEText(html_body, "html", "utf-8")
                msg_mime["To"] = dest
                msg_mime["From"] = from_header
                msg_mime["Subject"] = assunto_limpo

                raw = base64.urlsafe_b64encode(msg_mime.as_bytes()).decode("ascii")
                service.users().messages().send(userId="me", body={"raw": raw}).execute()
            logger.info(
                "[gmail] E-mails enviados via Gmail API para %s: %s",
                destinatarios_limpos,
                assunto_limpo,
            )
            return True
    except Exception as e:
        logger.warning("[gmail] Falha no fallback Gmail API: %s", e)

    # Modo de Desenvolvimento / Testes: Notificação registrada em log
    logger.info(
        "[mailer-dev] E-mail simulado com sucesso (modo dev):\nPara: %s\nAssunto: %s\nTamanho HTML: %d bytes",
        destinatarios_limpos,
        assunto_limpo,
        len(html_body),
    )
    return True


def send_email(to: str, subject: str, html_body: str) -> bool:
    """Envio síncrono legado para compatibilidade com rotinas síncronas existentes."""
    if not to:
        return False
    try:
        service = _get_gmail_service()
        if service is None:
            logger.info("[mailer] Simulado envio síncrono para %s: %s", to, subject)
            return True

        to = _sem_quebra(to)
        subject = _sem_quebra(subject)
        from_header = f"{settings.FROM_NAME} <{settings.FROM_EMAIL}>"

        msg = MIMEText(html_body, "html", "utf-8")
        msg["To"] = to
        msg["From"] = from_header
        msg["Subject"] = subject

        raw = base64.urlsafe_b64encode(msg.as_bytes()).decode("ascii")
        service.users().messages().send(userId="me", body={"raw": raw}).execute()
        return True
    except Exception as err:
        logger.error("[mailer] Falha no envio síncrono: %s", err)
        return False


# ── Templates HTML de Alta Usabilidade ───────────────────────────────────────


def gerar_template_alerta_prazo(
    rede_nome: str,
    nome_peca: str,
    dias_restantes: int,
    data_limite: str | Any,
    completude_pct: float,
    itens_pendentes: list[str],
    link_acesso: str | None = None,
) -> tuple[str, str]:
    """
    Gera o assunto e o corpo HTML para notificação de proximidade de prazos
    e pendências de preenchimento da prestação de contas CAPES,
    utilizando o template alerta_prazo_capes.html herdado do layout base do sistema.
    """
    from app.services.email_templates import renderizar_alerta_prazo_capes

    return renderizar_alerta_prazo_capes(
        rede_nome=rede_nome,
        nome_peca=nome_peca,
        dias_restantes=dias_restantes,
        data_limite=data_limite,
        completude_pct=completude_pct,
        itens_pendentes=itens_pendentes,
        link_acesso=link_acesso,
    )
