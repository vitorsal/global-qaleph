# -*- coding: utf-8 -*-
"""
migrar_colecoes_para_relacional.py — Script idempotente para migrar registros
existentes em colecoes_documentos (JSONB) para as tabelas relacionais da Onda 0.

Uso:
    python3 -m app.db.migrar_colecoes_para_relacional
"""

import uuid

from sqlalchemy import text

from app.core.database import SessionLocal
from app.routers.colecoes_relacionais import (
    MODELOS_RELACIONAIS,
    _aplicar_payload,
)


def _uuid_deterministico(rede_id: str, colecao: str, doc_id: str) -> uuid.UUID:
    try:
        return uuid.UUID(str(doc_id))
    except ValueError:
        return uuid.uuid5(uuid.NAMESPACE_DNS, f"{rede_id}:{colecao}:{doc_id}")


def migrar_colecoes_jsonb() -> dict[str, int]:
    """Migra documentos de colecoes_documentos para as tabelas relacionais tipadas."""
    db = SessionLocal()
    contadores: dict[str, int] = {}
    try:
        for colecao, modelo in MODELOS_RELACIONAIS.items():
            # Caso especial: acolhimento_iah vem de colecao='curriculo_internacional' com registro='acolhimento'
            if colecao == "acolhimento_iah":
                rows = db.execute(
                    text(
                        """
                        SELECT rede_id, doc_id, dados, criado_em, atualizado_em
                        FROM colecoes_documentos
                        WHERE colecao = 'curriculo_internacional'
                          AND dados->>'registro' = 'acolhimento'
                        """
                    )
                ).fetchall()
            else:
                rows = db.execute(
                    text(
                        """
                        SELECT rede_id, doc_id, dados, criado_em, atualizado_em
                        FROM colecoes_documentos
                        WHERE colecao = :colecao
                        """
                    ),
                    {"colecao": colecao},
                ).fetchall()

            migrados = 0
            for rede_id, doc_id, dados, criado_em, atualizado_em in rows:
                uid = _uuid_deterministico(rede_id, colecao, doc_id)
                existente = db.query(modelo).filter(modelo.id == uid).first()
                if existente:
                    continue

                payload = dict(dados or {}) if isinstance(dados, dict) else {}
                obj = modelo(id=uid, rede_id=rede_id)
                _aplicar_payload(obj, modelo, payload)

                if hasattr(modelo, "titulo") and not getattr(obj, "titulo", None):
                    obj.titulo = str(payload.get("nome") or payload.get("tipo") or doc_id).strip()
                if hasattr(modelo, "nome") and not getattr(obj, "nome", None):
                    obj.nome = str(payload.get("titulo") or doc_id).strip()
                if criado_em is not None and hasattr(obj, "criado_em"):
                    obj.criado_em = criado_em
                if atualizado_em is not None and hasattr(obj, "atualizado_em"):
                    obj.atualizado_em = atualizado_em

                db.add(obj)
                migrados += 1

            db.commit()
            contadores[colecao] = migrados
    finally:
        db.close()

    return contadores


if __name__ == "__main__":
    resultado = migrar_colecoes_jsonb()
    total = sum(resultado.values())
    print(f"Migração Onda 0 concluída: {total} registro(s) migrado(s).")
    for col, qtd in resultado.items():
        if qtd:
            print(f"  - {col}: {qtd}")
