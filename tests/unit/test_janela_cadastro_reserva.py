# -*- coding: utf-8 -*-
"""Tarefa 74 (4.1 B.4 / Form. 10.10): cadastro reserva da 1ª janela antes da 2ª janela."""

from datetime import date
from types import SimpleNamespace
from unittest.mock import patch

import pytest
from fastapi import HTTPException

from app.services import janelas_service


def _janela(nome):
    return SimpleNamespace(
        janela=nome,
        data_abertura=date(2027, 1, 1),
        data_encerramento=date(2027, 12, 31),
        reaberta_ate=None,
    )


class _Q:
    def __init__(self, itens):
        self.itens = itens

    def filter(self, *a, **k):
        return self

    def all(self):
        return self.itens


def _db():
    return SimpleNamespace(query=lambda *_: _Q([_janela("1_janela"), _janela("2_janela")]))


def _bolsa(**extra):
    base = {"status": "planejada", "ano": 2027, "data_inicio": None, "janela": "2_janela"}
    return SimpleNamespace(**{**base, **extra})


def test_segunda_janela_com_reserva_pendente_exige_justificativa():
    hoje = date(2027, 6, 1)
    with patch.object(janelas_service, "reservas_nao_chamadas_1a_janela", return_value=2):
        with pytest.raises(HTTPException) as exc:
            janelas_service.validar_janela_indicacao(_db(), "demo", _bolsa(), hoje=hoje)
        assert exc.value.status_code == 409 and "cadastro reserva" in exc.value.detail
        janelas_service.validar_janela_indicacao(
            _db(),
            "demo",
            _bolsa(
                justificativa_preterir_reserva="Perfil exigido pelo projeto não consta da reserva."
            ),
            hoje=hoje,
        )
        # A 1ª janela não sofre a trava.
        janelas_service.validar_janela_indicacao(
            _db(), "demo", _bolsa(janela="1_janela"), hoje=hoje
        )
    with patch.object(janelas_service, "reservas_nao_chamadas_1a_janela", return_value=0):
        janelas_service.validar_janela_indicacao(_db(), "demo", _bolsa(), hoje=hoje)
