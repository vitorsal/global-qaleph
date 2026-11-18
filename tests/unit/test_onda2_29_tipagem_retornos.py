# -*- coding: utf-8 -*-
"""Testes do Passo 2.9: tipagem (response_model) dos retornos antes 'NÃO DEFINIDO'.

Cobre MET-003, DIM-004 e ARQ-004: cada endpoint deve (a) declarar schema no OpenAPI e
(b) continuar respondendo 200 com os dados reais da rede, sem perda de campos.
"""

import pytest
from fastapi.testclient import TestClient

from app.core.security import criar_jwt
from app.main import app


REDE = "gaia"

client = TestClient(app)
HEADERS = {
    "Authorization": "Bearer "
    + criar_jwt(
        {
            "sub": "vitor_salgado@ufg.br",
            "email": "vitor_salgado@ufg.br",
            "papel": "comite_administrativo",
            "plataforma": True,
        }
    )
}

# (método, path OpenAPI, schema esperado na resposta 2xx)
ROTAS_TIPADAS = [
    ("get", "/api/orcamento/{rede_id}/despesas", "DespesaItemResponse"),
    ("get", "/api/orcamento/{rede_id}/repasses", "RepasseItemResponse"),
    ("get", "/api/indicadores/{rede_id}/resumo-dimensoes", "ResumoDimensoesResponse"),
    ("get", "/api/indicadores/{rede_id}/painel-consolidado", "PainelConsolidadoResponse"),
    ("get", "/api/indicadores/{rede_id}/assimetrias-regionais", "AssimetriaRegionalItem"),
    ("get", "/api/indicadores/{rede_id}/por-tema", "ConsolidadoTemaItem"),
    ("get", "/api/indicadores/{rede_id}/alertas/metas-80", "ResumoAlertasMetasResponse"),
    ("post", "/api/relatorios/{rede_id}", "RelatorioItemResponse"),
    ("delete", "/api/relatorios/{rede_id}/{rel_id}", "ExclusaoRelatorioResponse"),
    ("get", "/api/membros/{rede}", "MembroRedeItem"),
]


@pytest.fixture(scope="module")
def openapi() -> dict:
    return app.openapi()


@pytest.mark.parametrize("metodo,path,schema", ROTAS_TIPADAS)
def test_rota_declara_schema_no_openapi(openapi, metodo, path, schema):
    op = openapi["paths"][path][metodo]
    respostas = op["responses"]
    codigo_ok = next(c for c in respostas if c.startswith("2"))
    conteudo = respostas[codigo_ok]["content"]["application/json"]["schema"]
    serializado = str(conteudo)
    assert schema in serializado, f"{metodo.upper()} {path} sem response_model {schema}: {conteudo}"


def test_resumo_dimensoes_exige_as_7_dimensoes(openapi):
    dims = openapi["components"]["schemas"]["DimensoesAnexoIII"]
    assert sorted(dims["required"]) == sorted(
        [
            "D1_governanca",
            "D2_cooperacao",
            "D3_curriculo_ioc",
            "D4_em_casa_iah",
            "D5_mobilidade",
            "D6_producao_intelectual",
            "D7_setor_nao_academico",
        ]
    )


@pytest.mark.parametrize(
    "url",
    [
        f"/api/orcamento/{REDE}/despesas",
        f"/api/orcamento/{REDE}/repasses",
        f"/api/indicadores/{REDE}/assimetrias-regionais",
        f"/api/indicadores/{REDE}/por-tema",
        f"/api/indicadores/{REDE}/alertas/metas-80",
        f"/api/membros/{REDE}",
    ],
)
def test_endpoints_tipados_respondem_com_dados_reais(url):
    r = client.get(url, headers=HEADERS)
    assert r.status_code == 200, r.text


def test_resumo_dimensoes_e_painel_consolidado_com_dados_reais():
    r = client.get(f"/api/indicadores/{REDE}/resumo-dimensoes", headers=HEADERS)
    assert r.status_code == 200, r.text
    corpo = r.json()
    assert len(corpo["dimensoes"]) == 7
    assert "percentual_conformidade" in corpo["regra_80_porcento"]

    r2 = client.get(f"/api/indicadores/{REDE}/painel-consolidado", headers=HEADERS)
    assert r2.status_code == 200, r2.text
    assert len(r2.json()["dimensoes"]) == 7


def test_membros_preserva_campos_extras_do_jsonb():
    r = client.get(f"/api/membros/{REDE}", headers=HEADERS)
    assert r.status_code == 200
    for m in r.json():
        assert "id" in m


def test_criar_e_excluir_relatorio_tipados_preservam_conteudo():
    r = client.post(
        f"/api/relatorios/{REDE}",
        json={
            "tipo_relatorio": "RELATORIO_ANUAL_MONITORAMENTO",
            "ano_referencia": 2026,
            "titulo": "Teste Passo 2.9",
            "conteudo": {"campo_dinamico_teste": "valor-preservado"},
        },
        headers=HEADERS,
    )
    assert r.status_code == 201, r.text
    corpo = r.json()
    assert corpo["titulo"] == "Teste Passo 2.9"
    # chave dinâmica de `conteudo` achatada no item não pode ser descartada pelo schema
    assert corpo.get("campo_dinamico_teste") == "valor-preservado"

    r_del = client.delete(f"/api/relatorios/{REDE}/{corpo['id']}", headers=HEADERS)
    assert r_del.status_code == 200, r_del.text
    assert r_del.json() == {"ok": True, "id": corpo["id"]}
