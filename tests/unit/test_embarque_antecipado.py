# -*- coding: utf-8 -*-
"""Tarefa 76 (4.1 B.3): embarque antecipado sem autorização perde deslocamento e instalação."""

from datetime import date
from types import SimpleNamespace
from unittest.mock import patch

from app.schemas.mobilidade import (
    BolsaMobilidadeCreate,
    aplicar_perda_auxilios_embarque,
    embarque_antecipado_sem_autorizacao,
)


def test_limites_out_30_e_in_60_dias():
    inicio = date(2027, 3, 1)
    assert embarque_antecipado_sem_autorizacao("OUT", inicio, date(2027, 1, 30), False) is None
    assert embarque_antecipado_sem_autorizacao("OUT", inicio, date(2027, 1, 29), False) == 31
    assert embarque_antecipado_sem_autorizacao("OUT", inicio, date(2027, 1, 29), True) is None
    assert embarque_antecipado_sem_autorizacao("IN", inicio, date(2026, 12, 31), False) is None
    assert embarque_antecipado_sem_autorizacao("IN", inicio, date(2026, 12, 30), False) == 61
    assert embarque_antecipado_sem_autorizacao("OUT", inicio, None, False) is None


def test_perda_zera_auxilios_inclusive_os_nao_informados():
    bolsa = SimpleNamespace(
        tipo_fluxo="OUT",
        data_inicio=date(2027, 3, 1),
        data_embarque=date(2027, 1, 1),
        autorizacao_embarque_antecipado=False,
        valor_auxilio_deslocamento=1200.0,
        valor_auxilio_instalacao=None,
        valor_adicional_dependente_deslocamento=None,
        valor_adicional_dependente_instalacao=None,
    )
    assert aplicar_perda_auxilios_embarque(bolsa) == 1200.0
    assert bolsa.perda_auxilios_embarque is True
    # 0 e não None, para o catálogo de benefícios não repor o valor.
    assert bolsa.valor_auxilio_instalacao == 0.0


def test_schema_aplica_a_perda_e_o_total_sai_sem_os_auxilios():
    base = {
        "instituicao_id": "UFG",
        "beneficiario_nome": "Bolsista",
        "categoria_beneficiario": "docente",
        "modalidade": "PROFESSOR_VISITANTE_SENIOR",
        "tipo_fluxo": "OUT",
        "pais_destino": "França",
        "duracao_meses": 2,
        "data_inicio": date(2027, 3, 1),
        "valor_mensalidade": 1000.0,
        "valor_auxilio_deslocamento": 500.0,
        "valor_auxilio_instalacao": 300.0,
    }
    normal = BolsaMobilidadeCreate(**base, data_embarque=date(2027, 2, 20))
    assert normal.perda_auxilios_embarque is False
    antecipado = BolsaMobilidadeCreate(**base, data_embarque=date(2027, 1, 1))
    assert antecipado.perda_auxilios_embarque is True
    assert antecipado.valor_auxilio_deslocamento == 0.0
    assert antecipado.valor_total_concessao == normal.valor_total_concessao - 800.0
    autorizado = BolsaMobilidadeCreate(
        **base, data_embarque=date(2027, 1, 1), autorizacao_embarque_antecipado=True
    )
    assert autorizado.perda_auxilios_embarque is False


def test_alerta_ao_comite_administrativo():
    from app.services.mobilidade_service import _alertar_perda_auxilios_embarque

    bolsa = SimpleNamespace(
        id="b1",
        tipo_fluxo="IN",
        beneficiario_nome="Fulana",
        data_embarque=date(2026, 12, 1),
        data_inicio=date(2027, 3, 1),
    )
    with patch("app.services.notificacao_service.notificar", return_value=1) as notif:
        _alertar_perda_auxilios_embarque(None, "demo", bolsa)
    alvo, msg = notif.call_args.args[1], notif.call_args.args[2]
    assert alvo.papeis == ["comite_administrativo"]
    assert "60 dias" in msg.resumo
