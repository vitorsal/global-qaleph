# -*- coding: utf-8 -*-
"""
plano_acao_hooks.py — Notifica o responsável pela ação do Plano de Ação quando
designado na criação/edição ou em avisos manuais.

Registrado via core/events.on("planos", ...).
"""

import logging
from typing import Any
from urllib.parse import urlencode

from sqlalchemy.orm import Session

from app.core.config import settings
from app.services.email_templates import (
    destaque,
    fmt_data,
    paragrafo,
    tabela,
)
from app.services.notificacao_service import (
    AlvoNotificacao,
    Mensagem,
    get_rede_info,
    notificar,
)


logger = logging.getLogger(__name__)


_ROTULOS_STATUS = {
    "planejado": "Planejado",
    "em_planejamento": "Em planejamento",
    "em_andamento": "Em andamento",
    "em_execucao": "Em execução",
    "concluido": "Concluído",
    "cancelado": "Cancelado",
}


def url_acao_plano(rede: str, plano_id: str) -> str:
    """Monta a URL direta da ficha da ação em /redes/cadastro.html."""
    qs = urlencode(
        {
            "rede": rede,
            "colecao": "planos",
            "id": str(plano_id),
            "modo": "visualizar",
        }
    )
    return f"{settings.SITE_URL.rstrip('/')}/redes/cadastro.html?{qs}"


def notificar_responsavel_acao(
    db: Session,
    rede: str,
    plano: dict[str, Any],
    *,
    motivo: str = "atribuicao",
    mensagem_extra: str | None = None,
) -> int:
    """Envia aviso in-app e por e-mail para o responsável informado na ação."""
    email = str(plano.get("responsavel_email") or "").strip().lower()
    if not email or "@" not in email:
        return 0

    plano_id = str(plano.get("id") or "").strip()
    titulo_acao = str(plano.get("titulo") or "Ação do Plano de Ação").strip()
    tema_nome = str(plano.get("tema_nome") or plano.get("tema") or "—").strip()
    ies = str(plano.get("ies") or "—").strip()
    nome_resp = str(plano.get("responsavel") or email).strip()
    status_cod = str(plano.get("status") or "em_planejamento").strip().lower()
    status_txt = _ROTULOS_STATUS.get(status_cod, status_cod.replace("_", " ").capitalize())
    progresso = plano.get("progresso")
    progresso_txt = f"{int(progresso)}%" if progresso is not None else "0%"

    ini = fmt_data(plano.get("data_inicio"))
    fim = fmt_data(plano.get("data_fim"))
    vigencia = f"{ini} a {fim}" if ini and fim else (ini or fim or "—")
    prazo_txt = fmt_data(plano.get("prazo")) or "—"

    info = get_rede_info(db, rede)
    sigla = info.get("sigla", rede.upper())
    link = (
        url_acao_plano(rede, plano_id)
        if plano_id
        else f"{settings.SITE_URL.rstrip('/')}/{rede}/plano-acao/"
    )

    linhas_tabela = [
        ("Tema Estratégico", tema_nome),
        ("Ação", titulo_acao),
        ("IES Responsável", ies),
        ("Vigência", vigencia),
        ("Prazo", prazo_txt),
        ("Situação", status_txt),
        ("Progresso", progresso_txt),
    ]

    if motivo == "lembrete":
        tipo_notif = "acao_responsavel_lembrete"
        titulo_msg = "Lembrete de acompanhamento de Ação"
        assunto_msg = f"Lembrete: {titulo_acao} — Rede {sigla}"
        resumo_msg = f"Acompanhamento solicitado para a ação '{titulo_acao}' ({progresso_txt})."
        intro = (
            "Este é um aviso de acompanhamento referente à ação sob sua responsabilidade "
            f"na Rede {sigla}. Confira o andamento, atualize os indicadores/metas e anexe "
            "evidências quando aplicável."
        )
    else:
        tipo_notif = "acao_responsavel_atribuido"
        titulo_msg = "Você foi designado(a) responsável por uma Ação"
        assunto_msg = f"Ação atribuída a você: {titulo_acao} — Rede {sigla}"
        resumo_msg = (
            f"Você foi indicado(a) como responsável pela ação '{titulo_acao}' ({tema_nome})."
        )
        intro = (
            f"Seu e-mail foi informado como responsável pela ação abaixo na Rede {sigla}. "
            "A partir de agora você passará a receber avisos automáticos sobre prazos, "
            "marcos de avaliação e atualização de metas desta ação."
        )

    bloco_extra = (
        destaque("Observação da coordenação", paragrafo(mensagem_extra), "info")
        if mensagem_extra
        else ""
    )

    corpo_html = (
        paragrafo(intro)
        + tabela(linhas_tabela)
        + bloco_extra
        + paragrafo(
            "Para visualizar os detalhes ou atualizar a situação e os indicadores da ação, "
            "acesse o link abaixo."
        )
    )

    return notificar(
        db,
        AlvoNotificacao(
            rede=rede,
            extras=[{"uid": email, "nome": nome_resp, "email": email}],
        ),
        Mensagem(
            tipo=tipo_notif,
            titulo=titulo_msg,
            assunto=assunto_msg,
            resumo=resumo_msg,
            corpo_html=corpo_html,
            link=link,
            meta={
                "plano_id": plano_id,
                "rede": rede,
                "responsavel_email": email,
                "motivo": motivo,
            },
        ),
    )


def on_plano_acao_escrito(
    db: Session,
    rede: str,
    plano_id: str,
    antes: dict[str, Any] | None,
    depois: dict[str, Any] | None,
) -> None:
    """Dispara aviso ao responsável quando um e-mail é informado ou alterado na ação."""
    if not depois:
        return
    if depois.get("silenciar_notificacoes") is True:
        return
    if depois.get("tipo") == "plano_estrategico" or depois.get("status") == "rascunho":
        return

    from app.tasks.lib.ingestao import disparar_coleta_reativa

    disparar_coleta_reativa(
        db,
        rede_id=rede,
        modulos=("dimensoes_calcular",),
        motivo="hook_plano_acao",
        commit=True,
    )

    email_novo = str(depois.get("responsavel_email") or "").strip().lower()
    email_antigo = str((antes or {}).get("responsavel_email") or "").strip().lower()
    if not email_novo or email_novo == email_antigo:
        return

    try:
        notificar_responsavel_acao(db, rede, depois, motivo="atribuicao")
    except Exception:
        logger.error(
            "[plano_acao_hooks] falha ao notificar responsável %s da ação %s em %s",
            email_novo,
            plano_id,
            rede,
            exc_info=True,
        )
        db.rollback()
