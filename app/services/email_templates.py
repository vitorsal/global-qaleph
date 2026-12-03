# -*- coding: utf-8 -*-
"""
email_templates.py — Tokens visuais e blocos HTML dos e-mails.

Replica estilo.ts, os blocos de notificar.ts (esc, paragrafo, tabela, lista,
destaque, grade) e o layout de mailer.ts (build_html). Também contém o convite
(convite.ts) e os passos por papel (passos.json).
"""

import json
import re
from datetime import date, datetime
from pathlib import Path
from typing import Any
from urllib.parse import urlencode

from app.core.config import settings


# ═══════════════════════════════════════════════════════════════
# Tokens visuais (estilo.ts)
# ═══════════════════════════════════════════════════════════════

FONTE_SERIFA = "Georgia,'Times New Roman',Times,serif"
FONTE_SANS = "-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif"

COR = {
    "marca": "#0a1f45",
    "destaque": "#1a3a6e",
    "selo": "#A16207",
    "tinta": "#25303f",
    "tintaSuave": "#5d6b82",
    "fundo": "#eef1f6",
    "papel": "#ffffff",
    "painel": "#f5f8fc",
    "linha": "#dde5f0",
}

ESPACO = {
    "paragrafo": "18px",
    "bloco": "28px",
    "secao": "40px",
    "margem": "40px",
}

CORES_TOM = {
    "alerta": {"fundo": "#FDF3F3", "borda": "#C62828", "texto": "#B02121"},
    "aviso": {"fundo": "#FDF8EC", "borda": "#C98A08", "texto": "#8A5D07"},
    "ok": {"fundo": "#F1F8F2", "borda": "#2E7D32", "texto": "#26682A"},
    "info": {"fundo": COR["painel"], "borda": COR["destaque"], "texto": COR["destaque"]},
}

_PROSA = (
    f"margin:0 0 {ESPACO['paragrafo']};font-family:{FONTE_SERIFA};"
    f"font-size:16px;line-height:1.75;color:{COR['tinta']};"
)

_ROTULO = (
    f"font-family:{FONTE_SANS};font-size:11px;font-weight:600;"
    "line-height:1.4;letter-spacing:1.2px;text-transform:uppercase;"
)

_PROSA_BLOCO = (
    f"margin:0;font-family:{FONTE_SERIFA};font-size:15.5px;line-height:1.7;color:{COR['tinta']};"
)


# ═══════════════════════════════════════════════════════════════
# Escape e blocos HTML (notificar.ts)
# ═══════════════════════════════════════════════════════════════

_ESC_MAP = {"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"}


def esc(v: Any) -> str:
    s = str(v) if v is not None else ""
    return re.sub(r"[&<>\"']", lambda m: _ESC_MAP[m.group()], s)


def paragrafo(texto: str) -> str:
    return f'<p style="{_PROSA}">{esc(texto)}</p>'


def paragrafo_html(html: str) -> str:
    return f'<p style="{_PROSA}">{html}</p>'


def tabela(linhas: list[tuple[str, Any]]) -> str:
    validas = [(r, v) for r, v in linhas if v is not None and str(v).strip()]
    if not validas:
        return ""
    corpo = ""
    for i, (rotulo, valor) in enumerate(validas):
        fim = f"border-bottom:1px solid {COR['linha']};" if i == len(validas) - 1 else ""
        cel = f"padding:12px 0;border-top:1px solid {COR['linha']};{fim}vertical-align:top;"
        corpo += (
            f"<tr>"
            f'<td style="{cel}width:34%;padding-right:16px;{_ROTULO}color:{COR["tintaSuave"]};">{esc(rotulo)}</td>'
            f'<td style="{cel}font-family:{FONTE_SERIFA};font-size:16px;line-height:1.5;'
            f'color:{COR["tinta"]};white-space:pre-wrap;">{esc(valor)}</td>'
            f"</tr>"
        )
    return (
        f'<table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%"'
        f' style="width:100%;border-collapse:collapse;margin:{ESPACO["bloco"]} 0;">{corpo}</table>'
    )


def lista(itens: list[dict[str, Any]]) -> str:
    partes = []
    for i in itens:
        if not i or not str(i.get("rotulo", "")).strip():
            continue
        det = str(i.get("detalhe", "")).strip()
        partes.append(
            f'<li style="margin-bottom:8px;"><strong>{esc(i["rotulo"])}</strong>'
            + (f": {esc(det)}" if det else "")
            + "</li>"
        )
    if not partes:
        return ""
    li = "".join(partes)
    return (
        f'<ul style="margin:12px 0 0;padding-left:20px;font-family:{FONTE_SERIFA};'
        f'font-size:15.5px;line-height:1.7;color:{COR["tinta"]};">{li}</ul>'
    )


def destaque(titulo: str, conteudo_html: str, tom: str = "aviso") -> str:
    c = CORES_TOM.get(tom, CORES_TOM["aviso"])
    return (
        f'<table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%"'
        f' style="width:100%;border-collapse:collapse;margin:{ESPACO["secao"]} 0;">'
        f'<tr><td style="padding:24px 26px;background:{c["fundo"]};border-left:3px solid {c["borda"]};">'
        f'<div style="{_ROTULO}color:{c["texto"]};margin-bottom:14px;">{esc(titulo)}</div>'
        f"{conteudo_html}"
        f"</td></tr></table>"
    )


