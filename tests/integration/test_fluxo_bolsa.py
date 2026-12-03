# -*- coding: utf-8 -*-
"""Tarefa 82 (4.2 A): máquina de estados e aprovador da indicação de bolsa."""

from types import SimpleNamespace

import pytest
from fastapi import HTTPException

from app.core.database import SessionLocal
from app.services import fluxo_bolsa


def _bolsa(status="planejada", **extra):
    base = {
        "status": status,
        "tema_id": None,
        "projeto_id": None,
        "indicado_por": "rep@ufg.br",
        "beneficiario_id": None,
    }
    return SimpleNamespace(**{**base, **extra})


CA = {"papel": "comite_administrativo", "email": "ca@ufg.br"}
REP = {"papel": "representante_programa", "email": "outro.rep@ufg.br"}


@pytest.fixture
def db():
    s = SessionLocal()
    yield s
    s.close()


def test_indicacao_capes_nasce_antes_da_decisao():
    for st in ("concedida", "implementada", "rejeitado"):
        with pytest.raises(HTTPException):
            fluxo_bolsa.exigir_status_inicial_da_indicacao(st, "capes")
    fluxo_bolsa.exigir_status_inicial_da_indicacao("planejada", None)
    fluxo_bolsa.exigir_status_inicial_da_indicacao("rascunho", "capes")
    # Form. 5.3 (outras fontes): concessão decidida fora do sistema.
    fluxo_bolsa.exigir_status_inicial_da_indicacao("concedida", "fap")


def test_so_o_aprovador_decide_e_sem_pular_a_concessao(db):
    with pytest.raises(HTTPException) as exc:
        fluxo_bolsa.validar_transicao(db, "demo", REP, {}, _bolsa(), "concedida")
    assert exc.value.status_code == 403
    fluxo_bolsa.validar_transicao(db, "demo", CA, {}, _bolsa(), "concedida")
    fluxo_bolsa.validar_transicao(db, "demo", CA, {}, _bolsa(), "devolvido")
    with pytest.raises(HTTPException, match="concedida pelo aprovador"):
        fluxo_bolsa.validar_transicao(db, "demo", CA, {}, _bolsa(), "implementada")
    fluxo_bolsa.validar_transicao(db, "demo", CA, {}, _bolsa("concedida"), "implementada")
    # Mudanças fora da decisão seguem livres (ex.: reenvio após devolução).
    fluxo_bolsa.validar_transicao(db, "demo", REP, {}, _bolsa("devolvido"), "planejada")


def test_segregacao_e_rejeicao_definitiva(db):
    quem_indicou = {"papel": "comite_administrativo", "email": "rep@ufg.br"}
    with pytest.raises(HTTPException, match="Segregação"):
        fluxo_bolsa.validar_transicao(db, "demo", quem_indicou, {}, _bolsa(), "concedida")
    with pytest.raises(HTTPException, match="definitiva"):
        fluxo_bolsa.validar_transicao(db, "demo", CA, {}, _bolsa("rejeitado"), "planejada")
