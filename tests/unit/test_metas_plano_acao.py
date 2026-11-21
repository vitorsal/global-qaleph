"""Cumprimento de metas lido dos indicadores das ações (nov/2026)."""

from types import SimpleNamespace

from app.services.indicadores_service import contar_metas_das_acoes


def _acao(**kw):
    base = {
        "id": "a1",
        "titulo": "Ação",
        "tema_nome": "T",
        "tipo": None,
        "indicadores_metas": None,
        "indicadores": None,
    }
    base.update(kw)
    return SimpleNamespace(**base)


def test_conta_indicadores_importados_quantitativos():
    acao = _acao(
        indicadores_metas=[
            {
                "tipo": "Quantitativo",
                "titulo": "Cotutelas",
                "situacao_atual": "2",
                "meta_2_ano": "2",
                "meta_final": "4",
            },
            {
                "tipo": "Quantitativo",
                "titulo": "Visitantes",
                "situacao_atual": "0",
                "meta_2_ano": "4",
                "meta_final": "8",
            },
            {
                "tipo": "Qualitativo",
                "titulo": "Diálogo",
                "situacao_atual": "Regular",
                "meta_2_ano": "Bom",
            },
            {
                "tipo": "Quantitativo",
                "titulo": "Obra",
                "situacao_atual": "0",
                "meta_2_ano": "0",
                "meta_final": "1",
            },
        ]
    )
    est, cump, falta = contar_metas_das_acoes([acao], "ano_2")
    # 2 quantitativos com meta > 0 + 1 qualitativo com meta escrita (ainda não marcado)
    assert (est, cump) == (3, 1)
    assert [f["indicador"] for f in falta] == ["Visitantes", "Diálogo"]


def test_qualitativo_marcado_conta_como_cumprido():
    acao = _acao(
        indicadores_metas=[
            {
                "tipo": "Qualitativo",
                "titulo": "Diálogo",
                "situacao_atual": "Bom",
                "meta_2_ano": "Bom",
                "meta_final": "Muito bom",
                "cumprida_2_ano": True,
            },
            {
                "tipo": "Qualitativo",
                "titulo": "Sem meta",
                "situacao_atual": "Regular",
                "meta_2_ano": "",
            },
        ]
    )
    assert contar_metas_das_acoes([acao], "ano_2")[:2] == (1, 1)
    assert contar_metas_das_acoes([acao], "ano_5_final")[:2] == (1, 0)


def test_meta_final_no_marco_final_e_formato_do_formulario():
    acao = _acao(
        indicadores=[
            {
                "nome": "Artigos",
                "natureza": "quantitativo",
                "valor": 3,
                "meta_intermediaria": "2",
                "meta_final": "1.234,0",
            },
        ]
    )
    assert contar_metas_das_acoes([acao], "ano_2") == (1, 1, [])
    est, cump, _ = contar_metas_das_acoes([acao], "ano_5_final")
    assert (est, cump) == (1, 0)


def test_documento_do_plano_nao_conta():
    doc = _acao(
        tipo="plano_estrategico",
        indicadores_metas=[
            {"tipo": "Quantitativo", "titulo": "X", "situacao_atual": "0", "meta_2_ano": "5"}
        ],
    )
    assert contar_metas_das_acoes([doc], "ano_2") == (0, 0, [])
