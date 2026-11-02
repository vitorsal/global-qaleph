# -*- coding: utf-8 -*-
"""
cooperacao.py — Schemas Pydantic para a Dimensão 2: Cooperação e Visibilidade Internacional.
Modelos e validações para:
1. Parcerias e Acordos de Cooperação (sem upload obrigatório de PDF, com Enums de região e tipo).
2. Cotutela e Dupla Titulação (computados por PPG e com contagem de alunos beneficiados).
3. Produção Intelectual Relevante (limite de até 3 por tema, teto global da rede e impacto não acadêmico).
"""

from typing import Optional, List, Dict, Any
from datetime import date, datetime
from enum import Enum
from uuid import UUID
from pydantic import BaseModel, ConfigDict, Field, field_validator


# ── Enums do Edital CAPES ───────────────────────────────────────────────────

class RegiaoGeograficaEnum(str, Enum):
    AFRICA = "AFRICA"
    AMERICA_NORTE = "AMERICA_NORTE"
    AMERICA_LATINA_CARIBE = "AMERICA_LATINA_CARIBE"
    ASIA = "ASIA"
    EUROPA = "EUROPA"
    OCEANIA = "OCEANIA"
    BRICS = "BRICS"


class TipoParceriaEnum(str, Enum):
    ACADEMICA_CIENTIFICA = "ACADEMICA_CIENTIFICA"
    MULTISSETORIAL_INOVACAO = "MULTISSETORIAL_INOVACAO"


class TipoTitulacaoEnum(str, Enum):
    COTUTELA = "COTUTELA"
    DUPLA_TITULACAO = "DUPLA_TITULACAO"


# ── 1. Parcerias e Acordos de Cooperação ────────────────────────────────────

class AcordoCooperacaoBase(BaseModel):
    """Cadastro institucional de parceria/acordo sem exigência de anexo/PDF."""
    instituicao_id: str = Field(..., description="Sigla da IES vinculada à parceria (ex: 'UFG', 'USP')")
    nome_parceiro: str = Field(..., min_length=2, description="Nome da instituição estrangeira ou parceira")
    pais: str = Field(..., min_length=2, description="País da instituição parceira")
    regiao_geografica: RegiaoGeograficaEnum = Field(..., description="Região geográfica (AFRICA, AMERICA_NORTE, etc.)")
    tipo_parceria: TipoParceriaEnum = Field(..., description="Tipo da parceria: ACADEMICA_CIENTIFICA ou MULTISSETORIAL_INOVACAO")
    tema_id: Optional[str] = Field(None, description="Vínculo opcional com Tema Estratégico para a fase de execução")
    data_inicio: Optional[date] = Field(None, description="Data de início ou assinatura")
    data_fim: Optional[date] = Field(None, description="Data de término ou vigência")
    status: Optional[str] = Field("ativo", description="'ativo', 'em_negociacao', 'encerrado'")
    descricao: Optional[str] = Field(None, description="Objeto resumido da parceria")

    @field_validator("regiao_geografica", mode="before")
    @classmethod
    def normalizar_regiao(cls, v):
        if isinstance(v, str):
            v_upper = v.strip().upper()
            return v_upper
        return v

    @field_validator("tipo_parceria", mode="before")
    @classmethod
    def normalizar_tipo_parceria(cls, v):
        if isinstance(v, str):
            v_upper = v.strip().upper()
            return v_upper
        return v


class AcordoCooperacaoCreate(AcordoCooperacaoBase):
    pass


class AcordoCooperacaoUpdate(BaseModel):
    instituicao_id: Optional[str] = None
    nome_parceiro: Optional[str] = None
    pais: Optional[str] = None
    regiao_geografica: Optional[RegiaoGeograficaEnum] = None
    tipo_parceria: Optional[TipoParceriaEnum] = None
    tema_id: Optional[str] = None
    data_inicio: Optional[date] = None
    data_fim: Optional[date] = None
    status: Optional[str] = None
    descricao: Optional[str] = None


class AcordoCooperacaoResponse(AcordoCooperacaoBase):
    id: UUID
    rede_id: str
    criado_em: Optional[datetime] = None
    atualizado_em: Optional[datetime] = None

    model_config = ConfigDict(from_attributes=True)


class EstatisticasAcordosResponse(BaseModel):
    rede_id: str
    total_acordos: int
    por_regiao: Dict[str, int]
    por_tipo: Dict[str, int]
    por_instituicao: Dict[str, int]
    acordos_com_tema: int


# ── 2. Cotutela e Dupla Titulação ───────────────────────────────────────────