def grade(cabecalho: list[str], linhas: list[list[Any]]) -> str:
    if not linhas:
        return ""
    th = "".join(
        f'<th style="padding:6px 8px;border:1px solid #e0e0e0;text-align:left;background:#f5f5f5;">{esc(c)}</th>'
        for c in cabecalho
    )
    tr = "".join(
        "<tr>"
        + "".join(
            f'<td style="padding:6px 8px;border:1px solid #e0e0e0;vertical-align:top;">{esc(cel)}</td>'
            for cel in linha
        )
        + "</tr>"
        for linha in linhas
    )
    return f'<table style="width:100%;border-collapse:collapse;font-size:13px;margin:8px 0 16px;"><tr>{th}</tr>{tr}</table>'


def com_rede(nome: Any) -> str:
    limpo = str(nome or "").strip()
    if not limpo:
        return "rede"
    return limpo if re.match(r"^redes?\b", limpo, re.I) else f"rede {limpo}"


# ═══════════════════════════════════════════════════════════════
# Endereços
# ═══════════════════════════════════════════════════════════════


def url_modulo(rede: str, modulo: str = "painel", query: dict[str, Any] | None = None) -> str:
    slug = re.sub(r"[^a-z0-9-]", "", str(rede or "").lower())
    partes = [
        re.sub(r"[^a-z0-9-]", "", p)
        for p in str(modulo or "painel").lower().split("/")
        if p.strip()
    ]
    mod = "/".join(partes) or "painel"
    base = f"{settings.SITE_URL}/{slug}/{mod}"
    if query:
        pares = {k: str(v) for k, v in query.items() if v is not None and str(v)}
        if pares:
            return f"{base}?{urlencode(pares)}"
    return base


# ═══════════════════════════════════════════════════════════════
# Formatação de valores de banco
# ═══════════════════════════════════════════════════════════════


def fmt_valor(v: Any) -> str:
    try:
        n = float(v)
    except (TypeError, ValueError):
        return ""
    if n != n:  # NaN check
        return ""
    return f"R$ {n:,.2f}".replace(",", "X").replace(".", ",").replace("X", ".")


def fmt_data(v: Any) -> str:
    if not v:
        return ""
    if isinstance(v, date | datetime):
        return v.strftime("%d/%m/%Y")
    s = str(v).strip()
    m = re.match(r"^(\d{4})-(\d{2})-(\d{2})", s)
    return f"{m.group(3)}/{m.group(2)}/{m.group(1)}" if m else s


# ═══════════════════════════════════════════════════════════════
# Layout do e-mail (mailer.ts: buildHtml)
# ═══════════════════════════════════════════════════════════════

_CONTATO = "global@qaleph.com"


def build_html(
    titulo: str,
    corpo: str,
    link_url: str | None = None,
    *,
    bilingue: bool = False,
) -> str:
    link = link_url or settings.SITE_URL
    cta_texto = "Acessar o sistema / Access the system" if bilingue else "Acessar o sistema"
    rodape_texto = (
        f"Mensagem automática do sistema Global.Qaleph. Dúvidas: "
        f'<a href="mailto:{_CONTATO}" style="color:{COR["destaque"]};text-decoration:none;">{_CONTATO}</a>'
        f"<br>Automated message from Global.Qaleph. Questions: "
        f'<a href="mailto:{_CONTATO}" style="color:{COR["destaque"]};text-decoration:none;">{_CONTATO}</a>'
        if bilingue
        else f"Mensagem automática do sistema Global.Qaleph. Dúvidas: "
        f'<a href="mailto:{_CONTATO}" style="color:{COR["destaque"]};text-decoration:none;">{_CONTATO}</a>'
    )
    return f"""
<div style="margin:0;padding:32px 14px;background:{COR["fundo"]};">
  <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%"
         style="max-width:640px;margin:0 auto;border-collapse:collapse;background:{COR["papel"]};border:1px solid {COR["linha"]};">
    <tr>
      <td style="padding:28px {ESPACO["margem"]} 24px;background:{COR["marca"]};">
        <div style="font-family:{FONTE_SANS};font-size:14px;font-weight:600;line-height:1;letter-spacing:1.7px;text-transform:uppercase;color:#ffffff;">Global.Qaleph</div>
        <div style="width:44px;height:2px;background:{COR["selo"]};font-size:0;line-height:0;margin-top:15px;">&nbsp;</div>
      </td>
    </tr>
    <tr>
      <td style="padding:{ESPACO["margem"]} {ESPACO["margem"]} 8px;">
        <h1 style="margin:0 0 {ESPACO["bloco"]};font-family:{FONTE_SERIFA};font-size:27px;font-weight:400;line-height:1.25;color:{COR["marca"]};">{titulo}</h1>
        {corpo}
      </td>
    </tr>
    <tr>
      <td style="padding:22px {ESPACO["margem"]} 28px;border-top:1px solid {COR["linha"]};background:{COR["painel"]};">
        <div style="font-family:{FONTE_SANS};font-size:13px;line-height:1.6;">
          <a href="{link}" style="color:{COR["destaque"]};font-weight:600;text-decoration:none;">{cta_texto}</a>
        </div>
        <div style="margin-top:8px;font-family:{FONTE_SANS};font-size:12px;line-height:1.65;color:{COR["tintaSuave"]};">
          {rodape_texto}
        </div>
      </td>
    </tr>
  </table>
</div>"""


