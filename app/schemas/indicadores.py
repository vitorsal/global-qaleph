# -*- coding: utf-8 -*-
"""
indicadores.py — Schemas Pydantic para Dimensões, Indicadores e Baselines do Anexo III CAPES.
"""

from datetime import date
from typing import Any
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field, field_validator, model_validator


# ── Dimensão Indicador ─────────────────────────────────────────────────────


class DimensaoIndicadorBase(BaseModel):
    """Atributos de um indicador das 7 Dimensões CAPES."""

    dim: int = Field(..., description="Número da dimensão (1-7)")
    nome: str = Field(..., description="Nome do indicador")
    valor: float | None = Field(None, description="Valor apurado atual")
    meta: float | None = Field(None, description="Meta definida para o indicador")
    label: str | None = Field(None, description="Rótulo curto para exibição")
    ies: str | None = Field(None, description="Sigla da IES (None = indicador da rede)")
    ppg: str | None = Field(None, description="Código do PPG quando aplicável")
    data_inicio: date | None = None
    atualizado_por: str | None = None
    fonte_auto: str | None = Field(None, description="Coletor automático de origem")
    tipo: str | None = Field(None, description="'quantitativo', 'qualitativo', 'binario'")
    unidade: str | None = Field(None, description="'%', 'unidades', 'R$', etc.")
    proxima: date | None = Field(None, description="Próxima data de apuração")
    observacao: str | None = None
    periodo_referencia: str | None = None
    plano_acao_id: UUID | None = None
    tema_id: UUID | str | None = None
    marco_ano_avaliacao: str | None = None
    plano_acao_id: UUID | None = Field(None, description="Vínculo com ação do Plano de Ação")
    tema_id: UUID | str | None = Field(None, description="Vínculo com Tema Estratégico")
    marco_ano_avaliacao: str | None = Field(
        None, description="Marco CAPES: 'ano_2_intermediario' ou 'ano_5_final'"
    )
    situacao_atual_qualitativa: str | None = None
    meta_intermediaria_texto: str | None = None
    meta_final_texto: str | None = None
    arquivo_id: UUID | None = None
    fase_projeto: str | None = None

    @model_validator(mode="after")
    def validar_estrutura_meta_por_tipo(self):
        if self.tipo is not None:
            t_norm = self.tipo.strip().lower()
            if t_norm not in ("quantitativo", "qualitativo", "binario"):
                raise ValueError(
                    f"Tipo de indicador '{self.tipo}' inválido. Use 'quantitativo', 'qualitativo' ou 'binario'."
                )
            self.tipo = t_norm
        return self


class DimensaoIndicadorCreate(DimensaoIndicadorBase):
    """Payload para criação de um indicador."""

    @model_validator(mode="after")
    def validar_estrutura_meta_por_tipo_create(self):
        if self.tipo == "quantitativo" and self.meta is None:
            raise ValueError("Indicador 'quantitativo' exige 'meta' numérica (MET-003).")
        if self.tipo in ("qualitativo", "binario") and not any(
            [
                self.situacao_atual_qualitativa and self.situacao_atual_qualitativa.strip(),
                self.meta_intermediaria_texto and self.meta_intermediaria_texto.strip(),
                self.meta_final_texto and self.meta_final_texto.strip(),
            ]
        ):
            raise ValueError(
                f"Indicador '{self.tipo}' exige 'situacao_atual_qualitativa', 'meta_intermediaria_texto' ou 'meta_final_texto' (MET-003)."
            )
        return self


