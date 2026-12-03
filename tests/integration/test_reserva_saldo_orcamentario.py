# -*- coding: utf-8 -*-
"""
test_reserva_saldo_orcamentario.py — Reserva e trava de saldo da Linha Orçamentária.

  - Tarefa 71 (4.1 C.3 / 4.2 A.6-7): aprovar um pedido reserva o valor na linha e recusa
    quando passa do Saldo Disponível; rejeitar estorna a reserva.
  - Tarefa 72 (4.1 C.3): a despesa avulsa desconta o Reservado de outros pedidos e o
    Devolvido; a despesa do pedido consome a própria reserva, sem desconto em dobro.
  - Tarefa 73 (4.1 C.5): compra parcelada no Cartão BB é recusada.
  - 4.1 C.4: remanejamento interno só em `Manutenção de projetos`.
"""

import uuid
from datetime import date

import pytest
from fastapi.testclient import TestClient
from pydantic import ValidationError
from sqlalchemy import text

from app.core.database import SessionLocal
from app.core.security import criar_jwt
from app.main import app
from app.models import DiagnosticoIes, Orcamento, Rede, RepasseRecurso
from app.models.acesso import Pedido
from app.schemas.orcamento import _VEDACOES_MANUAL_22, OrcamentoCreate, RegistrarDespesaPayload


client = TestClient(app)


def _headers_admin(rede: str, quem: str = "decisor") -> dict[str, str]:
    token = criar_jwt(
        {
            "sub": f"{quem}_{rede}@qaleph.test",
            "email": f"{quem}_{rede}@qaleph.test",
            "nome": "Auditor Reserva",
            "rede": rede,
            "plataforma": True,
        }
    )
    return {"Authorization": f"Bearer {token}"}


@pytest.fixture
def rede_orc():
    db = SessionLocal()
    rede_id = f"rsv_{uuid.uuid4().hex[:6]}"
    db.add(
        Rede(
            id=rede_id,
            nome=f"Rede {rede_id}",
            ativa=True,
            periodo_inicio="2026-01-01",
            periodo_fim="2030-12-31",
        )
    )
    db.commit()
    db.add(
        DiagnosticoIes(
            rede_id=rede_id,
            ies="UFG",
            papel="coordenadora",
            is_coordenadora=True,
            uf="GO",
            regiao="CENTRO_OESTE",
        )
    )
    db.execute(
        text(
            "INSERT INTO catalogo_subrubrica_auxpe "
            "(codigo, categoria, descricao, exige_justificativa, base_normativa, ativo) "
            "VALUES ('EV_PJ_ADMIN_LOGISTICA', 'eventos', 'Logistica PJ', false, 'Manual AUXPE 3.1', true) "
            "ON CONFLICT (codigo) DO NOTHING"
        )
    )
    db.commit()
    linha = Orcamento(
        id=f"ORC-{uuid.uuid4().hex[:8]}",
        rede_id=rede_id,
        nivel="comite_gestor",
        instituicao_id="UFG",
        ies="UFG",
        rubrica="acoes_institucionais",
        natureza_despesa="custeio",
        fonte="capes",
        aprovado=1000.0,
        executado=0.0,
        valor_empenhado=0.0,
        exercicio=2026,
    )
    rep = RepasseRecurso(
        id=uuid.uuid4(),
        rede_id=rede_id,
        ies="UFG",
        tipo_instrumento="ted",
        valor_repassado=1000.0,
        vigencia_inicio=date(2026, 1, 1),
        vigencia_fim=date(2029, 12, 31),
        ano=2026,
    )
    db.add_all([linha, rep])
    db.commit()
    try:
        yield db, rede_id, linha.id, str(rep.id)
    finally:
        db.rollback()
        db.execute(
            text(
                "DELETE FROM despesa_vedacao_checklist "
                "WHERE despesa_id IN (SELECT id FROM despesas WHERE rede_id = :r)"
            ),
            {"r": rede_id},
        )
        for tabela in ("despesas", "pedidos", "repasses", "orcamento", "auditoria_mutacao"):
            db.execute(text(f"DELETE FROM {tabela} WHERE rede_id = :r"), {"r": rede_id})
        db.execute(text("DELETE FROM diagnostico_ies WHERE rede_id = :r"), {"r": rede_id})
        db.execute(text("DELETE FROM redes WHERE id = :r"), {"r": rede_id})
        db.commit()
        db.close()