# ═══════════════════════════════════════════════════════════════
# Convite (convite.ts)
# ═══════════════════════════════════════════════════════════════

NOME_DO_PAPEL = {
    "comite_administrativo": "Comitê Administrativo",
    "comite_gestor": "Comitê Gestor",
    "coord_tema": "Coordenação de Tema",
    "representante_programa": "Representante de Programa",
    "responsavel_plano_acao": "Responsável pelo Plano de Ação",
    "beneficiario": "Beneficiário",
}

NOME_DO_PAPEL_EN = {
    "comite_administrativo": "Administrative Committee",
    "comite_gestor": "Steering Committee",
    "coord_tema": "Theme Coordinator",
    "representante_programa": "Program Representative",
    "responsavel_plano_acao": "Action Plan Coordinator",
    "beneficiario": "Beneficiary",
}

PRIMEIRO_PASSO = {
    "comite_administrativo": (
        "Você administra a rede no sistema: cadastra membros, aprova pedidos "
        "e responde pelos prazos de prestação de contas."
    ),
    "comite_gestor": (
        "Você acompanha e delibera sobre a rede inteira: membros, plano de ação, "
        "orçamento, aprovação de pedidos, indicadores e peças devidas à CAPES."
    ),
    "coord_tema": (
        "Você acompanha o seu tema: as ações, as metas, os convênios e as bolsas vinculadas a ele."
    ),
    "representante_programa": (
        "Você registra e acompanha currículo, produção científica, mobilidade e "
        "pedidos vinculados à sua IES."
    ),
    "responsavel_plano_acao": (
        "Você acompanha e atualiza as ações e metas do Plano de Ação sob sua responsabilidade."
    ),
    "beneficiario": (
        "Você acompanha seus dados cadastrais, bolsas, pedidos e prestações de contas."
    ),
}

PRIMEIRO_PASSO_EN = {
    "comite_administrativo": (
        "You administer the network in the system: register members, approve requests, "
        "and oversee accountability deadlines."
    ),
    "comite_gestor": (
        "You monitor and deliberate on the entire network: members, action plan, "
        "budget, request approvals, indicators, and CAPES deliverables."
    ),
    "coord_tema": (
        "You follow your strategic theme: actions, targets, agreements, and linked scholarships."
    ),
    "representante_programa": (
        "You record and monitor curriculum, scientific output, mobility, and "
        "requests linked to your institution (IES)."
    ),
    "responsavel_plano_acao": (
        "You monitor and update the Action Plan activities and targets under your responsibility."
    ),
    "beneficiario": (
        "You manage your registration details, scholarships, requests, and accountability reports."
    ),
}

_PASSOS_PATH = (
    Path(__file__).resolve().parent.parent.parent / "functions" / "src" / "lib" / "passos.json"
)
_passos_cache: dict | None = None


def _carregar_passos() -> dict:
    global _passos_cache
    if _passos_cache is not None:
        return _passos_cache
    try:
        _passos_cache = json.loads(_PASSOS_PATH.read_text(encoding="utf-8"))
    except Exception:
        _passos_cache = {}
    return _passos_cache


def _passos_do_papel(papel: str, coordenadora: bool) -> list[str]:
    passos = _carregar_passos()
    chave = (
        "comite_administrativo_coordenadora"
        if papel == "comite_administrativo" and coordenadora
        else papel
    )
    bloco = passos.get(chave, {})
    return bloco.get("passos", []) if isinstance(bloco, dict) else []


def _lista_numerada(itens: list[str]) -> str:
    linhas = ""
    for i, item in enumerate(itens):
        n = str(i + 1).zfill(2)
        fim = "0" if i == len(itens) - 1 else "20px"
        linhas += (
            f"<tr>"
            f'<td style="width:44px;padding:0 0 {fim};vertical-align:top;font-family:{FONTE_SERIFA};'
            f'font-size:15px;line-height:1.7;color:{COR["selo"]};">{n}</td>'
            f'<td style="padding:0 0 {fim};vertical-align:top;font-family:{FONTE_SERIFA};'
            f'font-size:15.5px;line-height:1.7;color:{COR["tinta"]};">{esc(item)}</td>'
            f"</tr>"
        )
    return (
        f'<table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%"'
        f' style="width:100%;border-collapse:collapse;margin:16px 0 0;">{linhas}</table>'
    )


def _botao(url: str, texto: str) -> str:
    return (
        f'<table role="presentation" cellpadding="0" cellspacing="0" border="0"'
        f' style="border-collapse:collapse;margin:20px 0 4px;">'
        f'<tr><td style="background:{COR["marca"]};">'
        f'<a href="{esc(url)}" style="display:inline-block;padding:15px 28px;font-family:{FONTE_SANS};'
        f'font-size:14px;font-weight:600;line-height:1;letter-spacing:0.3px;color:#ffffff;text-decoration:none;">'
        f"{esc(texto)}</a></td></tr></table>"
    )


def _nota(texto: str) -> str:
    return (
        f'<table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%"'
        f' style="width:100%;border-collapse:collapse;margin:{ESPACO["secao"]} 0 4px;">'
        f'<tr><td style="padding-top:22px;border-top:1px solid {COR["linha"]};font-family:{FONTE_SANS};'
        f'font-size:12.5px;line-height:1.7;color:{COR["tintaSuave"]};">{esc(texto)}</td></tr></table>'
    )


