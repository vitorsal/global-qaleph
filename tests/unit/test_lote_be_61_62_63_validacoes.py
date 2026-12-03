"""Tarefas 61–63 [BE]: obrigatórios Forms 10.6/1.5/1.9/3.1/4.3 na criação e bloqueio de exclusão."""

from datetime import date, timedelta
from types import SimpleNamespace
from uuid import uuid4

import pytest
from fastapi import HTTPException
from pydantic import ValidationError

from app.schemas.colecoes_onda0 import (
    AcolhimentoIahPayload,
    ComunicacaoPpgPayload,
    DocumentoPayload,
    RiscoPayload,
    TermoPayload,
)
from app.services.colecoes_relacionais_service import _exigir_exclusao_financeira_permitida


CRIACAO = {"context": {"criacao": True}}


def _invalido(cls, dados):
    with pytest.raises(ValidationError):
        cls.model_validate(dados, **CRIACAO)


def test_termo_exige_tipo_data_e_pdf_na_criacao():
    _invalido(TermoPayload, {})
    base = {"tipo": "adesao_associada", "data_assinatura": "2026-01-10", "arquivo_id": str(uuid4())}
    TermoPayload.model_validate(base, **CRIACAO)
    TermoPayload.model_validate({}).model_dump()  # PUT parcial continua livre


def test_termo_outorga_comite_gestor_exige_envio_capes():
    base = {
        "tipo": "outorga_comite_gestor",
        "data_assinatura": "2026-01-10",
        "arquivo_id": str(uuid4()),
    }
    _invalido(TermoPayload, base)
    TermoPayload.model_validate({**base, "data_envio_capes": "2026-01-12"}, **CRIACAO)


def test_risco_obrigatorios_e_categoria():
    ok = {
        "titulo": "R",
        "categoria": "Operacional e Sistêmico",
        "probabilidade": "alta",
        "impacto": "baixo",
        "status": "identificado",
        "responsavel": "comite_gestor",
        "mitigacao": "x",
    }
    RiscoPayload.model_validate(ok, **CRIACAO)
    _invalido(RiscoPayload, {**ok, "categoria": "Outra"})
    _invalido(RiscoPayload, {k: v for k, v in ok.items() if k != "mitigacao"})


def test_documento_enviado_exige_arquivo():
    ok = {"tipo": "Ata", "escopo": "rede", "etapa": "execucao", "obrigatorio_para": "x"}
    DocumentoPayload.model_validate({**ok, "status": "pendente"}, **CRIACAO)
    _invalido(DocumentoPayload, {**ok, "status": "enviado"})
    _invalido(DocumentoPayload, {**ok, "status": "inexistente"})
    DocumentoPayload.model_validate(
        {**ok, "status": "enviado", "arquivo_id": str(uuid4())}, **CRIACAO
    )


def test_comunicacao_ppg_nota_data_e_observacoes():
    ok = {
        "ies": "UFG",
        "ppg": "P",
        "nota": "5",
        "situacao_pagina": "ativa",
        "idiomas": ["Inglês"],
        "link": "https://x.org",
        "traducao_verificada_em": date.today().isoformat(),
    }
    ComunicacaoPpgPayload.model_validate(ok, **CRIACAO)
    _invalido(ComunicacaoPpgPayload, {**ok, "nota": "2"})
    _invalido(ComunicacaoPpgPayload, {**ok, "nota": "8"})
    _invalido(
        ComunicacaoPpgPayload,
        {**ok, "traducao_verificada_em": (date.today() + timedelta(days=1)).isoformat()},
    )
    _invalido(ComunicacaoPpgPayload, {**ok, "observacoes": "x" * 501})
    _invalido(ComunicacaoPpgPayload, {k: v for k, v in ok.items() if k != "link"})


def test_acolhimento_iah_obrigatorios():
    _invalido(AcolhimentoIahPayload, {"titulo": "A"})
    AcolhimentoIahPayload.model_validate(
        {"titulo": "A", "tipo": "PLE", "instituicao_id": "UFG", "data_inicio": "2026-02-01"},
        **CRIACAO,
    )


@pytest.mark.parametrize("status", ["aprovado", "em_execucao", "executado", "prest_aprovada"])
def test_pedido_aprovado_ou_adiante_nao_exclui(status):
    with pytest.raises(HTTPException) as exc:
        _exigir_exclusao_financeira_permitida(None, "r", "pedidos", SimpleNamespace(status=status))
    assert exc.value.status_code == 409


def test_pedido_rascunho_exclui():
    _exigir_exclusao_financeira_permitida(None, "r", "pedidos", SimpleNamespace(status="rascunho"))


def test_repasse_recebido_nao_exclui():
    obj = SimpleNamespace(
        id=uuid4(), data_repasse=date.today(), numero_ordem_bancaria=None, valor_repassado=0
    )
    db = SimpleNamespace(
        query=lambda *_: SimpleNamespace(filter=lambda *_: SimpleNamespace(first=lambda: None))
    )
    with pytest.raises(HTTPException) as exc:
        _exigir_exclusao_financeira_permitida(db, "r", "repasses", obj)
    assert exc.value.status_code == 409
