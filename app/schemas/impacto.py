# -*- coding: utf-8 -*-
"""
impacto.py — Schemas Pydantic para a Dimensão: Setor Não Acadêmico e Impacto Social/Tecnológico.
Modelos e validações para:
1. Parcerias Estratégicas Não Acadêmicas (empresas, governo, terceiro setor, sociedade civil, polos de inovação).
2. Produção Intelectual de Impacto na Sociedade (com trava estrita de até 3 produções por IES).
"""

from datetime import date, datetime
from enum import StrEnum
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field, field_validator, model_validator


# ── Enums do Edital CAPES ───────────────────────────────────────────────────


class TipoEntidadeNaoAcademicaEnum(StrEnum):
    EMPRESA = "EMPRESA"
    GOVERNO = "GOVERNO"
    TERCEIRO_SETOR = "TERCEIRO_SETOR"
    SOCIEDADE_CIVIL = "SOCIEDADE_CIVIL"
    POLO_INOVACAO = "POLO_INOVACAO"
    POLO_DESENVOLVIMENTO = "POLO_DESENVOLVIMENTO"
    INSTITUICAO_CULTURAL = "INSTITUICAO_CULTURAL"


class EixoAtuacaoD7Enum(StrEnum):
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


STATUS_PARCERIA_D7 = ("ativa", "em_prospeccao", "encerrada")
_STATUS_LEGADO_D7 = {
    "ativo": "ativa",
    "em_negociacao": "em_prospeccao",
    "concluido": "encerrada",
    "inativa": "encerrada",
    "inativo": "encerrada",
}


def normalizar_status_parceria(v):
    """Padroniza status de Parcerias 7.1 (aceita rótulos legados e mapeia para o canônico)."""
    if v is None:
        return None
    s = str(v).strip().lower()
    if not s:
        return None
    s = _STATUS_LEGADO_D7.get(s, s)
    if s not in STATUS_PARCERIA_D7:
        raise ValueError(f"status deve ser um de: {', '.join(STATUS_PARCERIA_D7)}.")
    return s


class ParceiroNaoAcademicoBase(BaseModel):
    """Cadastro livre de parceria não acadêmica (sem travas ou anexos obrigatórios)."""

    instituicao_id: str = Field(
        ..., description="Sigla da IES participante vinculada à parceria (ex: 'UFG', 'USP')"
    )
    tema_id: UUID | str = Field(
        ..., description="Identificador (UUID) ou nome do Tema Estratégico vinculado"
    )
    nome_entidade: str = Field(
        ..., min_length=2, description="Nome da empresa, órgão governamental ou entidade civil"
    )
    tipo_entidade: TipoEntidadeNaoAcademicaEnum = Field(
        ...,
        description="Classificação: EMPRESA, GOVERNO, TERCEIRO_SETOR, SOCIEDADE_CIVIL, POLO_INOVACAO, INSTITUICAO_CULTURAL",
    )
    eixos_atuacao: list[EixoAtuacaoD7Enum] = Field(
        default_factory=list,
        description="Eixos de atuação do Anexo III, Dim. 7 (ensino, pesquisa, extensão, inovação, "
        "liderança, empreendedorismo, economia criativa, sustentabilidade econômica, "
        "consciência social e ambiental). O formulário exige ao menos um; a API aceita "
        "lista vazia para registros legados.",
    )
    justificativa: str = Field(
        ...,
        min_length=5,
        description="Justificativa da relevância estratégica para o Tema e a Rede",
    )
    data_inicio: date | None = Field(None, description="Data de início da colaboração")
    data_fim: date | None = Field(None, description="Data de término ou previsão")
    status: str | None = Field("ativa", description="'ativa', 'em_prospeccao', 'encerrada'")
    pais: str | None = Field("Brasil", description="País da entidade parceira")
    is_internacional: bool = Field(False, description="Indica se a entidade parceira é estrangeira")
    instrumento_formalizacao: str | None = Field(
        None,
        description="acordo_cooperacao, protocolo_intencoes, contrato_pd, carta_apoio, sem_instrumento_formal",
    )
    ano: int | None = Field(None, description="Ano de início da parceria")
    arquivo_id: UUID | None = Field(None, description="ID do instrumento/carta de apoio (PDF)")

    @field_validator(
        "data_inicio",
        "data_fim",
        "ano",
        "arquivo_id",
        "instrumento_formalizacao",
        "pais",
        mode="before",
    )
    @classmethod
    def _vazio_para_none(cls, v):
        if isinstance(v, str) and not v.strip():
            return None
        return v

    @field_validator("status", mode="before")
    @classmethod
    def normalizar_status(cls, v):
        return normalizar_status_parceria(v) or "ativa"

    @field_validator("tipo_entidade", mode="before")
    @classmethod
    def normalizar_tipo_entidade(cls, v):
        if isinstance(v, str):
            return v.strip().upper()
        return v

    @model_validator(mode="after")
    def validar_datas_parceria(self):
        if self.data_inicio and self.data_fim and self.data_fim < self.data_inicio:
            raise ValueError("A data de fim da parceria não pode ser anterior à data de início.")
        return self


