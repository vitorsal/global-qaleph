# -*- coding: utf-8 -*-
"""
test_auditoria_contexto.py — Tarefa 80 (4.3): a trilha de mutações identifica o autor, o
perfil ativo e o IP da requisição.
"""

import uuid

from fastapi.testclient import TestClient
from sqlalchemy import text

from app.core import contexto_auditoria
from app.core.database import SessionLocal
from app.core.security import criar_jwt
from app.db.session import get_audit_context, set_audit_context
from app.main import app


client = TestClient(app)


def test_mutacao_por_http_grava_usuario_papel_e_ip():
    uid = uuid.uuid4()
    token = criar_jwt(
        {
            "id": str(uid),
            "email": f"auditor_{uid.hex[:6]}@qaleph.test",
            "nome": "Auditor",
            "plataforma": True,
        }
    )
    db = SessionLocal()
    pedido_id = None
    try:
        r = client.post(
            "/api/demo/pedidos",
            headers={"Authorization": f"Bearer {token}", "X-Real-IP": "203.0.113.7"},
            json={"rubrica": "manutencao_projetos", "status": "rascunho", "descricao": "T80"},
        )
        assert r.status_code in (200, 201), r.text
        pedido_id = r.json()["id"]
        linha = db.execute(
            text(
                "SELECT usuario_id, papel, ip FROM auditoria_mutacao "
                "WHERE tabela = 'pedidos' AND registro_id = :id AND operacao = 'INSERT'"
            ),
            {"id": pedido_id},
        ).one()
        assert linha.usuario_id == uid
        assert linha.papel == "plataforma"
        assert linha.ip == "203.0.113.7"
    finally:
        if pedido_id:
            db.execute(text("DELETE FROM pedidos WHERE id = :id"), {"id": pedido_id})
            db.commit()
        db.close()


def test_contexto_explicito_prevalece_e_fora_de_requisicao_nao_vaza():
    assert contexto_auditoria.obter() == {}
    tok = contexto_auditoria.iniciar(usuario_id="nao-e-uuid", ip="10.0.0.1", papel="beneficiario")
    try:
        contexto_auditoria.registrar_papel("comite_gestor")
        outro = uuid.uuid4()
        set_audit_context(usuario_id=outro, motivo="job")
        ctx = get_audit_context()
        assert ctx["usuario_id"] == outro
        assert ctx["papel"] == "comite_gestor"
        assert ctx["ip"] == "10.0.0.1"
        assert ctx["motivo"] == "job"
    finally:
        contexto_auditoria.encerrar(tok)
        set_audit_context()
    assert contexto_auditoria.obter() == {}
    contexto_auditoria.registrar_papel("ignorado")  # sem requisição: não faz nada
    assert contexto_auditoria.obter() == {}