def _pedido(rede: str, valor: float, status: str = "aprovado", **extra) -> dict:
    return {
        "rubrica": "acoes_institucionais",
        "ies": "UFG",
        "item": "Evento da Rede",
        "ano": 2026,
        "valor": valor,
        "status": status,
        "descricao": "Pedido de teste da reserva",
        **extra,
    }


def _aprovar(rede: str, valor: float, **extra):
    """Solicitante grava `enviado`; outra pessoa decide (segregação de funções)."""
    criado = client.post(
        f"/api/{rede}/pedidos",
        headers=_headers_admin(rede, "solicitante"),
        json=_pedido(rede, valor, status="enviado", **extra),
    )
    assert criado.status_code in (200, 201), criado.text
    return client.put(
        f"/api/{rede}/pedidos/{criado.json()['id']}",
        headers=_headers_admin(rede),
        json={"status": "aprovado"},
    ), criado.json()["id"]


def _reservado(db, linha_id: str) -> float:
    db.expire_all()
    return float(db.query(Orcamento).filter(Orcamento.id == linha_id).one().valor_empenhado or 0)


def _despesa(rede: str, linha_id: str, rep_id: str, valor: float, **extra) -> dict:
    arq = str(uuid.uuid4())
    return {
        "orcamento_id": linha_id,
        "repasse_id": rep_id,
        "data_despesa": "2026-06-10",
        "numero_comprovante": f"NF-{uuid.uuid4().hex[:6]}",
        "tipo_despesa": "custeio",
        "natureza_despesa": "custeio",
        "subrubrica_codigo": "EV_PJ_ADMIN_LOGISTICA",
        "descricao": "Despesa de teste",
        "valor": valor,
        "meio_pagamento_auxpe": "CARTAO_CREDITO",
        "favorecido_nome": "Fornecedor Beta",
        "favorecido_documento": "11222333000181",
        "favorecido_tipo_documento": "CNPJ",
        "favorecido_socios_declarados": True,
        "declaracao_ausencia_parentesco": True,
        "vedacoes_verificadas": sorted(_VEDACOES_MANUAL_22),
        "comprovante_despesa": {"arquivo_id": arq},
        "arquivo_id": arq,
        **extra,
    }


def test_aprovar_pedido_reserva_e_rejeitar_estorna(rede_orc):
    db, rede, linha_id, _rep = rede_orc
    hdr = _headers_admin(rede)

    r, _ = _aprovar(rede, 600)
    assert r.status_code == 200, r.text
    ped = r.json()
    assert ped["orcamento_id"] == linha_id
    assert float(ped["valor_reservado"]) == 600
    assert _reservado(db, linha_id) == 600

    # Segundo pedido de 500 passa do saldo (1000 − 600): aprovação recusada, nada gravado.
    r2, id2 = _aprovar(rede, 500)
    assert r2.status_code == 422, r2.text
    assert "Saldo insuficiente" in r2.text
    assert _reservado(db, linha_id) == 600
    db.expire_all()
    assert db.query(Pedido).filter(Pedido.id == uuid.UUID(id2)).one().status == "enviado"

    # O formulário não mexe na reserva.
    r3 = client.put(
        f"/api/{rede}/pedidos/{ped['id']}",
        headers=hdr,
        json={"valor_reservado": 0, "orcamento_id": None, "descricao": "ajuste"},
    )
    assert r3.status_code == 200, r3.text
    assert float(r3.json()["valor_reservado"]) == 600

    # Rejeição estorna a reserva para o Saldo Disponível.
    r4 = client.put(f"/api/{rede}/pedidos/{ped['id']}", headers=hdr, json={"status": "rejeitado"})
    assert r4.status_code == 200, r4.text
    assert float(r4.json()["valor_reservado"]) == 0
    assert _reservado(db, linha_id) == 0


