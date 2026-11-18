# -*- coding: utf-8 -*-
"""
test_onda2_211_agregados_ies.py — Testes unitários do passo 2.11 (FIN-002, FIN-008, FIN-009, FIN-011):
  1. `por_instituicao` em `EstatisticasBolsasResponse` e `EstatisticasMissoesResponse`.
  2. `total_devolvido` e `saldo_remanescente` corrigido em `OrcamentoResumo`.
  3. `teto_anual_rede`/`porte_agregado` substituindo `teto_global_gaia`.
  4. `total_fap` e `total_capes` em `OrcamentoResumo`.
  5. `indice_equidade_ies` ponderado por PPGs com default `None`.
"""

from types import SimpleNamespace
from unittest.mock import MagicMock, patch

from app.models.orcamento import Devolucao, Fap, RedeParametrosOrcamentarios
from app.models.rede import TemaPpg
from app.schemas.mobilidade import (
    EstatisticasBolsasResponse,
    EstatisticasMissoesResponse,
    ItemExecucaoMobilidadeResponse,
    PainelExecucaoMobilidadeResponse,
)
from app.schemas.orcamento import OrcamentoResumo
from app.services import mobilidade_service, orcamento_service


def test_estatisticas_bolsas_agrega_por_instituicao():
    """EstatisticasBolsasResponse deve retornar contagem de bolsas por IES em `por_instituicao`."""
    painel_fake = PainelExecucaoMobilidadeResponse(
        rede_id="demo",
        total_pedidos_mobilidade=3,
        total_bolsas=3,
        total_missoes=0,
        valor_total_aprovado=0.0,
        por_tipo_fluxo={"OUT": 2, "IN": 1},
        por_modalidade={"PDSE": 2, "PVE": 1},
        por_status={"EM_ANDAMENTO": 3},
        por_origem={"PEDIDO_CAPES": 3},
        por_instituicao={"UFG": 2, "USP": 1},
        itens_em_execucao=[
            ItemExecucaoMobilidadeResponse(
                id="1",
                modalidade="PDSE",
                beneficiario_nome="Ana",
                instituicao_id="UFG",
                status="EM_ANDAMENTO",
            ),
            ItemExecucaoMobilidadeResponse(
                id="2",
                modalidade="PDSE",
                beneficiario_nome="Bruno",
                instituicao_id="UFG",
                status="EM_ANDAMENTO",
            ),
            ItemExecucaoMobilidadeResponse(
                id="3",
                modalidade="PVE",
                beneficiario_nome="Carla",
                instituicao_id="USP",
                status="EM_ANDAMENTO",
            ),
        ],
    )
    with patch.object(mobilidade_service, "obter_painel_execucao", return_value=painel_fake):
        res = mobilidade_service.obter_estatisticas_bolsas(db=MagicMock(), rede_id="demo")

    assert isinstance(res, EstatisticasBolsasResponse)
    assert res.por_instituicao == {"UFG": 2, "USP": 1}


def test_estatisticas_missoes_agrega_por_instituicao():
    """EstatisticasMissoesResponse deve retornar contagem de missões por IES em `por_instituicao`."""
    missoes_fake = [
        SimpleNamespace(
            duracao_dias=5,
            auxilio_deslocamento=True,
            seguro_viagem=True,
            instituicao_id="UFG",
            tema_id=None,
            projeto_id=None,
            pais_destino="FRA",
        ),
        SimpleNamespace(
            duracao_dias=7,
            auxilio_deslocamento=False,
            seguro_viagem=True,
            instituicao_id="UNB",
            tema_id=None,
            projeto_id=None,
            pais_destino="DEU",
        ),
        SimpleNamespace(
            duracao_dias=3,
            auxilio_deslocamento=True,
            seguro_viagem=False,
            instituicao_id="UFG",
            tema_id=None,
            projeto_id=None,
            pais_destino="PRT",
        ),
    ]
    mock_db = MagicMock()
    with patch.object(
        mobilidade_service,
        "aplicar_filtros_cruzados",
        return_value=MagicMock(all=lambda: missoes_fake),
    ):
        res = mobilidade_service.obter_estatisticas_missoes(db=mock_db, rede_id="demo")

    assert isinstance(res, EstatisticasMissoesResponse)
    assert res.por_instituicao == {"UFG": 2, "UNB": 1}


