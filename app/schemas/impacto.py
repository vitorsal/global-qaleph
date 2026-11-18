# -*- coding: utf-8 -*-
"""
impacto.py — Schemas Pydantic para a Dimensão: Setor Não Acadêmico e Impacto Social/Tecnológico.
Modelos e validações para:
1. Parcerias Estratégicas Não Acadêmicas (empresas, governo, terceiro setor, sociedade civil, polos de inovação).
2. Produção Intelectual de Impacto na Sociedade (com trava estrita de até 3 produções por IES).
"""

from datetime import date, datetime
from enum import Enum
from typing import Any
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field, field_validator, model_validator


# ── Enums do Edital CAPES ───────────────────────────────────────────────────


class TipoEntidadeNaoAcademicaEnum(str, Enum):
    EMPRESA = "EMPRESA"
    GOVERNO = "GOVERNO"
    TERCEIRO_SETOR = "TERCEIRO_SETOR"
    SOCIEDADE_CIVIL = "SOCIEDADE_CIVIL"
    POLO_INOVACAO = "POLO_INOVACAO"
    INSTITUICAO_CULTURAL = "INSTITUICAO_CULTURAL"


class EixoAtuacaoD7Enum(str, Enum):
    ENSINO = "ensino"
    PESQUISA = "pesquisa"
    EXTENSAO = "extensao"
    INOVACAO = "inovacao"
    LIDERANCA = "lideranca"
    EMPREENDEDORISMO = "empreendedorismo"
    ECONOMIA_CRIATIVA = "economia_criativa"
    SUSTENTABILIDADE_ECONOMICA = "sustentabilidade_economica"
    CONSCIENCIA_SOCIAL_AMBIENTAL = "consciencia_social_ambiental"


# ── 1. Parcerias Estratégicas Não Acadêmicas ────────────────────────────────


class ParceiroNaoAcademicoBase(BaseModel):
    """Cadastro livre de parceria não acadêmica (sem travas ou anexos obrigatórios)."""

    instituicao_id: str = Field(
        ..., description="Sigla da IES participante vinculada à parceria (ex: 'UFG', 'USP')"
    )
    tema_id: str = Field(..., description="Identificador ou nome do Tema Estratégico vinculado")
    nome_entidade: str = Field(
        ..., min_length=2, description="Nome da empresa, órgão governamental ou entidade civil"
    )
    tipo_entidade: TipoEntidadeNaoAcademicaEnum = Field(
        ...,
        description="Classificação: EMPRESA, GOVERNO, TERCEIRO_SETOR, SOCIEDADE_CIVIL, POLO_INOVACAO",
    )
    justificativa: str = Field(
        ...,
        min_length=5,
        description="Justificativa da relevância estratégica para o Tema e a Rede",
    )
    data_inicio: date | None = Field(None, description="Data de início da colaboração")
    data_fim: date | None = Field(None, description="Data de término ou previsão")
    status: str | None = Field("ativo", description="'ativo', 'em_negociacao', 'concluido'")
    pais: str | None = Field("Brasil", description="País da entidade parceira")
    is_internacional: bool = Field(False, description="Indica se a entidade parceira é estrangeira")
    instrumento_formalizacao: str | None = Field(
        None,
        description="acordo_cooperacao, protocolo_intencoes, contrato_pd, carta_apoio, sem_instrumento_formal",
    )
    ano: int | None = Field(None, description="Ano de início da parceria")
    arquivo_id: UUID | None = Field(None, description="ID do instrumento/carta de apoio (PDF)")

    @field_validator("tipo_entidade", mode="before")
    @classmethod
    def normalizar_tipo_entidade(cls, v):
        if isinstance(v, str):
            return v.strip().upper()
        return v


class ParceiroNaoAcademicoCreate(ParceiroNaoAcademicoBase):
    pass


class ParceiroNaoAcademicoUpdate(BaseModel):
    instituicao_id: str | None = None
    tema_id: str | None = None
    nome_entidade: str | None = None
    tipo_entidade: TipoEntidadeNaoAcademicaEnum | None = None
    justificativa: str | None = None
    data_inicio: date | None = None
    data_fim: date | None = None
    status: str | None = None
    pais: str | None = None
    is_internacional: bool | None = None
    instrumento_formalizacao: str | None = None
    ano: int | None = None
    arquivo_id: UUID | None = None


