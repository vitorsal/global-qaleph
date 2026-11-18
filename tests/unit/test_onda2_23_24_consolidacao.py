# -*- coding: utf-8 -*-
"""Testes unitários para consolidação de schemas da Onda 2 — Passos 2.3 e 2.4 (ARQ-003, GC-013, ARQ-020, R6, R7)."""

import ast
from pathlib import Path

import pytest
from pydantic import BaseModel, ValidationError

from app.schemas import casa as casa_schemas, cooperacao as cooperacao_schemas
from app.schemas.casa import (
    AcolhimentoIahBase,
    AcolhimentoIahCreate,
    EventoIaHBase,
    EventoIaHCreate,
    PresencaEstrangeiroBase,
    PresencaEstrangeiroCreate,
)
from app.schemas.cooperacao import (
    AcordoCooperacaoCreate,
    BancaInternacionalCreate,
    ConvenioCooperacaoLegacyCreate,
    CotutelaDuplaTitulacaoBase,
    CotutelaDuplaTitulacaoCreate,
    ProducaoDestaqueBase,
    ProducaoDestaqueCreate,
    ProjetoCooperacaoAcademicaBase,
    ProjetoCooperacaoAcademicaCreate,
    RedeInternacionalCreate,
    VisibilidadeInternacionalCreate,
)
from app.schemas.curriculo import (
    DisciplinaIocBase,
    DisciplinaIocCreate,
    IniciativaIocBase,
    IniciativaIocCreate,
)
from app.schemas.diagnostico import GovernancaIesBase, GovernancaIesUpdate
from app.schemas.governanca import (
    AcaoComunicacaoBase,
    AcaoComunicacaoCreate,
    AcaoComunicacaoLegacyCreate,
    CompartilhamentoInfraestruturaBase,
    CompartilhamentoInfraestruturaCreate,
    MarcoGovernancaBase,
    MarcoGovernancaCreate,
    MembroComiteBase,
    MembroComiteCreate,
    PlanoGovernancaBase,
    PlanoGovernancaRedeCreate,
    RiscoInstitucionalCreate,
)
from app.schemas.impacto import (
    ParceiroNaoAcademicoBase,
    ParceiroNaoAcademicoCreate,
    ProducaoImpactoSociedadeBase,
    ProducaoImpactoSociedadeCreate,
)
from app.schemas.indicadores import (
    DimensaoBaselineBase,
    DimensaoBaselineCreate,
    DimensaoIndicadorBase,
    DimensaoIndicadorCreate,
)
from app.schemas.mobilidade import (
    DiagnosticoMobilidadeBase,
    DiagnosticoMobilidadeCreate,
    EditalInternoBase,
    EditalInternoCreate,
)
from app.schemas.orcamento import (
    BolsaCotaBase,
    BolsaCotaCreate,
    ContrapartidaCreate,
    FapCreate,
)
from app.schemas.planejamento import (
    PlanoAcaoBase,
    PlanoAcaoLegacyCreate,
    PlanoAcaoPeiBase,
    PlanoAcaoPeiCreate,
    PlanoAcaoPeiUpdate,
    ProjetoBase,
    TemaBase,
)
from app.schemas.producoes import (
    ProducaoCientificaLegacyCreate,
    ProducaoIntelectualBase,
    ProducaoIntelectualCreate,
    PropriedadeIntelectualBase,
    PropriedadeIntelectualCreate,
)


# ── 1. Schemas canônicos de escrita sem extra == "allow" (ARQ-003 / R6) ──────

CANONICAL_WRITE_SCHEMAS: list[type[BaseModel]] = [
    AcordoCooperacaoCreate,
    BancaInternacionalCreate,
    ProjetoCooperacaoAcademicaCreate,
    RedeInternacionalCreate,
    VisibilidadeInternacionalCreate,
    PlanoGovernancaRedeCreate,
    RiscoInstitucionalCreate,
    ContrapartidaCreate,
    FapCreate,
    TemaBase,
    PlanoAcaoBase,
    PlanoAcaoPeiBase,
    PlanoAcaoPeiUpdate,
    GovernancaIesBase,
    GovernancaIesUpdate,
]