class DimensaoIndicadorUpdate(BaseModel):
    """Campos permitidos para atualização parcial de um indicador."""

    valor: float | None = None
    meta: float | None = None
    label: str | None = None
    ies: str | None = None
    ppg: str | None = None
    atualizado_por: str | None = None
    fonte_auto: str | None = None
    tipo: str | None = None
    unidade: str | None = None
    proxima: date | None = None
    observacao: str | None = None
    periodo_referencia: str | None = None
    plano_acao_id: UUID | None = Field(None, description="Vínculo com ação do Plano de Ação")
    tema_id: UUID | str | None = Field(None, description="Vínculo com Tema Estratégico")
    marco_ano_avaliacao: str | None = Field(
        None, description="Marco CAPES: 'ano_2_intermediario' ou 'ano_5_final'"
    )
    situacao_atual_qualitativa: str | None = None
    meta_intermediaria_texto: str | None = None
    meta_final_texto: str | None = None
    arquivo_id: UUID | None = None
    fase_projeto: str | None = None

    @model_validator(mode="after")
    def validar_estrutura_meta_por_tipo(self):
        if self.tipo is not None:
            t_norm = self.tipo.strip().lower()
            if t_norm not in ("quantitativo", "qualitativo", "binario"):
                raise ValueError(
                    f"Tipo de indicador '{self.tipo}' inválido. Use 'quantitativo', 'qualitativo' ou 'binario'."
                )
            self.tipo = t_norm
        return self


class DimensaoIndicadorResponse(DimensaoIndicadorBase):
    """Retorno completo do indicador persistido com cálculo de atingimento de meta e alerta de 80%."""

    id: UUID
    rede_id: str
    atualizado_em: date | None = None
    percentual_atingimento: float | None = Field(
        None, description="Percentual de cumprimento da meta (executado / meta * 100)"
    )
    alerta_abaixo_80_porcento: bool = Field(
        False, description="Alerta se a execução estiver abaixo de 80% nos marcos de 2 e 5 anos"
    )
    alerta_marco_anos: str | None = Field(
        None, description="Mensagem de alerta para os marcos de 2 e 5 anos do edital CAPES"
    )

    model_config = ConfigDict(from_attributes=True)

    @model_validator(mode="after")
    def calcular_metricas_meta(self):
        if self.meta is not None and self.meta > 0:
            val = self.valor if self.valor is not None else 0.0
            pct = round((val / self.meta) * 100.0, 2)
            self.percentual_atingimento = pct
            if pct < 80.0:
                self.alerta_abaixo_80_porcento = True
                self.alerta_marco_anos = f"Alerta: Atingimento em {pct}%, abaixo do limiar de 80% exigido nos marcos de 2 anos e 5 anos."
            else:
                self.alerta_abaixo_80_porcento = False
                self.alerta_marco_anos = None
        else:
            self.percentual_atingimento = None
            self.alerta_abaixo_80_porcento = False
            self.alerta_marco_anos = None
        return self


# ── Dimensão Baseline ──────────────────────────────────────────────────────


class DimensaoBaselineBase(BaseModel):
    """Atributos do diagnóstico inicial (baseline 0-100) por IES."""

    ies: str = Field(..., description="Sigla da IES")
    label: str | None = Field(None, description="Rótulo da dimensão")
    vals: list[int] | None = Field(None, description="Valores base de cada subdimensão (0-100)")
    ordem: int | None = Field(None, description="Posição de exibição")


class DimensaoBaselineCreate(DimensaoBaselineBase):
    """Payload para criação de um registro de baseline."""

    pass


class DimensaoBaselineUpdate(BaseModel):
    """Campos permitidos para atualização parcial do baseline."""

    label: str | None = None
    vals: list[int] | None = None
    ordem: int | None = None


