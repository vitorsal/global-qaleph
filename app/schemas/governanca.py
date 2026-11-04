# -*- coding: utf-8 -*-
"""
governanca.py — Schemas Pydantic para a Dimensão: Governança e Gestão da Rede.
Modelos para Comitês (Gestor e Administrativo), Membros, Instrumentos de Gestão e Marcos Obrigatórios dos 5 anos.
"""

from datetime import date, datetime
from enum import Enum
from typing import Any
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field, field_validator, model_validator


def _normalizar_id_arquivo(v: Any) -> str | None:
    """Normaliza ID (ou lista de IDs) de arquivo para string persistível."""
    if v is None:
        return None
    if isinstance(v, list):
        ids = [str(item).strip() for item in v if item is not None and str(item).strip()]
        return ",".join(ids) if ids else None
    s = str(v).strip()
    return s or None


# ── Enums ───────────────────────────────────────────────────────────────────


class TipoComiteEnum(str, Enum):
    GESTOR = "GESTOR"
    ADMINISTRATIVO = "ADMINISTRATIVO"


class PapelComiteEnum(str, Enum):
    PRESIDENTE = "PRESIDENTE"
    MEMBRO_PRO_REITORIA = "MEMBRO_PRO_REITORIA"
    MEMBRO_RI = "MEMBRO_RI"
    MEMBRO_EXTERNO = "MEMBRO_EXTERNO"


class TipoMarcoEnum(str, Enum):
    ATA_INICIAL_60_DIAS = "ATA_INICIAL_60_DIAS"
    RELATORIO_ANO_1 = "RELATORIO_ANO_1"
    AVALIACAO_INTERMEDIARIA_ANO_2 = "AVALIACAO_INTERMEDIARIA_ANO_2"
    RELATORIO_ANO_3 = "RELATORIO_ANO_3"
    AVALIACAO_FINAL_ANO_5 = "AVALIACAO_FINAL_ANO_5"
    INDICADORES_EVOLUCAO = "INDICADORES_EVOLUCAO"


class StatusEntregaEnum(str, Enum):
    PENDENTE = "PENDENTE"
    ENTREGUE = "ENTREGUE"
    APROVADA_CAPES = "APROVADA_CAPES"
    REJEITADA = "REJEITADA"


# ── Schemas de Membros do Comitê ────────────────────────────────────────────


class MembroComiteBase(BaseModel):
    instituicao_id: str = Field(
        ..., description="Sigla da Instituição de origem (ex: 'UFG', 'USP')"
    )
    nome_representante: str = Field(..., min_length=2, description="Nome completo do representante")
    cargo_institucional: str | None = Field(
        None, description="Cargo formal na IES (ex: Pró-Reitor de Pós-Graduação, Secretário de RI)"
    )
    papel_comite: PapelComiteEnum = Field(
        ...,
        description="Papel no comitê: PRESIDENTE, MEMBRO_PRO_REITORIA, MEMBRO_RI, MEMBRO_EXTERNO",
    )
    email: str | None = Field(None, description="E-mail de contato institucional")

    # Campos auxiliares opcionais para validação de contexto em Pydantic
    tipo_comite: TipoComiteEnum | None = None
    is_coordenadora: bool | None = None

    @field_validator("papel_comite", mode="before")
    @classmethod
    def normalizar_papel(cls, v):
        if isinstance(v, str):
            return v.strip().upper()
        return v

    @model_validator(mode="after")
    def validar_presidencia_comite_gestor(self):
        """Valida se o papel de PRESIDENTE em comitê GESTOR pertence à IES Coordenadora."""
        if (
            self.tipo_comite == TipoComiteEnum.GESTOR
            and self.papel_comite == PapelComiteEnum.PRESIDENTE
            and self.is_coordenadora is False
        ):
            raise ValueError(
                "No Comitê Gestor, a presidência (PRESIDENTE) é restrita à Instituição Coordenadora da Rede."
            )
        return self


class MembroComiteCreate(MembroComiteBase):
    pass


class MembroComiteResponse(BaseModel):
    id: UUID
    comite_id: UUID
    instituicao_id: str
    nome_representante: str
    cargo_institucional: str | None = None
    papel_comite: PapelComiteEnum
    email: str | None = None
    criado_em: datetime | None = None
    atualizado_em: datetime | None = None

    model_config = ConfigDict(from_attributes=True)


# ── Schemas de Comitês da Rede ──────────────────────────────────────────────


class ComiteBase(BaseModel):
    tipo_comite: TipoComiteEnum = Field(
        ..., description="Tipo do comitê: 'GESTOR' ou 'ADMINISTRATIVO'"
    )
    descricao: str | None = Field(None, description="Competências e escopo do comitê")

    @field_validator("tipo_comite", mode="before")
    @classmethod
    def normalizar_tipo(cls, v):
        if isinstance(v, str):
            return v.strip().upper()
        return v


