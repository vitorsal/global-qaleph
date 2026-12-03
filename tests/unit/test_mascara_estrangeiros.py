# -*- coding: utf-8 -*-
"""Tarefa 84 (2.3, mascaramento LGPD): identificador de estrangeiros (Form. 4.2)."""

from types import SimpleNamespace

from app.middleware.auditoria_acesso import _match_rota_pessoal
from app.services.casa_service import (
    aplicar_mascara_presencas,
    mascarar_identificador,
    pode_ver_identificador,
)


def test_quem_ve_o_identificador_completo():
    assert pode_ver_identificador({"plataforma": True}, "UFG")
    assert pode_ver_identificador({"papel": "comite_gestor"}, "UFG")
    assert pode_ver_identificador({"papel": "comite_administrativo"}, "UFG")
    assert pode_ver_identificador({"papel": "representante_programa", "ies_origem": "ufg"}, "UFG")
    assert not pode_ver_identificador(
        {"papel": "representante_programa", "ies_origem": "UNB"}, "UFG"
    )
    assert not pode_ver_identificador({"papel": "representante_programa"}, "UFG")
    for papel in ("coord_tema", "beneficiario", "responsavel_plano_acao"):
        assert not pode_ver_identificador({"papel": papel}, "UFG")


def test_mascara_preserva_so_o_final():
    assert mascarar_identificador("PASS1234567") == "•••567"
    assert mascarar_identificador("123") == "•••"
    assert mascarar_identificador(None) is None
    itens = [SimpleNamespace(identificador="SIAPE998877", instituicao_id="UFG")]
    aplicar_mascara_presencas({"papel": "beneficiario"}, itens)
    assert itens[0].identificador == "•••877"


def test_leitura_de_estrangeiros_entra_na_auditoria_de_acesso():
    assert _match_rota_pessoal("/api/casa/gaia/estrangeiros") == (
        "presencas_estrangeiros",
        "gaia",
        None,
    )
    assert _match_rota_pessoal("/api/casa/gaia/estrangeiros/contagem") is None