class CotutelaDuplaTitulacaoBase(BaseModel):
    """Registro de titulação conjunta por PPG com contagem de alunos beneficiados."""
    ppg_id: str = Field(..., description="Código ou identificador do PPG")
    tipo_titulacao: TipoTitulacaoEnum = Field(..., description="'COTUTELA' ou 'DUPLA_TITULACAO'")
    ies_estrangeira: str = Field(..., min_length=2, description="Nome da IES estrangeira conveniada")
    qtd_alunos_beneficiados: int = Field(0, ge=0, description="Quantidade de discentes beneficiados")
    ano_referencia: Optional[int] = Field(None, description="Ano de referência (ex: 2017 a 2024 para linha de base)")
    instituicao_id: Optional[str] = Field(None, description="Sigla da IES brasileira promotora")
    descricao: Optional[str] = Field(None, description="Detalhes adicionais ou título do programa conjunto")

    @field_validator("tipo_titulacao", mode="before")
    @classmethod
    def normalizar_tipo_titulacao(cls, v):
        if isinstance(v, str):
            v_upper = v.strip().upper()
            return v_upper
        return v


class CotutelaDuplaTitulacaoCreate(CotutelaDuplaTitulacaoBase):
    pass


class CotutelaDuplaTitulacaoUpdate(BaseModel):
    ppg_id: Optional[str] = None
    tipo_titulacao: Optional[TipoTitulacaoEnum] = None
    ies_estrangeira: Optional[str] = None
    qtd_alunos_beneficiados: Optional[int] = Field(None, ge=0)
    ano_referencia: Optional[int] = None
    instituicao_id: Optional[str] = None
    descricao: Optional[str] = None


class CotutelaDuplaTitulacaoResponse(CotutelaDuplaTitulacaoBase):
    id: UUID
    rede_id: str
    criado_em: Optional[datetime] = None
    atualizado_em: Optional[datetime] = None

    model_config = ConfigDict(from_attributes=True)


class ResumoCotutelaPpgItem(BaseModel):
    ppg_id: str
    instituicao_id: Optional[str] = None
    total_programas: int
    total_cotutelas: int
    total_dupla_titulacao: int
    alunos_cotutela: int
    alunos_dupla_titulacao: int
    total_beneficiados: int
    ies_estrangeiras: List[str]


class ResumoCotutelasResponse(BaseModel):
    rede_id: str
    total_programas: int
    total_cotutelas: int
    total_dupla_titulacao: int
    total_alunos_beneficiados: int
    linha_base_2017_2024: Dict[str, Any]
    execucao_2026_em_diante: Dict[str, Any]
    por_ppg: List[ResumoCotutelaPpgItem]


# ── 3. Produção Intelectual Relevante (Com Travas de Edital) ────────────────

class ProducaoDestaqueBase(BaseModel):
    """Produção intelectual indicada como destaque vinculada a um Tema Estratégico."""
    tema_id: str = Field(..., min_length=1, description="Tema Estratégico ao qual a produção se vincula (máximo 3 por tema)")
    titulo: str = Field(..., min_length=2, description="Título da produção intelectual")
    tipo_producao: str = Field("artigo", description="Tipo de produção: artigo, livro, capitulo, patente, tecnica")
    instituicao_id: Optional[str] = Field(None, description="Sigla da IES que indicou a produção")
    ano: Optional[int] = Field(None, description="Ano da publicação")
    doi: Optional[str] = Field(None, description="DOI ou identificador único")
    veiculo: Optional[str] = Field(None, description="Periódico, livro ou evento de publicação")
    autores: Optional[str] = Field(None, description="Nomes dos autores ou identificadores")
    is_impacto_nao_academico: bool = Field(False, description="Destaque de impacto no setor multissetorial/sociedade")
    detalhes_impacto: Optional[str] = Field(None, description="Descrição dos impactos econômicos, sociais ou tecnológicos")


class ProducaoDestaqueCreate(ProducaoDestaqueBase):
    pass


class ProducaoDestaqueUpdate(BaseModel):
    tema_id: Optional[str] = None
    titulo: Optional[str] = None
    tipo_producao: Optional[str] = None
    instituicao_id: Optional[str] = None
    ano: Optional[int] = None
    doi: Optional[str] = None
    veiculo: Optional[str] = None
    autores: Optional[str] = None
    is_impacto_nao_academico: Optional[bool] = None
    detalhes_impacto: Optional[str] = None


class ProducaoDestaqueResponse(ProducaoDestaqueBase):
    id: UUID
    rede_id: str
    criado_em: Optional[datetime] = None
    atualizado_em: Optional[datetime] = None

    model_config = ConfigDict(from_attributes=True)


class EstatisticasProducoesDestaqueResponse(BaseModel):
    rede_id: str
    total_cadastradas: int
    limite_global_rede: int
    qtd_associadas: int
    vagas_restantes_rede: int
    is_teto_rede_atingido: bool
    por_tema: Dict[str, int]
    com_impacto_nao_academico: int

