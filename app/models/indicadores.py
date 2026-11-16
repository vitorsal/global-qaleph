# -*- coding: utf-8 -*-
"""
indicadores.py — Modelos de Indicadores e Linhas de Base das 7 Dimensões do Anexo III da CAPES.
"""

import uuid
from sqlalchemy import (
    Column,
    String,
    Integer,
    Numeric,
    Date,
    ForeignKey,
    Text,
)
from sqlalchemy.dialects.postgresql import ARRAY, UUID

from app.models.base import Base


class DimensaoIndicador(Base):
    """Indicadores das 7 Dimensões do Anexo III da CAPES."""
    __tablename__ = 'dimensao_indicador'

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    rede_id = Column(String, ForeignKey('painel_config.rede_id'), nullable=False)
    dim = Column(Integer)
    nome = Column(String)
    valor = Column(Numeric)
    meta = Column(Numeric)
    label = Column(String)
    ies = Column(String, nullable=True)
    ppg = Column(String, nullable=True)
    data_inicio = Column(Date)
    atualizado_em = Column(Date)
    atualizado_por = Column(String)
    fonte_auto = Column(String)
    tipo = Column(String)
    unidade = Column(String)
    proxima = Column(Date, nullable=True)
    observacao = Column(Text)
    periodo_referencia = Column(String)
    plano_acao_id = Column(UUID(as_uuid=True), ForeignKey('plano_acao.id', ondelete='CASCADE'), nullable=True)
    tema_id = Column(String, nullable=True)
    marco_ano_avaliacao = Column(String, nullable=True)


class DimensaoBaseline(Base):
    """Diagnóstico inicial das dimensões (baseline 0-100) por IES."""
    __tablename__ = 'dimensao_baseline'

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    rede_id = Column(String, ForeignKey('painel_config.rede_id'), nullable=False)
    ies = Column(String, nullable=False)
    label = Column(String)
    vals = Column(ARRAY(Integer))
    ordem = Column(Integer)


__all__ = [
    "DimensaoIndicador",
    "DimensaoBaseline",
]