def _bloco_en_convite(
    *,
    email: str,
    nome: str,
    papel: str,
    rede: str,
    rede_display: str,
    tema: str,
    projeto: str,
    url: str,
) -> str:
    """Versão em inglês do convite de acesso, para beneficiários inbound (5.1)."""
    papel_en = NOME_DO_PAPEL_EN.get(papel, NOME_DO_PAPEL.get(papel, papel))
    linhas_en: list[tuple[str, Any]] = [
        ("Network", rede_display),
        ("Your role", papel_en),
    ]
    if tema:
        linhas_en.append(("Theme", tema))
    if projeto:
        linhas_en.append(("Project", projeto))

    saudacao_en = f"{esc(nome)}, you" if nome else "You"
    primeiro_passo_en = PRIMEIRO_PASSO_EN.get(papel, "")
    return (
        '<hr style="border:none;border-top:1px solid #d9d9d9;margin:28px 0;">'
        + paragrafo(
            f"{saudacao_en} have been registered in the management system of "
            f"{esc(rede_display)}, within the CAPES-Global.edu program. English version below."
        )
        + tabela(linhas_en)
        + (paragrafo(primeiro_passo_en) if primeiro_passo_en else "")
        + destaque(
            "How to sign in and complete your details",
            f'<p style="{_PROSA_BLOCO}">Choose <strong>Sign in with Google</strong> or '
            "<strong>Sign in with Microsoft</strong>. Use this same e-mail address "
            f"({esc(email)}) — this is how your link is registered.</p>"
            f'<p style="{_PROSA_BLOCO}">After signing in, open <strong>My data</strong> '
            "to complete your full name, institution role, linked graduate program, Lattes CV and ORCID.</p>"
            + _botao(f"{url.rstrip('/')}/{esc(rede)}/meus-dados", "Complete my data")
            + f'<p style="{_PROSA_BLOCO}margin:16px 0 0;">You can also access via the home page: '
            "the system recognizes your network from your registration and directs you automatically.</p>",
            "info",
        )
        + _nota(
            "This invitation is not a password and does not grant access on its own: "
            "authentication is performed directly by the system when you sign in."
        )
    )


def build_convite(
    *,
    email: str,
    nome: str = "",
    papel: str,
    rede: str,
    rede_nome: str = "",
    tema: str = "",
    projeto: str = "",
    ies_origem: str = "",
    ies_coordenadora: str = "",
    bilingue: bool = False,
    tipo_fluxo: str = "",
) -> tuple[str, str, str]:
    """Monta assunto, titulo e corpo do convite. Retorna (assunto, titulo, corpo_html_completo)."""
    url = settings.SITE_URL
    papel_nome = NOME_DO_PAPEL.get(papel, papel)
    rede_display = rede_nome or rede
    inbound = bool(bilingue or str(tipo_fluxo or "").strip().upper() == "IN")

    linhas: list[tuple[str, Any]] = [
        ("Rede", rede_display),
        ("Seu papel", papel_nome),
    ]
    if tema:
        linhas.append(("Tema", tema))
    if projeto:
        linhas.append(("Projeto", projeto))

    saudacao = f"{esc(nome)}, v" if nome else "V"
    corpo = (
        paragrafo(
            f"{saudacao}ocê foi cadastrado no sistema de "
            f"gestão da {com_rede(rede_display)}, no programa CAPES-Global.edu."
        )
        + tabela(linhas)
        + paragrafo(PRIMEIRO_PASSO.get(papel, ""))
        + destaque(
            "Como entrar e completar seus dados",
            f'<p style="{_PROSA_BLOCO}">Escolha <strong>Entrar com Google</strong> ou '
            "<strong>Entrar com Microsoft</strong>. Use este mesmo endereço "
            f"({esc(email)}) — é por ele que o seu vínculo foi registrado.</p>"
            f'<p style="{_PROSA_BLOCO}">Após entrar, acesse <strong>Meus dados</strong> '
            "para completar seu nome completo, cargo na IES, PPG vinculado, Currículo Lattes e ORCID.</p>"
            + _botao(f"{url.rstrip('/')}/{esc(rede)}/meus-dados", "Completar meus dados")
            + f'<p style="{_PROSA_BLOCO}margin:16px 0 0;">Você também pode acessar '
            "pela página inicial: o sistema reconhece a sua rede pelo seu cadastro e leva você "
            "direto para ela.</p>",
            "info",
        )
    )

    coordenadora = bool(ies_origem and ies_coordenadora and ies_origem == ies_coordenadora)
    passos = _passos_do_papel(papel, coordenadora)
    if passos:
        corpo += destaque("Por onde começar", _lista_numerada(passos), "info")

    corpo += _nota(
        "Este convite não é uma senha e não dá acesso sozinho: quem autentica "
        "é o próprio sistema, na hora em que você entra."
    )

    assunto = f"Seu acesso à {com_rede(rede_display)} — Global.Qaleph"
    titulo = f"Bem-vindo à {com_rede(rede_display)}"
    if inbound:
        assunto += f" / Your access to {rede_display} — Global.Qaleph"
        titulo += f" / Welcome to {rede_display}"
        corpo += _bloco_en_convite(
            email=email,
            nome=nome,
            papel=papel,
            rede=rede,
            rede_display=rede_display,
            tema=tema,
            projeto=projeto,
            url=url,
        )
    return assunto, titulo, build_html(titulo, corpo, url, bilingue=inbound)


