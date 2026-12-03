"""Lote BE: tarefas 35 (D1), 37 (D2) e 40 (D4)."""

from datetime import UTC, date, datetime, timedelta

import pytest
from pydantic import ValidationError

from app.schemas.casa import PresencaEstrangeiroCreate, PresencaEstrangeiroUpdate
from app.schemas.cooperacao import AcordoCooperacaoCreate
from app.schemas.governanca import AcaoComunicacaoUpdate
from app.schemas.planejamento import PlanoAcaoPeiCreate
from app.tasks.coletores.comunicacao_link import _resultado_verificacao


# ── Tarefa 40 ──────────────────────────────────────────────────────────────
def _presenca(**extra):
    base = {
        "instituicao_id": "UFG",
        "nome": "Fulano",
        "categoria": "docente",
        "pais_origem": "França",
        "tipo_vinculo": "contratado",
        "data_inicio": date(2026, 3, 1),
    }
    return {**base, **extra}


def test_presenca_manual_rejeita_mobilidade_formal():
    with pytest.raises(ValidationError):
        PresencaEstrangeiroCreate(**_presenca(tipo_vinculo="mobilidade_formal"))
    with pytest.raises(ValidationError):
        PresencaEstrangeiroCreate(**_presenca(is_mobilidade_formal=True))
    with pytest.raises(ValidationError):
        PresencaEstrangeiroUpdate(tipo_vinculo="mobilidade_formal")
    assert PresencaEstrangeiroCreate(**_presenca()).is_mobilidade_formal is False


# ── Tarefa 37 ──────────────────────────────────────────────────────────────
def _acordo(**extra):
    base = {
        "instituicao_id": "UFG",
        "nome_parceiro": "Univ. Paris",
        "pais": "França",
        "instrumento": "COTUTELA_DUPLA",
    }
    return {**base, **extra}


def test_acordo_cotutela_exige_campos_condicionais():
    with pytest.raises(ValidationError):
        AcordoCooperacaoCreate(**_acordo())
    ok = AcordoCooperacaoCreate(
        **_acordo(
            ppg_id="123",
            tipo_titulacao="COTUTELA",
            qtd_alunos_beneficiados=2,
            ano=2026,
        )
    )
    assert ok.qtd_alunos_beneficiados == 2
    assert AcordoCooperacaoCreate(**_acordo(instrumento="MOU")).ppg_id is None


# ── Tarefa 35 ──────────────────────────────────────────────────────────────
def test_link_situacao_manual_aceita_nao_verificado():
    assert AcaoComunicacaoUpdate(link_situacao="nao_verificado").link_situacao == "nao_verificado"
    with pytest.raises(ValidationError):
        AcaoComunicacaoUpdate(link_situacao="quebrado")


def test_pei_coordenadora_nao_pode_nao_possuir():
    with pytest.raises(ValidationError):
        PlanoAcaoPeiCreate(ies="UFG", papel="coordenadora", status="Não possui")
    assert PlanoAcaoPeiCreate(ies="UFB", papel="associada", status="Não possui")


def test_link_ok_so_muda_em_transicao_real():
    agora = datetime.now(UTC)
    d = {"link_situacao": "ativo", "link_ok": True, "link_falhas_consecutivas": 0}
    dados, trans = _resultado_verificacao(d, True, 200, agora)
    assert trans is None and "link_ok" not in dados and "link_situacao" not in dados


def test_duas_falhas_em_30_min_nao_derrubam_o_link():
    agora = datetime.now(UTC)
    d = {"link_situacao": "ativo", "link_ok": True, "link_falhas_consecutivas": 0}
    dados, trans = _resultado_verificacao(d, False, 0, agora - timedelta(minutes=30))
    assert dados["link_falhas_consecutivas"] == 1 and trans is None
    d2 = {**d, "link_falhas_consecutivas": 1, "link_verificado_em": dados["link_verificado_em"]}
    dados2, trans2 = _resultado_verificacao(d2, False, 0, agora)
    assert dados2["link_falhas_consecutivas"] == 1 and trans2 is None
    d3 = {**d2, "link_verificado_em": (agora - timedelta(hours=24)).isoformat()}
    dados3, trans3 = _resultado_verificacao(d3, False, 0, agora)
    assert trans3 == ("ativo", "fora_do_ar") and dados3["link_ok"] is False
