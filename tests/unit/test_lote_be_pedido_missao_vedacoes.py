"""Lote BE: alçadas (24), missão/PPG/idiomas (22/24) e tetos do Cartão BB (26)."""

import pytest
from pydantic import ValidationError

from app.schemas.colecoes_onda0 import PedidoPayload
from app.schemas.mobilidade import BolsaMobilidadeCreate
from app.services import aprovacao_pedidos
from app.services.orcamento_service import (
    SUBTIPOS_VEDADOS_AUXPE,
    avaliar_tetos_cartao_bb,
)


def test_comite_gestor_nao_e_decisor_pleno():
    assert "comite_gestor" not in aprovacao_pedidos.PAPEIS_DECISORES_PLENOS
    assert "comite_administrativo" in aprovacao_pedidos.PAPEIS_DECISORES_PLENOS


def test_missao_nacional_capes_bloqueada():
    with pytest.raises(ValidationError):
        PedidoPayload(rubrica="missoes_trabalho", ambito="nacional", fonte_recurso="capes")
    ok = PedidoPayload(rubrica="missoes_trabalho", ambito="nacional", fonte_recurso="fap")
    assert ok.rubrica == "missoes_trabalho"


def test_finalidade_linguistica_422():
    campos = BolsaMobilidadeCreate.model_fields
    assert "finalidade_capacitacao" in campos
    from app.schemas.mobilidade import _validar_finalidade_capacitacao

    with pytest.raises(ValueError):
        _validar_finalidade_capacitacao("Linguistica")
    assert _validar_finalidade_capacitacao("tecnica") == "tecnica"


def test_vedacoes_ampliadas():
    for k in ("palestra", "consultoria", "taxa_inscricao", "tuition", "multa", "juros", "idiomas"):
        assert k in SUBTIPOS_VEDADOS_AUXPE


def test_tetos_cartao_bb():
    assert avaliar_tetos_cartao_bb({"qtd_saques_dia": 5}, "SAQUE_TAA_BB", 10)
    assert avaliar_tetos_cartao_bb({"valor_saques_mes": 39_999}, "SAQUE_TAA_BB", 2)
    assert avaliar_tetos_cartao_bb({"valor_boletos_dia": 19_000}, "BOLETO_GRU_TAA", 1_500)
    assert avaliar_tetos_cartao_bb({"valor_boletos_mes": 119_999}, "BOLETO_GRU_CAIXA", 2)
    assert avaliar_tetos_cartao_bb({"valor_ted_dia": 20_000}, "TED_TAA_BB", 1)
    assert avaliar_tetos_cartao_bb({}, "CARTAO_CREDITO", 10**6) is None
    assert avaliar_tetos_cartao_bb({"qtd_saques_dia": 4}, "SAQUE_TAA_BB", 100) is None
