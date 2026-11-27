# -*- coding: utf-8 -*-
"""
configuracao.py — Schemas Pydantic para configuração do painel da rede (PainelConfig).
"""

import re
from datetime import date
from typing import Any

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

    rede_nome: str | None = Field(None, description="Nome da rede por extenso")
    periodo_inicio: date | None = Field(
        None, description="Início da vigência (AAAA-MM ou AAAA-MM-DD)"
    )
    periodo_fim: date | None = Field(None, description="Fim da vigência (AAAA-MM ou AAAA-MM-DD)")
    # Onda 2.8 (Seção 3.4 item 5): o JSONB `painel_config.tecnico_capes` foi
    # removido; as duas colunas dedicadas, que já existiam no banco, passam a
    # ser os campos expostos — antes não havia como preenchê-las pela API.
    tecnico_capes_nome: str | None = Field(
        None, max_length=255, description="Nome do técnico CAPES vinculado à rede"
    )
    tecnico_capes_email: str | None = Field(
        None, max_length=255, description="E-mail do técnico CAPES vinculado à rede"
    )
    data_assinatura_termo_outorga: date | None = Field(
        None, description="Data de assinatura do Termo de Outorga"
    )
    data_ata_primeira_reuniao: date | None = Field(
        None, description="Data da ata da primeira reunião do Comitê Gestor"
    )

    @field_validator("periodo_inicio", "periodo_fim", mode="before")
    @classmethod
    def validar_datas_vigencia(cls, v: Any) -> Any:
        return _normalizar_data_vigencia(v)


class PainelConfigUpdate(BaseModel):
    """Campos permitidos para atualização parcial da configuração."""

    rede_nome: str | None = None
    periodo_inicio: date | None = None
    periodo_fim: date | None = None
    tecnico_capes_nome: str | None = Field(None, max_length=255)
    tecnico_capes_email: str | None = Field(None, max_length=255)
    data_assinatura_termo_outorga: date | None = None
    data_ata_primeira_reuniao: date | None = None

    @field_validator("periodo_inicio", "periodo_fim", mode="before")
    @classmethod
    def validar_datas_vigencia(cls, v: Any) -> Any:
        return _normalizar_data_vigencia(v)


class PainelConfigResponse(PainelConfigBase):
    """Retorno completo da configuração do painel da rede."""

    rede_id: str
    atualizado_em: date | None = None

    model_config = ConfigDict(from_attributes=True)

    @field_validator("atualizado_em", mode="before")
    @classmethod
    def normalizar_atualizado_em(cls, v: Any) -> Any:
        from datetime import datetime

        if isinstance(v, datetime):
            return v.date()
        return _normalizar_data_vigencia(v)
