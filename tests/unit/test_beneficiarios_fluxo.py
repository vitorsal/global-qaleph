# -*- coding: utf-8 -*-
"""Testes do fluxo de Beneficiários, Meus dados completos, enriquecimento e lembrete."""

import uuid
from unittest.mock import patch

from fastapi.testclient import TestClient
from sqlalchemy import text as sql_text

from app.core.database import SessionLocal
from app.core.security import criar_jwt, gerar_hash_cpf
from app.main import app
from app.models.acesso import MembroRede, Pedido
from app.models.onda0_entidades import BeneficiarioRede
from app.models.usuario import Usuario


client = TestClient(app)


def _headers(email: str, nome: str = "Usuário Teste", plataforma: bool = False) -> dict[str, str]:
    token = criar_jwt({"sub": email, "email": email, "nome": nome, "plataforma": plataforma})
    return {"Authorization": f"Bearer {token}"}


def test_beneficiario_sem_membro_rede_reconcilia_em_meus_dados():
    """Beneficiário cadastrado apenas em `beneficiarios` consegue acessar/salvar `/meus-dados`."""
    db = SessionLocal()
    rede_id = "demo"
    sufixo = uuid.uuid4().hex[:8]
    ben_email = f"ben.reconciliacao.{sufixo}@ufg.br"
    ben_id = uuid.uuid4()
    try:
        db.add(
            BeneficiarioRede(
                id=ben_id,
                rede_id=rede_id,
                nome="Dra. Helena Reconcilia",
                email=ben_email,
                ies="UFG",
                cpf_hash=gerar_hash_cpf("52998224725"),
                vinculo="docente",
                origem="pedido",
                cadastro_completo=False,
            )
        )
        db.commit()

        # Antes do GET, não havia registro em membros_rede
        assert (
            db.query(MembroRede)
            .filter(MembroRede.rede_id == rede_id, MembroRede.email == ben_email)
            .first()
            is None
        )

        r_get = client.get(
            f"/api/membros/{rede_id}/meus-dados",
            headers=_headers(ben_email, nome="Dra. Helena Reconcilia"),
        )
        assert r_get.status_code == 200, r_get.text
        data = r_get.json()
        assert data["eh_beneficiario"] is True
        assert data["papel"] == "beneficiario"
        assert data["beneficiario"]["id"] == str(ben_id)
        assert data["beneficiario"]["cpf_registrado"] is True

        db.expire_all()
        membro_criado = (
            db.query(MembroRede)
            .filter(MembroRede.rede_id == rede_id, MembroRede.email == ben_email)
            .first()
        )
        assert membro_criado is not None
        assert membro_criado.papel == "beneficiario"
        assert membro_criado.ativo is True
    finally:
        db.rollback()
        db.execute(
            sql_text("DELETE FROM beneficiarios WHERE id = :id"),
            {"id": ben_id},
        )
        db.execute(
            sql_text("DELETE FROM membros_rede WHERE rede_id = :r AND LOWER(email) = :e"),
            {"r": rede_id, "e": ben_email},
        )
        db.execute(
            sql_text("DELETE FROM usuarios WHERE LOWER(email) = :e"),
            {"e": ben_email},
        )
        db.commit()
        db.close()


