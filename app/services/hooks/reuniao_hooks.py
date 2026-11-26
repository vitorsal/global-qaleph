# -*- coding: utf-8 -*-
"""
reuniao_hooks.py — Avisos automáticos para Comitê Gestor e Coordenação de Tema
sobre reuniões, checkpoints e pendência de envio de comprovantes.

Registrado via core/events.on("reunioes", ...).
"""

import logging
from datetime import date
from typing import Any
from urllib.parse import urlencode

from sqlalchemy.orm import Session

from app.core.config import settings
from app.models.governanca import ComiteRede, MembroComite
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


ROTULOS_TIPO_REUNIAO: dict[str, str] = {
    "ordinaria": "Reunião Ordinária",
    "extraordinaria": "Reunião Extraordinária",
    "checkpoint_semestral": "Checkpoint Semestral",
    "checkpoint_trimestral_tema": "Checkpoint Trimestral de Tema",
    "comite_internacionalizacao": "Comitê de Internacionalização",
}

ROTULOS_INSTANCIA_REUNIAO: dict[str, str] = {
    "comite_gestor": "Comitê Gestor",
    "comite_administrativo": "Comitê Administrativo",
    "coordenacao_tema": "Coordenação de Tema",
    "assembleia_rede": "Assembleia da Rede",
    "outro": "Outra Instância",
}


def reuniao_tem_comprovantes(reuniao: dict[str, Any] | Any) -> bool:
    """Retorna True se a reunião possui ata/arquivo principal ou anexos vinculados."""
    if isinstance(reuniao, dict):
        anexos = reuniao.get("anexos")
        return bool(
            reuniao.get("arquivo_id")
            or reuniao.get("arquivo_ata")
            or (isinstance(anexos, list) and len(anexos) > 0)
        )
    return bool(getattr(reuniao, "arquivo_id", None))


def _parse_data(valor: Any) -> date | None:
    if isinstance(valor, date):
        return valor
    if not valor:
        return None
    try:
        return date.fromisoformat(str(valor).strip()[:10])
    except ValueError:
        return None


def url_reuniao(rede: str, reuniao_id: str | None = None) -> str:
    """Monta a URL direta da reunião/checkpoint para edição ou upload de comprovantes."""
    base = settings.SITE_URL.rstrip("/")
    if reuniao_id:
        qs = urlencode({"rede": rede, "colecao": "reunioes", "id": str(reuniao_id)})
        return f"{base}/redes/cadastro.html?{qs}"
    qs = urlencode({"rede": rede})
    return f"{base}/redes/dimensoes/governanca/?{qs}"


def coletar_extras_comite_e_coord_tema(
    db: Session,
    rede: str,
    tema_id: str | None = None,
) -> list[dict[str, str]]:
    """
    Coleta membros ativos do Comitê Gestor e Coordenadores de Tema da tabela
    `membros_comite` como fallback complementar a `membros_rede`.
    """
    extras: list[dict[str, str]] = []
    vistos: set[str] = set()
    tema_alvo = str(tema_id or "").strip().lower()

    try:
        rows = (
            db.query(MembroComite, ComiteRede)
            .join(ComiteRede, MembroComite.comite_id == ComiteRede.id)
            .filter(ComiteRede.rede_id == rede)
            .all()
        )
    except Exception:
        return []

    for membro, comite in rows:
        status_m = str(getattr(membro, "status", "ativo") or "ativo").strip().lower()
        if status_m == "encerrado":
            continue
        email = str(getattr(membro, "email", "") or "").strip().lower()
        if not email or "@" not in email or email in vistos:
            continue

        eh_cg = comite.tipo_comite == "GESTOR"
        eh_coord_tema = str(getattr(membro, "papel_comite", "") or "").upper() == "COORDENADOR_TEMA"
        if not eh_cg and not eh_coord_tema:
            continue

        if eh_coord_tema and tema_alvo:
            membro_tema = str(getattr(membro, "tema_id", "") or "").strip().lower()
            if membro_tema and membro_tema != tema_alvo:
                continue

        vistos.add(email)
        extras.append(
            {
                "uid": email,
                "nome": str(getattr(membro, "nome_representante", None) or email).strip(),
                "email": email,
            }
        )
    return extras


