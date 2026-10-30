# -*- coding: utf-8 -*-
"""
indicadores.py — Schemas Pydantic para Dimensões, Indicadores e Baselines do Anexo III CAPES.
"""

from typing import Optional, List
from datetime import date
from uuid import UUID
from pydantic import BaseModel, ConfigDict, Field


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


class DimensaoIndicadorResponse(DimensaoIndicadorBase):
    """Retorno completo do indicador persistido."""
    id: UUID
    rede_id: str
    atualizado_em: Optional[date] = None

    model_config = ConfigDict(from_attributes=True)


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