def test_orcamento_resumo_sem_teto_global_gaia_e_com_devolucao_fap_capes():
    """OrcamentoResumo deve calcular devolvido, saldo corrigido, total_fap, total_capes e sem teto_global_gaia."""
    assert "teto_global_gaia" not in OrcamentoResumo.model_fields
    assert "percentual_teto_global" not in OrcamentoResumo.model_fields
    assert OrcamentoResumo.model_fields["indice_equidade_ies"].default is None

    orcamentos_fake = [
        SimpleNamespace(
            solicitado=100000.0,
            aprovado=80000.0,
            valor_empenhado=10000.0,
            executado=30000.0,
            devolvido=0.0,
            fonte="capes",
            nivel="tema",
            ies="UFG",
            instituicao_id="UFG",
            rubrica="bolsas",
            exercicio=2026,
        ),
        SimpleNamespace(
            solicitado=50000.0,
            aprovado=40000.0,
            valor_empenhado=5000.0,
            executado=10000.0,
            devolvido=0.0,
            fonte="capes",
            nivel="tema",
            ies="USP",
            instituicao_id="USP",
            rubrica="missoes_trabalho",
            exercicio=2026,
        ),
    ]
    devolucoes_fake = [SimpleNamespace(valor=2500.0)]
    faps_fake = [SimpleNamespace(valor_repassado=15000.0, valor_estimado=20000.0)]
    ppgs_fake = [
        SimpleNamespace(ies="UFG", codigo_ppg="PPG1"),
        SimpleNamespace(ies="UFG", codigo_ppg="PPG2"),
        SimpleNamespace(ies="USP", codigo_ppg="PPG3"),
    ]
    params_fake = SimpleNamespace(
        porte_agregado_ppgs=3,
        qtd_ies=2,
        teto_anual=None,
        teto_total_4_anos=None,
    )

    def _query_side_effect(model):
        q = MagicMock()
        q.filter.return_value = q
        if model is Devolucao:
            q.all.return_value = devolucoes_fake
        elif model is Fap:
            q.all.return_value = faps_fake
        elif model is TemaPpg:
            q.all.return_value = ppgs_fake
        elif model is RedeParametrosOrcamentarios:
            q.first.return_value = params_fake
        else:
            q.all.return_value = []
            q.first.return_value = None
        return q

    mock_db = MagicMock()
    mock_db.query.side_effect = _query_side_effect

    with patch.object(orcamento_service, "listar_orcamentos", return_value=orcamentos_fake):
        resumo = orcamento_service.obter_resumo_financeiro(db=mock_db, rede_id="demo")

    assert resumo.total_aprovado == 120000.0
    assert resumo.total_empenhado == 15000.0
    assert resumo.total_executado == 40000.0
    assert resumo.total_devolvido == 2500.0
    # saldo = aprovado(120k) - executado(40k) - empenhado(15k) + devolvido(2.5k) = 67.5k
    assert resumo.saldo_remanescente == 67500.0
    assert resumo.total_capes == 120000.0
    assert resumo.total_fap == 15000.0
    assert resumo.porte_agregado == 3
    assert resumo.teto_anual_rede > 0
    # UFG: 80k / 2 PPGs = 40k/PPG; USP: 40k / 1 PPG = 40k/PPG -> equidade perfeita (100.0)
    assert resumo.indice_equidade_ies == 100.0


def test_indice_equidade_ies_default_none_sem_dados():
    """Sem ao menos 2 IES com orçamento aprovado > 0, indice_equidade_ies deve ser None."""
    mock_db = MagicMock()
    mock_db.query.return_value.filter.return_value.all.return_value = []
    mock_db.query.return_value.filter.return_value.first.return_value = None

    with patch.object(orcamento_service, "listar_orcamentos", return_value=[]):
        resumo = orcamento_service.obter_resumo_financeiro(db=mock_db, rede_id="demo")

    assert resumo.indice_equidade_ies is None
    assert resumo.teto_anual_rede == 0.0
    assert resumo.porte_agregado == 0