class DimensaoBaselineItemBase(BaseModel):
    """Item normalizado de linha de base (2017–2024) por IES e dimensão/subdimensão."""

    ies: str = Field(..., min_length=1, description="Sigla da IES")
    dimensao: int = Field(..., ge=1, le=7, description="Número da dimensão (1 a 7)")
    subdimensao_codigo: str = Field(..., min_length=1, max_length=64)
    ano_referencia: int | None = Field(None, ge=2017, le=2024)
    valor: float | None = None
    unidade: str | None = Field(None, max_length=16)
    fonte: str | None = Field("manual", max_length=64)
    arquivo_id: UUID | None = None

    @field_validator("fonte", mode="before")
    @classmethod
    def _normalizar_fonte(cls, v: Any) -> str | None:
        if v is None or (isinstance(v, str) and not v.strip()):
            return "manual"
        limpo = str(v).strip().lower()
        permitidas = {
            "manual",
            "sucupira",
            "plataforma_sucupira",
            "ies",
            "dimensao_baseline_legado",
            "outro",
        }
        if limpo not in permitidas:
            raise ValueError(f"Fonte '{v}' inválida. Valores permitidos: {sorted(permitidas)}.")
        return limpo


class DimensaoBaselineItemCreate(DimensaoBaselineItemBase):
    pass


class DimensaoBaselineItemUpdate(BaseModel):
    ies: str | None = None
    dimensao: int | None = Field(None, ge=1, le=7)
    subdimensao_codigo: str | None = Field(None, max_length=64)
    ano_referencia: int | None = Field(None, ge=2017, le=2024)
    valor: float | None = None
    unidade: str | None = Field(None, max_length=16)
    fonte: str | None = Field(None, max_length=64)
    arquivo_id: UUID | None = None


class DimensaoBaselineItemResponse(DimensaoBaselineItemBase):
    id: UUID
    rede_id: str | None = None

    model_config = ConfigDict(from_attributes=True)


class DimensaoBaselineResponse(DimensaoBaselineBase):
    """Retorno completo do baseline persistido."""

    id: UUID
    rede_id: str

    model_config = ConfigDict(from_attributes=True)


class DefinirMetaPayload(BaseModel):
    """Payload para definir a meta de um indicador existente."""

    meta: float = Field(..., ge=0, le=1_000_000_000, description="Valor da meta a definir")
    justificativa: str = Field(
        ..., min_length=10, description="Justificativa fundamentada para a alteração da meta"
    )


class CoberturaIesItem(BaseModel):
    """Totais agregados por IES a partir de vw_cobertura_beneficiarios_ies (K-02 / item 14.5)."""

    instituicao_id: str
    bolsas: int = 0
    missoes: int = 0
    beneficiarios_distintos: int = 0
    bolsas_in: int = 0
    bolsas_out: int = 0
    missoes_in: int = 0
    missoes_out: int = 0
    total_acoes: int = 0


class CoberturaDistribuicaoEquitativaResponse(BaseModel):
    """Cobertura equitativa de beneficiários em missões e bolsas por IES (FIN-009 / item 14.5)."""

    rede_id: str
    ies_sem_beneficiario_missao: list[str] = Field(default_factory=list)
    ies_sem_beneficiario_bolsa: list[str] = Field(default_factory=list)
    temas_com_ies_descoberta: list[dict] = Field(default_factory=list)
    atende_item_14_5: bool = False
    por_ies: list[CoberturaIesItem] = Field(default_factory=list)


class CumprimentoMetasTemaItem(BaseModel):
    """Recorte de cumprimento de metas por Tema Estratégico (M-01 / Edital 27.3)."""

    tema_nome: str
    metas_estipuladas: int = 0
    metas_cumpridas: int = 0
    percentual: float = 0.0
    atende_80_porcento: bool = False


class CumprimentoMetasMarcoResponse(BaseModel):
    """Cumprimento de metas por marco avaliativo (MET-001 / item 27.3)."""

    rede_id: str
    marco: str
    tema_id: UUID | str | None = None
    metas_estipuladas: int
    metas_cumpridas: int
    percentual_global: float
    atende_80_porcento: bool
    metas_nao_cumpridas: list[dict] = Field(default_factory=list)
    justificativa_obrigatoria: bool = False
    por_tema: list[CumprimentoMetasTemaItem] = Field(default_factory=list)
    alerta_preventivo_ano_2: str | None = None


