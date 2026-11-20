# -*- coding: utf-8 -*-
"""
resumo_cadastros.py — Resumo diário do que foi cadastrado nas últimas 24 h.

Equivalente a resumoDeCadastros (onSchedule) em notificarCadastros.ts.
Horário: segunda a sexta 18:00 BRT (21:00 UTC).

Um e-mail por dia em vez de um por cadastro: dez projetos numa tarde
gerariam dez avisos, e ninguém lê o décimo.
"""

import logging
from datetime import UTC, datetime, timedelta

from sqlalchemy import text

from app.core.database import SessionLocal
from app.services.email_templates import (
    grade,
    paragrafo,
    url_modulo,
)
from app.services.notificacao_service import (
    AlvoNotificacao,
    Mensagem,
    get_rede_info,
    notificar,
)
from app.tasks.lib.contexto_db import redes_ativas


logger = logging.getLogger(__name__)

# Tabelas relacionais acompanhadas: rótulo do bloco e coluna que nomeia o item.
# (tema e plano_acao ficam de fora: não têm `criado_em` para saber o que é novo.)
ACOMPANHADAS = [
    {"tabela": "projeto", "rotulo": "Projetos", "campo": "titulo"},
    {"tabela": "beneficiarios", "rotulo": "Beneficiários", "campo": "nome"},
    {"tabela": "acordos_cooperacao", "rotulo": "Convênios", "campo": "nome_parceiro"},
    {"tabela": "bolsas_mobilidade", "rotulo": "Bolsas", "campo": "modalidade"},
]


def executar():
    """Entry point chamado pelo scheduler."""
    ontem = (datetime.now(UTC) - timedelta(days=1)).isoformat()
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
                                f"SELECT id, {alvo['campo']} FROM {alvo['tabela']} "  # noqa: S608
                                "WHERE rede_id = :r AND criado_em >= :desde"
                            ),
                            {"r": rede, "desde": ontem},
                        ).fetchall()
                    except Exception:
                        db.rollback()
                        continue
                    if not rows:
                        continue
                    itens = [str(rotulo or rid) for rid, rotulo in rows]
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
                                        + (
                                            f" e mais {len(b['itens']) - 6}"
                                            if len(b["itens"]) > 6
                                            else ""
                                        ),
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