def test_pedido_de_custeio_sem_linha_nao_e_aprovado(rede_orc):
    _db, rede, _linha, _rep = rede_orc
    r, _ = _aprovar(rede, 100, rubrica="missoes_trabalho")
    assert r.status_code == 422, r.text
    assert "Não há Linha Orçamentária" in r.text


def test_despesa_desconta_reservado_de_outros_e_consome_a_propria(rede_orc):
    db, rede, linha_id, rep_id = rede_orc
    hdr = _headers_admin(rede)
    r0, _ = _aprovar(rede, 700)
    ped = r0.json()
    assert _reservado(db, linha_id) == 700

    # Despesa avulsa de 400: disponível é 1000 − 700 reservados = 300.
    r = client.post(
        f"/api/orcamento/{rede}/registrar-despesa",
        headers=hdr,
        json=_despesa(rede, linha_id, rep_id, 400),
    )
    assert r.status_code == 422, r.text
    assert "reservado 700" in r.text

    # A despesa do próprio pedido usa a reserva (300 livres + 700 dele) e a consome.
    r2 = client.post(
        f"/api/orcamento/{rede}/registrar-despesa",
        headers=hdr,
        json=_despesa(rede, linha_id, rep_id, 650, pedido_id=ped["id"]),
    )
    assert r2.status_code in (200, 201), r2.text
    assert _reservado(db, linha_id) == 50
    db.expire_all()
    p = db.query(Pedido).filter(Pedido.id == uuid.UUID(ped["id"])).one()
    assert float(p.valor_reservado) == 50

    # Prestação aprovada baixa o que sobrou da reserva (4.2 B.4).
    r3 = client.put(
        f"/api/{rede}/pedidos/{ped['id']}", headers=hdr, json={"status": "prest_aprovada"}
    )
    assert r3.status_code == 200, r3.text
    assert _reservado(db, linha_id) == 0


def test_despesa_desconta_devolvido_de_saldo_nao_executado(rede_orc):
    db, rede, linha_id, rep_id = rede_orc
    db.execute(text("UPDATE orcamento SET devolvido = 900 WHERE id = :i"), {"i": linha_id})
    db.commit()
    r = client.post(
        f"/api/orcamento/{rede}/registrar-despesa",
        headers=_headers_admin(rede),
        json=_despesa(rede, linha_id, rep_id, 200),
    )
    assert r.status_code == 422, r.text
    assert "devolvido 900" in r.text


def test_compra_parcelada_vedada(rede_orc):
    _db, rede, linha_id, rep_id = rede_orc
    body = _despesa(rede, linha_id, rep_id, 100, parcelas=3)
    with pytest.raises(ValidationError, match="parcelada"):
        RegistrarDespesaPayload.model_validate(body)
    r = client.post(
        f"/api/orcamento/{rede}/registrar-despesa", headers=_headers_admin(rede), json=body
    )
    assert r.status_code == 422
    assert "parcelada" in r.text
    # Mesmo pelo caminho que não passa pelo schema (/api/functions).
    from app.services import orcamento_service

    with pytest.raises(Exception, match="parcelada"):
        orcamento_service.registrar_despesa(
            _db, rede, {**body, "parcelas": 2}, {"email": "x@y", "plataforma": True}
        )


def test_remanejamento_interno_so_em_manutencao_de_projetos():
    base = {
        "exercicio": 2026,
        "rubrica": "missoes_trabalho",
        "nivel": "comite_gestor",
        "instituicao_id": "comite_gestor",
        "aprovado": 10,
        "permitir_remanejamento": True,
        "autorizacao_previa_capes_numero": "OF-1",
    }
    with pytest.raises(ValidationError, match="Manutenção de projetos"):
        OrcamentoCreate.model_validate(base)
    with pytest.raises(ValidationError, match="Autorização Prévia"):
        OrcamentoCreate.model_validate(
            {**base, "rubrica": "manutencao_projetos", "autorizacao_previa_capes_numero": None}
        )
    assert OrcamentoCreate.model_validate({**base, "rubrica": "manutencao_projetos"})
