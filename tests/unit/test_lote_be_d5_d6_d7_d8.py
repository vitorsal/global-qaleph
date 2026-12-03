"""Lote BE (tarefas 42, 45, 49): interstício OUT, missão IN, D6→D7, Anexo X."""

from datetime import date
from types import SimpleNamespace

import pytest

from app.core.duracao_canonica import fim_intersticio, prazo_atualizacao_cadastral
from app.schemas.impacto import ParceiroNaoAcademicoUpdate, normalizar_status_parceria
from app.schemas.mobilidade import validar_niveis_missao
from app.schemas.planejamento import (
    _validar_elegibilidade_coordenador_anexo_x,
    validar_justificativa_nao_execucao,
)


def test_intersticio_apenas_out():
    assert fim_intersticio(date(2026, 1, 10), 6, None, "OUT") == date(2026, 7, 10)
    assert fim_intersticio(date(2026, 1, 10), 6, None, "IN") is None
    assert prazo_atualizacao_cadastral(date(2026, 1, 10), "OUT") == date(2026, 1, 20)
    assert prazo_atualizacao_cadastral(date(2026, 1, 10), "IN") is None


def test_niveis_missao_ies_com_tema_ou_projeto():
    validar_niveis_missao("UFG", "tema", None)
    validar_niveis_missao("UFG", None, "proj")
    validar_niveis_missao("UFG", None, None)
    with pytest.raises(ValueError):
        validar_niveis_missao("UFG", "tema", "proj")
    with pytest.raises(ValueError):
        validar_niveis_missao(None, None, None)


def test_status_parceria_padronizado():
    assert normalizar_status_parceria("ativo") == "ativa"
    assert normalizar_status_parceria("em_negociacao") == "em_prospeccao"
    assert normalizar_status_parceria("encerrada") == "encerrada"
    with pytest.raises(ValueError):
        normalizar_status_parceria("xpto")
    assert ParceiroNaoAcademicoUpdate(status="concluido").status == "encerrada"


@pytest.mark.parametrize("status", ["em_andamento", "em_execucao"])
def test_justificativa_exigida_em_andamento_abaixo_de_100(status):
    m = SimpleNamespace(status=status, progresso=40, justificativa_nao_execucao=None)
    with pytest.raises(ValueError):
        validar_justificativa_nao_execucao(m)
    m.justificativa_nao_execucao = "Atraso na contratação"
    validar_justificativa_nao_execucao(m)
    validar_justificativa_nao_execucao(
        SimpleNamespace(status=status, progresso=100, justificativa_nao_execucao=None)
    )


CAMPOS = (
    "declaracao_nacionalidade",
    "declaracao_saude",
    "declaracao_militar",
    "declaracao_eleitoral",
    "declaracao_sem_impedimento_saida",
    "declaracao_sem_restricao_cadin",
    "declaracao_adimplente_capes",
)


def test_anexo_x_exige_cpf_e_declaracoes_true():
    ok = SimpleNamespace(coordenador_cpf="123", regime_vinculo=None, **dict.fromkeys(CAMPOS, True))
    _validar_elegibilidade_coordenador_anexo_x(ok, exigir_completo=True)
    ok.declaracao_militar = None
    with pytest.raises(ValueError):
        _validar_elegibilidade_coordenador_anexo_x(ok, exigir_completo=True)
    _validar_elegibilidade_coordenador_anexo_x(ok)  # update parcial tolera None
    ok.declaracao_militar = True
    ok.coordenador_cpf = " "
    with pytest.raises(ValueError):
        _validar_elegibilidade_coordenador_anexo_x(ok, exigir_completo=True)