class ComiteCreate(ComiteBase):
    membros: list[MembroComiteCreate] | None = None


class ComiteResponse(ComiteBase):
    id: UUID
    rede_id: str
    membros: list[MembroComiteResponse] = []
    criado_em: datetime | None = None
    atualizado_em: datetime | None = None

    model_config = ConfigDict(from_attributes=True)


# ── Schemas do Plano de Governança (Instrumentos de Gestão) ─────────────────


class PlanoGovernancaBase(BaseModel):
    organograma_deliberativo: str | None = Field(
        None, description="Estrutura de governança e fluxo deliberativo da Rede"
    )
    politica_distribuicao_recursos: str | None = Field(
        None, description="Regras e critérios transparentes de rateio de recursos e bolsas"
    )
    diretrizes_inclusao_assimetrias: str | None = Field(
        None, description="Ações afirmativas e superação de assimetrias regionais"
    )
    plano_comunicacao_difusao: str | None = Field(
        None, description="Estratégia de divulgação científica e comunicação institucional"
    )
    gestao_riscos_mitigacao: str | None = Field(
        None, description="Mapeamento de riscos operacionais e planos de contingência"
    )
    contrapartidas_institucionais: str | None = Field(
        None, description="Compromissos e aportes das IES consorciadas"
    )


class PlanoGovernancaUpdate(PlanoGovernancaBase):
    pass


class PlanoGovernancaResponse(PlanoGovernancaBase):
    id: UUID
    rede_id: str
    criado_em: datetime | None = None
    atualizado_em: datetime | None = None

    model_config = ConfigDict(from_attributes=True)


# ── Schemas de Marcos e Entregas (Checklist dos 5 Anos) ─────────────────────


class MarcoGovernancaBase(BaseModel):
    tipo_marco: TipoMarcoEnum = Field(..., description="Tipo do marco de entrega obrigatório")
    data_limite_capes: date = Field(..., description="Data limite estipulada pela CAPES")
    data_entrega_efetiva: date | None = Field(
        None, description="Data real em que o documento/relatório foi entregue"
    )
    status_entrega: StatusEntregaEnum = Field(
        StatusEntregaEnum.PENDENTE,
        description="Status: PENDENTE, ENTREGUE, APROVADA_CAPES, REJEITADA",
    )
    percentual_cumprimento_metas: float | None = Field(
        None,
        description="Percentual de metas cumpridas (obrigatório >= 80.0% para avaliações intermediária e final)",
    )
    arquivo_comprobatorio_id: str | UUID | list[str] | None = Field(
        None, description="ID (ou lista de IDs) do arquivo comprobatório retornado por /api/upload"
    )
    arquivo_comprobatorio_url: str | UUID | list[str] | None = Field(
        None, description="ID ou referência do documento comprobatório anexado"
    )
    observacoes: str | None = Field(
        None, description="Observações do comitê ou parecer técnico da CAPES"
    )

    @model_validator(mode="before")
    @classmethod
    def sincronizar_arquivo_marco(cls, data: Any):
        if isinstance(data, dict):
            arq = (
                data.get("arquivo_comprobatorio_id")
                or data.get("arquivo_id")
                or data.get("arquivo")
                or data.get("arquivo_comprobatorio_url")
            )
            if arq is not None:
                norm = _normalizar_id_arquivo(arq)
                data["arquivo_comprobatorio_url"] = norm
                data["arquivo_comprobatorio_id"] = norm
        return data

    @field_validator("tipo_marco", mode="before")
    @classmethod
    def normalizar_tipo_marco(cls, v):
        if isinstance(v, str):
            return v.strip().upper()
        return v

    @field_validator("status_entrega", mode="before")
    @classmethod
    def normalizar_status(cls, v):
        if isinstance(v, str):
            return v.strip().upper()
        return v

    @model_validator(mode="after")
    def validar_percentual_metas_capes(self):
        """
        Valida que para AVALIACAO_INTERMEDIARIA_ANO_2 e AVALIACAO_FINAL_ANO_5,
        se o status for ENTREGUE ou APROVADA_CAPES, o percentual de cumprimento de metas
        é obrigatório e deve ser >= 80.0%.
        """
        marcos_avaliacao = {
            TipoMarcoEnum.AVALIACAO_INTERMEDIARIA_ANO_2,
            TipoMarcoEnum.AVALIACAO_FINAL_ANO_5,
        }
        if self.tipo_marco in marcos_avaliacao and self.status_entrega in (
            StatusEntregaEnum.ENTREGUE,
            StatusEntregaEnum.APROVADA_CAPES,
        ):
            if self.percentual_cumprimento_metas is None:
                raise ValueError(
                    f"O percentual de cumprimento de metas é obrigatório para {self.tipo_marco.value} quando status for {self.status_entrega.value}."
                )
            if self.percentual_cumprimento_metas < 80.0:
                raise ValueError(
                    f"O cumprimento de metas para {self.tipo_marco.value} deve ser de no mínimo 80.0% (Edital CAPES). Valor informado: {self.percentual_cumprimento_metas}%."
                )
        return self


