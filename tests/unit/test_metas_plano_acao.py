"""Cumprimento de metas lido dos indicadores das ações e regras de PlanoAcao."""

import uuid
from datetime import date
from types import SimpleNamespace

import pytest
from pydantic import ValidationError

from app.schemas.planejamento import PlanoAcaoCreate, PlanoAcaoResponse, PlanoAcaoUpdate
from app.services.indicadores_service import contar_metas_das_acoes
from app.services.planejamento_service import _sincronizar_indicadores_plano_acao, serializar_plano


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


def test_schemas_plano_acao_datas_vazios_metas_1_3_e_arquivo():
    arq_id = uuid.uuid4()
    criado = PlanoAcaoCreate(
        tema_nome="Tema Saúde",
        titulo="Ação Integrada",
        data_inicio="15/03/2026",
        data_fim="2026-12-20",
        prazo="",
        progresso="",
        meta_1_ano=5,
        valor_atingido_1_ano=2,
        meta_3_ano=15,
        valor_atingido_3_ano=0,
        marco_ano_avaliacao="ano_2_intermediario",
        arquivo_id=str(arq_id),
    )
    assert criado.data_inicio == date(2026, 3, 15)
    assert criado.data_fim == date(2026, 12, 20)
    assert criado.prazo is None
    assert criado.progresso == 0
    assert criado.meta_1_ano == 5.0
    assert criado.meta_3_ano == 15.0
    assert criado.arquivo_id == arq_id

    atualizado = PlanoAcaoUpdate(
        data_inicio="01/04/2026",
        prazo="",
        progresso="",
        meta_1_ano="",
        meta_3_ano=12,
        valor_atingido_3_ano=4,
        arquivo_id="",
        marco_ano_avaliacao="ano_5_final",
    )
    assert atualizado.data_inicio == date(2026, 4, 1)
    assert atualizado.prazo is None
    assert atualizado.progresso is None
    assert atualizado.meta_1_ano is None
    assert atualizado.meta_3_ano == 12.0
    assert atualizado.valor_atingido_3_ano == 4.0
    assert atualizado.arquivo_id is None
    assert atualizado.marco_ano_avaliacao == "ano_5_final"


def test_schemas_plano_acao_validacoes_dominio():
    with pytest.raises(ValidationError):
        PlanoAcaoCreate(
            tema_nome="Tema",
            titulo="Inválido",
            marco_ano_avaliacao="ano_4",
        )
    with pytest.raises(ValidationError):
        PlanoAcaoCreate(
            tema_nome="Tema",
            titulo="Meta negativa",
            meta_1_ano=-1,
        )
    with pytest.raises(ValidationError):
        PlanoAcaoUpdate(data_inicio="2026-10-01", data_fim="2026-09-01")


def test_serializar_plano_e_sincronizar_indicadores_canonicos():
    arq_id = uuid.uuid4()
    plano = SimpleNamespace(
        id=uuid.uuid4(),
        rede_id="gaia",
        tema_nome="Tema 1",
        ies="UFG",
        numero=1,
        titulo="Ação X",
        descricao=None,
        tipo="pesquisa",
        responsavel="Coord",
        parceiro=None,
        status="em_execucao",
        progresso=50,
        data_inicio=None,
        data_fim=None,
        prazo=None,
        orcamento=None,
        ods=[17],
        politicas=[],
        reduz_assimetrias=True,
        justificativa_nao_execucao=None,
        indicadores=None,
        justificativa=None,
        objetivos=None,
        alinhamento_ods=None,
        acoes_inclusao=None,
        indicadores_metas=[
            {
                "titulo": "Bolsistas SWE",
                "tipo": "Quantitativo",
                "situacao_atual": "3",
                "meta_2_ano": "6",
                "meta_final": "12",
            }
        ],
        ies_participantes=["UFG"],
        marco_ano_avaliacao="ano_2_intermediario",
        meta_1_ano=2,
        meta_2_ano=None,
        meta_3_ano=8,
        meta_5_ano=None,
        valor_atingido_1_ano=1,
        valor_atingido_2_ano=None,
        valor_atingido_3_ano=3,
        valor_atingido_5_ano=None,
        arquivo_id=arq_id,
        estrategias_comunicacao_externa=None,
        mecanismos_transferencia_conhecimento=None,
    )
    ser = serializar_plano(plano)
    assert ser["meta_1_ano"] == 2.0
    assert ser["meta_3_ano"] == 8.0
    assert ser["valor_atingido_1_ano"] == 1.0
    assert ser["valor_atingido_3_ano"] == 3.0
    assert ser["arquivo_id"] == arq_id
    resp = PlanoAcaoResponse(**ser)
    assert resp.meta_1_ano == 2.0
    assert resp.arquivo_id == arq_id

    adicionados = []

    class _DummyQuery:
        def filter(self, *args, **kwargs):
            return self

        def delete(self):
            return 0

    class _DummyDB:
        def query(self, *args, **kwargs):
            return _DummyQuery()

        def add(self, obj):
            adicionados.append(obj)

    qtd = _sincronizar_indicadores_plano_acao(_DummyDB(), plano)
    assert qtd == 2
    assert [(o.nome, o.valor, o.meta, o.marco_ano_avaliacao) for o in adicionados] == [
        ("Bolsistas SWE (Meta 2º Ano)", 3.0, 6.0, "ano_2_intermediario"),
        ("Bolsistas SWE (Meta 5º Ano)", 3.0, 12.0, "ano_5_final"),
    ]
