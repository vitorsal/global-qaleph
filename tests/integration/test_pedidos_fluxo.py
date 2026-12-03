# -*- coding: utf-8 -*-
"""Testes do fluxo de pedidos financeiros (PedidoPayload e endpoints /api/{rede}/pedidos)."""

import uuid
from datetime import date

import pytest
from fastapi.testclient import TestClient
from pydantic import ValidationError

from app.core.database import SessionLocal
from app.core.security import criar_jwt
from app.main import app
from app.models import Tema
from app.models.acesso import MembroRede, Pedido
from app.models.usuario import Usuario
from app.schemas.colecoes_onda0 import PedidoPayload


client = TestClient(app)


def _criar_tema_temporario(db, rede_id: str, nome: str) -> uuid.UUID:
    """O pedido exige tema existente na rede (422 se ausente): cria um temporário p/ o teste."""
    from sqlalchemy import func

    ultimo = db.query(func.max(Tema.numero)).filter(Tema.rede_id == rede_id).scalar() or 0
    tema = Tema(id=uuid.uuid4(), rede_id=rede_id, nome=nome, numero=int(ultimo) + 1, ods=[15])
    db.add(tema)
    db.commit()
    return tema.id


def _remover_tema_temporario(db, tema_id: uuid.UUID | None) -> None:
    if tema_id:
        db.rollback()
        db.query(Tema).filter(Tema.id == tema_id).delete()
        db.commit()


def _headers(email: str, nome: str = "Pesquisador Teste") -> dict[str, str]:
    token = criar_jwt({"sub": email, "email": email, "nome": nome, "plataforma": False})
    return {"Authorization": f"Bearer {token}"}


def test_pedido_payload_normaliza_campos_e_sincroniza_tema_id():
    payload = PedidoPayload.model_validate(
        {
            "tema": "Transição Energética",
            "rubrica": "missoes_trabalho",
            "ano": "",
            "valor": "1500.50",
            "meses": "",
            "data_ida": "10/07/2026",
            "data_volta": "2026-07-20",
            "beneficiario_email": "  Viajante@UFG.BR ",
            "beneficiario_vinculo": "",
        }
    )
    assert payload.tema == "Transição Energética"
    assert payload.tema_id == "Transição Energética"
    assert payload.ano is None
    assert payload.meses is None
    assert payload.valor == 1500.50
    assert payload.data_ida == date(2026, 7, 10)
    assert payload.data_volta == date(2026, 7, 20)
    assert payload.beneficiario_email == "viajante@ufg.br"
    assert payload.beneficiario_vinculo is None


def test_pedido_payload_rejeita_valor_negativo_e_data_invertida():
    with pytest.raises(ValidationError):
        PedidoPayload.model_validate({"valor": -1})

    with pytest.raises(ValidationError):
        PedidoPayload.model_validate({"data_ida": "2026-08-15", "data_volta": "2026-08-10"})


def test_pedido_payload_valida_bolsas_apenas_quando_rubrica_bolsas():
    with pytest.raises(ValidationError):
        PedidoPayload.model_validate(
            {
                "rubrica": "bolsas",
                "item": "Doutorado Sanduíche",
                "status": "enviado",
                "meses": 2,
            }
        )


def test_post_pedido_missao_persiste_em_pedidos_e_preenche_solicitante():
    db = SessionLocal()
    rede_id = "demo"
    email = f"coord_{uuid.uuid4().hex[:8]}@ufg.br"
    uid = uuid.uuid4()
    membro_id = uuid.uuid4()
    pedido_id = None
    tema_nome = f"Biodiversidade {uuid.uuid4().hex[:6]}"
    tema_id = None
    try:
        tema_id = _criar_tema_temporario(db, rede_id, tema_nome)
        db.add(
            Usuario(
                id=uid,
                email=email,
                nome="Profa. Maria Coord",
                plataforma=False,
            )
        )
        db.add(
            MembroRede(
                id=membro_id,
                email=email,
                nome="Profa. Maria Coord",
                rede_id=rede_id,
                papel="representante_programa",
                ies_origem="UFG",
                ativo=True,
            )
        )
        db.commit()

        resp = client.post(
            f"/api/{rede_id}/pedidos",
            headers=_headers(email, nome="Profa. Maria Coord"),
            json={
                "status": "enviado",
                "rubrica": "missoes_trabalho",
                "tema": tema_nome,
                "plano_acao": "PA-01",
                "ano": 2026,
                "valor": 8450.75,
                "descricao": "Missão de trabalho em Lisboa",
                "nome_viajante": "Dr. João Silva",
                "pais_destino": "Portugal",
                "destino_pais": "Portugal",
                "cidade_destino": "Lisboa",
                "data_ida": "2026-09-01",
                "data_volta": "2026-09-12",
                "beneficiario": "Dr. João Silva",
                "beneficiario_email": "JOAO.SILVA@UFG.BR",
                "beneficiario_vinculo": "docente",
            },
        )
        assert resp.status_code == 201, resp.text
        body = resp.json()
        pedido_id = body["id"]
        assert body["rubrica"] == "missoes_trabalho"
        assert body["status"] == "enviado"
        assert body["tema_id"] is not None
        assert uuid.UUID(str(body["tema_id"]))
        assert body["solicitante_email"] == email
        assert body["solicitante_nome"] == "Profa. Maria Coord"
        assert body["solicitante_uid"] in (str(uid), email)
        assert body["beneficiario_email"] == "joao.silva@ufg.br"
        assert float(body["valor"]) == pytest.approx(8450.75)

        resp_bad = client.post(
            f"/api/{rede_id}/pedidos",
            headers=_headers(email, nome="Profa. Maria Coord"),
            json={
                "rubrica": "missoes_trabalho",
                "data_ida": "2026-09-20",
                "data_volta": "2026-09-10",
                "valor": 1000,
            },
        )
        assert resp_bad.status_code == 422
    finally:
        if pedido_id:
            db.query(Pedido).filter(Pedido.id == uuid.UUID(pedido_id)).delete()
        db.query(MembroRede).filter(MembroRede.id == membro_id).delete()
        db.query(Usuario).filter(Usuario.id == uid).delete()
        db.commit()
        _remover_tema_temporario(db, tema_id)
        db.close()


