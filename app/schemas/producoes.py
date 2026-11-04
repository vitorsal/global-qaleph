# -*- coding: utf-8 -*-
"""
producoes.py — Schemas Pydantic para a dimensão: Produção Intelectual e Tecnológica.
Modelos em modo de Gestão e Acompanhamento da Rede Aprovada (registros ilimitados).
"""

from datetime import datetime
from enum import Enum
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field, field_validator


# ── Enums do Edital CAPES ───────────────────────────────────────────────────


class FaseProjetoEnum(str, Enum):
    DIAGNOSTICO_2017_2024 = "DIAGNOSTICO_2017_2024"
    EXECUCAO_VIGENCIA = "EXECUCAO_VIGENCIA"


class CategoriaProducaoEnum(str, Enum):
    CIENTIFICA = "CIENTIFICA"
    TECNOLOGICA = "TECNOLOGICA"
    IMPACTO_SOCIEDADE = "IMPACTO_SOCIEDADE"
    DIVULGACAO = "DIVULGACAO"


# ── Schemas de Produção Intelectual ─────────────────────────────────────────


class ProducaoIntelectualBase(BaseModel):
    """Atributos de produção intelectual ou tecnológica da Rede."""

    instituicao_id: str = Field(
        ..., description="Sigla da IES participante de origem (ex: 'UFG', 'USP')"
    )
    tema_id: str = Field(..., description="Identificador ou nome do Tema Estratégico vinculado")
    fase_projeto: FaseProjetoEnum = Field(
        FaseProjetoEnum.EXECUCAO_VIGENCIA,
        description="Fase da produção: DIAGNOSTICO_2017_2024 ou EXECUCAO_VIGENCIA",
    )
    categoria: CategoriaProducaoEnum = Field(
        CategoriaProducaoEnum.CIENTIFICA,
        description="Categoria: CIENTIFICA, TECNOLOGICA, IMPACTO_SOCIEDADE, DIVULGACAO",
    )
    subtipo: str | None = Field(
        "artigo", description="Tipo específico (ex: artigo, livro, patente, software, capitulo)"
    )
    titulo: str = Field(
        ..., min_length=2, description="Título da produção intelectual ou tecnológica"
    )
    is_destaque_impacto: bool = Field(False, description="Flag: Destaque de impacto na sociedade")
    descricao: str | None = Field(
        None, description="Resumo e contexto da cooperação internacional ou parcerias"
    )
    resultados_obtidos_esperados: str | None = Field(
        None, description="Resultados concretos obtidos ou esperados"
    )
    impactos_obtidos_esperados: str | None = Field(
        None, description="Impactos sociais, econômicos ou tecnológicos"
    )
    agencias_fomentadoras: str | None = Field(
        None, description="Entidades financiadoras (CAPES, CNPq, FAP, etc.)"
    )
    possui_credito_capes: bool = Field(
        False,
        description="Valida se publicou a menção obrigatória: 'O presente trabalho foi realizado com apoio da CAPES - Código 001'",
    )
    registrado_lattes_inpi: bool = Field(
        False,
        description="Validação de conformidade com Currículo Lattes e/ou registro no INPI",
    )

    @field_validator("fase_projeto", mode="before")
    @classmethod
    def normalizar_fase(cls, v):
        if isinstance(v, str):
            return v.strip().upper()
        return v

    @field_validator("categoria", mode="before")
    @classmethod
    def normalizar_categoria(cls, v):
        if isinstance(v, str):
            return v.strip().upper()
        return v


class ProducaoIntelectualCreate(ProducaoIntelectualBase):
    pass


class ProducaoIntelectualUpdate(BaseModel):
    instituicao_id: str | None = None
    tema_id: str | None = None
    fase_projeto: FaseProjetoEnum | None = None
    categoria: CategoriaProducaoEnum | None = None
    subtipo: str | None = None
    titulo: str | None = None
    is_destaque_impacto: bool | None = None
    descricao: str | None = None
    resultados_obtidos_esperados: str | None = None
    impactos_obtidos_esperados: str | None = None
    agencias_fomentadoras: str | None = None
    possui_credito_capes: bool | None = None
    registrado_lattes_inpi: bool | None = None


class ProducaoIntelectualResponse(ProducaoIntelectualBase):
    id: UUID
    rede_id: str
    criado_em: datetime | None = None
    atualizado_em: datetime | None = None

    model_config = ConfigDict(from_attributes=True)


class EstatisticasProducoesResponse(BaseModel):
    """Métricas consolidadas de Produção Intelectual para auditoria da CAPES."""

    rede_id: str
    total_producoes: int
    por_fase: dict[str, int]
    por_categoria: dict[str, int]
    total_destaque_impacto: int
    total_execucao: int
    execucao_com_credito_capes: int
    percentual_credito_capes_execucao: float
    total_registrado_lattes_inpi: int


class ItemConsolidadoDiagnostico(BaseModel):
    ies: str
    nome: str
    papel: str
    total: int
    coautoria_int: int
    pct_coautoria: float
    veiculo_int: int
    pct_veiculo: float
    nota_base: int


class ConsolidadoDiagnosticoResponse(BaseModel):
    rede_id: str
    periodo: str
    total_geral: int
    total_coautoria: int
    pct_coautoria_geral: float
    total_veiculo: int
    pct_veiculo_geral: float
    itens: list[ItemConsolidadoDiagnostico]


class ArtigoCientificoItem(BaseModel):
    id: str
    titulo: str
    veiculo: str | None = None
    ies: str
    ano: str
    coautoria_internacional: bool
    veiculo_internacional: bool
    doi: str | None = None
    link: str | None = None


class ArtigosPaginadosResponse(BaseModel):
    total: int
    pagina: int
    limite: int
    total_paginas: int
    artigos: list[ArtigoCientificoItem]


class ItemEvolucaoAno(BaseModel):
    ano: str
    total: int
    coautoria_int: int
    pct_coautoria: float
    veiculo_int: int
    pct_veiculo: float
    nota_d6: int


class EvolucaoAnualResponse(BaseModel):
    rede_id: str
    periodo: str
    anos: list[str]
    rede_geral: list[ItemEvolucaoAno]
    por_ies: dict[str, list[ItemEvolucaoAno]]
