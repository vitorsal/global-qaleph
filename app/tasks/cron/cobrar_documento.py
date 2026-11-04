# -*- coding: utf-8 -*-
"""
cobrar_documento.py — Cobra documento comprobatório do papel do membro.

Equivalente a cobrarDocumentoMembro (onSchedule) em cobrarDocumentoMembro.ts.
Horário: diário 06:00 BRT (09:00 UTC).

Três dias para comprovar o papel, e depois o acesso é suspenso.
Avisa nos dias MARCOS, SUSPENDE quem passou do prazo, e devolve o acesso
sozinha quando o documento chega.
"""

import json
import logging
from datetime import UTC, datetime

from sqlalchemy import text

from app.core.database import SessionLocal
from app.services.email_templates import (
    destaque,
    paragrafo,
    paragrafo_html,
    url_modulo,
)
from app.services.notificacao_service import (
    Destinatario,
    Mensagem,
    enviar_notificacao,
    get_rede_info,
)
from app.tasks.lib.contexto_db import redes_ativas


logger = logging.getLogger(__name__)

MARCOS = {3, 2, 1, 0}


def pendencia_do_documento(m: dict, hoje: str) -> dict | None:
    """O que fazer com este membro hoje. Função pura e exportada (para testes)."""
    prazo = m.get("documento_prazo")
    if not isinstance(prazo, str) or len(prazo) != 10:
        return None
    doc = m.get("documento")
    if isinstance(doc, dict) and doc.get("arquivo"):
        return None
    try:
        diff_ms = datetime.strptime(prazo, "%Y-%m-%d").replace(tzinfo=UTC) - datetime.strptime(
            hoje, "%Y-%m-%d"
        ).replace(tzinfo=UTC)
        dias = diff_ms.days
    except (ValueError, TypeError):
        return None
    return {"dias": dias, "suspender": dias < 0, "avisar": dias in MARCOS}


def _hoje_sp() -> str:
    from zoneinfo import ZoneInfo

    return datetime.now(ZoneInfo("America/Sao_Paulo")).strftime("%Y-%m-%d")


def executar():
    """Entry point chamado pelo scheduler."""
    hoje = _hoje_sp()
    db = SessionLocal()
    try:
        for rede in redes_ativas():
            try:
                info = get_rede_info(db, rede)
                sigla = info.get("sigla", rede.upper())

                rows = db.execute(
                    text(
                        "SELECT doc_id, dados FROM colecoes_documentos "
                        "WHERE rede_id = :r AND colecao = 'membros'"
                    ),
                    {"r": rede},
                ).fetchall()

                avisados = 0
                suspensos = 0

                for doc_id, dados in rows:
                    if not isinstance(dados, dict):
                        continue
                    m = dados
                    achado = pendencia_do_documento(m, hoje)

                    if not achado:
                        if m.get("suspenso_por") == "documento" and m.get("ativo") is False:
                            patch = {"ativo": True}
                            db.execute(
                                text(
                                    "UPDATE colecoes_documentos "
                                    "SET dados = dados - 'suspenso_por' - 'documento_prazo' || CAST(:patch AS jsonb), "
                                    "atualizado_em = NOW() "
                                    "WHERE rede_id = :r AND colecao = 'membros' AND doc_id = :id"
                                ),
                                {"r": rede, "id": doc_id, "patch": json.dumps(patch)},
                            )
                            db.commit()
                        continue

                    nome = str(m.get("nome") or m.get("email") or doc_id)
                    email = str(m.get("email") or "").strip()
                    link = url_modulo(rede, "estrutura")

                    if achado["suspender"] and m.get("ativo") is not False:
                        patch = {
                            "ativo": False,
                            "suspenso_por": "documento",
                            "suspenso_em": datetime.now(UTC).isoformat(),
                        }
                        db.execute(
                            text(
                                "UPDATE colecoes_documentos "
                                "SET dados = dados || CAST(:patch AS jsonb), atualizado_em = NOW() "
                                "WHERE rede_id = :r AND colecao = 'membros' AND doc_id = :id"
                            ),
                            {"r": rede, "id": doc_id, "patch": json.dumps(patch)},
                        )
                        db.commit()
                        suspensos += 1

                        dests = [Destinatario(uid=doc_id, nome=nome, email=email)]
                        enviar_notificacao(
                            db,
                            rede,
                            dests,
                            Mensagem(
                                tipo="membro_suspenso",
                                titulo=f"Acesso suspenso — falta o documento do seu papel na {sigla}",
                                assunto=f"Acesso suspenso — falta o documento do seu papel na {sigla}",
                                resumo="O prazo de tres dias venceu sem o envio da comprovacao.",
                                corpo_html=(
                                    paragrafo_html(
                                        f"O seu acesso a rede <strong>{sigla}</strong> esta suspenso porque "
                                        "o documento que comprova o seu papel nao foi enviado dentro do "
                                        "prazo de tres dias."
                                    )
                                    + destaque(
                                        "O acesso volta assim que o documento chegar",
                                        paragrafo(
                                            "Nada foi apagado: o vinculo e o historico continuam "
                                            "onde estavam, e anexar a comprovacao reativa sem recadastrar."
                                        ),
                                        "aviso",
                                    )
                                    + paragrafo(
                                        "Fale com quem administra a rede para anexar a ata, "
                                        "portaria ou oficio que designou voce."
                                    )
                                ),
                                link=link,
                            ),
                        )
                        continue

                    if achado["avisar"] and m.get("ativo") is not False:
                        avisados += 1
                        dias = achado["dias"]
                        quanto = (
                            "hoje e o ultimo dia"
                            if dias == 0
                            else f"faltam {dias} {'dia' if dias == 1 else 'dias'}"
                        )
                        dests = [Destinatario(uid=doc_id, nome=nome, email=email)]
                        enviar_notificacao(
                            db,
                            rede,
                            dests,
                            Mensagem(
                                tipo="membro_documento",
                                titulo=f"Falta o documento do seu papel na {sigla} — {quanto}",
                                assunto=f"Falta o documento do seu papel na {sigla} — {quanto}",
                                resumo="Sem a comprovacao, o acesso e suspenso ao fim do prazo.",
                                corpo_html=(
                                    paragrafo_html(
                                        f"Voce foi cadastrado na rede <strong>{sigla}</strong>, e o papel "
                                        "que voce recebe precisa da comprovacao formal — a ata, a portaria "
                                        "ou o oficio que designou voce."
                                    )
                                    + destaque(
                                        f"{quanto[0].upper()}{quanto[1:]}",
                                        paragrafo(
                                            "Passado o prazo, o acesso e suspenso ate o documento "
                                            "chegar. Nada e apagado."
                                        ),
                                        "aviso",
                                    )
                                    + paragrafo(
                                        "Quem administra a rede anexa o documento pela tela de "
                                        "Configuracoes, em Membros."
                                    )
                                ),
                                link=link,
                            ),
                        )

                if avisados or suspensos:
                    logger.info(
                        "[membro] %s: %d avisado(s), %d suspenso(s) em %s",
                        rede,
                        avisados,
                        suspensos,
                        hoje,
                    )
            except Exception:
                logger.error("[membro] cobranca de documento falhou em %s", rede, exc_info=True)
    finally:
        db.close()
