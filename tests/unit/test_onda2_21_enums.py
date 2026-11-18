# -*- coding: utf-8 -*-
"""Testes unitários para os 17 Enums canônicos do Passo 2.1 (ARQ-005)."""

from enum import Enum

import pytest

import app.schemas as schemas_pkg
from app.schemas.cooperacao import NivelAbrangenciaEnum, TipoParticipacaoBancaEnum
from app.schemas.diagnostico import RegiaoBrasilEnum
from app.schemas.impacto import EixoAtuacaoD7Enum
from app.schemas.mobilidade import (
    CategoriaBeneficiarioEnum,
    FonteRecursoEnum,
    FormatoMobilidadeEnum,
    GrupoPaisPortaria132Enum,
    ModalidadeBolsaEnum,
    StatusBolsaEnum,
)
from app.schemas.orcamento import (
    CodigoContrapartidaEnum,
    InstrumentoRepasseEnum,
    ItemFomentoFapEnum,
)
from app.schemas.planejamento import NaturezaPpgEnum, SituacaoPpgEnum
from app.schemas.producoes import SubtipoProducaoEnum, TipoProducaoManualEnum


EXPECTED_ENUMS = {
    "RegiaoBrasilEnum": (
        RegiaoBrasilEnum,
        {
            "NORTE": "NORTE",
            "NORDESTE": "NORDESTE",
            "CENTRO_OESTE": "CENTRO_OESTE",
            "SUDESTE": "SUDESTE",
            "SUL": "SUL",
        },
    ),
    "InstrumentoRepasseEnum": (
        InstrumentoRepasseEnum,
        {
            "DESCENTRALIZACAO_ORCAMENTARIA": "descentralizacao_orcamentaria",
            "TRANSFERENCIA_VOLUNTARIA": "transferencia_voluntaria",
            "AUXPE": "auxpe",
            "TED_SIMEC": "ted_simec",
            "CONVENIO_TRANSFERE_GOV": "convenio_transfere_gov",
            "OUTRO": "outro",
        },
    ),
    "CodigoContrapartidaEnum": (
        CodigoContrapartidaEnum,
        {
            "I_ATIVIDADES_LETIVAS_INT": "I_ATIVIDADES_LETIVAS_INT",
            "II_PAGINAS_PPG_IDIOMAS": "II_PAGINAS_PPG_IDIOMAS",
            "III_TREINAMENTO_CAPACITACAO": "III_TREINAMENTO_CAPACITACAO",
            "IV_ACOLHIMENTO_VISITANTES": "IV_ACOLHIMENTO_VISITANTES",
            "V_COMPARTILHAMENTO_IDIOMAS": "V_COMPARTILHAMENTO_IDIOMAS",
            "VI_MANUTENCAO_INSTITUCIONAL": "VI_MANUTENCAO_INSTITUCIONAL",
            "VII_ASSINATURAS_ANUIDADES": "VII_ASSINATURAS_ANUIDADES",
            "VIII_LOCACAO_EQUIPAMENTOS_ROTINEIROS": "VIII_LOCACAO_EQUIPAMENTOS_ROTINEIROS",
        },
    ),
    "ItemFomentoFapEnum": (
        ItemFomentoFapEnum,
        {
            "MOBILIDADE_NACIONAL": "MOBILIDADE_NACIONAL",
            "SEMINARIOS_INTERNOS_REDE": "SEMINARIOS_INTERNOS_REDE",
            "BOLSAS_APOIO_ADMINISTRATIVO": "BOLSAS_APOIO_ADMINISTRATIVO",
            "OUTROS": "OUTROS",
        },
    ),
    "SituacaoPpgEnum": (
        SituacaoPpgEnum,
        {
            "EM_FUNCIONAMENTO": "em_funcionamento",
            "EM_DESATIVACAO": "em_desativacao",
            "DESATIVADO": "desativado",
        },
    ),
    "NaturezaPpgEnum": (
        NaturezaPpgEnum,
        {
            "ACADEMICO": "ACADEMICO",
            "PROFISSIONAL": "PROFISSIONAL",
        },
    ),
    "ModalidadeBolsaEnum": (
        ModalidadeBolsaEnum,
        {
            "DOUTORADO_SANDUICHE_EXTERIOR": "DOUTORADO_SANDUICHE_EXTERIOR",
            "PROFESSOR_VISITANTE_SENIOR": "PROFESSOR_VISITANTE_SENIOR",
            "PROFESSOR_VISITANTE_JUNIOR": "PROFESSOR_VISITANTE_JUNIOR",
            "CAPACITACAO_CURTA_DURACAO": "CAPACITACAO_CURTA_DURACAO",
            "PROFESSOR_VISITANTE_BRASIL": "PROFESSOR_VISITANTE_BRASIL",
            "JOVEM_TALENTO_BRASIL": "JOVEM_TALENTO_BRASIL",
            "POS_DOUTORADO_BRASIL": "POS_DOUTORADO_BRASIL",
            "DOUTORADO_SANDUICHE_BRASIL": "DOUTORADO_SANDUICHE_BRASIL",
        },
    ),
    "GrupoPaisPortaria132Enum": (
        GrupoPaisPortaria132Enum,
        {
            "A": "A",
            "B": "B",
            "C": "C",
            "D": "D",
        },
    ),
    "CategoriaBeneficiarioEnum": (
        CategoriaBeneficiarioEnum,
        {
            "POS_GRADUANDO": "pos_graduando",
            "DOCENTE": "docente",
            "PESQUISADOR": "pesquisador",
            "GESTOR": "gestor",
            "TECNICO": "tecnico",
        },
    ),
    "FormatoMobilidadeEnum": (
        FormatoMobilidadeEnum,
        {
            "PRESENCIAL": "presencial",
            "VIRTUAL": "virtual",
            "HIBRIDO": "hibrido",
        },
    ),
    "StatusBolsaEnum": (
        StatusBolsaEnum,
        {
            "PLANEJADA": "planejada",
            "CONCEDIDA": "concedida",
            "IMPLEMENTADA": "implementada",
            "EM_ANDAMENTO": "em_andamento",
            "SUSPENSA_LICENCA_PARENTAL": "suspensa_licenca_parental",
            "CONCLUIDA": "concluida",
            "CANCELADA": "cancelada",
            "DESISTENCIA": "desistencia",
            "EM_INTERSTICIO": "em_intersticio",
            "FINALIZADA": "finalizada",
        },
    ),
    "FonteRecursoEnum": (
        FonteRecursoEnum,
        {
            "CAPES": "capes",
            "FAP": "fap",
            "CONTRAPARTIDA_IES": "contrapartida_ies",
            "INTERNACIONAL": "internacional",
            "OUTRA": "outra",
        },
    ),
    "TipoProducaoManualEnum": (
        TipoProducaoManualEnum,
        {
            "ARTISTICO_CULTURAL": "ARTISTICO_CULTURAL",
            "BIBLIOGRAFICA": "BIBLIOGRAFICA",
            "TECNICA": "TECNICA",
            "TRABALHO_DE_CONCLUSAO": "TRABALHO_DE_CONCLUSAO",
        },
    ),
    "SubtipoProducaoEnum": (
        SubtipoProducaoEnum,
        {
            "ARTIGO": "artigo",
            "CAPITULO": "capitulo",
            "LIVRO": "livro",
            "ANAIS": "anais",
            "PATENTE": "patente",
            "SOFTWARE": "software",
            "PRODUTO_TECNOLOGICO": "produto_tecnologico",
            "RELATORIO_TECNICO": "relatorio_tecnico",
            "CURADORIA": "curadoria",
            "EXPOSICAO": "exposicao",
            "OBRA_ARTISTICA": "obra_artistica",
            "APRESENTACAO_ARTISTICA": "apresentacao_artistica",
            "DISSERTACAO": "dissertacao",
            "TESE": "tese",
            "OUTRO": "outro",
        },
    ),
    "EixoAtuacaoD7Enum": (
        EixoAtuacaoD7Enum,
        {
            "ENSINO": "ensino",
            "PESQUISA": "pesquisa",
            "EXTENSAO": "extensao",
            "INOVACAO": "inovacao",
            "LIDERANCA": "lideranca",
            "EMPREENDEDORISMO": "empreendedorismo",
            "ECONOMIA_CRIATIVA": "economia_criativa",
            "SUSTENTABILIDADE_ECONOMICA": "sustentabilidade_economica",
            "CONSCIENCIA_SOCIAL_AMBIENTAL": "consciencia_social_ambiental",
        },
    ),
    "TipoParticipacaoBancaEnum": (
        TipoParticipacaoBancaEnum,
        {
            "EXAMINADOR_EXTERNO": "examinador_externo",
            "COORIENTADOR_ESTRANGEIRO": "coorientador_estrangeiro",
            "PRESIDENTE_CONVIDADO": "presidente_convidado",
        },
    ),
    "NivelAbrangenciaEnum": (
        NivelAbrangenciaEnum,
        {
            "INSTITUCIONAL": "institucional",
            "PPG": "ppg",
            "REDE_TEMATICA": "rede_tematica",
        },
    ),
}


def test_total_canonical_enums_count():
    assert len(EXPECTED_ENUMS) == 17


@pytest.mark.parametrize("enum_name,spec", list(EXPECTED_ENUMS.items()))
def test_enum_is_str_enum_and_matches_members(enum_name, spec):
    enum_cls, expected_members = spec
    assert issubclass(enum_cls, str)
    assert issubclass(enum_cls, Enum)
    actual_members = {member.name: member.value for member in enum_cls}
    assert actual_members == expected_members
    for name, val in expected_members.items():
        member = enum_cls(val)
        assert member.name == name
        assert member == val
        assert isinstance(member, str)


@pytest.mark.parametrize("enum_name", list(EXPECTED_ENUMS.keys()))
def test_enum_reexported_in_schemas_package(enum_name):
    assert hasattr(schemas_pkg, enum_name)
    assert enum_name in schemas_pkg.__all__
    expected_cls, _ = EXPECTED_ENUMS[enum_name]
    assert getattr(schemas_pkg, enum_name) is expected_cls


def test_categoria_beneficiario_includes_gestor():
    assert CategoriaBeneficiarioEnum.GESTOR.value == "gestor"
    assert CategoriaBeneficiarioEnum("gestor") is CategoriaBeneficiarioEnum.GESTOR
