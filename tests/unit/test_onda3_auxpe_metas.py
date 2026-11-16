# -*- coding: utf-8 -*-
"""Testes unitários da Onda 3: Conformidade Financeira (Manual AUXPE) e Regra >= 80%."""

import uuid

import pytest
from pydantic import ValidationError

from app.schemas.indicadores import DimensaoIndicadorResponse
from app.schemas.mobilidade import MissaoTrabalhoCreate
from app.schemas.orcamento import ContrapartidaCreate, OrcamentoCreate
from app.services.orcamento_service import (
    CONTRAPARTIDAS_OBRIGATORIAS_GAIA,
    IES_REDE_GAIA,
    MAPA_MEIO_PAGAMENTO_AUXPE,
    RUBRICAS,
    SUBTIPOS_VEDADOS_AUXPE,
)


def test_rubricas_oficiais_edital_13_2025():
    assert RUBRICAS == ["missoes_trabalho", "manutencao_projetos", "bolsas"]

    with pytest.raises(ValidationError):
        OrcamentoCreate(
            exercicio=2026,
            rubrica="acoes_institucionais",
            nivel="comite_gestor",
            instituicao_id="UFG",
            aprovado=10000.0,
        )

    orc_cg = OrcamentoCreate(
        exercicio=2026,
        rubrica="missoes_trabalho",
        nivel="comite_gestor",
        instituicao_id="UFG",
        aprovado=50000.0,
    )
    assert orc_cg.instrumento_repasse == "ted"
    assert orc_cg.tipo_recurso_auxpe == "ted_convenio"

    orc_tema = OrcamentoCreate(
        exercicio=2026,
        rubrica="manutencao_projetos",
        nivel="tema",
        tema_id="Tema 1",
        aprovado=100000.0,
    )
    assert orc_tema.instrumento_repasse == "auxpe"
    assert orc_tema.tipo_recurso_auxpe == "custeio_auxpe"

    with pytest.raises(ValidationError):
        OrcamentoCreate(
            exercicio=2026,
            rubrica="manutencao_projetos",
            nivel="tema",
            tema_id="Tema 1",
            instrumento_repasse="ted",
            aprovado=100000.0,
        )


def test_regras_auxpe_missao_meia_diaria():
    missao = MissaoTrabalhoCreate(
        titulo="Missão de Prospecção",
        membro_nome="Profa. Maria",
        pais_destino="Portugal",
        duracao_dias=10,
        tema_id="Tema 1",
        valor_passagens=5000.0,
        valor_diarias=9000.0,
        valor_seguro=400.0,
        valor_total=14400.0,
    )
    assert missao.diarias_equivalentes_auxpe == 9.0
    assert missao.seguro_viagem is True


def test_contrapartida_mapeamento_gaia():
    assert len(IES_REDE_GAIA) == 6
    assert len(CONTRAPARTIDAS_OBRIGATORIAS_GAIA) == 5
    c = ContrapartidaCreate(
        ies="UFG",
        tipo="temas_internacionais_letivas",
        descricao="Disciplinas em inglês",
        exercicio=2026,
    )
    assert c.codigo_contrapartida_gaia == "I_ATIVIDADES_LETIVAS_INT"


def test_auxpe_meios_pagamento_e_vedacoes():
    assert MAPA_MEIO_PAGAMENTO_AUXPE["compra_credito"] == "cartao_pesquisador_credito"
    assert "obras" in SUBTIPOS_VEDADOS_AUXPE
    assert "taxa_administracao" in SUBTIPOS_VEDADOS_AUXPE


def test_indicador_limiar_80_porcento():
    ind_abaixo = DimensaoIndicadorResponse(
        id=uuid.uuid4(),
        rede_id="rede-gaia",
        dim=1,
        nome="Ação 1 (Meta 2º Ano)",
        valor=70.0,
        meta=100.0,
        marco_ano_avaliacao="ano_2_intermediario",
    )
    assert ind_abaixo.percentual_atingimento == 70.0
    assert ind_abaixo.alerta_abaixo_80_porcento is True

    ind_ok = DimensaoIndicadorResponse(
        id=uuid.uuid4(),
        rede_id="rede-gaia",
        dim=1,
        nome="Ação 1 (Meta 5º Ano)",
        valor=85.0,
        meta=100.0,
        marco_ano_avaliacao="ano_5_final",
    )
    assert ind_ok.percentual_atingimento == 85.0
    assert ind_ok.alerta_abaixo_80_porcento is False