class ParceiroNaoAcademicoResponse(ParceiroNaoAcademicoBase):
    id: UUID
    rede_id: str
    criado_em: datetime | None = None
    atualizado_em: datetime | None = None

    model_config = ConfigDict(from_attributes=True)


# ── 2. Produção Intelectual e Tecnológica de Impacto (Registros Ilimitados) ──


class ProducaoImpactoSociedadeBase(BaseModel):
    """Produção intelectual/tecnológica de impacto na sociedade (Acompanhamento e Gestão - sem travas numéricas)."""

    instituicao_id: str = Field(..., description="Sigla da IES participante (registro ilimitado)")
    tema_id: str | None = Field(None, description="Tema Estratégico associado (opcional)")
    titulo_producao: str | None = Field(
        None, description="Título da produção tecnológica ou intelectual"
    )
    titulo: str | None = Field(None, description="Alias para titulo_producao")
    descricao_impacto: str | None = Field(
        None, description="Descrição do impacto gerado na sociedade, governo ou economia"
    )
    impacto_gerado: str | None = Field(None, description="Alias para descricao_impacto")
    parceiro_envolvido: str | None = Field(
        None, description="Nome da entidade parceira não acadêmica envolvida"
    )
    nome_parceiro: str | None = Field(None, description="Alias para parceiro_envolvido")
    parceiro_id: UUID | None = Field(
        None, description="Vínculo opcional por ID com parceiros_nao_academicos"
    )
    tipo_producao: str | None = Field(
        "tecnica",
        description="Tipo da produção: patente, tecnica, artigo, software, relatorio_tecnico, politica_publica, outro",
    )
    ano: int | None = Field(None, description="Ano da produção ou implantação")
    autores: str | None = Field(None, description="Autores ou inventores envolvidos")
    detalhes: str | None = Field(
        None,
        description="Informações complementares, links ou registros de propriedade intelectual",
    )

    @model_validator(mode="before")
    @classmethod
    def sincronizar_campos(cls, data: Any):
        if isinstance(data, dict):
            tit = data.get("titulo_producao") or data.get("titulo")
            if tit:
                data["titulo_producao"] = tit
                data["titulo"] = tit
            imp = data.get("descricao_impacto") or data.get("impacto_gerado")
            if imp:
                data["descricao_impacto"] = imp
                data["impacto_gerado"] = imp
            parc = data.get("parceiro_envolvido") or data.get("nome_parceiro")
            if parc:
                data["parceiro_envolvido"] = parc
                data["nome_parceiro"] = parc
        return data


class ProducaoImpactoSociedadeCreate(ProducaoImpactoSociedadeBase):
    pass


class ProducaoImpactoSociedadeUpdate(BaseModel):
    instituicao_id: str | None = None
    tema_id: str | None = None
    titulo_producao: str | None = None
    titulo: str | None = None
    descricao_impacto: str | None = None
    impacto_gerado: str | None = None
    parceiro_envolvido: str | None = None
    nome_parceiro: str | None = None
    parceiro_id: UUID | None = None
    tipo_producao: str | None = None
    ano: int | None = None
    autores: str | None = None
    detalhes: str | None = None

    @model_validator(mode="before")
    @classmethod
    def sincronizar_campos_update(cls, data: Any):
        if isinstance(data, dict):
            tit = data.get("titulo_producao") or data.get("titulo")
            if tit:
                data["titulo_producao"] = tit
                data["titulo"] = tit
            imp = data.get("descricao_impacto") or data.get("impacto_gerado")
            if imp:
                data["descricao_impacto"] = imp
                data["impacto_gerado"] = imp
            parc = data.get("parceiro_envolvido") or data.get("nome_parceiro")
            if parc:
                data["parceiro_envolvido"] = parc
                data["nome_parceiro"] = parc
        return data


class ProducaoImpactoSociedadeResponse(ProducaoImpactoSociedadeBase):
    id: UUID
    rede_id: str
    criado_em: datetime | None = None
    atualizado_em: datetime | None = None

    model_config = ConfigDict(from_attributes=True)


class IesImpactoItem(BaseModel):
    instituicao_id: str
    total_cadastradas: int


class ConsolidadoImpactoResponse(BaseModel):
    rede_id: str
    total_producoes_cadastradas: int
    total_ies_ativas: int
    por_ies: list[IesImpactoItem]
    total_parceiros_nao_academicos: int
    parceiros_por_tipo: dict[str, int]
