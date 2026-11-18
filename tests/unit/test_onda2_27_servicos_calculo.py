# -*- coding: utf-8 -*-
"""Testes unitários do Passo 2.7: serviços de cálculo (FIN-002, GC-011, MET-003, DIM-006)."""

from datetime import date
from types import SimpleNamespace
from unittest.mock import MagicMock

import pytest

from app.core.database import SessionLocal
from app.models import DisciplinaIoc, PainelConfig
from app.services.curriculo_service import calcular_media_matriculados, obter_media_matriculados
from app.services.governanca_service import (
    adicionar_meses,
    calcular_datas_marcos_capes,
    inicializar_marcos,
    inicializar_marcos_padrao,
)
from app.services.orcamento_service import calcular_teto_por_porte
from app.services.relatorios_service import gerar_cronograma_relatorios


class TestOrcamentoCalculoTetoPorPorte:
    def test_equacao_item_14_3_abaixo_de_200(self):
        # y_6(100) = 10^5 * 100 + 10^6 * 6 = 10_000_000 + 6_000_000 = 16_000_000
        res = calcular_teto_por_porte(100, 6)
        assert res["porte_agregado_ppgs"] == 100
        assert res["porte_agregado_limitado"] == 100
        assert res["qtd_ies"] == 6
        assert res["teto_anual"] == 16_000_000.0
        assert res["teto_total_4_anos"] == 64_000_000.0

    def test_equacao_item_14_3_limita_x_a_200(self):
        # y_6(350) = 10^5 * 200 + 10^6 * 6 = 26_000_000
        res = calcular_teto_por_porte(350, 6)
        assert res["porte_agregado_ppgs"] == 350
        assert res["porte_agregado_limitado"] == 200
        assert res["teto_anual"] == 26_000_000.0
        assert res["teto_total_4_anos"] == 104_000_000.0

    def test_rejeita_valores_negativos(self):
        with pytest.raises(ValueError):
            calcular_teto_por_porte(-1, 4)
        with pytest.raises(ValueError):
            calcular_teto_por_porte(10, -1)


class TestGovernancaMarcosCalculo:
    def test_calcular_datas_marcos_capes_5_prazos(self):
        cfg = SimpleNamespace(
            data_assinatura_termo_outorga=date(2026, 4, 1),
            periodo_inicio=date(2026, 6, 1),
            periodo_fim=date(2031, 5, 31),
        )
        datas = calcular_datas_marcos_capes(cfg)
        assert datas["ATA_INICIAL_60_DIAS"] == date(2026, 5, 31)
        assert datas["RELATORIO_ANO_1"] == date(2027, 6, 1)
        assert datas["AVALIACAO_INTERMEDIARIA_ANO_2"] == date(2028, 6, 1)
        assert datas["RELATORIO_ANO_3"] == date(2029, 6, 1)
        assert datas["AVALIACAO_FINAL_ANO_5"] == date(2031, 8, 29)
        assert inicializar_marcos is inicializar_marcos_padrao

    def test_adicionar_meses_preserva_fim_de_mes(self):
        assert adicionar_meses(date(2026, 1, 31), 1) == date(2026, 2, 28)
        assert adicionar_meses(date(2026, 1, 31), 25) == date(2028, 2, 29)


class TestRelatoriosCronograma:
    def test_gerar_cronograma_deriva_de_painel_config(self):
        db = MagicMock()
        painel_cfg = PainelConfig(
            rede_id="rede_teste",
            periodo_inicio=date(2026, 7, 1),
            periodo_fim=date(2031, 6, 30),
        )
        db.query.return_value.filter.return_value.first.return_value = painel_cfg
        user = {"sub": "admin@ufg.br", "papel": "coordenador_rede", "plataforma": True}

        res = gerar_cronograma_relatorios(db, "rede_teste", user)
        assert res["ok"] is True
        assert res["relatorios"] == [
            "anual_2026",
            "anual_2027",
            "anual_2028",
            "anual_2029",
            "anual_2030",
        ]
        # Verifica o prazo final (periodo_fim + 90 dias = 2031-09-28) no último INSERT
        ultimo_call_args = db.execute.call_args_list[-1][0][1]
        assert '"prazo_entrega": "2031-09-28"' in ultimo_call_args["dados"]


class TestCurriculoMediaDisciplinas:
    def test_media_disciplinas_com_divisor_4(self):
        db = SessionLocal()
        try:
            res = calcular_media_matriculados(db, "gaia", agrupar_por="periodo_letivo")
            assert obter_media_matriculados is calcular_media_matriculados
            assert hasattr(res, "total_disciplinas")
            assert hasattr(res, "media_disciplinas")
            assert res.divisor_utilizado == 4.0
            total_esperado = sum(p.total_disciplinas for p in res.periodos_analisados)
            assert res.total_disciplinas == total_esperado
            if res.total_periodos_disponiveis > 0:
                assert res.media_disciplinas == round(total_esperado / 4.0, 2)
            else:
                assert res.media_disciplinas == 0.0
        finally:
            db.close()

    def test_media_disciplinas_mock_4_periodos(self):
        db = MagicMock()
        disciplinas = [
            DisciplinaIoc(ano_letivo=2026, semestre=1, nome="D1", matriculados=10),
            DisciplinaIoc(ano_letivo=2026, semestre=1, nome="D2", matriculados=20),
            DisciplinaIoc(ano_letivo=2025, semestre=2, nome="D3", matriculados=15),
            DisciplinaIoc(ano_letivo=2025, semestre=1, nome="D4", matriculados=5),
            DisciplinaIoc(ano_letivo=2024, semestre=2, nome="D5", matriculados=30),
        ]
        db.query.return_value.filter.return_value.filter.return_value.all.return_value = disciplinas
        db.query.return_value.filter.return_value.all.return_value = disciplinas
        res = calcular_media_matriculados(db, "rede_x", agrupar_por="periodo_letivo")
        assert res.total_disciplinas == 5
        assert res.media_disciplinas == 1.25
        assert res.total_matriculados == 80
        assert res.media_matriculados == 20.0
