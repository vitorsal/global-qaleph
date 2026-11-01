# -*- coding: utf-8 -*-
"""
email_service.py — Serviço assíncrono de e-mail e transporte de notificações (aiosmtplib & Gmail API).
Inclui templates HTML de alta usabilidade para alertas de prazos e pendências CAPES.
"""

import base64
import logging
import re
from typing import List, Union, Tuple, Optional, Any
from email.message import EmailMessage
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


async def send_email_async(to: Union[str, List[str]], subject: str, html_body: str) -> bool:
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
            logger.info("[aiosmtplib] E-mail assíncrono enviado com sucesso para %s: %s", destinatarios_limpos, assunto_limpo)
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
            logger.info("[gmail] E-mails enviados via Gmail API para %s: %s", destinatarios_limpos, assunto_limpo)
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
    data_limite: Union[str, Any],
    completude_pct: float,
    itens_pendentes: List[str],
    link_acesso: Optional[str] = None,
) -> Tuple[str, str]:
    """
    Gera o assunto e o corpo HTML para notificação de proximidade de prazos
    e pendências de preenchimento da prestação de contas CAPES.
    """
    assunto = f"ALERTA CAPES: Prazo próximo para {nome_peca}"

    # Cor do cabeçalho conforme urgência
    if dias_restantes <= 7:
        cor_destaque = "#B71C1C"  # Vermelho crítico
        rotulo_urgencia = f"URGENTE: Restam apenas {dias_restantes} dia(s)"
    elif dias_restantes <= 15:
        cor_destaque = "#E65100"  # Laranja alerta
        rotulo_urgencia = f"ATENÇÃO: Restam {dias_restantes} dias"
    else:
        cor_destaque = "#0D47A1"  # Azul informativo
        rotulo_urgencia = f"AVISO PREVENTIVO: Restam {dias_restantes} dias"

    # Formatação de data limite
    data_formatada = str(data_limite)
    if hasattr(data_limite, "strftime"):
        data_formatada = data_limite.strftime("%d/%m/%Y")

    url_botao = link_acesso or f"{settings.SITE_URL}/relatorios"

    # Construção da lista de pendências
    bloco_pendencias = ""
    if completude_pct < 100.0 and itens_pendentes:
        itens_html = "".join(
            f"<li style='margin-bottom: 6px; color: #374151;'><strong>{p}</strong></li>"
            for p in itens_pendentes
        )
        bloco_pendencias = f"""
        <div style="background-color: #FFF3E0; border-left: 4px solid #F57C00; padding: 16px; margin: 20px 0; border-radius: 4px;">
            <p style="margin: 0 0 10px 0; font-weight: bold; color: #E65100; font-size: 15px;">
                ⚠️ Seções e Campos Obrigatórios Não Preenchidos:
            </p>
            <ul style="margin: 0; padding-left: 20px; font-size: 14px;">
                {itens_html}
            </ul>
            <p style="margin: 12px 0 0 0; font-size: 13px; color: #795548; font-style: italic;">
                * Conforme Edital CAPES, relatórios incompletos não são homologados e sujeitam o projeto à suspensão temporária de desembolsos.
            </p>
        </div>
        """
    elif completude_pct >= 100.0:
        bloco_pendencias = """
        <div style="background-color: #E8F5E9; border-left: 4px solid #4CAF50; padding: 14px; margin: 20px 0; border-radius: 4px;">
            <p style="margin: 0; color: #2E7D32; font-weight: bold; font-size: 14px;">
                ✅ Todos os requisitos e campos obrigatórios já foram informados no sistema. Revise os dados e providencie a homologação institucional.
            </p>
        </div>
        """

    cor_barra = "#4CAF50" if completude_pct >= 80.0 else "#FF9800" if completude_pct >= 40.0 else "#F44336"

    html = f"""<!DOCTYPE html>
<html lang="pt-BR">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>{assunto}</title>
</head>
<body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; background-color: #F4F6F8; margin: 0; padding: 24px; color: #212121;">
    <table align="center" width="100%" cellpadding="0" cellspacing="0" style="max-width: 640px; background-color: #FFFFFF; border-radius: 8px; overflow: hidden; box-shadow: 0 4px 12px rgba(0,0,0,0.08);">
        <!-- Cabeçalho -->
        <tr>
            <td style="background-color: {cor_destaque}; padding: 24px 32px; color: #FFFFFF;">
                <p style="margin: 0; text-transform: uppercase; letter-spacing: 1.5px; font-size: 12px; font-weight: 600; opacity: 0.9;">
                    CAPES Global.edu — Prestação de Contas
                </p>
                <h1 style="margin: 8px 0 0 0; font-size: 22px; line-height: 1.3; font-weight: 700;">
                    {rotulo_urgencia}
                </h1>
            </td>
        </tr>

        <!-- Conteúdo Principal -->
        <tr>
            <td style="padding: 32px;">
                <p style="font-size: 15px; line-height: 1.6; margin-top: 0; color: #424242;">
                    Prezado(a) Membro dos Comitês Gestor e Administrativo da Rede <strong>{rede_nome}</strong>,
                </p>
                <p style="font-size: 15px; line-height: 1.6; color: #424242;">
                    Informamos que o prazo regulamentar para a entrega e homologação da seguinte peça de prestação de contas está próximo do vencimento:
                </p>

                <!-- Card de Informações da Peça -->
                <table width="100%" cellpadding="12" cellspacing="0" style="background-color: #F8FAFC; border: 1px solid #E2E8F0; border-radius: 6px; margin: 16px 0;">
                    <tr>
                        <td style="border-bottom: 1px solid #E2E8F0; font-size: 14px; color: #64748B; width: 35%;">Peça de Prestação:</td>
                        <td style="border-bottom: 1px solid #E2E8F0; font-size: 14px; font-weight: bold; color: #1E293B;">{nome_peca}</td>
                    </tr>
                    <tr>
                        <td style="border-bottom: 1px solid #E2E8F0; font-size: 14px; color: #64748B;">Data Limite CAPES:</td>
                        <td style="border-bottom: 1px solid #E2E8F0; font-size: 14px; font-weight: bold; color: {cor_destaque};">{data_formatada}</td>
                    </tr>
                    <tr>
                        <td style="border-bottom: 1px solid #E2E8F0; font-size: 14px; color: #64748B;">Prazo Restante:</td>
                        <td style="border-bottom: 1px solid #E2E8F0; font-size: 14px; font-weight: bold; color: #1E293B;">{dias_restantes} dia(s) corridos</td>
                    </tr>
                    <tr>
                        <td style="font-size: 14px; color: #64748B; vertical-align: middle;">Completude Atual:</td>
                        <td style="font-size: 14px; color: #1E293B;">
                            <div style="display: inline-block; width: 140px; background-color: #E2E8F0; border-radius: 10px; height: 12px; margin-right: 8px; vertical-align: middle; overflow: hidden;">
                                <div style="width: {completude_pct}%; background-color: {cor_barra}; height: 12px;"></div>
                            </div>
                            <strong style="color: {cor_barra}; font-size: 15px;">{completude_pct}%</strong>
                        </td>
                    </tr>
                </table>

                <!-- Bloco de Pendências -->
                {bloco_pendencias}

                <!-- Botão CTA -->
                <div style="text-align: center; margin: 32px 0 16px 0;">
                    <a href="{url_botao}" target="_blank" style="display: inline-block; background-color: #1F4E79; color: #FFFFFF; font-weight: bold; font-size: 15px; padding: 14px 28px; text-decoration: none; border-radius: 6px; box-shadow: 0 2px 6px rgba(31,78,121,0.3);">
                        Acessar Painel e Completar Relatório →
                    </a>
                </div>

                <p style="font-size: 13px; color: #666666; text-align: center; margin-bottom: 0;">
                    Ou copie e acesse o endereço: <br>
                    <a href="{url_botao}" style="color: #1F4E79; word-break: break-all;">{url_botao}</a>
                </p>
            </td>
        </tr>

        <!-- Rodapé -->
        <tr>
            <td style="background-color: #F8FAFC; border-top: 1px solid #E2E8F0; padding: 20px 32px; font-size: 12px; color: #94A3B8; text-align: center; line-height: 1.5;">
                Este é um disparo automático e proativo do Sistema de Monitoramento <strong>Qaleph Global</strong> em conformidade com as regras do Edital CAPES-Global.edu.<br>
                Em caso de dúvidas, procure a IES Coordenadora da Rede ou acesse a documentação do sistema.
            </td>
        </tr>
    </table>
</body>
</html>"""

    return assunto, html
