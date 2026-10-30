# -*- coding: utf-8 -*-
"""
relatorios_service.py — Regras de negócio para cronograma de relatórios obrigatórios à CAPES.
"""

import json
from typing import Dict, Any, List
from sqlalchemy import text
from sqlalchemy.orm import Session

from automacao.services.redes_service import exigir_pode_gerir_rede


def gerar_cronograma_relatorios(db: Session, rede: str, user: dict) -> Dict[str, Any]:
    """Monta o calendário obrigatório de relatórios anuais (5 anos) + final à CAPES."""
    exigir_pode_gerir_rede(db, user, rede)

    rede_row = db.execute(text("SELECT config FROM redes WHERE id = :r"), {"r": rede}).fetchone()
    config = rede_row[0] if rede_row and rede_row[0] else {}
    vigencia = config.get("vigencia") or {}
    ano_inicio = int(str(vigencia.get("inicio", "2025"))[:4])

    relatorios_gerados: List[str] = []
    for i in range(1, 6):
        doc_id = f"anual_{ano_inicio + i - 1}"
        rel_dados = {
            "tipo": "anual",
            "ano": ano_inicio + i - 1,
            "periodo": f"{ano_inicio + i - 1}",
            "status": "pendente",
            "prazo_entrega": f"{ano_inicio + i}-02-28",
        }
        db.execute(
            text("""
                INSERT INTO colecoes_documentos (rede_id, colecao, doc_id, dados, criado_em, atualizado_em)
                VALUES (:r, 'relatorios', :id, :dados::jsonb, NOW(), NOW())
                ON CONFLICT (rede_id, colecao, doc_id) DO NOTHING;
            """),
            {"r": rede, "id": doc_id, "dados": json.dumps(rel_dados)},
        )
        relatorios_gerados.append(doc_id)

    db.commit()
    return {"ok": True, "relatorios": relatorios_gerados}
