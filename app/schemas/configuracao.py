# -*- coding: utf-8 -*-
"""
configuracao.py — Schemas Pydantic para configuração do painel da rede (PainelConfig).
"""

from datetime import date
import re
from typing import Any, Dict, Optional

from pydantic import BaseModel, ConfigDict, Field, field_validator


def _normalizar_data_vigencia(valor: Any) -> Any:
    """Aceita `date`, `AAAA-MM-DD`, `AAAA-MM` (normalizado para dia 01) ou vazio (`None`)."""
    if valor is None or isinstance(valor, date):
        return valor
    if isinstance(valor, str):
        texto = valor.strip()
        if not texto:
            return None
        if re.fullmatch(r"\d{4}-\d{2}", texto):
            return f"{texto}-01"
        return texto
    return valor


class PainelConfigBase(BaseModel):
    """Atributos do cabeçalho e configuração da rede."""

    rede_nome: Optional[str] = Field(None, description="Nome da rede por extenso")
    periodo_inicio: Optional[date] = Field(
        None, description="Início da vigência (AAAA-MM ou AAAA-MM-DD)"
    )
    periodo_fim: Optional[date] = Field(
        None, description="Fim da vigência (AAAA-MM ou AAAA-MM-DD)"
    )
    tecnico_capes: Optional[Dict[str, Any]] = Field(
        None, description="Dados do técnico CAPES vinculado"
    )
    data_assinatura_termo_outorga: Optional[date] = Field(
        None, description="Data de assinatura do Termo de Outorga"
    )
    data_ata_primeira_reuniao: Optional[date] = Field(
        None, description="Data da ata da primeira reunião do Comitê Gestor"
    )

    @field_validator("periodo_inicio", "periodo_fim", mode="before")
    @classmethod
    def validar_datas_vigencia(cls, v: Any) -> Any:
        return _normalizar_data_vigencia(v)


class PainelConfigUpdate(BaseModel):
    """Campos permitidos para atualização parcial da configuração."""

    rede_nome: Optional[str] = None
    periodo_inicio: Optional[date] = None
    periodo_fim: Optional[date] = None
    tecnico_capes: Optional[Dict[str, Any]] = None
    data_assinatura_termo_outorga: Optional[date] = None
    data_ata_primeira_reuniao: Optional[date] = None

    @field_validator("periodo_inicio", "periodo_fim", mode="before")
    @classmethod
    def validar_datas_vigencia(cls, v: Any) -> Any:
        return _normalizar_data_vigencia(v)


class PainelConfigResponse(PainelConfigBase):
    """Retorno completo da configuração do painel da rede."""

    rede_id: str
    atualizado_em: Optional[date] = None

    model_config = ConfigDict(from_attributes=True)