def test_listagem_beneficiarios_enriquecida_sem_expor_cpf_e_lembrete():
    """GET /api/{rede}/beneficiarios retorna vínculos acadêmicos/pedidos e lembrete envia e-mail."""
    db = SessionLocal()
    rede_id = "demo"
    sufixo = uuid.uuid4().hex[:8]
    coord_email = f"coord.ben.{sufixo}@ufg.br"
    ben_email = f"ben.lista.{sufixo}@ufg.br"
    coord_uid = uuid.uuid4()
    coord_membro_id = uuid.uuid4()
    ben_id = uuid.uuid4()
    pedido_id = uuid.uuid4()
    try:
        db.add(Usuario(id=coord_uid, email=coord_email, nome="Coord Rede", plataforma=False))
        db.add(
            MembroRede(
                id=coord_membro_id,
                email=coord_email,
                nome="Coord Rede",
                rede_id=rede_id,
                papel="comite_gestor",
                ies_origem="UFG",
                ativo=True,
            )
        )
        db.add(
            BeneficiarioRede(
                id=ben_id,
                rede_id=rede_id,
                nome="Dr. Lucas Enriquecido",
                email=ben_email,
                ies="UFG",
                cpf="52998224725",
                cpf_hash=gerar_hash_cpf("52998224725"),
                orcid_id="0000-0002-1825-0097",
                lattes_id="1234567890123456",
                vinculo="docente",
                genero="masculino",
                raca_cor="branca",
                faixa_socioeconomica="B",
                beneficiario_acoes_afirmativas=False,
                cadastro_completo=False,
            )
        )
        db.add(
            Pedido(
                id=pedido_id,
                rede_id=rede_id,
                rubrica="missoes_trabalho",
                item="Passagem Aérea",
                ies="UFG",
                valor=4500.0,
                status="aprovado",
                beneficiario="Dr. Lucas Enriquecido",
                beneficiario_email=ben_email,
                solicitante_email=coord_email,
            )
        )
        db.commit()

        r_list = client.get(
            f"/api/{rede_id}/beneficiarios",
            headers=_headers(coord_email, nome="Coord Rede"),
        )
        assert r_list.status_code == 200, r_list.text
        itens = [item for item in r_list.json() if item.get("id") == str(ben_id)]
        assert len(itens) == 1
        item = itens[0]
        assert item["orcid"] == "0000-0002-1825-0097"
        assert item["lattes"] == "1234567890123456"
        assert "cpf" not in item
        assert item["cpf_registrado"] is True
        assert item["cpf_mascarado"] == "***.***.***-**"
        assert len(item["pedidos"]) == 1
        assert item["pedidos"][0]["rubrica"] == "missoes_trabalho"
        assert item["cadastro_completo"] is False

        with patch("app.services.email_service.send_email", return_value=True) as mock_email:
            r_lemb = client.post(
                f"/api/membros/{rede_id}/beneficiarios/{ben_id}/lembrete",
                headers=_headers(coord_email, nome="Coord Rede"),
            )
        assert r_lemb.status_code == 200, r_lemb.text
        body_lemb = r_lemb.json()
        assert body_lemb["ok"] is True
        assert ben_email in body_lemb["mensagem"]
        mock_email.assert_called_once()
        destino, assunto, html = mock_email.call_args[0]
        assert destino == ben_email
        assert "lembrete" in assunto.lower()
        assert f"/{rede_id}/meus-dados" in html
    finally:
        db.rollback()
        db.execute(sql_text("DELETE FROM pedidos WHERE id = :id"), {"id": pedido_id})
        db.execute(sql_text("DELETE FROM beneficiarios WHERE id = :id"), {"id": ben_id})
        db.query(MembroRede).filter(MembroRede.id == coord_membro_id).delete()
        db.query(Usuario).filter(Usuario.id == coord_uid).delete()
        db.commit()
        db.close()


def test_meus_dados_rejeita_dominios_invalidos():
    """PUT /meus-dados valida UF, tipo_conta_bancaria e CEP."""
    db = SessionLocal()
    rede_id = "demo"
    sufixo = uuid.uuid4().hex[:8]
    ben_email = f"ben.valid.{sufixo}@ufg.br"
    ben_id = uuid.uuid4()
    try:
        db.add(
            BeneficiarioRede(
                id=ben_id,
                rede_id=rede_id,
                nome="Validação Teste",
                email=ben_email,
                ies="UFG",
                cpf_hash=gerar_hash_cpf("52998224725"),
                cadastro_completo=False,
            )
        )
        db.commit()

        r_bad = client.put(
            f"/api/membros/{rede_id}/meus-dados",
            headers=_headers(ben_email, nome="Validação Teste"),
            json={"uf_brasil": "XX", "tipo_conta_bancaria": "poupanca"},
        )
        assert r_bad.status_code == 422
    finally:
        db.rollback()
        db.execute(sql_text("DELETE FROM beneficiarios WHERE id = :id"), {"id": ben_id})
        db.execute(
            sql_text("DELETE FROM membros_rede WHERE rede_id = :r AND LOWER(email) = :e"),
            {"r": rede_id, "e": ben_email},
        )
        db.execute(
            sql_text("DELETE FROM usuarios WHERE LOWER(email) = :e"),
            {"e": ben_email},
        )
        db.commit()
        db.close()
