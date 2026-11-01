# -*- coding: utf-8 -*-
"""
impacto.py — Schemas Pydantic para a Dimensão: Setor Não Acadêmico e Impacto Social/Tecnológico.
Modelos e validações para:
1. Parcerias Estratégicas Não Acadêmicas (empresas, governo, terceiro setor, sociedade civil, polos de inovação).
2. Produção Intelectual de Impacto na Sociedade (com trava estrita de até 3 produções por IES).
"""

from typing import Optional, List, Dict, Any
from datetime import date, datetime
from enum import Enum
from uuid import UUID
from pydantic import BaseModel, ConfigDict, Field, field_validator


# ── Enums do Edital CAPES ───────────────────────────────────────────────────

class TipoEntidadeNaoAcademicaEnum(str, Enum):
    EMPRESA = "EMPRESA"
    GOVERNO = "GOVERNO"
    TERCEIRO_SETOR = "TERCEIRO_SETOR"
    SOCIEDADE_CIVIL = "SOCIEDADE_CIVIL"
    POLO_INOVACAO = "POLO_INOVACAO"


# ── 1. Parcerias Estratégicas Não Acadêmicas ────────────────────────────────

class ParceiroNaoAcademicoBase(BaseModel):
    """Cadastro de parceria não acadêmica sem exigência de anexos/contratos."""
    instituicao_id: str = Field(..., description="Sigla da IES participante vinculada à parceria (ex: 'UFG', 'USP')")
    tema_id: str = Field(..., description="Identificador ou nome do Tema Estratégico vinculado")
    nome_entidade: str = Field(..., min_length=2, description="Nome da empresa, órgão governamental ou entidade civil")
    tipo_entidade: TipoEntidadeNaoAcademicaEnum = Field(..., description="Classificação: EMPRESA, GOVERNO, TERCEIRO_SETOR, SOCIEDADE_CIVIL, POLO_INOVACAO")
    justificativa: str = Field(..., min_length=10, description="Justificativa da relevância estratégica para o Tema e a Rede")
    data_inicio: Optional[date] = Field(None, description="Data de início da colaboração")
    data_fim: Optional[date] = Field(None, description="Data de término ou previsão")
    status: Optional[str] = Field("ativo", description="'ativo', 'em_negociacao', 'concluido'")

    @field_validator("tipo_entidade", mode="before")
    @classmethod
    def normalizar_tipo_entidade(cls, v):
        if isinstance(v, str):
            return v.strip().upper()
        return v


class ParceiroNaoAcademicoCreate(ParceiroNaoAcademicoBase):
    pass


class ParceiroNaoAcademicoUpdate(BaseModel):
    instituicao_id: Optional[str] = None
    tema_id: Optional[str] = None
    nome_entidade: Optional[str] = None
    tipo_entidade: Optional[TipoEntidadeNaoAcademicaEnum] = None
    justificativa: Optional[str] = None
    data_inicio: Optional[date] = None
    data_fim: Optional[date] = None
    status: Optional[str] = None


class ParceiroNaoAcademicoResponse(ParceiroNaoAcademicoBase):
    id: UUID
    rede_id: str
    criado_em: Optional[datetime] = None
    atualizado_em: Optional[datetime] = None

    model_config = ConfigDict(from_attributes=True)


# ── 2. Produção Intelectual de Impacto na Sociedade (Travas por IES) ─────────

class ProducaoImpactoSociedadeBase(BaseModel):
    """Produção intelectual de impacto socioeconômico direto com o setor não acadêmico."""
    instituicao_id: str = Field(..., description="Sigla da IES que indica a produção (máximo 3 por IES)")
    titulo: str = Field(..., min_length=2, description="Título da produção intelectual")
    tipo_producao: str = Field("tecnica", description="Tipo da produção: patente, tecnica, artigo, software, relatorio_tecnico, politica_publica, outro")
    impacto_gerado: str = Field(..., min_length=10, description="Descrição do impacto obtido ou esperado na sociedade, governo ou economia")
    tema_id: Optional[str] = Field(None, description="Tema Estratégico associado")
    parceiro_id: Optional[UUID] = Field(None, description="Vínculo opcional com entidade cadastrada em parceiros_nao_academicos")
    nome_parceiro: Optional[str] = Field(None, description="Nome da entidade parceira quando não vinculada pelo ID")
    ano: Optional[int] = Field(None, description="Ano da produção ou implantação")
    autores: Optional[str] = Field(None, description="Autores ou inventores envolvidos")
    detalhes: Optional[str] = Field(None, description="Informações complementares, links ou registros de propriedade intelectual")


class ProducaoImpactoSociedadeCreate(ProducaoImpactoSociedadeBase):
    pass


class ProducaoImpactoSociedadeUpdate(BaseModel):
    instituicao_id: Optional[str] = None
    titulo: Optional[str] = None
    tipo_producao: Optional[str] = None
    impacto_gerado: Optional[str] = None
    tema_id: Optional[str] = None
    parceiro_id: Optional[UUID] = None
    nome_parceiro: Optional[str] = None
    ano: Optional[int] = None
    autores: Optional[str] = None
    detalhes: Optional[str] = None


class ProducaoImpactoSociedadeResponse(ProducaoImpactoSociedadeBase):
    id: UUID
    rede_id: str
    criado_em: Optional[datetime] = None
    atualizado_em: Optional[datetime] = None

    model_config = ConfigDict(from_attributes=True)


class IesImpactoItem(BaseModel):
    instituicao_id: str
    total_cadastradas: int
    limite_ies: int = 3
    vagas_restantes: int
    atingiu_limite: bool


class ConsolidadoImpactoResponse(BaseModel):
    rede_id: str
    total_producoes_cadastradas: int
    total_ies_ativas: int
    teto_global_rede: int  # quantidade de IES ativas * 3
    vagas_restantes_rede: int
    is_teto_global_atingido: bool
    por_ies: List[IesImpactoItem]
    total_parceiros_nao_academicos: int
    parceiros_por_tipo: Dict[str, int]