def test_post_pedido_custeio_provisiona_beneficiario_e_envia_email():
    from unittest.mock import patch

    from sqlalchemy import text as sql_text

    from app.models.onda0_entidades import BeneficiarioRede
    from app.services.hooks.hooks_init import registrar_hooks

    registrar_hooks()
    db = SessionLocal()
    rede_id = "demo"
    sufixo = uuid.uuid4().hex[:8]
    coord_email = f"coord_custeio_{sufixo}@ufg.br"
    ben_email = f"pesq.custeio.{sufixo}@ufg.br"
    uid = uuid.uuid4()
    membro_id = uuid.uuid4()
    pedido_id = None
    tema_nome = f"Biodiversidade {sufixo}"
    tema_id = None
    try:
        tema_id = _criar_tema_temporario(db, rede_id, tema_nome)
        db.add(
            Usuario(
                id=uid,
                email=coord_email,
                nome="Profa. Coord Custeio",
                plataforma=False,
            )
        )
        db.add(
            MembroRede(
                id=membro_id,
                email=coord_email,
                nome="Profa. Coord Custeio",
                rede_id=rede_id,
                papel="representante_programa",
                ies_origem="UFG",
                ativo=True,
            )
        )
        db.commit()

        with patch("app.services.email_service.send_email", return_value=True) as mock_email:
            resp = client.post(
                f"/api/{rede_id}/pedidos",
                headers=_headers(coord_email, nome="Profa. Coord Custeio"),
                json={
                    "status": "enviado",
                    "rubrica": "missoes_trabalho",
                    "ies": "UFG",
                    "tema": tema_nome,
                    "ano": 2026,
                    "valor": 6200.00,
                    "descricao": "Missão científica para coleta em campo internacional",
                    "nome_viajante": "Dr. Marcos Pesquisador",
                    "pais_destino": "França",
                    "cidade_destino": "Paris",
                    "data_ida": "2026-10-01",
                    "data_volta": "2026-10-12",
                    "beneficiario": "Dr. Marcos Pesquisador",
                    "beneficiario_documento": "52998224725",
                    "beneficiario_email": ben_email,
                    "beneficiario_vinculo": "docente",
                },
            )
        assert resp.status_code == 201, resp.text
        body = resp.json()
        pedido_id = body["id"]
        # CPF em claro não deve permanecer exposto no registro do pedido
        assert body["beneficiario_documento"] == "***.***.***-25"
        assert body["beneficiario_email"] == ben_email

        # Verifica BeneficiarioRede criado/vinculado e acesso provisionado
        db.expire_all()
        ben = (
            db.query(BeneficiarioRede)
            .filter(BeneficiarioRede.rede_id == rede_id, BeneficiarioRede.email == ben_email)
            .first()
        )
        assert ben is not None
        assert ben.cpf_hash is not None
        assert ben.origem == "pedido"
        assert str(ben.criado_por_pedido) == str(pedido_id)
        assert ben.vinculo == "docente"

        # Verifica envio de e-mail de indicação ao custeio com link para /meus-dados
        destinos_email = [call.args[0] for call in mock_email.call_args_list if call.args]
        assert ben_email in destinos_email
        chamada_ben = [c for c in mock_email.call_args_list if c.args and c.args[0] == ben_email][0]
        assert f"/{rede_id}/meus-dados" in chamada_ben.args[2]

        # Beneficiário recém-provisionado consegue acessar GET /meus-dados sem 403
        resp_md = client.get(
            f"/api/membros/{rede_id}/meus-dados",
            headers=_headers(ben_email, nome="Dr. Marcos Pesquisador"),
        )
        assert resp_md.status_code == 200, resp_md.text
        md_body = resp_md.json()
        assert md_body["eh_beneficiario"] is True
        assert md_body["papel"] == "beneficiario"
        assert any(str(p.get("id")) == str(pedido_id) for p in md_body["pedidos"])
    finally:
        db.rollback()
        if pedido_id:
            db.query(Pedido).filter(Pedido.id == uuid.UUID(pedido_id)).delete()
        db.execute(
            sql_text("DELETE FROM notificacoes WHERE rede_id = :r AND LOWER(destinatario) = :e"),
            {"r": rede_id, "e": ben_email},
        )
        db.execute(
            sql_text("DELETE FROM beneficiarios WHERE rede_id = :r AND LOWER(email) = :e"),
            {"r": rede_id, "e": ben_email},
        )
        db.execute(
            sql_text("DELETE FROM membros_rede WHERE rede_id = :r AND LOWER(email) = :e"),
            {"r": rede_id, "e": ben_email},
        )
        db.execute(
            sql_text("DELETE FROM usuarios WHERE LOWER(email) = :e"),
            {"e": ben_email},
        )
        db.query(MembroRede).filter(MembroRede.id == membro_id).delete()
        db.query(Usuario).filter(Usuario.id == uid).delete()
        db.commit()
        _remover_tema_temporario(db, tema_id)
        db.close()
