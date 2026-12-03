# -*- coding: utf-8 -*-
"""
test_prestacao_individual.py — Tarefa 81 (4.4 e 4.2 B): prestação de contas individual.

  - prazo = fim da ação + 30 dias; o pedido vira `prest_pendente` em D+1 do fim;
  - a régua PRESTACAO_CONTAS_INDIVIDUAL (D+1, D+15, D+25, D+30) tem coletor;
  - prestação vencida bloqueia novo envio/aprovação de pedido do inadimplente.
"""

import uuid
from datetime import date, timedelta

import pytest
from fastapi import HTTPException
from fastapi.testclient import TestClient
from sqlalchemy import text

from app.core.database import SessionLocal
from app.core.security import criar_jwt
from app.main import app
from app.models.acesso import Pedido
from app.services.hooks.pedido_hooks import (
    deve_passar_a_prestacao_pendente,
    prazo_da_prestacao,
)
from app.services.inadimplencia_service import exigir_adimplencia
from app.tasks.monitoring.regua_alertas import COLETORES, REGUA, marco_atingido


client = TestClient(app)


def test_prazo_e_pendencia_separados():
    p = {"status": "aprovado", "data_ida": "2026-05-01", "data_volta": "2026-05-10"}
    assert prazo_da_prestacao(p) == "2026-06-09"  # 10/05 + 30 dias
    # Prazo antigo (5 dias) gravado no pedido é substituído pelo cálculo a partir das datas.
    assert prazo_da_prestacao({**p, "prazo_prestacao": "2026-05-15"}) == "2026-06-09"
    assert not deve_passar_a_prestacao_pendente(p, "2026-05-10")
    assert deve_passar_a_prestacao_pendente(p, "2026-05-11")  # D+1 do fim
    assert deve_passar_a_prestacao_pendente({**p, "status": "em_execucao"}, "2026-05-11")
    assert not deve_passar_a_prestacao_pendente({**p, "status": "prest_em_analise"}, "2026-06-30")


def test_regua_prestacao_individual_tem_coletor_e_marcos():
    evento = REGUA["PRESTACAO_CONTAS_INDIVIDUAL"]
    assert "PRESTACAO_CONTAS_INDIVIDUAL" in COLETORES
    fim = date(2026, 5, 10)
    assert [marco_atingido(evento, fim, fim + timedelta(days=d)) for d in (1, 15, 25, 30)] == [
        1,
        15,
        25,
        30,
    ]
    assert marco_atingido(evento, fim, fim + timedelta(days=2)) is None


def _headers(rede: str, quem: str) -> dict[str, str]:
    return {
        "Authorization": "Bearer "
        + criar_jwt(
            {
                "sub": quem,
                "email": quem,
                "nome": quem,
                "rede": rede,
                "plataforma": True,
            }
        )
    }


def test_prestacao_vencida_bloqueia_novo_pedido_e_coletor_encontra():
    db = SessionLocal()
    rede = "demo"
    sufixo = uuid.uuid4().hex[:6]
    email = f"inadimplente_{sufixo}@ufg.br"
    fim = date.today() - timedelta(days=40)
    vencido = Pedido(
        rede_id=rede,
        status="prest_pendente",
        rubrica="manutencao_projetos",
        descricao="Pedido antigo sem prestação",
        data_ida=fim - timedelta(days=5),
        data_volta=fim,
        prazo_prestacao=fim + timedelta(days=30),
        solicitante_email=email,
        solicitante_nome="Fulano Inadimplente",
    )
    db.add(vencido)
    db.commit()
    criados = [vencido.id]
    try:
        with pytest.raises(HTTPException) as exc:
            exigir_adimplencia(db, rede, emails=(email,))
        assert exc.value.status_code == 422
        assert "vencida" in exc.value.detail

        # Rascunho passa; o envio é recusado.
        r = client.post(
            f"/api/{rede}/pedidos",
            headers=_headers(rede, email),
            json={"rubrica": "manutencao_projetos", "status": "rascunho", "descricao": "novo"},
        )
        assert r.status_code in (200, 201), r.text
        criados.append(uuid.UUID(r.json()["id"]))
        r2 = client.put(
            f"/api/{rede}/pedidos/{r.json()['id']}",
            headers=_headers(rede, email),
            json={"status": "enviado"},
        )
        assert r2.status_code == 422, r2.text
        assert "Prestação de contas individual em atraso" in r2.text

        ocorrencias = [
            oc
            for oc in COLETORES["PRESTACAO_CONTAS_INDIVIDUAL"](db, rede, date.today())
            if oc["entidade_id"] == str(vencido.id)
        ]
        assert len(ocorrencias) == 1
        assert ocorrencias[0]["ancora"] == fim
        assert {"email": email, "uid": email} in ocorrencias[0]["extras"]
    finally:
        db.rollback()
        db.execute(text("DELETE FROM pedidos WHERE id = ANY(:ids)"), {"ids": criados})
        db.commit()
        db.close()