def build_indicacao_bolsa(
    *,
    email: str,
    nome: str = "",
    rede: str,
    rede_nome: str = "",
    ies: str = "",
    modalidade: str = "",
    tipo_fluxo: str = "",
    tema: str = "",
    duracao: str = "",
) -> tuple[str, str, str]:
    """Monta assunto, titulo e corpo do e-mail de indicação de bolsa para completar Meus dados."""
    url = settings.SITE_URL
    rede_display = rede_nome or rede
    fluxo_lbl = "No Brasil (IN)" if str(tipo_fluxo or "").upper() == "IN" else "No Exterior (OUT)"
    linhas: list[tuple[str, Any]] = [
        ("Rede", rede_display),
        ("Modalidade", modalidade or "Bolsa de Mobilidade"),
        ("Fluxo", fluxo_lbl),
    ]
    if ies:
        linhas.append(("IES proponente", ies))
    if tema:
        linhas.append(("Tema estratégico", tema))
    if duracao:
        linhas.append(("Vigência prevista", duracao))

    saudacao = f"{esc(nome)}, v" if nome else "V"
    link_meus_dados = f"{url.rstrip('/')}/{esc(rede)}/meus-dados"
    inbound = str(tipo_fluxo or "").upper() == "IN"
    corpo = (
        paragrafo(
            f"{saudacao}ocê foi indicado(a) como beneficiário(a) de bolsa no âmbito da "
            f"{com_rede(rede_display)} (programa CAPES-Global.edu)."
        )
        + tabela(linhas)
        + destaque(
            "Complete seus dados para ativar a indicação",
            f'<p style="{_PROSA_BLOCO}">Entre na plataforma com sua conta <strong>Google</strong> '
            "ou <strong>Microsoft</strong> "
            f"usando este mesmo e-mail (<strong>{esc(email)}</strong>) e preencha seus dados "
            "cadastrais, acadêmicos e de prestação de contas em <strong>Meus dados</strong>.</p>"
            + _botao(link_meus_dados, "Completar meus dados"),
            "info",
        )
        + _nota(
            "O acesso é feito diretamente com o login Google ou Microsoft vinculado ao endereço indicado acima."
        )
    )
    assunto = f"Indicação de bolsa na {com_rede(rede_display)} — Complete seu cadastro"
    titulo = "Você foi indicado(a) para uma bolsa"
    if inbound:
        assunto += " / Complete your registration"
        titulo += " / You have been nominated for a scholarship"
        corpo += _bloco_en_indicacao_bolsa(
            email=email,
            nome=nome,
            rede_display=rede_display,
            modalidade=modalidade,
            ies=ies,
            tema=tema,
            duracao=duracao,
            link_meus_dados=link_meus_dados,
        )
    return assunto, titulo, build_html(titulo, corpo, link_meus_dados, bilingue=inbound)


def _bloco_en_indicacao_bolsa(
    *,
    email: str,
    nome: str,
    rede_display: str,
    modalidade: str,
    ies: str,
    tema: str,
    duracao: str,
    link_meus_dados: str,
) -> str:
    """Versão em inglês do e-mail de indicação de bolsa, para modalidades inbound (5.1)."""
    linhas_en: list[tuple[str, Any]] = [
        ("Network", rede_display),
        ("Scholarship type", modalidade or "Mobility Scholarship"),
        ("Flow", "Incoming to Brazil (IN)"),
    ]
    if ies:
        linhas_en.append(("Host institution (IES)", ies))
    if tema:
        linhas_en.append(("Strategic theme", tema))
    if duracao:
        linhas_en.append(("Expected duration", duracao))

    saudacao_en = f"{esc(nome)}, you" if nome else "You"
    return (
        '<hr style="border:none;border-top:1px solid #d9d9d9;margin:28px 0;">'
        + paragrafo(
            f"{saudacao_en} have been nominated as a scholarship beneficiary within "
            f"{esc(rede_display)} (CAPES-Global.edu program). English version below."
        )
        + tabela(linhas_en)
        + destaque(
            "Complete your registration to activate the nomination",
            f'<p style="{_PROSA_BLOCO}">Sign in to the platform with your <strong>Google</strong> '
            "or <strong>Microsoft</strong> "
            f"account using this same e-mail address (<strong>{esc(email)}</strong>) and fill in "
            "your personal, academic and reporting data under <strong>My data</strong>.</p>"
            + _botao(link_meus_dados, "Complete my data"),
            "info",
        )
        + _nota(
            "Access is granted directly through the Google or Microsoft login linked to the e-mail above."
        )
    )


