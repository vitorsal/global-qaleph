# -*- coding: utf-8 -*-
"""Testes unitários do Passo 2.5 (FIN-001): validar_instrumento_por_nivel conforme alteração de 16/04/2026."""

import pytest
from pydantic import ValidationError

from app.schemas.orcamento import (
    InstrumentoRepasseEnum,
    OrcamentoCreate,
    OrcamentoUpdate,
)


INSTRUMENTOS_EXCLUSIVOS_CG = [
    InstrumentoRepasseEnum.DESCENTRALIZACAO_ORCAMENTARIA.value,
    InstrumentoRepasseEnum.TRANSFERENCIA_VOLUNTARIA.value,
    InstrumentoRepasseEnum.TED_SIMEC.value,
    InstrumentoRepasseEnum.CONVENIO_TRANSFERE_GOV.value,
    "ted",
    "convenio",
]


class TestOrcamentoCreateInstrumentoPorNivel:
    @pytest.mark.parametrize(
        "instrumento",
        [
            *INSTRUMENTOS_EXCLUSIVOS_CG,
            InstrumentoRepasseEnum.AUXPE.value,
            InstrumentoRepasseEnum.OUTRO.value,
        ],
    )
    def test_comite_gestor_aceita_todos_instrumentos_normativos_inclusive_auxpe(
        self, instrumento: str
    ):
        orc = OrcamentoCreate(
            exercicio=2026,
            rubrica="missoes_trabalho",
            nivel="comite_gestor",
            instituicao_id="UFG",
            instrumento_repasse=instrumento,
        )
        assert orc.instrumento_repasse == instrumento
        expected_tipo = "custeio_auxpe" if instrumento == "auxpe" else "ted_convenio"
        assert orc.tipo_recurso_auxpe == expected_tipo

    def test_comite_gestor_auxpe_bolsas_define_tipo_recurso_bolsas(self):
        orc = OrcamentoCreate(
            exercicio=2026,
            rubrica="bolsas",
            nivel="comite_gestor",
            instituicao_id="UFG",
            instrumento_repasse="  AUXPE  ",
        )
        assert orc.instrumento_repasse == "auxpe"
        assert orc.tipo_recurso_auxpe == "bolsas"

    @pytest.mark.parametrize("nivel", ["tema", "projeto"])
    @pytest.mark.parametrize("instrumento", INSTRUMENTOS_EXCLUSIVOS_CG)
    def test_tema_e_projeto_rejeitam_instrumentos_exclusivos_comite_gestor(
        self, nivel: str, instrumento: str
    ):
        kwargs = {"tema_id": "Tema 1"} if nivel == "tema" else {"projeto_id": "Proj 1"}
        with pytest.raises(ValidationError):
            OrcamentoCreate(
                exercicio=2026,
                rubrica="manutencao_projetos",
                nivel=nivel,
                instrumento_repasse=instrumento,
                **kwargs,
            )

    @pytest.mark.parametrize("nivel", ["tema", "projeto"])
    @pytest.mark.parametrize("instrumento", ["auxpe", "outro"])
    def test_tema_e_projeto_aceitam_auxpe_e_outro(self, nivel: str, instrumento: str):
        kwargs = {"tema_id": "Tema 1"} if nivel == "tema" else {"projeto_id": "Proj 1"}
        orc = OrcamentoCreate(
            exercicio=2026,
            rubrica="manutencao_projetos",
            nivel=nivel,
            instrumento_repasse=instrumento,
            **kwargs,
        )
        assert orc.instrumento_repasse == instrumento

    def test_rejeita_instrumento_fora_do_dominio(self):
        with pytest.raises(ValidationError):
            OrcamentoCreate(
                exercicio=2026,
                rubrica="manutencao_projetos",
                nivel="comite_gestor",
                instituicao_id="UFG",
                instrumento_repasse="instrumento_inexistente",
            )


class TestOrcamentoUpdateInstrumentoPorNivel:
    @pytest.mark.parametrize(
        "instrumento",
        [*INSTRUMENTOS_EXCLUSIVOS_CG, "auxpe", "outro"],
    )
    def test_comite_gestor_aceita_instrumentos_inclusive_auxpe(self, instrumento: str):
        upd = OrcamentoUpdate(nivel="comite_gestor", instrumento_repasse=instrumento)
        assert upd.instrumento_repasse == instrumento

    @pytest.mark.parametrize("nivel", ["tema", "projeto"])
    @pytest.mark.parametrize("instrumento", INSTRUMENTOS_EXCLUSIVOS_CG)
    def test_tema_e_projeto_rejeitam_instrumentos_exclusivos_comite_gestor(
        self, nivel: str, instrumento: str
    ):
        with pytest.raises(ValidationError):
            OrcamentoUpdate(nivel=nivel, instrumento_repasse=instrumento)

    def test_rejeita_instrumento_fora_do_dominio_em_update_parcial(self):
        with pytest.raises(ValidationError):
            OrcamentoUpdate(instrumento_repasse="instrumento_inexistente")
