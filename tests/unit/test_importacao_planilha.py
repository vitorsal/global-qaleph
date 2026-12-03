"""Importação assistida de planilhas (3.1/5.3): leitura CSV e relatório por linha."""

import pytest
from fastapi import HTTPException

from app.services import importacao_planilha_service as svc


CSV_BASELINE = (
    "IES;Dimensão;Subdimensao Codigo;Ano Referencia;Valor\n"
    "UFG;1;D1.1;2019;10,5\n"
    "UFG;9;D1.1;2019;3\n"
    ";2;D2.1;2020;1\n"
    "UFG;2;D2.1;2030;1\n"
)


def test_le_csv_com_cabecalho_normalizado():
    linhas = svc.ler_planilha("base.csv", CSV_BASELINE.encode())
    assert linhas[0]["ies"] == "UFG"
    assert linhas[0]["subdimensao_codigo"] == "D1.1"
    assert linhas[0]["dimensao"] == "1"


def test_rejeita_extensao_e_vazio():
    with pytest.raises(HTTPException):
        svc.ler_planilha("x.txt", b"a")
    with pytest.raises(HTTPException):
        svc.ler_planilha("x.csv", b"ies\n")


def test_relatorio_por_linha_somente_validar():
    csv_ok = "ies,dimensao,subdimensao_codigo,ano_referencia,valor\nUFG,1,D1.1,2019,10.5\n"
    csv_ruim = csv_ok + "UFG,9,D1.1,2019,3\nUFG,2,D2.1,2030,1\nUFG,2,,2020,1\n"
    rel = svc.importar(
        None, "gaia", "baseline", svc.ler_planilha("a.csv", csv_ruim.encode()), somente_validar=True
    )
    assert rel["total_linhas"] == 4
    assert rel["importados"] == 1
    assert [e["linha"] for e in rel["erros"]] == [3, 4, 5]
    assert "subdimensao_codigo" in rel["erros"][2]["erro"]


def test_escopo_de_ies_bloqueia_outra_ies():
    csv_ = "ies,dimensao,subdimensao_codigo,ano_referencia,valor\nUSP,1,D1.1,2019,1\n"
    rel = svc.importar(
        None,
        "gaia",
        "baseline",
        svc.ler_planilha("a.csv", csv_.encode()),
        ies_escopo="UFG",
        somente_validar=True,
    )
    assert rel["importados"] == 0 and "escopo" in rel["erros"][0]["erro"]


def test_tipo_invalido():
    with pytest.raises(HTTPException):
        svc.importar(None, "gaia", "xyz", [{}])


def test_producao_com_booleano_pt_br_e_lista_de_paises():
    csv_ = (
        "instituicao_id,tema_id,titulo,is_veiculo_internacional,paises_coautores\n"
        'UFG,Saúde,Artigo X,sim,"us; fr"\n'
    )
    linha = svc.ler_planilha("p.csv", csv_.encode())[0]
    norm = svc._normalizar_linha(linha)
    assert norm["is_veiculo_internacional"] is True
    assert norm["paises_coautores"] == ["US", "FR"]
    rel = svc.importar(None, "gaia", "producoes", [linha], somente_validar=True)
    assert rel["importados"] == 1