class TestCanonicalWriteSchemasNoExtraAllow:
    @pytest.mark.parametrize(
        "schema_cls",
        CANONICAL_WRITE_SCHEMAS,
        ids=lambda cls: cls.__name__,
    )
    def test_extra_is_not_allow(self, schema_cls: type[BaseModel]):
        assert schema_cls.model_config.get("extra") != "allow", (
            f"{schema_cls.__name__} não deve definir extra='allow'"
        )

    @pytest.mark.parametrize(
        "schema_cls",
        [
            PlanoAcaoPeiUpdate,
            GovernancaIesUpdate,
            PlanoGovernancaRedeCreate,
        ],
        ids=lambda cls: cls.__name__,
    )
    def test_unknown_field_not_accepted_in_model_extra(self, schema_cls: type[BaseModel]):
        unknown_key = "__campo_desconhecido_onda2__"
        try:
            obj = schema_cls.model_validate({unknown_key: "valor_invalido"})
        except ValidationError:
            # extra="forbid" rejeita explicitamente campos desconhecidos
            return
        assert not obj.model_extra or unknown_key not in obj.model_extra
        assert unknown_key not in obj.model_dump()


# ── 2. Auditoria das subclasses *Create vazias (herança de Base) ──────────────

EMPTY_CREATE_PAIRS: list[tuple[type[BaseModel], type[BaseModel]]] = [
    (EventoIaHCreate, EventoIaHBase),
    (PresencaEstrangeiroCreate, PresencaEstrangeiroBase),
    (ProjetoCooperacaoAcademicaCreate, ProjetoCooperacaoAcademicaBase),
    (AcolhimentoIahCreate, AcolhimentoIahBase),
    (CotutelaDuplaTitulacaoCreate, CotutelaDuplaTitulacaoBase),
    (ProducaoDestaqueCreate, ProducaoDestaqueBase),
    (DisciplinaIocCreate, DisciplinaIocBase),
    (IniciativaIocCreate, IniciativaIocBase),
    (DimensaoIndicadorCreate, DimensaoIndicadorBase),
    (DimensaoBaselineCreate, DimensaoBaselineBase),
    (DiagnosticoMobilidadeCreate, DiagnosticoMobilidadeBase),
    (EditalInternoCreate, EditalInternoBase),
    (MembroComiteCreate, MembroComiteBase),
    (MarcoGovernancaCreate, MarcoGovernancaBase),
    (AcaoComunicacaoCreate, AcaoComunicacaoBase),
    (CompartilhamentoInfraestruturaCreate, CompartilhamentoInfraestruturaBase),
    (ParceiroNaoAcademicoCreate, ParceiroNaoAcademicoBase),
    (ProducaoImpactoSociedadeCreate, ProducaoImpactoSociedadeBase),
    (ProducaoIntelectualCreate, ProducaoIntelectualBase),
    (PropriedadeIntelectualCreate, PropriedadeIntelectualBase),
    (BolsaCotaCreate, BolsaCotaBase),
    (PlanoAcaoPeiCreate, PlanoAcaoPeiBase),
]


class TestEmptyCreateSubclassesInheritance:
    @pytest.mark.parametrize(
        ("create_cls", "base_cls"),
        EMPTY_CREATE_PAIRS,
        ids=lambda cls: cls.__name__,
    )
    def test_inherits_from_base_and_preserves_fields(
        self, create_cls: type[BaseModel], base_cls: type[BaseModel]
    ):
        assert issubclass(create_cls, base_cls)
        base_fields = set(base_cls.model_fields.keys())
        create_fields = set(create_cls.model_fields.keys())
        assert base_fields.issubset(create_fields), (
            f"{create_cls.__name__} perdeu campos de {base_cls.__name__}: "
            f"{base_fields - create_fields}"
        )

    @pytest.mark.parametrize(
        ("create_cls", "base_cls"),
        EMPTY_CREATE_PAIRS,
        ids=lambda cls: cls.__name__,
    )
    def test_inherits_validators_from_base(
        self, create_cls: type[BaseModel], base_cls: type[BaseModel]
    ):
        base_fv = set(base_cls.__pydantic_decorators__.field_validators.keys())
        create_fv = set(create_cls.__pydantic_decorators__.field_validators.keys())
        assert base_fv.issubset(create_fv), (
            f"{create_cls.__name__} não herdou field_validators de {base_cls.__name__}: "
            f"{base_fv - create_fv}"
        )

        base_mv = set(base_cls.__pydantic_decorators__.model_validators.keys())
        create_mv = set(create_cls.__pydantic_decorators__.model_validators.keys())
        assert base_mv.issubset(create_mv), (
            f"{create_cls.__name__} não herdou model_validators de {base_cls.__name__}: "
            f"{base_mv - create_mv}"
        )


