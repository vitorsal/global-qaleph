# -*- coding: utf-8 -*-
"""Nota D6 decomposta e critério de evidência (veículo OU coautoria estrangeira)."""

import pytest
from pydantic import ValidationError

from app.schemas.producoes import ProducaoIntelectualCreate
from app.services.producoes_service import calcular_nota_d6


def test_nota_decomposta_coautoria_limitada_a_meta():
    n = calcular_nota_d6(total=62, coaut=31, veic=29)
    assert n["pts_coautoria"] == 60.0  # 50% = meta OCDE ⇒ componente cheio
    assert n["pts_veiculo"] == 18.7
    assert n["nota"] == 79


def test_coautoria_acima_da_meta_nao_ultrapassa_60():
    n = calcular_nota_d6(total=10, coaut=10, veic=0)
    assert n["pts_coautoria"] == 60.0
    assert n["nota"] == 60


def test_sem_producoes_nota_zero():
    assert calcular_nota_d6(0, 0, 0)["nota"] == 0


BASE = {
    "instituicao_id": "UFG",
    "tema_id": "T1",
    "fase_projeto": "DIAGNOSTICO_2017_2024",
    "tipo_manual": "BIBLIOGRAFICA",
    "subtipo": "artigo",
    "titulo": "Artigo X",
}


def test_pais_estrangeiro_conta_como_evidencia():
    ProducaoIntelectualCreate(**BASE, paises_coautores=["BR", "PT"])


def test_somente_brasil_sem_veiculo_e_rejeitado():
    with pytest.raises(ValidationError):
        ProducaoIntelectualCreate(**BASE, paises_coautores=["BR"])