def _bloco_en_indicacao_custeio(
    *,
    email: str,
    nome: str,
    rede_display: str,
    pedido_id: str,
    ies: str,
    rubrica: str,
    item: str,
    tema: str,
    valor: Any,
    periodo: str,
    link_meus_dados: str,
) -> str:
    """Versão em inglês da indicação de custeio/missão, para beneficiários inbound (5.1)."""
    rub_labels_en = {
        "missoes_trabalho": "Work missions",
        "manutencao_projetos": "Project maintenance",
        "acoes_institucionais": "Institutional actions",
    }
    linhas_en: list[tuple[str, Any]] = [
        ("Network", rede_display),
        ("Request", pedido_id or None),
        ("Budget line", rub_labels_en.get(rubrica, rubrica or "Expenses / Mission")),
    ]
    if item:
        linhas_en.append(("Category", item))
    if ies:
        linhas_en.append(("Institution (IES)", ies))
    if tema:
        linhas_en.append(("Strategic theme", tema))
    if periodo:
        linhas_en.append(("Expected period", periodo))
    if valor is not None:
        linhas_en.append(("Requested amount", fmt_valor(valor)))

    saudacao_en = f"{esc(nome)}, you" if nome else "You"
    return (
        '<hr style="border:none;border-top:1px solid #d9d9d9;margin:28px 0;">'
        + paragrafo(
            f"{saudacao_en} have been nominated as a beneficiary in an expense/mission request "
            f"within {esc(rede_display)} (CAPES-Global.edu program). English version below."
        )
        + tabela(linhas_en)
        + destaque(
            "Complete your details under My data",
            f'<p style="{_PROSA_BLOCO}">Sign in to the platform with your <strong>Google</strong> '
            "or <strong>Microsoft</strong> "
            f"account using this same e-mail address (<strong>{esc(email)}</strong>) and complete "
            "your personal, address, academic and accountability details under <strong>My data</strong>.</p>"
            + _botao(link_meus_dados, "Complete my data"),
            "info",
        )
        + _nota(
            "Access is granted directly with the e-mail address listed above. "
            "Keep your registration up to date to speed up review and accountability reporting."
        )
    )


def build_indicacao_custeio(
    *,
    email: str,
    nome: str = "",
    rede: str,
    rede_nome: str = "",
    pedido_id: str = "",
    ies: str = "",
    rubrica: str = "",
    item: str = "",
    tema: str = "",
    valor: Any = None,
    periodo: str = "",
    bilingue: bool = False,
    tipo_fluxo: str = "",
) -> tuple[str, str, str]:
    """Monta assunto, titulo e corpo do e-mail de indicação em pedido de custeio/missão."""
    url = settings.SITE_URL
    rede_display = rede_nome or rede
    inbound = bool(bilingue or str(tipo_fluxo or "").strip().upper() == "IN")
    rub_labels = {
        "missoes_trabalho": "Missões de trabalho",
        "manutencao_projetos": "Manutenção de projetos",
        "acoes_institucionais": "Ações institucionais",
    }
    linhas: list[tuple[str, Any]] = [
        ("Rede", rede_display),
        ("Pedido", pedido_id or None),
        ("Rubrica", rub_labels.get(rubrica, rubrica or "Custeio / Missão")),
    ]
    if item:
        linhas.append(("Categoria", item))
    if ies:
        linhas.append(("IES", ies))
    if tema:
        linhas.append(("Tema estratégico", tema))
    if periodo:
        linhas.append(("Período previsto", periodo))
    if valor is not None:
        linhas.append(("Valor solicitado", fmt_valor(valor)))

    saudacao = f"{esc(nome)}, v" if nome else "V"
    link_meus_dados = f"{url.rstrip('/')}/{esc(rede)}/meus-dados"
    corpo = (
        paragrafo(
            f"{saudacao}ocê foi indicado(a) como beneficiário(a) em uma solicitação de "
            f"custeio/missão no âmbito da {com_rede(rede_display)} (programa CAPES-Global.edu)."
        )
        + tabela(linhas)
        + destaque(
            "Complete seus dados em Meus dados",
            f'<p style="{_PROSA_BLOCO}">Entre na plataforma com sua conta <strong>Google</strong> '
            "ou <strong>Microsoft</strong> "
            f"usando este mesmo e-mail (<strong>{esc(email)}</strong>) e complete seus dados "
            "cadastrais, de endereço, acadêmicos e de prestação de contas em <strong>Meus dados</strong>.</p>"
            + _botao(link_meus_dados, "Completar meus dados"),
            "info",
        )
        + _nota(
            "O acesso é feito diretamente com o e-mail indicado acima. "
            "Mantenha seu cadastro atualizado para agilizar a análise e a prestação de contas."
        )
    )
    assunto = f"Solicitação em seu nome na {com_rede(rede_display)} — Complete seu cadastro"
    titulo = "Você foi indicado(a) em um pedido de custeio"
    if inbound:
        assunto += f" / Request in your name in {rede_display} — Complete your registration"
        titulo += " / You have been nominated in an expense request"
        corpo += _bloco_en_indicacao_custeio(
            email=email,
            nome=nome,
            rede_display=rede_display,
            pedido_id=pedido_id,
            ies=ies,
            rubrica=rubrica,
            item=item,
            tema=tema,
            valor=valor,
            periodo=periodo,
            link_meus_dados=link_meus_dados,
        )
    return assunto, titulo, build_html(titulo, corpo, link_meus_dados, bilingue=inbound)


