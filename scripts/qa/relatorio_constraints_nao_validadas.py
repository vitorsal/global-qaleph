# -*- coding: utf-8 -*-
"""
relatorio_constraints_nao_validadas.py — relatório de linhas violadoras.

A Onda 2.11 do plano de execução (`docs/specs/auditoria_conformidade_capes_global_gaia.md`)
manda rodar `VALIDATE CONSTRAINT` em todas as constraints `NOT VALID` **após
relatório de linhas violadoras**. Este script produz esse relatório: para cada
constraint ainda não validada, conta quantas linhas a impediriam de validar.

O relatório é só leitura — não altera nada. Rodar antes da janela:

    docker compose exec app python scripts/qa/relatorio_constraints_nao_validadas.py

A contagem usa `NOT (<expressão>)` para CHECK e um anti-join para FK, que é o
mesmo critério do `VALIDATE`. `NULL` nunca viola nenhum dos dois.
"""

from __future__ import annotations

import sys

from sqlalchemy import text

from app.core.database import engine


_SQL_NAO_VALIDADAS = """
SELECT c.oid,
       c.conrelid::regclass::text AS tabela,
       c.conname,
       c.contype,
       pg_get_constraintdef(c.oid) AS definicao
FROM pg_constraint c
WHERE NOT c.convalidated
  AND c.connamespace = 'public'::regnamespace
ORDER BY c.contype, c.conrelid::regclass::text, c.conname
"""


def _sem_sufixo_not_valid(definicao: str) -> str:
    """`pg_get_constraintdef` devolve a definição com ` NOT VALID` ao final."""
    texto = definicao.strip()
    return texto[: -len("NOT VALID")].strip() if texto.endswith("NOT VALID") else texto


def _contar_violacoes_check(conn, tabela: str, definicao: str) -> int | str:
    """`definicao` vem como `CHECK ((<expr>))`; conta as linhas em que a expressão é falsa."""
    texto = _sem_sufixo_not_valid(definicao)
    expr = texto[len("CHECK ") :] if texto.startswith("CHECK ") else texto
    try:
        return int(conn.execute(text(f"SELECT count(*) FROM {tabela} WHERE NOT {expr}")).scalar())
    except Exception as exc:  # expressões exóticas: reporta em vez de abortar
        conn.rollback()
        return f"erro: {type(exc).__name__}"


def _contar_violacoes_fk(conn, tabela: str, definicao: str) -> int | str:
    """Anti-join entre as colunas de origem e as de destino declaradas na FK."""
    texto = _sem_sufixo_not_valid(definicao)
    try:
        cols_origem = texto.split("FOREIGN KEY (", 1)[1].split(")", 1)[0]
        resto = texto.split("REFERENCES ", 1)[1]
        destino = resto.split("(", 1)[0].strip()
        cols_destino = resto.split("(", 1)[1].split(")", 1)[0]

        origem = [c.strip() for c in cols_origem.split(",")]
        alvo = [c.strip() for c in cols_destino.split(",")]
        nao_nulo = " AND ".join(f"o.{c} IS NOT NULL" for c in origem)
        igualdade = " AND ".join(f"d.{a} = o.{o}" for a, o in zip(alvo, origem, strict=True))

        return int(
            conn.execute(
                text(
                    f"SELECT count(*) FROM {tabela} o "
                    f"WHERE {nao_nulo} "
                    f"AND NOT EXISTS (SELECT 1 FROM {destino} d WHERE {igualdade})"
                )
            ).scalar()
        )
    except Exception as exc:
        conn.rollback()
        return f"erro: {type(exc).__name__}"


def main() -> int:
    with engine.connect() as conn:
        linhas = conn.execute(text(_SQL_NAO_VALIDADAS)).fetchall()

        if not linhas:
            print("Nenhuma constraint NOT VALID no schema public.")
            return 0

        print(f"{len(linhas)} constraint(s) NOT VALID no schema public.\n")
        print(f"{'VIOLAM':>8}  {'TIPO':<6} {'TABELA':<32} CONSTRAINT")
        print("-" * 100)

        bloqueadas = 0
        for _oid, tabela, conname, contype, definicao in linhas:
            if contype == "c":
                n = _contar_violacoes_check(conn, tabela, definicao)
            elif contype == "f":
                n = _contar_violacoes_fk(conn, tabela, definicao)
            else:
                n = "n/a"

            if isinstance(n, int) and n > 0:
                bloqueadas += 1
            rotulo = {"c": "CHECK", "f": "FK"}.get(contype, contype)
            print(f"{str(n):>8}  {rotulo:<6} {tabela:<32} {conname}")

        print("-" * 100)
        print(
            f"{bloqueadas} constraint(s) com linhas violadoras — essas permanecerão NOT VALID "
            "até o saneamento dos dados."
        )
    return 0


if __name__ == "__main__":
    sys.exit(main())
