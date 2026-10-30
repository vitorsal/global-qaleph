# -*- coding: utf-8 -*-
"""
configuracao.py — Schemas Pydantic para configuração do painel da rede (PainelConfig).
"""

from typing import Optional, Dict, Any
from datetime import date
from pydantic import BaseModel, ConfigDict, Field


class PainelConfigBase(BaseModel):
    """Atributos do cabeçalho e configuração da rede."""
    rede_nome: Optional[str] = Field(None, description="Nome da rede por extenso")
    periodo_inicio: Optional[str] = Field(None, description="Início da vigência (AAAA-MM ou AAAA-MM-DD)")
    periodo_fim: Optional[str] = Field(None, description="Fim da vigência (AAAA-MM ou AAAA-MM-DD)")
    tecnico_capes: Optional[Dict[str, Any]] = Field(None, description="Dados do técnico CAPES vinculado")
    data_assinatura_termo_outorga: Optional[date] = Field(None, description="Data de assinatura do Termo de Outorga")
    data_ata_primeira_reuniao: Optional[date] = Field(None, description="Data da ata da primeira reunião do Comitê Gestor")


class PainelConfigUpdate(BaseModel):
    """Campos permitidos para atualização parcial da configuração."""
    rede_nome: Optional[str] = None
    periodo_inicio: Optional[str] = None
    periodo_fim: Optional[str] = None
    tecnico_capes: Optional[Dict[str, Any]] = None
    data_assinatura_termo_outorga: Optional[date] = None
    data_ata_primeira_reuniao: Optional[date] = None


class PainelConfigResponse(PainelConfigBase):
    """Retorno completo da configuração do painel da rede."""
    rede_id: str
    atualizado_em: Optional[date] = None

    model_config = ConfigDict(from_attributes=True)
