# -*- coding: utf-8 -*-
"""O payload de comunicacao_ppgs precisa preservar os campos que o formulário envia."""

from datetime import date

from app.schemas.colecoes_onda0 import ComunicacaoPpgPayload


def test_preserva_link_data_e_codigo_do_formulario():
    dados = ComunicacaoPpgPayload.model_validate(
        {
            "ies": "UFG",
            "ppg": "Física",
            "codigo_sucupira": "52001016004P0",
            "link": "https://ppg.example/en",
            "traducao_verificada_em": "2026-11-01",
        }
    ).model_dump(exclude_unset=True)
    assert dados["link"] == "https://ppg.example/en"
    assert dados["traducao_verificada_em"] == date(2026, 11, 1)
    assert dados["codigo_sucupira"] == "52001016004P0"


def test_aceita_nomes_antigos():
    dados = ComunicacaoPpgPayload.model_validate(
        {"url_pagina": "https://ppg.example/es", "data_verificacao": "2026-10-01"}
    ).model_dump(exclude_unset=True)
    assert dados["link"] == "https://ppg.example/es"
    assert dados["traducao_verificada_em"] == date(2026, 10, 1)
