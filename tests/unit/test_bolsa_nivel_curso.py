# -*- coding: utf-8 -*-
"""Tarefa 75 (4.1 A.3 / Form. 9.4): categoria obrigatória e nível do curso na indicação."""

import pytest
from pydantic import ValidationError

from app.schemas.mobilidade import BolsaMobilidadeCreate, validar_categoria_e_nivel_curso


BASE = {
    "instituicao_id": "UFG",
    "beneficiario_nome": "Bolsista Teste",
    "tipo_fluxo": "OUT",
    "pais_destino": "França",
    "duracao_meses": 6,
}


def _sanduiche(**extra):
    return BolsaMobilidadeCreate(**BASE, modalidade="DOUTORADO_SANDUICHE_EXTERIOR", **extra)


def test_categoria_obrigatoria_fora_do_rascunho():
    with pytest.raises(ValidationError, match="Categoria do beneficiário é obrigatória"):
        BolsaMobilidadeCreate(**BASE, modalidade="PROFESSOR_VISITANTE_SENIOR")
    rascunho = BolsaMobilidadeCreate(
        **BASE, modalidade="PROFESSOR_VISITANTE_SENIOR", status="rascunho"
    )
    assert rascunho.categoria_beneficiario is None


def test_sanduiche_exclusivo_de_doutorando():
    ok = _sanduiche(categoria_beneficiario="pos_graduando", nivel_curso="Doutorado")
    assert ok.nivel_curso == "doutorado"
    with pytest.raises(ValidationError, match="exclusivo de doutorando"):
        _sanduiche(categoria_beneficiario="pos_graduando", nivel_curso="mestrado")
    with pytest.raises(ValidationError, match="exclusivo de doutorando"):
        _sanduiche(categoria_beneficiario="docente")
    # IN (Doutorado Sanduíche no Brasil) segue a mesma regra.
    with pytest.raises(ValueError, match="exclusivo de doutorando"):
        validar_categoria_e_nivel_curso("DOUTORADO_SANDUICHE_BRASIL", "pos_graduando", "mestrado")


def test_pos_graduando_informa_nivel():
    with pytest.raises(ValidationError, match="nível do curso"):
        BolsaMobilidadeCreate(
            **BASE, modalidade="CAPACITACAO_CURTA_DURACAO", categoria_beneficiario="pos_graduando"
        )
    # Rascunho incompleto passa; mestrado explícito no sanduíche, não.
    assert _sanduiche(status="rascunho", categoria_beneficiario="pos_graduando").nivel_curso is None
    with pytest.raises(ValidationError):
        _sanduiche(
            status="rascunho", categoria_beneficiario="pos_graduando", nivel_curso="mestrado"
        )