# ── Passo 2.9 — Tipagem dos retornos analíticos (MET-003, DIM-004, ARQ-004) ──


class FiltrosAplicados(BaseModel):
    ies: str | None = None
    tema_id: UUID | str | None = None
    ano: int | None = None


class ContagemMarco(BaseModel):
    total_com_meta: int = 0
    abaixo_80: int = 0


class IndicadorEmAlertaItem(BaseModel):
    id: str
    dim: int | None = None
    nome: str | None = None
    label: str | None = None
    valor: float = 0.0
    meta: float = 0.0
    percentual_atingimento: float = 0.0
    plano_acao_id: str | None = None
    tema_id: UUID | str | None = None
    marco_ano_avaliacao: str | None = None
    alerta_abaixo_80_porcento: bool = True
    alerta_marco_anos: str | None = None


class ResumoAlertasMetasResponse(BaseModel):
    """Conformidade com a regra de 80% nos marcos de 2 e 5 anos (item 27.3)."""

    rede_id: str
    total_indicadores: int
    total_com_meta: int
    total_abaixo_80: int
    percentual_conformidade: float
    por_marco: dict[str, ContagemMarco] = Field(default_factory=dict)
    indicadores_em_alerta: list[IndicadorEmAlertaItem] = Field(default_factory=list)
    alerta_preventivo_ano_2: str | None = None


class AssimetriaRegionalItem(BaseModel):
    rede_id: str
    ies: str
    papel: str | None = None
    regiao: str | None = None
    uf: str | None = None
    media_baseline_2017_2024: float = 0.0
    total_producoes: int = 0
    total_bolsas_mobilidade: int = 0
    total_acordos: int = 0
    media_atingimento_metas: float = 0.0
    delta_evolucao_baseline: float = 0.0


class ConsolidadoTemaItem(BaseModel):
    rede_id: str
    tema_id: UUID | str | None = None
    tema_nome: str
    numero: int | None = None
    total_acoes: int = 0
    progresso_medio_acoes: float = 0.0
    orcamento_aprovado: float = 0.0
    orcamento_executado: float = 0.0
    total_producoes: int = 0
    total_destaques: int = 0
    total_bolsas_mobilidade: int = 0
    total_acordos_cooperacao: int = 0
    total_entregas_impacto: int = 0


class DimensoesAnexoIII(BaseModel):
    """As 7 dimensões obrigatórias do Anexo III — todas exigidas no contrato (DIM-004)."""

    D1_governanca: dict[str, int]
    D2_cooperacao: dict[str, int]
    D3_curriculo_ioc: dict[str, int]
    D4_em_casa_iah: dict[str, int]
    D5_mobilidade: dict[str, int]
    D6_producao_intelectual: dict[str, int]
    D7_setor_nao_academico: dict[str, int]


class ResumoDimensoesResponse(BaseModel):
    rede_id: str
    filtros: FiltrosAplicados
    dimensoes: DimensoesAnexoIII
    regra_80_porcento: ResumoAlertasMetasResponse


class PainelConsolidadoResponse(BaseModel):
    rede_id: str
    filtros: FiltrosAplicados
    financeiro: dict
    contrapartidas_gaia: dict | list | None = None
    metas_80: ResumoAlertasMetasResponse
    por_tema: list[ConsolidadoTemaItem] = Field(default_factory=list)
    assimetrias_regionais: list[AssimetriaRegionalItem] = Field(default_factory=list)
    dimensoes: DimensoesAnexoIII


class AgregadoOdsPoliticaItem(BaseModel):
    codigo: str
    total_temas: int = 0
    total_acoes: int = 0
    progresso_medio: float = 0.0


class AgregadoOdsPoliticaResponse(BaseModel):
    rede_id: str
    eixo: str
    itens: list[AgregadoOdsPoliticaItem] = Field(default_factory=list)
