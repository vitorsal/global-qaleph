# -*- coding: utf-8 -*-
"""
test_onda2_213_cpf_email_membros.py — Testes unitários do passo 2.13 (SEG-001):
  1. Validação de CPF (dígitos verificadores) e e-mail em `app/schemas/membros.py`.
  2. Gravação de `cpf_hash` (sem CPF em claro) em `membros_service`.
"""

import json
from unittest.mock import MagicMock, patch

import pytest
from pydantic import ValidationError

from app.core.security import gerar_hash_cpf
from app.schemas.membros import (
    AlterarMembroPayload,
    CadastrarMembroPayload,
    DesativarMembroPayload,
    HashCpfPayload,
    ReenviarConvitePayload,
    SolicitarComiteGestorPayload,
)
from app.services import membros_service


CPF_VALIDO = "52998224725"
CPF_VALIDO_FORMATADO = "529.982.247-25"


def test_schemas_membros_validam_cpf_e_email():
    """Schemas de membros devem validar dígitos verificadores do CPF e formato de e-mail."""
    m = CadastrarMembroPayload(
        rede="gaia",
        email="  Docente@UFG.BR ",
        papel="leitor",
        cpf=CPF_VALIDO_FORMATADO,
    )
    assert m.email == "docente@ufg.br"
    assert m.cpf == CPF_VALIDO

    with pytest.raises(ValidationError):
        CadastrarMembroPayload(
            rede="gaia",
            email="docente@ufg.br",
            papel="leitor",
            cpf="52998224720",  # dígito verificador inválido
        )

    with pytest.raises(ValidationError):
        CadastrarMembroPayload(
            rede="gaia",
            email="docente@ufg.br",
            papel="leitor",
            cpf="111.111.111-11",
        )

    with pytest.raises(ValidationError):
        CadastrarMembroPayload(
            rede="gaia",
            email="email-invalido",
            papel="leitor",
        )

    with pytest.raises(ValidationError):
        AlterarMembroPayload(rede="gaia", email="sem-arroba", cpf=CPF_VALIDO)

    with pytest.raises(ValidationError):
        DesativarMembroPayload(rede="gaia", email="invalido@")

    with pytest.raises(ValidationError):
        ReenviarConvitePayload(rede="gaia", email="invalido")

    with pytest.raises(ValidationError):
        SolicitarComiteGestorPayload(rede="gaia", email="invalido", nome="Teste")

    with pytest.raises(ValidationError):
        HashCpfPayload(cpf="00000000000")


def test_membros_service_grava_cpf_hash_no_cadastro_e_alteracao():
    """cadastrar_membro e alterar_membro devem persistir cpf_hash sem gravar CPF em claro."""
    mock_db = MagicMock()
    # 1ª consulta (membro existente) -> None
    mock_db.execute.return_value.fetchone.return_value = None

    payload_cad = CadastrarMembroPayload(
        rede="gaia",
        email="pesquisador@ufg.br",
        papel="leitor",
        nome="Pesquisador Teste",
        cpf=CPF_VALIDO_FORMATADO,
    )
    user = {"email": "admin@ufg.br", "plataforma": True}

    with (
        patch("app.services.membros_service.exigir_pode_gerir_rede"),
        patch("app.services.membros_service._sincronizar_membro_comite"),
        patch("app.services.membros_service.dispatch"),
    ):
        membros_service.cadastrar_membro(db=mock_db, dados=payload_cad, user=user)

    # Verifica o JSON gravado em colecoes_documentos no INSERT
    insert_calls = [
        call
        for call in mock_db.execute.call_args_list
        if len(call.args) >= 2 and "dados" in call.args[1]
    ]
    assert insert_calls
    dados_gravados = json.loads(insert_calls[-1].args[1]["dados"])
    assert dados_gravados["cpf_hash"] == gerar_hash_cpf(CPF_VALIDO)
    assert dados_gravados["cpf_ultimos2"] == CPF_VALIDO[-2:]
    assert "cpf" not in dados_gravados

    # Agora testa alteração de CPF
    mock_db_alt = MagicMock()
    mock_db_alt.execute.return_value.fetchone.return_value = (
        {
            "email": "pesquisador@ufg.br",
            "nome": "Pesquisador Teste",
            "papel": "leitor",
            "cpf": "antigo",
        },
    )
    novo_cpf = "11144477735"
    payload_alt = AlterarMembroPayload(
        rede="gaia",
        email="pesquisador@ufg.br",
        cpf=novo_cpf,
    )
    with (
        patch("app.services.membros_service.exigir_pode_gerir_rede"),
        patch("app.services.membros_service._sincronizar_membro_comite"),
        patch("app.services.membros_service.dispatch"),
    ):
        membros_service.alterar_membro(db=mock_db_alt, dados=payload_alt, user=user)

    update_calls = [
        call
        for call in mock_db_alt.execute.call_args_list
        if len(call.args) >= 2 and "dados" in call.args[1]
    ]
    assert update_calls
    dados_atualizados = json.loads(update_calls[-1].args[1]["dados"])
    assert dados_atualizados["cpf_hash"] == gerar_hash_cpf(novo_cpf)
    assert dados_atualizados["cpf_ultimos2"] == novo_cpf[-2:]
    assert "cpf" not in dados_atualizados