class ParceiroNaoAcademicoCreate(ParceiroNaoAcademicoBase):
    pass


class ParceiroNaoAcademicoUpdate(BaseModel):
    instituicao_id: str | None = None
    tema_id: UUID | str | None = None
    nome_entidade: str | None = None
    tipo_entidade: TipoEntidadeNaoAcademicaEnum | None = None
    eixos_atuacao: list[EixoAtuacaoD7Enum] | None = None
    justificativa: str | None = Field(None, min_length=5)
    data_inicio: date | None = None
    data_fim: date | None = None
    status: str | None = None
    pais: str | None = None
    is_internacional: bool | None = None
    instrumento_formalizacao: str | None = None
    ano: int | None = None
    arquivo_id: UUID | None = None

    @field_validator(
        "data_inicio",
        "data_fim",
        "ano",
        "arquivo_id",
        "instrumento_formalizacao",
        "pais",
        "tipo_entidade",
        mode="before",
    )
    @classmethod
    def _vazio_para_none_upd(cls, v):
        if isinstance(v, str) and not v.strip():
            return None
        return v

    @field_validator("status", mode="before")
    @classmethod
    def normalizar_status_upd(cls, v):
        return normalizar_status_parceria(v)

    @field_validator("tipo_entidade", mode="before")
    @classmethod
    def normalizar_tipo_entidade_upd(cls, v):
        if isinstance(v, str):
            s = v.strip().upper()
            return s or None
        return v

    @model_validator(mode="after")
    def validar_datas_parceria_upd(self):
        if self.data_inicio and self.data_fim and self.data_fim < self.data_inicio:
            raise ValueError("A data de fim da parceria não pode ser anterior à data de início.")
        return self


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
    tema_id: UUID | str | None = Field(None, description="Tema Estratégico associado (opcional)")
    titulo: str = Field(
        ..., min_length=1, description="Título da produção tecnológica ou intelectual"
    )
    impacto_gerado: str | None = Field(
        None, description="Descrição do impacto gerado na sociedade, governo ou economia"
    )
    nome_parceiro: str | None = Field(
        None, description="Nome da entidade parceira não acadêmica envolvida"
    )
    parceiro_id: UUID | None = Field(
        None, description="Vínculo opcional por ID com parceiros_nao_academicos"
    )
    tipo_producao: str | None = Field(
        "tecnica",
        description="Tipo da produção: patente, tecnica, artigo, software, relatorio_tecnico, politica_publica, outro",
    )
    ano: int | None = Field(None, description="Ano da produção ou implantação")
    autores: str | None = Field(None, description="Autores ou inventores envolvidos")
    arquivo_id: UUID | None = Field(None, description="Arquivo comprobatório (PDF)")

    model_config = ConfigDict(extra="ignore")

    @field_validator(
        "tema_id",
        "impacto_gerado",
        "nome_parceiro",
        "parceiro_id",
        "tipo_producao",
        "ano",
        "autores",
        "arquivo_id",
        mode="before",
    )
    @classmethod
    def _vazio_para_none_prod_imp(cls, v):
        if isinstance(v, str) and not v.strip():
            return None
        return v


class ProducaoImpactoSociedadeCreate(ProducaoImpactoSociedadeBase):
    pass


class ProducaoImpactoSociedadeUpdate(BaseModel):
    instituicao_id: str | None = None
    tema_id: UUID | str | None = None
    titulo: str | None = Field(None, min_length=1)
    impacto_gerado: str | None = None
    nome_parceiro: str | None = None
    parceiro_id: UUID | None = None
    tipo_producao: str | None = None
    ano: int | None = None
    autores: str | None = None
    arquivo_id: UUID | None = None

    model_config = ConfigDict(extra="ignore")

    @field_validator(
        "tema_id",
        "impacto_gerado",
        "nome_parceiro",
        "parceiro_id",
        "tipo_producao",
        "ano",
        "autores",
        "arquivo_id",
        mode="before",
    )
    @classmethod
    def _vazio_para_none_prod_imp_upd(cls, v):
        if isinstance(v, str) and not v.strip():
            return None
        return v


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