# ── 3. Definição canônica única de ProjetoCooperacaoAcademicaBase ────────────


class TestProjetoCooperacaoAcademicaSingleDefinition:
    def test_casa_reexports_cooperacao_base(self):
        assert (
            casa_schemas.ProjetoCooperacaoAcademicaBase
            is cooperacao_schemas.ProjetoCooperacaoAcademicaBase
        )

    def test_casa_reexports_cooperacao_create(self):
        assert (
            casa_schemas.ProjetoCooperacaoAcademicaCreate
            is cooperacao_schemas.ProjetoCooperacaoAcademicaCreate
        )


# ── 4. ProjetoBase único e consolidado em planejamento.py ───────────────────


class TestProjetoBaseConsolidado:
    def test_has_normalizar_aliases_projeto(self):
        assert hasattr(ProjetoBase, "normalizar_aliases_projeto")
        assert "normalizar_aliases_projeto" in ProjetoBase.__pydantic_decorators__.model_validators

    def test_normalizar_aliases_projeto_behavior(self):
        proj = ProjetoBase(
            tema="Saúde Única",
            nome="Projeto Piloto",
            ies="UFG",
        )
        assert proj.tema_id == "Saúde Única"
        assert proj.titulo == "Projeto Piloto"
        assert proj.ies_executora == "UFG"

    def test_single_definition_in_planejamento_module(self):
        planejamento_path = (
            Path(__file__).resolve().parents[2] / "app" / "schemas" / "planejamento.py"
        )
        tree = ast.parse(planejamento_path.read_text(encoding="utf-8"))
        defs = [
            node
            for node in tree.body
            if isinstance(node, ast.ClassDef) and node.name == "ProjetoBase"
        ]
        assert len(defs) == 1, f"Esperada 1 definição de ProjetoBase, encontradas {len(defs)}"


# ── 5. PlanoGovernancaBase com 13 campos ORM e herança em PlanoGovernancaRedeCreate


PLANO_GOVERNANCA_13_ORM_FIELDS = [
    "organograma_deliberativo",
    "politica_distribuicao_recursos",
    "diretrizes_inclusao_assimetrias",
    "plano_comunicacao_difusao",
    "gestao_riscos_mitigacao",
    "contrapartidas_institucionais",
    "compartilhamento_conhecimento_sociedade",
    "compartilhamento_praticas_gestao",
    "justificativa_composicao_rede",
    "responsabilidades_comite_gestor",
    "responsabilidades_comite_administrativo",
    "responsabilidades_coordenadores_tema",
    "controle_monitoramento",
]


class TestPlanoGovernancaConsolidacao:
    def test_plano_governanca_base_contains_all_13_orm_fields(self):
        missing = [
            field
            for field in PLANO_GOVERNANCA_13_ORM_FIELDS
            if field not in PlanoGovernancaBase.model_fields
        ]
        assert not missing, f"Campos ausentes em PlanoGovernancaBase: {missing}"

    def test_plano_governanca_rede_create_inherits_from_base(self):
        assert issubclass(PlanoGovernancaRedeCreate, PlanoGovernancaBase)
        for field in PLANO_GOVERNANCA_13_ORM_FIELDS:
            assert field in PlanoGovernancaRedeCreate.model_fields


# ── 6. Todos os 4 *LegacyCreate marcados como DEPRECATED na docstring ─────────

LEGACY_CREATE_CLASSES: list[type[BaseModel]] = [
    ConvenioCooperacaoLegacyCreate,
    AcaoComunicacaoLegacyCreate,
    PlanoAcaoLegacyCreate,
    ProducaoCientificaLegacyCreate,
]


class TestLegacyCreateDeprecatedDocstring:
    @pytest.mark.parametrize(
        "legacy_cls",
        LEGACY_CREATE_CLASSES,
        ids=lambda cls: cls.__name__,
    )
    def test_docstring_contains_deprecated(self, legacy_cls: type[BaseModel]):
        assert legacy_cls.__doc__ is not None, f"{legacy_cls.__name__} sem __doc__"
        assert "DEPRECATED" in legacy_cls.__doc__, (
            f"{legacy_cls.__name__}.__doc__ deve conter 'DEPRECATED'"
        )
