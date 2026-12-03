# -*- coding: utf-8 -*-
"""Tarefa 77 (4.1 A.1, item 17.5 / Form. 10.9): fim de mandato do Pró-Reitor cobra a
prestação de contas dos repasses."""

import uuid
from datetime import date, timedelta

import pytest
from fastapi import HTTPException
from sqlalchemy import text

from app.core.database import SessionLocal
from app.models.governanca import MembroComite
from app.schemas.membros import DesativarMembroPayload
from app.services import membros_repo, membros_service
from app.tasks.monitoring.regua_alertas import COLETORES, REGUA, marco_atingido


ADMIN = {"email": "admin@qaleph.test", "plataforma": True}


@pytest.fixture
def pro_reitor():
    db = SessionLocal()
    rede = "demo"
    email = f"pr_{uuid.uuid4().hex[:6]}@ufg.br"
    membros_repo.salvar(
        db,
        rede,
        {
            "email": email,
            "nome": "Pró-Reitora Teste",
            "papel": "comite_gestor",
            "funcao_rede": "comite_gestor_prpg",
            "ies_origem": "UFG",
            "cargo": "Pró-Reitora de Pós-Graduação",
            "ativo": True,
        },
    )
    membros_service._sincronizar_membro_comite(db, rede, membros_repo.obter_dict(db, rede, email))
    try:
        yield db, rede, email
    finally:
        db.rollback()
        db.execute(text("DELETE FROM membros_comite WHERE lower(email) = :e"), {"e": email})
        db.execute(
            text("DELETE FROM membros_rede WHERE rede_id = :r AND email = :e"),
            {"r": rede, "e": email},
        )
        db.commit()
        db.close()


def _mc(db, email):
    db.expire_all()
    return db.query(MembroComite).filter(MembroComite.email == email).one()


def test_encerramento_exige_situacao_e_pendente_entra_na_regua(pro_reitor):
    db, rede, email = pro_reitor
    assert _mc(db, email).papel_comite == "MEMBRO_PRO_REITORIA"

    with pytest.raises(HTTPException) as exc:
        membros_service.desativar_membro(db, DesativarMembroPayload(rede=rede, email=email), ADMIN)
    assert exc.value.status_code == 422 and "17.5" in exc.value.detail

    fim = date.today() - timedelta(days=31)
    r = membros_service.desativar_membro(
        db,
        DesativarMembroPayload(
            rede=rede, email=email, data_fim=fim.isoformat(), situacao_prestacao_contas="pendente"
        ),
        ADMIN,
    )
    assert "régua" in r["mensagem"]
    mc = _mc(db, email)
    assert mc.status == "encerrado" and mc.situacao_prestacao_contas == "pendente"

    # Hoje é D+31 do fim: 2º ciclo mensal (âncora = fim + 30), marco D+1 → aviso ao ex-Pró-Reitor.
    ocorrencias = [
        oc
        for oc in COLETORES["PRESTACAO_CONTAS_REPASSES"](db, rede, date.today())
        if oc["entidade_id"].startswith(f"fim_mandato:{mc.id}:")
    ]
    assert len(ocorrencias) == 1
    oc = ocorrencias[0]
    assert oc["entidade_id"].endswith(":1")
    assert marco_atingido(REGUA["PRESTACAO_CONTAS_REPASSES"], oc["ancora"], date.today()) == 1
    assert oc["extras"][0]["email"] == email

    # Regularizada, a cobrança termina.
    membros_service.regularizar_prestacao_fim_mandato(db, rede, mc.id, None, ADMIN)
    assert _mc(db, email).situacao_prestacao_contas == "registrada"
    assert not [
        oc
        for oc in COLETORES["PRESTACAO_CONTAS_REPASSES"](db, rede, date.today())
        if oc["entidade_id"].startswith(f"fim_mandato:{mc.id}:")
    ]
