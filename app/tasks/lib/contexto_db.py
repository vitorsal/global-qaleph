# -*- coding: utf-8 -*-
"""
contexto_db.py — acesso ao banco para scripts batch e coletores.

Substituto nativo de _lib/contexto.py. Usa SessionLocal de
app.core.database e elimina toda dependencia do Firestore.

As classes PostgresSnapshot, PostgresDocumentRef e PostgresCollectionRef
mantêm a mesma interface que contexto.py expunha, para que os coletores
existentes funcionem sem reescrita massiva de cada .stream()/.set()/.get().
"""

import json
import os

from app.core.config import settings
from app.core.database import SessionLocal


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
        from sqlalchemy import text

        with SessionLocal() as session:
            row = session.execute(
                text(
                    "SELECT dados FROM colecoes_documentos "
                    "WHERE rede_id = :r AND colecao = :c AND doc_id = :id"
                ),
                {"r": self.rede, "c": self.colecao, "id": self.id},
            ).fetchone()
            return PostgresSnapshot(self.id, row[0] if row else None, reference=self)

    def set(self, dados, merge=False):
        from sqlalchemy import text

        payload = json.dumps(dados, default=str)
        with SessionLocal() as session:
            if merge:
                session.execute(
                    text(
                        "INSERT INTO colecoes_documentos (rede_id, colecao, doc_id, dados, atualizado_em) "
                        "VALUES (:r, :c, :id, CAST(:dados AS jsonb), NOW()) "
                        "ON CONFLICT (rede_id, colecao, doc_id) "
                        "DO UPDATE SET dados = colecoes_documentos.dados || CAST(:dados AS jsonb), "
                        "atualizado_em = NOW()"
                    ),
                    {"r": self.rede, "c": self.colecao, "id": self.id, "dados": payload},
                )
            else:
                session.execute(
                    text(
                        "INSERT INTO colecoes_documentos (rede_id, colecao, doc_id, dados, atualizado_em) "
                        "VALUES (:r, :c, :id, CAST(:dados AS jsonb), NOW()) "
                        "ON CONFLICT (rede_id, colecao, doc_id) "
                        "DO UPDATE SET dados = CAST(:dados AS jsonb), atualizado_em = NOW()"
                    ),
                    {"r": self.rede, "c": self.colecao, "id": self.id, "dados": payload},
                )
            session.commit()

    def update(self, dados):
        return self.set(dados, merge=True)

    def delete(self):
        from sqlalchemy import text

        with SessionLocal() as session:
            session.execute(
                text(
                    "DELETE FROM colecoes_documentos "
                    "WHERE rede_id = :r AND colecao = :c AND doc_id = :id"
                ),
                {"r": self.rede, "c": self.colecao, "id": self.id},
            )
            session.commit()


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

    def stream(self):
        from sqlalchemy import text

        query = "SELECT doc_id, dados FROM colecoes_documentos WHERE rede_id = :r AND colecao = :c"
        params = {"r": self.rede, "c": self.colecao}

        for idx, (campo, op, val) in enumerate(self._filtros):
            p_name = f"val_{idx}"
            if op == "==":
                query += f" AND (dados->>'{campo}') = :{p_name}"
                params[p_name] = str(val)
            elif op == ">=":
                query += f" AND (dados->>'{campo}') >= :{p_name}"
                params[p_name] = str(val)
            elif op == "<=":
                query += f" AND (dados->>'{campo}') <= :{p_name}"
                params[p_name] = str(val)

        query += " ORDER BY doc_id"

        with SessionLocal() as session:
            rows = session.execute(text(query), params).fetchall()
            for r in rows:
                yield PostgresSnapshot(
                    r[0], r[1], reference=PostgresDocumentRef(self.rede, self.colecao, r[0])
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
    """Acesso direto a uma colecao global (fora de rede). Usado por receitas_scraping."""
    return PostgresCollectionRef("__global__", nome)
