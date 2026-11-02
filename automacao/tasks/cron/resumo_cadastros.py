# -*- coding: utf-8 -*-
"""
resumo_cadastros.py — Resumo diário do que foi cadastrado nas últimas 24 h.

Equivalente a resumoDeCadastros (onSchedule) em notificarCadastros.ts.
Horário: segunda a sexta 18:00 BRT (21:00 UTC).

Um e-mail por dia em vez de um por cadastro: dez projetos numa tarde
gerariam dez avisos, e ninguém lê o décimo.
"""

import logging
from datetime import datetime, timedelta, timezone

from sqlalchemy import text

from automacao.core.database import SessionLocal
from automacao.tasks.lib.contexto_db import redes_ativas
from automacao.services.notificacao_service import (
    AlvoNotificacao, Mensagem, notificar, get_rede_info,
)
from automacao.services.email_templates import (
    grade, paragrafo, url_modulo,
)

logger = logging.getLogger(__name__)

ACOMPANHADAS = [
    {"colecao": "temas", "rotulo": "Temas estratégicos", "campo": "nome"},
    {"colecao": "planos", "rotulo": "Ações do plano de ação", "campo": "titulo"},
    {"colecao": "projetos", "rotulo": "Projetos", "campo": "nome"},
    {"colecao": "beneficiarios", "rotulo": "Beneficiários", "campo": "nome"},
    {"colecao": "convenios", "rotulo": "Convênios", "campo": "titulo"},
    {"colecao": "bolsas", "rotulo": "Bolsas", "campo": "tipo"},
]


def executar():
    """Entry point chamado pelo scheduler."""
    ontem = (datetime.now(timezone.utc) - timedelta(days=1)).isoformat()
    db = SessionLocal()
    try:
        for rede in redes_ativas():
            try:
                info = get_rede_info(db, rede)
                sigla = info.get("sigla", rede.upper())
                blocos: list[dict] = []

                for alvo in ACOMPANHADAS:
                    try:
                        rows = db.execute(
                            text(
                                "SELECT doc_id, dados FROM colecoes_documentos "
                                "WHERE rede_id = :r AND colecao = :c "
                                "AND criado_em >= :desde"
                            ),
                            {"r": rede, "c": alvo["colecao"], "desde": ontem},
                        ).fetchall()
                    except Exception:
                        continue
                    if not rows:
                        continue
                    itens = [
                        str((d.get(alvo["campo"]) if isinstance(d, dict) else None) or doc_id)
                        for doc_id, d in rows
                    ]
                    blocos.append({"rotulo": alvo["rotulo"], "itens": itens})

                if not blocos:
                    continue

                total = sum(len(b["itens"]) for b in blocos)
                notificar(
                    db,
                    AlvoNotificacao(rede=rede, papeis=["comite_administrativo", "comite_gestor"]),
                    Mensagem(
                        tipo="resumo_cadastros",
                        titulo="O que foi cadastrado hoje",
                        assunto=f"{total} novo(s) registro(s) — Rede {sigla}",
                        resumo=f"{total} registro(s) cadastrado(s) nas últimas 24 horas.",
                        corpo_html=(
                            paragrafo(
                                "Resumo do que entrou na rede nas últimas 24 horas. É um aviso "
                                "por dia, e não um por cadastro: dez projetos numa tarde "
                                "gerariam dez e-mails, e ninguém lê o décimo."
                            )
                            + grade(
                                ["O quê", "Quantos", "Quais"],
                                [
                                    [
                                        b["rotulo"],
                                        str(len(b["itens"])),
                                        ", ".join(b["itens"][:6])
                                        + (f" e mais {len(b['itens']) - 6}" if len(b["itens"]) > 6 else ""),
                                    ]
                                    for b in blocos
                                ],
                            )
                        ),
                        link=url_modulo(rede, "painel"),
                    ),
                )
            except Exception:
                logger.error("[resumo] falha em %s", rede, exc_info=True)
    finally:
        db.close()
