# -*- coding: utf-8 -*-
"""
email_service.py — Transporte de e-mail via Gmail API (OAuth2 com refresh token).

Replica mailer.ts: mesmo remetente, mesmo layout em <table>, mesma proteção
contra header injection. Sem SMTP, sem nodemailer.
"""

import base64
import logging
import re
from email.mime.text import MIMEText

from google.oauth2.credentials import Credentials
from googleapiclient.discovery import build

from automacao.core.config import settings

logger = logging.getLogger(__name__)

CONTATO = "global@qaleph.com"

_gmail_service = None


def _get_gmail_service():
    global _gmail_service
    if _gmail_service is not None:
        return _gmail_service

    if not settings.GMAIL_CLIENT_ID or not settings.GMAIL_REFRESH_TOKEN:
        logger.warning("[mailer] Credenciais Gmail não configuradas — e-mails desabilitados.")
        return None

    creds = Credentials(
        token=None,
        refresh_token=settings.GMAIL_REFRESH_TOKEN,
        token_uri="https://oauth2.googleapis.com/token",
        client_id=settings.GMAIL_CLIENT_ID,
        client_secret=settings.GMAIL_CLIENT_SECRET,
    )
    _gmail_service = build("gmail", "v1", credentials=creds, cache_discovery=False)
    return _gmail_service


def _sem_quebra(s: str) -> str:
    """Remove CR/LF — proteção contra header injection."""
    return re.sub(r"[\r\n]+", " ", str(s or "")).strip()


def send_email(to: str, subject: str, html_body: str) -> bool:
    """Envia e-mail HTML via Gmail API. Retorna True se saiu."""
    if not to:
        return False
    try:
        service = _get_gmail_service()
        if service is None:
            logger.warning("[mailer] Gmail não configurado — e-mail descartado para %s", to)
            return False

        to = _sem_quebra(to)
        subject = _sem_quebra(subject)
        from_header = f"{settings.FROM_NAME} <{settings.FROM_EMAIL}>"

        msg = MIMEText(html_body, "html", "utf-8")
        msg["To"] = to
        msg["From"] = from_header
        msg["Subject"] = subject

        raw = base64.urlsafe_b64encode(msg.as_bytes()).decode("ascii")

        service.users().messages().send(
            userId="me",
            body={"raw": raw},
        ).execute()

        logger.info("[mailer] e-mail enviado a %s: %s", to, subject)
        return True
    except Exception as err:
        msg_err = str(err)
        if re.search(r"sendAs|from.*address|not.*authorized|Invalid From|delegation", msg_err, re.I):
            logger.error(
                "[mailer] O remetente %s NÃO está autorizado nesta conta do Gmail. "
                "Vá em Gmail > Configurações > Contas > Enviar e-mail como, "
                "acrescente %s e conclua a verificação. Erro: %s",
                settings.FROM_EMAIL, settings.FROM_EMAIL, msg_err,
            )
            return False
        logger.error("[mailer] falha ao enviar a %s: %s", to, err)
        return False