def _bloco_en_lembrete_meus_dados(
    *,
    email: str,
    nome: str,
    rede_display: str,
    link_meus_dados: str,
) -> str:
    """Versão em inglês do lembrete de complementação cadastral em Meus dados (5.1)."""
    saudacao_en = f"{esc(nome)}, you" if nome else "You"
    return (
        '<hr style="border:none;border-top:1px solid #d9d9d9;margin:28px 0;">'
        + paragrafo(
            f"{saudacao_en} have pending registration details to complete in "
            f"{esc(rede_display)} (CAPES-Global.edu program). English version below."
        )
        + destaque(
            "Open My data to complete your record",
            f'<p style="{_PROSA_BLOCO}">Sign in with this e-mail address '
            f"(<strong>{esc(email)}</strong>), review your personal, academic, "
            "banking details and electronic domicile consent, then click <strong>Save my data</strong>.</p>"
            + _botao(link_meus_dados, "Open My data"),
            "aviso",
        )
    )


def build_lembrete_meus_dados(
    *,
    email: str,
    nome: str = "",
    rede: str,
    rede_nome: str = "",
    bilingue: bool = False,
    tipo_fluxo: str = "",
) -> tuple[str, str, str]:
    """Monta lembrete para beneficiário com pendência cadastral em Meus dados."""
    url = settings.SITE_URL
    rede_display = rede_nome or rede
    inbound = bool(bilingue or str(tipo_fluxo or "").strip().upper() == "IN")
    saudacao = f"{esc(nome)}, v" if nome else "V"
    link_meus_dados = f"{url.rstrip('/')}/{esc(rede)}/meus-dados"
    corpo = paragrafo(
        f"{saudacao}ocê possui dados cadastrais pendentes de complementação na "
        f"{com_rede(rede_display)} (programa CAPES-Global.edu)."
    ) + destaque(
        "Acesse Meus dados para concluir sua ficha",
        f'<p style="{_PROSA_BLOCO}">Entre com este endereço de e-mail '
        f"(<strong>{esc(email)}</strong>), revise seus dados pessoais, acadêmicos, "
        "bancários e aceite de domicílio eletrônico e clique em <strong>Salvar meus dados</strong>.</p>"
        + _botao(link_meus_dados, "Abrir Meus dados"),
        "aviso",
    )
    assunto = f"Lembrete: complete seu cadastro na {com_rede(rede_display)}"
    titulo = "Complementação cadastral pendente"
    if inbound:
        assunto += f" / Reminder: complete your registration in {rede_display}"
        titulo += " / Pending registration details"
        corpo += _bloco_en_lembrete_meus_dados(
            email=email,
            nome=nome,
            rede_display=rede_display,
            link_meus_dados=link_meus_dados,
        )
    return assunto, titulo, build_html(titulo, corpo, link_meus_dados, bilingue=inbound)


