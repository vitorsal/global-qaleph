# -*- coding: utf-8 -*-
"""
indicadores.py — Schemas Pydantic para Dimensões, Indicadores e Baselines do Anexo III CAPES.
"""

from typing import Optional, List
from datetime import date
from uuid import UUID
from pydantic import BaseModel, ConfigDict, Field, model_validator


# ── Dimensão Indicador ─────────────────────────────────────────────────────

class DimensaoIndicadorBase(BaseModel):
    """Atributos de um indicador das 7 Dimensões CAPES."""
    dim: int = Field(..., description="Número da dimensão (1-7)")
    nome: str = Field(..., description="Nome do indicador")
    valor: Optional[float] = Field(None, description="Valor apurado atual")
    meta: Optional[float] = Field(None, description="Meta definida para o indicador")
    label: Optional[str] = Field(None, description="Rótulo curto para exibição")
    ies: Optional[str] = Field(None, description="Sigla da IES (None = indicador da rede)")
    ppg: Optional[str] = Field(None, description="Código do PPG quando aplicável")
    data_inicio: Optional[date] = None
    atualizado_por: Optional[str] = None
    fonte_auto: Optional[str] = Field(None, description="Coletor automático de origem")
    tipo: Optional[str] = Field(None, description="'quantitativo', 'qualitativo', 'binario'")
    unidade: Optional[str] = Field(None, description="'%', 'unidades', 'R$', etc.")
    proxima: Optional[date] = Field(None, description="Próxima data de apuração")
    observacao: Optional[str] = None
    periodo_referencia: Optional[str] = None
    plano_acao_id: Optional[UUID] = None
    tema_id: Optional[str] = None
    marco_ano_avaliacao: Optional[str] = None
    plano_acao_id: Optional[UUID] = Field(None, description="Vínculo com ação do Plano de Ação")
    tema_id: Optional[str] = Field(None, description="Vínculo com Tema Estratégico")
    marco_ano_avaliacao: Optional[str] = Field(
        None, description="Marco CAPES: 'ano_2_intermediario' ou 'ano_5_final'"
    )


class DimensaoIndicadorCreate(DimensaoIndicadorBase):
    """Payload para criação de um indicador."""
    pass


class DimensaoIndicadorUpdate(BaseModel):
    """Campos permitidos para atualização parcial de um indicador."""
    valor: Optional[float] = None
    meta: Optional[float] = None
    label: Optional[str] = None
    ies: Optional[str] = None
    ppg: Optional[str] = None
    atualizado_por: Optional[str] = None
    fonte_auto: Optional[str] = None
    tipo: Optional[str] = None
    unidade: Optional[str] = None
    proxima: Optional[date] = None
    observacao: Optional[str] = None
    periodo_referencia: Optional[str] = None
    plano_acao_id: Optional[UUID] = None
    tema_id: Optional[str] = None
    marco_ano_avaliacao: Optional[str] = None
    plano_acao_id: Optional[UUID] = Field(None, description="Vínculo com ação do Plano de Ação")
    tema_id: Optional[str] = Field(None, description="Vínculo com Tema Estratégico")
    marco_ano_avaliacao: Optional[str] = Field(
        None, description="Marco CAPES: 'ano_2_intermediario' ou 'ano_5_final'"
    )


class DimensaoIndicadorResponse(DimensaoIndicadorBase):
    """Retorno completo do indicador persistido com cálculo de atingimento de meta e alerta de 80%."""
    id: UUID
    rede_id: str
    atualizado_em: Optional[date] = None
    percentual_atingimento: Optional[float] = Field(None, description="Percentual de cumprimento da meta (executado / meta * 100)")
    alerta_abaixo_80_porcento: bool = Field(False, description="Alerta se a execução estiver abaixo de 80% nos marcos de 2 e 5 anos")
    alerta_marco_anos: Optional[str] = Field(None, description="Mensagem de alerta para os marcos de 2 e 5 anos do edital CAPES")

    model_config = ConfigDict(from_attributes=True)

    @model_validator(mode="after")
    def calcular_metricas_meta(self):
        if self.meta is not None and self.meta > 0:
            val = self.valor if self.valor is not None else 0.0
            pct = round((val / self.meta) * 100.0, 2)
            self.percentual_atingimento = pct
            if pct < 80.0:
                self.alerta_abaixo_80_porcento = True
                self.alerta_marco_anos = (
                    f"Alerta: Atingimento em {pct}%, abaixo do limiar de 80% exigido nos marcos de 2 anos e 5 anos."
                )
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
    label: Optional[str] = Field(None, description="Rótulo da dimensão")
    vals: Optional[List[int]] = Field(None, description="Valores base de cada subdimensão (0-100)")
    ordem: Optional[int] = Field(None, description="Posição de exibição")


class DimensaoBaselineCreate(DimensaoBaselineBase):
    """Payload para criação de um registro de baseline."""
    pass


class DimensaoBaselineUpdate(BaseModel):
    """Campos permitidos para atualização parcial do baseline."""
    label: Optional[str] = None
    vals: Optional[List[int]] = None
    ordem: Optional[int] = None


class DimensaoBaselineResponse(DimensaoBaselineBase):
    """Retorno completo do baseline persistido."""
    id: UUID
    rede_id: str

    model_config = ConfigDict(from_attributes=True)


class DefinirMetaPayload(BaseModel):
    """Payload para definir a meta de um indicador existente."""
    meta: float = Field(..., ge=0, le=1_000_000_000, description="Valor da meta a definir")
    justificativa: str = Field(..., min_length=10, description="Justificativa fundamentada para a alteração da meta")
