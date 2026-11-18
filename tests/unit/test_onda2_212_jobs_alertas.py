# -*- coding: utf-8 -*-
"""
test_onda2_212_jobs_alertas.py — Testes unitários do passo 2.12 (BOL-005, GC-011, MET-001):
  1. `prazos_bolsa` com retorno em 60 dias (`data_fim + 60d`) e interstício.
  2. `monitoramento_prazos_capes` com janelas 30/15/7 para retorno, interstício, ACT de FAP e parecer.
  3. `sincronizar_marco_automatico` gravando `percentual_cumprimento_metas` de `vw_cumprimento_metas_marco`
     e amarrando `reunioes.primeira_reuniao` (`reuniao_id`) ao marco `ATA_INICIAL_60_DIAS`.
"""

import uuid
from datetime import date, timedelta
from types import SimpleNamespace
from unittest.mock import MagicMock, patch

from app.models import (
    BolsaMobilidade,
    Fap,
    MarcoGovernanca,
    RelatorioPrestacaoContas,
)
from app.services import governanca_service
from app.tasks.cron.prazos_bolsa import pendencias_da_bolsa
from app.tasks.monitoring.monitoramento_prazos import verificar_prazos_relatorios


def test_prazos_bolsa_detecta_retorno_60_dias_e_intersticio():
    """pendencias_da_bolsa deve apontar retorno em 60 dias após data_fim e interstício."""
    hoje = "2026-08-01"
    bolsa = {
        "beneficiario_nome": "Maria Silva",
        "tipo": "DOUTORADO_SANDUICHE",
        "status": "concluida",
        "data_fim": "2026-06-15",  # +60d = 2026-08-14 (faltam 13 dias)
        "data_retorno_brasil": None,
        "intersticio_fim": "2026-08-20",  # faltam 19 dias
    }
    pendencias = pendencias_da_bolsa(bolsa, hoje)
    descricoes = [p.oque for p in pendencias]
    assert any("60 dias" in d for d in descricoes)
    assert any("interstício" in d for d in descricoes)

    # Quando data_retorno_brasil já está preenchida, não deve gerar pendência de retorno
    bolsa["data_retorno_brasil"] = "2026-07-01"
    pendencias_pos = pendencias_da_bolsa(bolsa, hoje)
    assert not any("60 dias" in p.oque for p in pendencias_pos)


def test_monitoramento_prazos_janelas_30_15_7_bolsa_fap_parecer():
    """verificar_prazos_relatorios deve gerar alertas em 30/15/7 dias para retorno, interstício, ACT FAP e parecer."""
    hoje = date(2026, 7, 1)

    bolsa_fake = SimpleNamespace(
        beneficiario_nome="João Pedro",
        status="em_andamento",
        data_fim=hoje - timedelta(days=30),  # +60d = +30 dias restantes (janela 30)
        data_retorno_brasil=None,
        intersticio_fim=hoje + timedelta(days=15),  # janela 15
    )
    fap_fake = SimpleNamespace(
        fap="FAPEG",
        numero_act="ACT-01/2026",
        status="vigente",
        vigencia_act_fim=hoje + timedelta(days=7),  # janela 7
    )
    rel_parecer_fake = SimpleNamespace(
        tipo_relatorio="RELATORIO_ANUAL_MONITORAMENTO",
        titulo="Relatório Anual 1",
        status="COM_PENDENCIA",
        prazo_limite=hoje + timedelta(days=15),  # janela 15
        conteudo={"prazo_resposta_parecer": (hoje + timedelta(days=15)).isoformat()},
    )

    rel_calls = {"count": 0}

    def _query_side_effect(*models):
        q = MagicMock()
        q.filter.return_value = q
        if len(models) == 2:
            q.all.return_value = [("gaia", "Rede GAIA")]
        elif models[0] is BolsaMobilidade:
            q.all.return_value = [bolsa_fake]
        elif models[0] is Fap:
            q.all.return_value = [fap_fake]
        elif models[0] is RelatorioPrestacaoContas:
            rel_calls["count"] += 1
            q.all.return_value = [] if rel_calls["count"] == 1 else [rel_parecer_fake]
        else:
            q.all.return_value = []
        return q

    mock_db = MagicMock()
    mock_db.query.side_effect = _query_side_effect

    with patch(
        "app.tasks.monitoring.monitoramento_prazos.GovernancaRepository.extrair_emails_membros_comites",
        return_value=["gestor@ufg.br"],
    ):
        alertas = verificar_prazos_relatorios(
            db=mock_db, hoje=hoje, dry_run=True, rede_id_filtro="gaia"
        )

    categorias = {a.get("categoria") for a in alertas}
    assert "RETORNO_BOLSA_60_DIAS" in categorias
    assert "INTERSTICIO_BOLSA" in categorias
    assert "ACT_FAP" in categorias
    assert "RESPOSTA_PARECER_CAPES" in categorias


def test_sincronizar_marco_automatico_grava_percentual_e_reuniao_id():
    """sincronizar_marco_automatico deve ler vw_cumprimento_metas_marco e vincular reuniao_id."""
    reuniao_id = uuid.uuid4()
    marco_ata = MagicMock(spec=MarcoGovernanca)
    marco_ata.data_entrega_efetiva = None

    mock_db = MagicMock()
    mock_db.query.return_value.filter.return_value.first.return_value = marco_ata
    mock_db.execute.return_value.fetchone.return_value = (85.5,)

    governanca_service.sincronizar_marco_automatico(
        db=mock_db,
        rede_id="gaia",
        tipo_marco="ATA_INICIAL_60_DIAS",
        data_entrega=date(2026, 5, 10),
        reuniao_id=reuniao_id,
    )
    assert marco_ata.status_entrega == "ENTREGUE"
    assert marco_ata.reuniao_id == reuniao_id
    assert marco_ata.data_entrega_efetiva == date(2026, 5, 10)

    # Para marco de avaliação, deve gravar percentual_cumprimento_metas da view
    marco_ano2 = MagicMock(spec=MarcoGovernanca)
    marco_ano2.data_entrega_efetiva = None
    mock_db.query.return_value.filter.return_value.first.return_value = marco_ano2

    governanca_service.sincronizar_marco_automatico(
        db=mock_db,
        rede_id="gaia",
        tipo_marco="AVALIACAO_INTERMEDIARIA_ANO_2",
    )
    assert marco_ano2.percentual_cumprimento_metas == 85.5