def construir_bloco_en_notificacao(
    tipo: str,
    titulo: str = "",
    resumo: str = "",
    meta: dict[str, Any] | None = None,
) -> tuple[str, str, str]:
    """Gera (titulo_en, assunto_en, corpo_html_en) para alertas transacionais a bolsistas IN (5.1)."""
    t = str(tipo or "").strip().lower()
    m = meta or {}
    pedido_id = str(m.get("pedido_id") or "").strip()
    ref_ped = f" #{esc(pedido_id)}" if pedido_id else ""

    if "seguro" in t:
        titulo_en = "Health insurance policy"
        assunto_en = "Health insurance policy required (Annex XII)"
        corpo_en = paragrafo(
            "You must submit your health insurance policy (including medical/hospital coverage, "
            "funeral repatriation and family accompaniment) within 30 days of arrival in Brazil "
            "(CAPES-Global.edu Annex XII)."
        ) + destaque(
            "Risk of payment suspension",
            paragrafo(
                "Please upload the policy under My scholarships / My data as soon as possible "
                "to avoid scholarship payment suspension."
            ),
            "alerta",
        )
        return titulo_en, assunto_en, corpo_en

    if "atualizacao_pos_retorno" in t:
        titulo_en = "Post-return registration update"
        assunto_en = "Update your contact details after return"
        corpo_en = paragrafo(
            "Please review and update your address, phone number and e-mail details under "
            "My data within the regulatory deadline."
        )
        return titulo_en, assunto_en, corpo_en

    if "retorno" in t:
        titulo_en = "Return to country of origin"
        assunto_en = "Mandatory return within 60 days after scholarship end (Annex XII)"
        corpo_en = paragrafo(
            "In accordance with CAPES-Global.edu Annex XII, inbound scholarship beneficiaries "
            "must return to their country of origin within 60 days after the end of the grant "
            "and submit proof of return in the system."
        ) + destaque(
            "Action required",
            paragrafo(
                "Access My scholarships to record your return date and upload supporting proof."
            ),
            "aviso",
        )
        return titulo_en, assunto_en, corpo_en

    if "prestacao" in t or t == "pedido_aprovado":
        if "aprovada" in t:
            titulo_en = f"Accountability report{ref_ped} approved"
            assunto_en = f"Accountability report{ref_ped} approved"
            corpo_en = paragrafo(
                "Your accountability report has been reviewed and approved, and the process is now closed."
            )
        elif "pendencia" in t:
            titulo_en = f"Accountability report{ref_ped} requires corrections"
            assunto_en = f"Accountability report{ref_ped} requires corrections"
            corpo_en = paragrafo(
                "One or more documents in your accountability report require resubmission. "
                "Please open the system and update your Accountability Report (Form 9.10)."
            )
        elif t == "pedido_aprovado":
            titulo_en = f"Request{ref_ped} approved"
            assunto_en = f"Request{ref_ped} approved — accountability report"
            corpo_en = paragrafo(
                "Your request has been approved. After completion of the activity, submit your "
                "Accountability Report (Form 9.10) and supporting documents within 30 days."
            )
        else:
            titulo_en = f"Pending accountability report{ref_ped}"
            assunto_en = f"Accountability report{ref_ped} due within 30 days"
            corpo_en = paragrafo(
                "You must submit your Accountability Report (Form 9.10) and supporting receipts "
                "within 30 days after the end of the scholarship or activity (Portaria CAPES nº 37/2026)."
            ) + destaque(
                "Important notice",
                paragrafo(
                    "Overdue accountability reports block new grants and may lead to ineligibility."
                ),
                "aviso",
            )
        return titulo_en, assunto_en, corpo_en

    if (
        "ocorrencia" in t
        or "viagem_fora_do_plano" in t
        or "caso_fortuito" in t
        or "afastamento" in t
        or m.get("ocorrencia_id")
    ):
        if "viagem_fora_do_plano" in t:
            titulo_en = "Unplanned travel / leave request registered"
        elif "caso_fortuito" in t:
            titulo_en = "Force majeure / scholarship interruption registered"
        elif "afastamento" in t:
            titulo_en = "Coordinator absence notice registered"
        else:
            titulo_en = "Occurrence registered (Form 9.12)"
        assunto_en = titulo_en
        data_oc = fmt_data(m.get("data_ocorrencia"))
        detalhe_data = f" on {data_oc}" if data_oc else ""
        fora = bool(m.get("fora_do_prazo")) or ("fora do prazo" in str(resumo or "").lower())
        aviso_prazo = (
            " Notice: this communication was recorded after the regulatory deadline."
            if fora
            else ""
        )
        corpo_en = paragrafo(
            f"An occurrence (Form 9.12){detalhe_data} has been recorded in the system.{aviso_prazo}"
        )
        return titulo_en, assunto_en, corpo_en

    if t == "prazo_bolsa":
        titulo_en = "Scholarship regulatory deadline notice"
        assunto_en = "Scholarship deadline notice — action required"
        corpo_en = paragrafo(
            "One or more scholarship obligations under your Grant Agreement require attention "
            "(such as health insurance policy within 30 days of arrival or return within 60 days after completion)."
        )
        return titulo_en, assunto_en, corpo_en

    titulo_en = "CAPES-Global.edu notification"
    assunto_en = "CAPES-Global.edu notification"
    corpo_en = paragrafo(
        "You have a new notice in the Global.Qaleph (CAPES-Global.edu) system. "
        "Please sign in and check My scholarships / My data for details."
    )
    return titulo_en, assunto_en, corpo_en


# ═══════════════════════════════════════════════════════════════
# Motor de Templates Jinja2 (com herança de base.html)
# ═══════════════════════════════════════════════════════════════

TEMPLATES_DIR = Path(__file__).resolve().parent.parent / "templates"
_jinja_env = None


def get_jinja_env():
    global _jinja_env
    if _jinja_env is not None:
        return _jinja_env
    try:
        from jinja2 import Environment, FileSystemLoader, select_autoescape

        _jinja_env = Environment(
            loader=FileSystemLoader(str(TEMPLATES_DIR)),
            autoescape=select_autoescape(["html", "xml"]),
        )
        return _jinja_env
    except Exception as e:
        import logging

        logging.getLogger(__name__).warning(f"[email_templates] Falha ao instanciar Jinja2: {e}")
        return None


def renderizar_template(template_name: str, context: dict) -> str:
    """Renderiza um template HTML (herança de base.html) utilizando Jinja2."""
    env = get_jinja_env()
    if env is not None:
        template = env.get_template(template_name)
        return template.render(**context)

    # Fallback caso Jinja2 não esteja disponível
    titulo = context.get("nome_peca", "Alerta de Prazo CAPES")
    corpo = f"<p>Prazo próximo para entrega de: {esc(titulo)}</p>"
    return build_html(titulo, corpo, context.get("link_acesso"))


def renderizar_alerta_prazo_capes(
    *,
    rede_nome: str,
    nome_peca: str,
    dias_restantes: int,
    data_limite: Any,
    completude_pct: float,
    itens_pendentes: list[str],
    link_acesso: str | None = None,
) -> tuple[str, str]:
    """
    Renderiza o template alerta_prazo_capes.html (que herda o layout base.html)
    destacando o alerta 'Prazo próximo para entrega de: [Nome da Peça]'
    e a listagem detalhada de pendências.
    Retorna (assunto, html_renderizado).
    """
    assunto = f"ALERTA CAPES: Prazo próximo para {nome_peca}"
    data_formatada = fmt_data(data_limite) or str(data_limite)
    url_acesso = link_acesso or settings.SITE_URL

    context = {
        "rede_nome": rede_nome,
        "nome_peca": nome_peca,
        "dias_restantes": dias_restantes,
        "data_limite": data_formatada,
        "completude_pct": float(completude_pct),
        "itens_pendentes": itens_pendentes or [],
        "link_acesso": url_acesso,
    }

    html = renderizar_template("alerta_prazo_capes.html", context)
    return assunto, html
