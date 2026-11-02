# -*- coding: utf-8 -*-
"""
prestacao_pendente.py — Marca pedidos aprovados como prestação pendente.

Equivalente a marcarPrestacaoPendente (onSchedule) em fluxoDoPedido.ts.
Horário: diário 06:30 BRT (09:30 UTC).

Cinco dias depois do fim do uso, 'aprovado' vira 'prest_pendente'.
Roda antes de notificarPrazos para que os estados do dia já estejam certos.
"""

import json
import logging
from datetime import datetime, timezone

from sqlalchemy import text

from automacao.core.database import SessionLocal
from automacao.tasks.lib.contexto_db import redes_ativas
from automacao.services.hooks.pedido_hooks import (
    deve_passar_a_prestacao_pendente, prazo_da_prestacao,
)

logger = logging.getLogger(__name__)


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
                rows = db.execute(
                    text(
                        "SELECT doc_id, dados FROM colecoes_documentos "
                        "WHERE rede_id = :r AND colecao = 'pedidos' "
                        "AND dados->>'status' = 'aprovado'"
                    ),
                    {"r": rede},
                ).fetchall()

                marcados = 0
                datados = 0

                for doc_id, dados in rows:
                    if not isinstance(dados, dict):
                        continue
                    p = dados

                    prazo = prazo_da_prestacao(p)
                    if prazo and p.get("prazo_prestacao") != prazo:
                        db.execute(
                            text(
                                "UPDATE colecoes_documentos "
                                "SET dados = dados || CAST(:patch AS jsonb), atualizado_em = NOW() "
                                "WHERE rede_id = :r AND colecao = 'pedidos' AND doc_id = :id"
                            ),
                            {"r": rede, "id": doc_id, "patch": json.dumps({"prazo_prestacao": prazo})},
                        )
                        db.commit()
                        datados += 1

                    if not deve_passar_a_prestacao_pendente(p, hoje):
                        continue

                    historico = p.get("historico", [])
                    if not isinstance(historico, list):
                        historico = []
                    historico.append({
                        "acao": "prestacao_pendente",
                        "por_nome": "prazo de prestação de contas",
                        "em": datetime.now(timezone.utc).isoformat(),
                    })

                    patch = {
                        "status": "prest_pendente",
                        "atualizadoEm": datetime.now(timezone.utc).isoformat(),
                        "historico": historico,
                    }
                    db.execute(
                        text(
                            "UPDATE colecoes_documentos "
                            "SET dados = dados || CAST(:patch AS jsonb), atualizado_em = NOW() "
                            "WHERE rede_id = :r AND colecao = 'pedidos' AND doc_id = :id"
                        ),
                        {"r": rede, "id": doc_id, "patch": json.dumps(patch)},
                    )
                    db.commit()
                    marcados += 1

                if marcados or datados:
                    logger.info(
                        "[pedido] %s: %d passaram a prest_pendente em %s, %d receberam prazo_prestacao",
                        rede, marcados, hoje, datados,
                    )
            except Exception:
                logger.error("[pedido] prestacao pendente falhou em %s", rede, exc_info=True)
                db.rollback()
    finally:
        db.close()
