# -*- coding: utf-8 -*-
"""Os payloads da Dimensão 4 precisam preservar o que o formulário envia."""

from app.schemas.casa import AcolhimentoIahCreate, AcolhimentoIahResponse, EventoIaHCreate


def test_acolhimento_mapeia_atendidos_para_qtd_atendidos():
    dados = AcolhimentoIahCreate.model_validate(
        {
            "ies": "UFG",
            "tipo": "ALJ",
            "titulo": "Moradia",
            "atendidos": "30",
            "periodicidade": "anual",
        }
    )
    assert dados.qtd_atendidos == 30
    assert dados.periodicidade == "anual"


def test_acolhimento_response_expoe_campos_de_dados_extras():
    resp = AcolhimentoIahResponse.model_validate(
        {
            "id": "7c9e6679-7425-40de-944b-e07fc1f90ae7",
            "rede_id": "gaia",
            "dados_extras": {"periodicidade": "anual", "equipe_responsavel": "SRI"},
        }
    )
    assert resp.periodicidade == "anual"
    assert resp.equipe_responsavel == "SRI"


def test_evento_aceita_marcador_de_seminario_anual():
    ev = EventoIaHCreate.model_validate(
        {
            "instituicao_id": "UFG",
            "titulo": "Seminário anual da Rede",
            "tipo_evento": "seminario",
            "data_realizacao": "2026-05-01",
            "descricao": "Intercâmbio de melhores práticas",
            "is_seminario_anual_rede": "sim",
        }
    )
    assert ev.is_seminario_anual_rede is True