class MarcoGovernancaCreate(MarcoGovernancaBase):
    pass


class MarcoGovernancaUpdate(BaseModel):
    data_limite_capes: date | None = None
    data_entrega_efetiva: date | None = None
    status_entrega: StatusEntregaEnum | None = None
    percentual_cumprimento_metas: float | None = None
    arquivo_comprobatorio_id: str | UUID | list[str] | None = None
    arquivo_comprobatorio_url: str | UUID | list[str] | None = None
    observacoes: str | None = None

    @model_validator(mode="before")
    @classmethod
    def sincronizar_arquivo_marco_update(cls, data: Any):
        if isinstance(data, dict):
            arq = (
                data.get("arquivo_comprobatorio_id")
                or data.get("arquivo_id")
                or data.get("arquivo")
                or data.get("arquivo_comprobatorio_url")
            )
            if arq is not None:
                norm = _normalizar_id_arquivo(arq)
                data["arquivo_comprobatorio_url"] = norm
                data["arquivo_comprobatorio_id"] = norm
        return data


class MarcoGovernancaResponse(BaseModel):
    id: UUID
    rede_id: str
    tipo_marco: TipoMarcoEnum
    data_limite_capes: date
    data_entrega_efetiva: date | None = None
    status_entrega: StatusEntregaEnum
    percentual_cumprimento_metas: float | None = None
    arquivo_comprobatorio_id: str | None = None
    arquivo_comprobatorio_url: str | None = None
    observacoes: str | None = None
    dias_restantes: int | None = None
    atrasado: bool = False
    alerta_prazo: str | None = None
    criado_em: datetime | None = None
    atualizado_em: datetime | None = None

    model_config = ConfigDict(from_attributes=True)


# ── Schemas de Comunicação (Subdomínio de Governança) ────────────────────────


class TipoMidiaComunicacaoEnum(str, Enum):
    SITE_INSTITUCIONAL = "SITE_INSTITUCIONAL"
    REDE_SOCIAL = "REDE_SOCIAL"
    IMPRENSA = "IMPRENSA"
    EVENTO = "EVENTO"
    OUTRO = "OUTRO"


class IdiomaComunicacaoEnum(str, Enum):
    PORTUGUES = "PORTUGUES"
    INGLES = "INGLES"
    ESPANHOL = "ESPANHOL"
    OUTRO = "OUTRO"


class AcaoComunicacaoBase(BaseModel):
    data_publicacao: date = Field(
        ..., description="Data em que a matéria ou postagem foi veiculada"
    )
    tipo_midia: TipoMidiaComunicacaoEnum = Field(
        ..., description="SITE_INSTITUCIONAL, REDE_SOCIAL, IMPRENSA, EVENTO, OUTRO"
    )
    idioma: IdiomaComunicacaoEnum = Field(..., description="PORTUGUES, INGLES, ESPANHOL, OUTRO")
    titulo_acao: str = Field(
        ..., min_length=2, description="Título da matéria, release, post ou campanha"
    )
    arquivo_comprovacao_id: str | UUID | list[str] | None = Field(
        None, description="ID (ou lista de IDs) do arquivo de comprovação retornado por /api/upload"
    )
    url_comprovacao: str | UUID | list[str] | None = Field(
        None, description="ID do arquivo de comprovação ou link público"
    )

    @model_validator(mode="before")
    @classmethod
    def sincronizar_comprovacao(cls, data: Any):
        if isinstance(data, dict):
            comp = (
                data.get("arquivo_comprovacao_id")
                or data.get("arquivo_id")
                or data.get("arquivo")
                or data.get("url_comprovacao")
            )
            if comp is not None:
                norm = _normalizar_id_arquivo(comp)
                data["url_comprovacao"] = norm
                data["arquivo_comprovacao_id"] = norm
        return data

    @field_validator("tipo_midia", mode="before")
    @classmethod
    def normalizar_tipo_midia(cls, v):
        if isinstance(v, str):
            return v.strip().upper()
        return v

    @field_validator("idioma", mode="before")
    @classmethod
    def normalizar_idioma(cls, v):
        if isinstance(v, str):
            return v.strip().upper()
        return v


class AcaoComunicacaoCreate(AcaoComunicacaoBase):
    pass


class AcaoComunicacaoResponse(AcaoComunicacaoBase):
    id: UUID
    rede_id: str
    criado_em: datetime | None = None
    atualizado_em: datetime | None = None

    model_config = ConfigDict(from_attributes=True)
