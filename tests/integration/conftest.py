"""Fixtures compartilhadas dos testes de integração.

Bypass sancionado **apenas nos testes**: a trilha de auditoria é imutável em produção
(trigger ``fn_auditoria_imutavel``), mas o teardown dos testes precisa remover as linhas
geradas na rede/registro de teste. Só os ``DELETE`` que miram ``auditoria_mutacao`` ou
``auditoria_acesso_dados`` rodam com ``session_replication_role = replica`` (desliga os
triggers só durante aquele comando); o restante da suíte continua sob todas as travas.
"""

from __future__ import annotations

import re

import pytest
from sqlalchemy import event
from sqlalchemy.engine import Engine


_DELETE_AUDITORIA = re.compile(
    r"^\s*DELETE\s+FROM\s+\"?(auditoria_mutacao|auditoria_acesso_dados)\"?\b", re.IGNORECASE
)


@event.listens_for(Engine, "before_cursor_execute")
def _liberar_trilha_antes(conn, cursor, statement, parameters, context, executemany):
    if _DELETE_AUDITORIA.match(statement):
        cursor.execute("SET LOCAL session_replication_role = replica")


@event.listens_for(Engine, "after_cursor_execute")
def _restaurar_trilha_depois(conn, cursor, statement, parameters, context, executemany):
    if _DELETE_AUDITORIA.match(statement):
        cursor.execute("SET LOCAL session_replication_role = DEFAULT")


@pytest.fixture(autouse=True)
def _purgar_fila_coletores_orfa():
    """Remove da fila jobs pendentes deixados por redes temporárias de testes anteriores.

    Vários testes criam redes temporárias (hooks enfileiram coletas) e o teardown não limpa
    `fila_coletores`. Como `worker.processar_proximo_job` consome o job pendente mais antigo de
    **qualquer** rede, esses resíduos eram executados no lugar do job do teste atual.
    """
    _purgar()
    yield
    _purgar()


def _purgar() -> None:
    from sqlalchemy import text

    from app.core.database import SessionLocal

    with SessionLocal() as db:
        db.execute(
            text(
                "DELETE FROM fila_coletores WHERE status = 'pendente' "
                "AND (rede_id !~ '^(demo|gaia)$' AND rede_id ~ '^(tst|o[0-9]|fi|rm|r)_')"
            )
        )
        db.commit()