def montar_alvo_reuniao(
    db: Session,
    rede: str,
    tema_id: str | None = None,
) -> AlvoNotificacao:
    """Define Comitê Gestor e Coordenação de Tema (escopada quando há tema_id)."""
    tema_str = str(tema_id).strip() if tema_id else None
    return AlvoNotificacao(
        rede=rede,
        papeis=["comite_gestor", "coord_tema"],
        tema_id=tema_str,
        extras=coletar_extras_comite_e_coord_tema(db, rede, tema_id=tema_str),
    )


def rotulo_reuniao(reuniao: dict[str, Any]) -> str:
    tipo = str(reuniao.get("tipo_reuniao") or "ordinaria").strip()
    base = ROTULOS_TIPO_REUNIAO.get(tipo, "Reunião")
    periodo = str(reuniao.get("periodo_referencia") or "").strip()
    tema = str(reuniao.get("tema_nome") or "").strip()
    partes = [base]
    if periodo:
        partes.append(periodo)
    if tema:
        partes.append(tema)
    return " · ".join(partes)


def on_reuniao_escrita(
    db: Session,
    rede: str,
    reuniao_id: str,
    antes: dict[str, Any] | None,
    depois: dict[str, Any] | None,
) -> None:
    """Notifica Comitê Gestor e Coordenação de Tema ao registrar/atualizar reuniões e comprovantes."""
    if not depois or depois.get("silenciar_notificacoes") is True:
        return

    criacao = antes is None
    tem_comp_depois = reuniao_tem_comprovantes(depois)
    tem_comp_antes = reuniao_tem_comprovantes(antes) if antes else False
    comprovantes_recem_enviados = not criacao and tem_comp_depois and not tem_comp_antes

    campos_chave = ("data", "pauta", "tipo_reuniao", "periodo_referencia", "instancia", "tema_id")
    houve_mudanca_relevante = criacao or any(
        (antes or {}).get(c) != depois.get(c) for c in campos_chave
    )
    if not houve_mudanca_relevante and not comprovantes_recem_enviados:
        return

    try:
        info = get_rede_info(db, rede)
        sigla = info.get("sigla", rede.upper())
        tipo_cod = str(depois.get("tipo_reuniao") or "ordinaria").strip()
        inst_cod = str(depois.get("instancia") or "comite_gestor").strip()
        tipo_txt = ROTULOS_TIPO_REUNIAO.get(tipo_cod, "Reunião")
        inst_txt = ROTULOS_INSTANCIA_REUNIAO.get(inst_cod, inst_cod)
        periodo = str(depois.get("periodo_referencia") or "").strip()
        tema_id = str(depois.get("tema_id") or "").strip() or None
        tema_nome = str(depois.get("tema_nome") or "").strip()
        data_obj = _parse_data(depois.get("data"))
        data_txt = fmt_data(depois.get("data")) or "A definir"
        pauta = str(depois.get("pauta") or "").strip()
        url_grav = str(depois.get("url_gravacao") or "").strip()
        titulo_curto = rotulo_reuniao(depois)
        hoje = date.today()
        reuniao_passada_ou_hoje = data_obj is not None and data_obj <= hoje
        falta_comprovante = not tem_comp_depois and reuniao_passada_ou_hoje

        linhas_tab = [
            ("Tipo", tipo_txt),
            ("Instância", inst_txt),
            ("Período", periodo or "—"),
            ("Tema Estratégico", tema_nome or tema_id or "Todos os Temas / Rede"),
            ("Data", data_txt),
            ("Pauta", pauta[:300] if pauta else "Não informada"),
        ]
        if url_grav:
            linhas_tab.append(("Gravação", url_grav))

        if comprovantes_recem_enviados:
            tipo_notif = "reuniao_comprovantes_enviados"
            titulo_msg = f"Comprovantes enviados — {titulo_curto}"
            assunto_msg = f"Comprovantes registrados: {titulo_curto} — Rede {sigla}"
            resumo_msg = (
                f"Os comprovantes da reunião/checkpoint de {data_txt} foram anexados no sistema."
            )
            bloco_status = destaque(
                "Comprovantes anexados",
                paragrafo(
                    "Ata, lista de presença ou documentos complementares foram registrados para esta reunião."
                ),
                "ok",
            )
        elif criacao:
            eh_checkpoint = tipo_cod in ("checkpoint_semestral", "checkpoint_trimestral_tema")
            tipo_notif = "checkpoint_registrado" if eh_checkpoint else "reuniao_registrada"
            titulo_msg = f"{tipo_txt} registrado(a) — {data_txt}"
            assunto_msg = f"{titulo_curto} ({data_txt}) — Rede {sigla}"
            if falta_comprovante:
                resumo_msg = (
                    f"{titulo_curto} em {data_txt}. Falta enviar os comprovantes "
                    "(ata assinada, lista de presença ou apresentação)."
                )
                bloco_status = destaque(
                    "Falta enviar os comprovantes",
                    paragrafo(
                        "A reunião já ocorreu (ou ocorre hoje) e ainda não possui ata ou documentos "
                        "comprobatórios anexados. Acesse o link abaixo para enviar os comprovantes."
                    ),
                    "aviso",
                )
            else:
                resumo_msg = f"{titulo_curto} agendado(a)/registrado(a) para {data_txt}."
                bloco_status = (
                    destaque(
                        "Comprovantes após a reunião",
                        paragrafo(
                            "Após a realização, anexe a ata assinada, a lista de presença e a "
                            "apresentação utilizada."
                        ),
                        "info",
                    )
                    if not tem_comp_depois
                    else ""
                )
        else:
            tipo_notif = "reuniao_atualizada"
            titulo_msg = f"Atualização de reunião — {titulo_curto}"
            assunto_msg = f"Reunião atualizada: {titulo_curto} ({data_txt}) — Rede {sigla}"
            if falta_comprovante:
                resumo_msg = (
                    f"Dados atualizados ({data_txt}), mas ainda falta enviar os comprovantes."
                )
                bloco_status = destaque(
                    "Falta enviar os comprovantes",
                    paragrafo(
                        "Esta reunião ainda está sem ata assinada ou anexos comprobatórios. "
                        "Envie os documentos pelo sistema."
                    ),
                    "aviso",
                )
            else:
                resumo_msg = f"Os dados de {titulo_curto} ({data_txt}) foram atualizados."
                bloco_status = ""

        corpo_html = (
            paragrafo(
                f"Há um registro de governança na Rede {sigla} que envolve o Comitê Gestor e a Coordenação de Tema."
            )
            + tabela(linhas_tab)
            + bloco_status
        )

        notificar(
            db,
            montar_alvo_reuniao(db, rede, tema_id=tema_id),
            Mensagem(
                tipo=tipo_notif,
                titulo=titulo_msg,
                assunto=assunto_msg,
                resumo=resumo_msg,
                corpo_html=corpo_html,
                link=url_reuniao(rede, reuniao_id),
                meta={
                    "reuniao_id": str(reuniao_id),
                    "rede": rede,
                    "tipo_reuniao": tipo_cod,
                    "instancia": inst_cod,
                    "tema_id": tema_id,
                    "falta_comprovante": falta_comprovante,
                },
            ),
        )
    except Exception:
        logger.error(
            "[reuniao_hooks] falha ao notificar reunião %s em %s",
            reuniao_id,
            rede,
            exc_info=True,
        )
        db.rollback()
