# -*- coding: utf-8 -*-
"""
prestacao_pendente.py — Marca pedidos aprovados como prestação pendente.

Equivalente a marcarPrestacaoPendente (onSchedule) em fluxoDoPedido.ts.
Horário: diário 06:30 BRT (09:30 UTC).

No dia seguinte ao fim do uso (D+1), o pedido aprovado vira 'prest_pendente'; o prazo da
prestação é o fim do uso + 30 dias (4.4 / 4.2 B).
Roda antes do monitoramento de prazos para que os estados do dia já estejam certos.
"""

import logging
from datetime import UTC, datetime

from app.core.database import SessionLocal
from app.services import pedidos_repo
from app.services.hooks.pedido_hooks import (
    deve_passar_a_prestacao_pendente,
    prazo_da_prestacao,
)
from app.tasks.lib.contexto_db import hoje_sp, redes_ativas


logger = logging.getLogger(__name__)


def executar():
    """Entry point chamado pelo scheduler."""
    hoje = hoje_sp()
    db = SessionLocal()
    try:
        for rede in redes_ativas():
            try:
                rows = [
                    (p["id"], p)
                    for st in ("aprovado", "em_execucao", "executado")
                    for p in pedidos_repo.listar_dicts(db, rede, status=st)
                ]

                marcados = 0
                datados = 0

                for doc_id, dados in rows:
                    if not isinstance(dados, dict):
                        continue
                    p = dados

                    prazo = prazo_da_prestacao(p)
                    if prazo and p.get("prazo_prestacao") != prazo:
                        pedidos_repo.atualizar(db, rede, doc_id, {"prazo_prestacao": prazo})
                        datados += 1

                    if not deve_passar_a_prestacao_pendente(p, hoje):
                        continue

                    historico = p.get("historico", [])
                    if not isinstance(historico, list):
                        historico = []
                    historico.append(
                        {
                            "acao": "prestacao_pendente",
                            "por_nome": "prazo de prestação de contas",
                            "em": datetime.now(UTC).isoformat(),
                        }
                    )

                    pedidos_repo.atualizar(
                        db,
                        rede,
                        doc_id,
                        {
                            "status": "prest_pendente",
                            "historico": historico,
                        },
                    )
                    marcados += 1

                if marcados or datados:
                    logger.info(
                        "[pedido] %s: %d passaram a prest_pendente em %s, %d receberam prazo_prestacao",
                        rede,
                        marcados,
                        hoje,
                        datados,
                    )
            except Exception:
                logger.error("[pedido] prestacao pendente falhou em %s", rede, exc_info=True)
                db.rollback()
    finally:
        db.close()
