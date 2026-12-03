"""Lote BE: Form 9.11 (GRU), Form 9.10 (parecer) e Forms 9.9/9.12 (procuração, LGPD, missão)."""

from datetime import date, timedelta
from types import SimpleNamespace

import pytest
from pydantic import ValidationError

from app.schemas.colecoes_onda0 import BeneficiarioPayload
from app.schemas.orcamento import DevolucaoCreate
from app.schemas.pedidos import ParecerPrestacaoPayload, PrestacaoContasPayload
from app.services import reserva_orcamentaria
from app.services.beneficiarios_service import calcular_cadastro_completo
from app.services.ocorrencias_service import calcular_estorno_missao


_ARQ = "11111111-1111-1111-1111-111111111111"


def _gru(**kw):
    base = {
        "orcamento_id": "ORC-1",
        "numero_gru": "123",
        "valor": 10,
        "data_devolucao": date.today(),
        "motivo": "saldo",
        "comprovante_arquivo_id": _ARQ,
    }
    return DevolucaoCreate(**{**base, **kw})


def test_devolucao_valida():
    assert _gru().natureza == "saldo_nao_executado"


@pytest.mark.parametrize(
    "kw",
    [
        {"valor": 0},
        {"numero_gru": "  "},
        {"motivo": ""},
        {"natureza": "outra"},
        {"data_devolucao": date.today() + timedelta(days=1)},
        {"orcamento_id": None},
        {"comprovante_arquivo_id": None},
    ],
)
def test_devolucao_invalida(kw):
    with pytest.raises(ValidationError):
        _gru(**kw)


def test_prestacao_payload():
    p = PrestacaoContasPayload(
        tipo_prestacao="relatorio_final",
        relatorio_tecnico="ok",
        valor_executado=5,
        protocolo_sei="12345.123456/2026-11",
    )
    assert p.valor_executado == 5
    with pytest.raises(ValidationError):
        PrestacaoContasPayload(
            tipo_prestacao="relatorio_final",
            relatorio_tecnico="ok",
            valor_executado=1,
            protocolo_sei="x",
        )


def test_parecer_exige_texto_e_prazo():
    assert ParecerPrestacaoPayload(situacao="aprovada").parecer is None
    with pytest.raises(ValidationError):
        ParecerPrestacaoPayload(situacao="aprovada_com_ressalva")
    with pytest.raises(ValidationError):
        ParecerPrestacaoPayload(situacao="rejeitada_inadimplente")
    with pytest.raises(ValidationError):
        ParecerPrestacaoPayload(situacao="em_diligencia", parecer="x")
    ok = ParecerPrestacaoPayload(
        situacao="em_diligencia", parecer="x", prazo_resposta=date.today() + timedelta(days=5)
    )
    assert ok.prazo_resposta


def test_inadimplente_mantem_reserva():
    assert "prest_inadimplente" in reserva_orcamentaria.STATUS_COM_RESERVA


def test_base_legal_nao_editavel_no_schema():
    p = BeneficiarioPayload(base_legal_tratamento="x", finalidade_tratamento="y")
    assert "base_legal_tratamento" not in p.model_dump(exclude_none=True)
    assert "finalidade_tratamento" not in p.model_dump(exclude_none=True)


def _ben(**kw):
    base = dict(
        nome="A",
        cpf_hash="h",
        passaporte="",
        data_nascimento=date(1990, 1, 1),
        telefone="1",
        nacionalidade="BR",
        pais_residencia="BR",
        endereco_brasil="r",
        cep_brasil="1",
        cidade_brasil="c",
        uf_brasil="GO",
        aceite_domicilio_eletronico=True,
        data_consentimento=date.today(),
        banco="",
        agencia="",
        conta="",
        procurador_nome="P",
        procurador_documento="1",
        endereco_profissional="e",
        procuracao_arquivo_id=None,
        instituicao_exterior="",
        data_titulacao_doutorado=None,
    )
    return SimpleNamespace(**{**base, **kw})


def test_procuracao_obrigatoria_para_bolsa_out():
    bolsas = [{"tipo_fluxo": "OUT", "modalidade": "DOUTORADO_SANDUICHE"}]
    assert calcular_cadastro_completo(_ben(), bolsas) is False
    assert calcular_cadastro_completo(_ben(procuracao_arquivo_id=_ARQ), bolsas) is True


def test_estorno_missao_diarias_nao_utilizadas():
    m = SimpleNamespace(
        qtd_diarias=10,
        duracao_dias=10,
        data_inicio=date(2026, 3, 1),
        valor_diarias=1000,
        valor_diaria_unitario=None,
    )
    r = calcular_estorno_missao(m, date(2026, 3, 4))
    assert r == {"diarias_nao_utilizadas": 6.0, "valor_estorno": 600.0}
