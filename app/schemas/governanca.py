# -*- coding: utf-8 -*-
"""
governanca.py — Schemas Pydantic para a Dimensão: Governança e Gestão da Rede.
Modelos para Comitês (Gestor e Administrativo), Membros, Instrumentos de Gestão e Marcos Obrigatórios dos 5 anos.
"""

import re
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
    COORDENADOR_TEMA = "COORDENADOR_TEMA"
    REPRESENTANTE_PPG = "REPRESENTANTE_PPG"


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
    tema_id: str | None = Field(None, description="Tema estratégico (para COORDENADOR_TEMA)")
    ppg_id: str | None = Field(None, description="PPG vinculado (para REPRESENTANTE_PPG)")
    funcao_rede: str | None = Field(
        None, description="Função na rede (compatível com membros-ui.js)"
    )
    data_inicio: date | None = None
    data_fim: date | None = None
    status: str = Field("ativo", description="Status do mandato: ativo, encerrado, substituido")
    motivo_saida: str | None = None
    portaria_arquivo_id: UUID | None = None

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
    tema_id: str | None = None
    ppg_id: str | None = None
    funcao_rede: str | None = None
    data_inicio: date | None = None
    data_fim: date | None = None
    status: str = "ativo"
    motivo_saida: str | None = None
    portaria_arquivo_id: UUID | None = None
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
    compartilhamento_conhecimento_sociedade: str | None = Field(
        None, description="Estratégias de compartilhamento de conhecimento com a sociedade"
    )
    compartilhamento_praticas_gestao: str | None = Field(
        None, description="Compartilhamento de práticas de gestão entre as IES da Rede"
    )
    justificativa_composicao_rede: str | None = Field(
        None, description="Justificativa da composição da Rede"
    )
    responsabilidades_comite_gestor: str | None = Field(
        None, description="Responsabilidades do Comitê Gestor"
    )
    responsabilidades_comite_administrativo: str | None = Field(
        None, description="Responsabilidades do Comitê Administrativo"
    )
    responsabilidades_coordenadores_tema: str | None = Field(
        None, description="Responsabilidades dos Coordenadores de Temas Estratégicos"
    )
    controle_monitoramento: str | None = Field(
        None, description="Mecanismos de controle e monitoramento"
    )
    ano_vigencia: int | None = Field(
        None, ge=2020, le=2040, description="Ano de vigência do Plano de Governança"
    )
    arquivo_id: UUID | None = Field(
        None, description="ID do documento assinado do Plano de Governança (PDF)"
    )

    @model_validator(mode="before")
    @classmethod
    def mapear_aliases_frontend(cls, data: Any):
        if not isinstance(data, dict):
            return data
        out = dict(data)
        if not out.get("organograma_deliberativo"):
            partes = [
                out.get("responsabilidades_comite_gestor"),
                out.get("responsabilidades_comite_administrativo"),
                out.get("responsabilidades_coordenadores_tema"),
                out.get("justificativa_composicao_rede"),
            ]
            texto = "\n\n".join(str(p).strip() for p in partes if p and str(p).strip())
            if texto:
                out["organograma_deliberativo"] = texto
        if not out.get("politica_distribuicao_recursos") and out.get("distribuicao_equitativa"):
            out["politica_distribuicao_recursos"] = out["distribuicao_equitativa"]
        if not out.get("diretrizes_inclusao_assimetrias") and out.get("estrategias"):
            out["diretrizes_inclusao_assimetrias"] = out["estrategias"]
        if not out.get("plano_comunicacao_difusao") and out.get(
            "estrategias_comunicacao_divulgacao"
        ):
            out["plano_comunicacao_difusao"] = out["estrategias_comunicacao_divulgacao"]
        if not out.get("gestao_riscos_mitigacao"):
            out["gestao_riscos_mitigacao"] = (
                out.get("gestao_riscos_estrategia") or out.get("controle_monitoramento") or None
            )
        return out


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
    ies: str | None = Field(None, description="Sigla da IES vinculada ao marco (opcional)")
    tema_id: str | None = Field(None, description="Tema Estratégico vinculado (opcional)")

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
    tipo_marco: TipoMarcoEnum | None = None
    data_limite_capes: date | None = None
    data_entrega_efetiva: date | None = None
    status_entrega: StatusEntregaEnum | None = None
    percentual_cumprimento_metas: float | None = None
    arquivo_comprobatorio_id: str | UUID | list[str] | None = None
    arquivo_comprobatorio_url: str | UUID | list[str] | None = None
    observacoes: str | None = None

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

    @model_validator(mode="after")
    def validar_percentual_metas_capes(self):
        if self.percentual_cumprimento_metas is not None and (
            self.percentual_cumprimento_metas < 0 or self.percentual_cumprimento_metas > 100
        ):
            raise ValueError(
                f"O percentual de cumprimento de metas deve estar entre 0 e 100. Valor informado: {self.percentual_cumprimento_metas}%."
            )
        if self.status_entrega in (
            StatusEntregaEnum.ENTREGUE,
            StatusEntregaEnum.APROVADA_CAPES,
        ) and self.tipo_marco in (
            TipoMarcoEnum.AVALIACAO_INTERMEDIARIA_ANO_2,
            TipoMarcoEnum.AVALIACAO_FINAL_ANO_5,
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
    cita_capes: bool = Field(
        False, description="Menção explícita ao apoio da CAPES (Edital 13/2025)"
    )
    instituicao_id: str | None = Field(None, description="Sigla da IES responsável")
    tema_id: str | None = Field(None, description="Tema Estratégico vinculado")
    ano: int | None = Field(None, description="Ano de publicação")
    canal: str | None = Field(None, description="Canal específico de divulgação")
    autor: str | None = Field(None, description="Autor ou responsável pela ação")
    destaque: bool = Field(False, description="Indica se a ação é destaque na rede")
    resumo: str | None = Field(None, description="Resumo da ação de comunicação")
    arquivo_id: UUID | None = Field(None, description="ID do arquivo comprobatório")

    @model_validator(mode="before")
    @classmethod
    def sincronizar_comprovacao(cls, data: Any):
        if isinstance(data, dict):
            data = dict(data)
            if not data.get("titulo_acao") and data.get("titulo"):
                data["titulo_acao"] = data["titulo"]
            if not data.get("data_publicacao") and data.get("data"):
                data["data_publicacao"] = data["data"]
            if not data.get("tipo_midia") and data.get("tipo"):
                data["tipo_midia"] = data["tipo"]
            if not data.get("instituicao_id") and data.get("ies"):
                data["instituicao_id"] = data["ies"]
            if data.get("cita_capes") is None and data.get("mencao_capes") is not None:
                data["cita_capes"] = data["mencao_capes"]
            comp = (
                data.get("arquivo_comprovacao_id")
                or data.get("arquivo_id")
                or data.get("arquivo")
                or data.get("url_comprovacao")
                or data.get("link")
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
            val = v.strip().upper()
            mapa = {
                "NOTICIA": "SITE_INSTITUCIONAL",
                "MATERIA": "IMPRENSA",
                "NEWSLETTER": "SITE_INSTITUCIONAL",
                "POST_SOCIAL": "REDE_SOCIAL",
                "VIDEO": "OUTRO",
                "PODCAST": "OUTRO",
                "INFOGRÁFICO": "OUTRO",
                "INFOGRAFICO": "OUTRO",
            }
            return mapa.get(val, val)
        return v

    @field_validator("idioma", mode="before")
    @classmethod
    def normalizar_idioma(cls, v):
        if isinstance(v, str):
            val = v.strip().upper()
            if val in ("BILINGUE", "BILÍNGUE", "MULTILINGUE", "MULTILÍNGUE"):
                return "OUTRO"
            return val
        return v


class AcaoComunicacaoCreate(AcaoComunicacaoBase):
    pass


class AcaoComunicacaoUpdate(BaseModel):
    data_publicacao: date | None = None
    tipo_midia: TipoMidiaComunicacaoEnum | None = None
    idioma: IdiomaComunicacaoEnum | None = None
    titulo_acao: str | None = Field(None, min_length=2)
    arquivo_comprovacao_id: str | UUID | list[str] | None = None
    url_comprovacao: str | UUID | list[str] | None = None
    cita_capes: bool | None = None
    instituicao_id: str | None = None
    tema_id: str | None = None
    ano: int | None = None
    arquivo_id: UUID | None = None

    @model_validator(mode="before")
    @classmethod
    def sincronizar_comprovacao(cls, data: Any):
        return AcaoComunicacaoBase.sincronizar_comprovacao(data)

    @field_validator("tipo_midia", mode="before")
    @classmethod
    def normalizar_tipo_midia(cls, v):
        return AcaoComunicacaoBase.normalizar_tipo_midia(v)

    @field_validator("idioma", mode="before")
    @classmethod
    def normalizar_idioma(cls, v):
        return AcaoComunicacaoBase.normalizar_idioma(v)


class AcaoComunicacaoResponse(AcaoComunicacaoBase):
    id: UUID
    rede_id: str
    criado_em: datetime | None = None
    atualizado_em: datetime | None = None

    model_config = ConfigDict(from_attributes=True)


# ── Schema do Plano de Governança da Rede (Coleção legada 'governanca') ──────


_CAMPOS_OBRIGATORIOS_GOVERNANCA_REDE: tuple[tuple[str, str], ...] = (
    ("responsabilidades_comite_gestor", "Responsabilidades do Comitê Gestor"),
    ("responsabilidades_comite_administrativo", "Responsabilidades do Comitê Administrativo"),
    (
        "estrategias",
        "Estratégias de inclusão, redução de assimetrias, gestão e compartilhamento",
    ),
    ("estrategias_comunicacao_divulgacao", "Estratégias para comunicação e divulgação"),
    ("controle_monitoramento", "Controle e monitoramento"),
    ("gestao_riscos_estrategia", "Estratégia de gestão de riscos"),
    ("distribuicao_equitativa", "Distribuição equitativa de recursos"),
)


class PlanoGovernancaRedeCreate(PlanoGovernancaBase):
    """Payload de validação para a coleção 'governanca' (Plano de Governança da Rede)."""

    estrategias: str | None = Field(
        None,
        description="Estratégias de inclusão, redução de assimetrias, gestão e compartilhamento",
    )
    estrategias_comunicacao_divulgacao: str | None = Field(
        None, description="Estratégias para comunicação e divulgação"
    )
    gestao_riscos_estrategia: str | None = Field(None, description="Estratégia de gestão de riscos")
    distribuicao_equitativa: str | None = Field(
        None, description="Distribuição equitativa de recursos"
    )
    distribuicao_equitativa_comite_gestor: str | None = Field(
        None,
        description="Campo legado opcional preservado para compatibilidade com registros existentes",
    )

    @model_validator(mode="after")
    def validar_campos_obrigatorios_governanca_rede(self):
        """Exige preenchimento não vazio (após strip) nos campos obrigatórios do Plano de Governança da Rede."""
        faltando = [
            rotulo
            for campo, rotulo in _CAMPOS_OBRIGATORIOS_GOVERNANCA_REDE
            if not isinstance(getattr(self, campo, None), str) or not getattr(self, campo).strip()
        ]
        if len(faltando) == 1:
            raise ValueError(f"O campo '{faltando[0]}' é obrigatório.")
        if faltando:
            lista = ", ".join(f"'{r}'" for r in faltando)
            raise ValueError(f"Os seguintes campos obrigatórios devem ser preenchidos: {lista}.")
        return self


# ── Schema de Risco Institucional (Coleção legada 'riscos') ──────────────────


_CAMPOS_OBRIGATORIOS_RISCO_INSTITUCIONAL: tuple[tuple[str, str], ...] = (
    ("titulo", "Descrição do risco"),
    ("categoria", "Categoria"),
    ("probabilidade", "Probabilidade"),
    ("impacto", "Impacto"),
    ("responsavel", "Instância / Responsável"),
    ("status", "Status"),
    ("mitigacao", "Ação / Estratégia de mitigação"),
)


class RiscoInstitucionalCreate(BaseModel):
    """Payload de validação para a coleção 'riscos' (Risco Institucional)."""

    titulo: str | None = Field(None, description="Descrição do risco")
    descricao: str | None = Field(
        None, description="Alias opcional preservado para compatibilidade"
    )
    categoria: str | None = Field(None, description="Categoria do risco")
    probabilidade: str | None = Field(None, description="Probabilidade do risco")
    impacto: str | None = Field(None, description="Impacto do risco")
    responsavel: str | None = Field(None, description="Instância / Responsável")
    status: str | None = Field(None, description="Status do risco")
    mitigacao: str | None = Field(None, description="Ação / Estratégia de mitigação")

    @model_validator(mode="before")
    @classmethod
    def sincronizar_titulo_descricao(cls, data: Any):
        """Garante compatibilidade entre 'titulo' e 'descricao' em registros legados."""
        if isinstance(data, dict):
            titulo = data.get("titulo")
            descricao = data.get("descricao")
            if (
                (not isinstance(titulo, str) or not titulo.strip())
                and isinstance(descricao, str)
                and descricao.strip()
            ):
                data["titulo"] = descricao
        return data

    @model_validator(mode="after")
    def validar_campos_obrigatorios_risco(self):
        """Exige preenchimento não vazio (após strip) nos campos obrigatórios de Risco Institucional."""
        faltando = [
            rotulo
            for campo, rotulo in _CAMPOS_OBRIGATORIOS_RISCO_INSTITUCIONAL
            if not isinstance(getattr(self, campo, None), str) or not getattr(self, campo).strip()
        ]
        if len(faltando) == 1:
            raise ValueError(f"O campo '{faltando[0]}' é obrigatório.")
        if faltando:
            lista = ", ".join(f"'{r}'" for r in faltando)
            raise ValueError(f"Os seguintes campos obrigatórios devem ser preenchidos: {lista}.")
        return self


# ── Schema de Ação de Comunicação e Divulgação (Coleção legada 'comunicacao') ─


_CAMPOS_OBRIGATORIOS_COMUNICACAO_LEGACY: tuple[tuple[str, str], ...] = (
    ("titulo", "Título da publicação / ação"),
    ("tipo", "Tipo de publicação"),
    ("canal", "Canal de divulgação"),
    ("ies", "IES responsável"),
    ("data", "Data de veiculação"),
    ("idioma", "Idioma"),
)


class AcaoComunicacaoLegacyCreate(BaseModel):
    """DEPRECATED (Onda 2.4 / ARQ-020): remoção prevista na Onda 5 (5.4).

    Payload de validação para a coleção 'comunicacao' (Ação de Comunicação e Divulgação).
    """

    titulo: str | None = Field(None, description="Título da publicação / ação")
    tipo: str | None = Field(None, description="Tipo de publicação")
    canal: str | None = Field(None, description="Canal de divulgação")
    ies: str | None = Field(None, description="IES responsável")
    data: str | None = Field(None, description="Data de veiculação")
    idioma: str | None = Field(None, description="Idioma")
    link: str | None = Field(None, description="Link da publicação / comprovação")
    cita_capes: bool | str | None = Field(None, description="Menção explícita à CAPES")
    autor: str | None = Field(None, description="Autor / Responsável")
    destaque: bool | str | None = Field(None, description="Destaque no portal institucional")
    resumo: str | None = Field(None, description="Resumo / descrição da divulgação")

    model_config = ConfigDict(extra="allow")

    @model_validator(mode="before")
    @classmethod
    def sincronizar_aliases_comunicacao(cls, data: Any):
        """Preserva compatibilidade com aliases opcionais sem sobrescrever chaves existentes."""
        if isinstance(data, dict):
            aliases = (
                ("data", "data_veiculacao"),
                ("cita_capes", "mencao_capes"),
                ("autor", "autor_responsavel"),
                ("destaque", "destaque_portal"),
            )
            for principal, alias in aliases:
                if data.get(principal) is None and data.get(alias) is not None:
                    data[principal] = data[alias]
        return data

    @model_validator(mode="after")
    def validar_comunicacao_legacy(self):
        """Exige campos obrigatórios preenchidos e valida formato de URL quando 'link' é informado."""
        faltando = [
            rotulo
            for campo, rotulo in _CAMPOS_OBRIGATORIOS_COMUNICACAO_LEGACY
            if not isinstance(getattr(self, campo, None), str) or not getattr(self, campo).strip()
        ]
        if len(faltando) == 1:
            raise ValueError(f"O campo '{faltando[0]}' é obrigatório.")
        if faltando:
            lista = ", ".join(f"'{r}'" for r in faltando)
            raise ValueError(f"Os seguintes campos obrigatórios devem ser preenchidos: {lista}.")

        if (
            isinstance(self.link, str)
            and self.link.strip()
            and not re.match(r"^https?://\S+$", self.link.strip(), re.IGNORECASE)
        ):
            raise ValueError(
                "O campo 'Link da publicação / comprovação' deve iniciar com http:// ou https://."
            )
        return self


# ── Compartilhamento de Infraestrutura entre IES (Edital 7.2.II) ─────────────

TIPOS_INFRAESTRUTURA_VALIDOS = {
    "laboratorio_pesquisa",
    "escritorio_ri",
    "centro_idiomas",
    "plataforma_coil",
    "repositorio_dados",
    "acolhimento_estrangeiros",
}


class CompartilhamentoInfraestruturaBase(BaseModel):
    ies_cedente_id: str = Field(
        ..., min_length=2, description="Sigla da IES que cede a infraestrutura"
    )
    ies_beneficiaria_id: str = Field(..., min_length=2, description="Sigla da IES beneficiária")
    tema_id: str | None = Field(None, description="Tema Estratégico vinculado")
    tipo_infraestrutura: str = Field(
        ...,
        description="Tipo: laboratorio_pesquisa, escritorio_ri, centro_idiomas, plataforma_coil, repositorio_dados, acolhimento_estrangeiros",
    )
    descricao_uso: str | None = Field(None, description="Descrição do compartilhamento")
    qtd_beneficiarios: int = Field(0, ge=0, description="Quantidade de beneficiários atendidos")
    ano: int | None = Field(None, ge=2017, le=2035, description="Ano de referência")
    evidencia_arquivo_id: UUID | None = Field(None, description="UUID do arquivo de evidência")

    @model_validator(mode="before")
    @classmethod
    def normalizar_aliases(cls, data: Any):
        if isinstance(data, dict):
            out = dict(data)
            if not out.get("evidencia_arquivo_id") and out.get("arquivo_id"):
                out["evidencia_arquivo_id"] = out["arquivo_id"]
            if not out.get("ies_cedente_id") and out.get("ies_cedente"):
                out["ies_cedente_id"] = out["ies_cedente"]
            if not out.get("ies_beneficiaria_id") and out.get("ies_beneficiaria"):
                out["ies_beneficiaria_id"] = out["ies_beneficiaria"]
            return out
        return data

    @field_validator("tipo_infraestrutura")
    @classmethod
    def validar_tipo_infraestrutura(cls, v: str) -> str:
        s = v.strip().lower()
        if s not in TIPOS_INFRAESTRUTURA_VALIDOS:
            raise ValueError(
                f"Tipo de infraestrutura '{v}' inválido. Permitidos: {', '.join(sorted(TIPOS_INFRAESTRUTURA_VALIDOS))}."
            )
        return s

    @model_validator(mode="after")
    def validar_ies_distintas(self):
        if self.ies_cedente_id.strip().upper() == self.ies_beneficiaria_id.strip().upper():
            raise ValueError("A IES cedente e a IES beneficiária devem ser instituições distintas.")
        return self


class CompartilhamentoInfraestruturaCreate(CompartilhamentoInfraestruturaBase):
    pass


class CompartilhamentoInfraestruturaUpdate(BaseModel):
    ies_cedente_id: str | None = None
    ies_beneficiaria_id: str | None = None
    tema_id: str | None = None
    tipo_infraestrutura: str | None = None
    descricao_uso: str | None = None
    qtd_beneficiarios: int | None = Field(None, ge=0)
    ano: int | None = Field(None, ge=2017, le=2035)
    evidencia_arquivo_id: UUID | None = None

    @field_validator("tipo_infraestrutura")
    @classmethod
    def validar_tipo_upd(cls, v: str | None) -> str | None:
        if v is None:
            return None
        return CompartilhamentoInfraestruturaBase.validar_tipo_infraestrutura(v)


class CompartilhamentoInfraestruturaResponse(CompartilhamentoInfraestruturaBase):
    id: UUID
    rede_id: str
    criado_em: datetime | None = None
    atualizado_em: datetime | None = None

    model_config = ConfigDict(from_attributes=True)


class EstatisticasCompartilhamentoResponse(BaseModel):
    rede_id: str
    total_compartilhamentos: int
    total_beneficiarios: int
    por_tipo: dict[str, int]
    por_ies_cedente: dict[str, int]
    por_ies_beneficiaria: dict[str, int]


class ParidadeIesComiteItem(BaseModel):
    ies: str
    possui_prpg: bool
    possui_ri: bool
    completo: bool
    qtd_membros_ativos: int


class ParidadeComiteGestorResponse(BaseModel):
    rede_id: str
    total_ies_rede: int
    meta_membros_comite_gestor: int
    total_membros_ativos: int
    paridade_completa: bool
    detalhes_por_ies: list[ParidadeIesComiteItem]
    pendencias: list[str]
