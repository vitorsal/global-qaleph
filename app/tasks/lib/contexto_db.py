# -*- coding: utf-8 -*-
"""
contexto_db.py — acesso ao banco para scripts batch e coletores.

Substituto nativo de _lib/contexto.py. Usa SessionLocal de
app.core.database e elimina toda dependencia do Firestore.

As classes PostgresSnapshot, PostgresDocumentRef e PostgresCollectionRef
mantêm a interface de "coleção de documentos" que os coletores usam
(.stream()/.get()/.set()), mas cada coleção é lida e gravada na sua tabela
relacional por um adaptador (app/tasks/lib/adaptadores.py).
"""

import os

from app.core.config import settings
from app.core.database import SessionLocal
from app.tasks.lib.adaptadores import adaptador


LAYOUT = "por_rede"

_REDE = settings.CGT_REDE or ""


def definir_rede(rede):
    global _REDE
    if rede:
        _REDE = rede
    if not _REDE:
        raise SystemExit(
            "Nenhuma rede definida. Passe --rede <nome> ou defina CGT_REDE no .env.\n"
            "Nao ha default de proposito para evitar gravar em cliente indevido."
        )
    return _REDE


def rede_atual():
    return _REDE


# Cada coleção lógica é servida por um adaptador relacional (adaptadores.py).
# Não existe mais armazenamento genérico: coleção sem adaptador gera erro.


class PostgresSnapshot:
    def __init__(self, doc_id, data, reference=None):
        self.id = str(doc_id)
        self._data = data if isinstance(data, dict) else {}
        self.exists = data is not None
        self.reference = reference

    def to_dict(self):
        return self._data.copy() if self._data else {}


class PostgresDocumentRef:
    def __init__(self, rede, colecao, doc_id):
        self.rede = rede
        self.colecao = colecao
        self.id = str(doc_id)

    def get(self):
        a = adaptador(self.colecao)
        with SessionLocal() as session:
            dados = a.obter(session, self.rede, self.id)
        return PostgresSnapshot(self.id, dados, reference=self)

    def set(self, dados, merge=False):
        a = adaptador(self.colecao)
        with SessionLocal() as session:
            a.gravar(session, self.rede, self.id, dados or {})
            session.commit()

    def update(self, dados):
        return self.set(dados, merge=True)

    def delete(self):
        raise RuntimeError(f"Coletores não excluem registros de '{self.colecao}': use a aplicação.")


class PostgresCollectionRef:
    def __init__(self, rede, colecao):
        self.rede = rede
        self.colecao = colecao
        self._filtros = []

    def document(self, doc_id):
        return PostgresDocumentRef(self.rede, self.colecao, doc_id)

    def where(self, campo, op, valor):
        novo = PostgresCollectionRef(self.rede, self.colecao)
        novo._filtros = list(self._filtros)
        novo._filtros.append((campo, op, valor))
        return novo

    def _passa_filtros(self, dados):
        for campo, op, val in self._filtros:
            v = dados.get(campo)
            v = "" if v is None else str(v)
            if op == "==" and v != str(val):
                return False
            if op == ">=" and v < str(val):
                return False
            if op == "<=" and v > str(val):
                return False
        return True

    def stream(self):
        a = adaptador(self.colecao)
        with SessionLocal() as session:
            linhas = list(a.ler(session, self.rede))
        for doc_id, dados in sorted(linhas, key=lambda x: x[0]):
            if self._passa_filtros(dados):
                yield PostgresSnapshot(
                    doc_id, dados, reference=PostgresDocumentRef(self.rede, self.colecao, doc_id)
                )


def col(nome, rede=None):
    r = rede or _REDE
    prefixo = os.getenv("CGT_PREFIXO", "cgt_")
    limpo = nome[len(prefixo) :] if nome.startswith(prefixo) else nome
    return PostgresCollectionRef(r, limpo)


def caminho(nome, rede=None):
    r = rede or _REDE
    prefixo = os.getenv("CGT_PREFIXO", "cgt_")
    limpo = nome[len(prefixo) :] if nome.startswith(prefixo) else nome
    return f"redes/{r}/{limpo}"


def redes_ativas():
    from sqlalchemy import text

    with SessionLocal() as session:
        rows = session.execute(text("SELECT id FROM redes WHERE ativa = TRUE")).fetchall()
        ativas = [r[0] for r in rows]
        return ativas or ([_REDE] if _REDE else ["demo"])


def config_rede(rede=None):
    from sqlalchemy import text

    r = rede or _REDE
    with SessionLocal() as session:
        row = session.execute(text("SELECT config FROM redes WHERE id = :r"), {"r": r}).fetchone()
        return row[0] if row and row[0] else {}


def db_collection(nome):
    """Coleção global (fora de rede): receitas_scraping, plataforma_fila_receitas."""
    return PostgresCollectionRef("__global__", nome)
