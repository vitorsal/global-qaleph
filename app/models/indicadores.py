# -*- coding: utf-8 -*-
"""
indicadores.py — Modelos de Indicadores e Linhas de Base das 7 Dimensões do Anexo III da CAPES.
"""

import uuid

from sqlalchemy import (
    CheckConstraint,
    Column,
    Date,
    DateTime,
    ForeignKey,
    Integer,
    Numeric,
    String,
    Text,
    UniqueConstraint,
    text,
)
from sqlalchemy.dialects.postgresql import ARRAY, UUID

from app.models.base import Base, agora_utc


class DimensaoIndicador(Base):
    """Indicadores das 7 Dimensões do Anexo III da CAPES."""

    __tablename__ = "dimensao_indicador"
    __table_args__ = (
        CheckConstraint(
            "fase_projeto IS NULL OR fase_projeto IN ('DIAGNOSTICO_2017_2024', 'EXECUCAO_VIGENCIA')",
            name="ck_dimensao_indicador_fase",
        ),
        CheckConstraint(
            "tipo IS NULL OR tipo IN ('quantitativo', 'qualitativo', 'binario')",
            name="ck_dimensao_indicador_tipo",
        ),
        CheckConstraint(
            "dim BETWEEN 1 AND 7",
            name="ck_dimensao_indicador_dim",
        ),
        CheckConstraint(
            "marco_ano_avaliacao IS NULL OR marco_ano_avaliacao IN ('ano_1','ano_2_intermediario','ano_3','ano_5_final')",
            name="ck_dimensao_indicador_marco",
        ),
        CheckConstraint(
            "ano_referencia IS NULL OR ano_referencia BETWEEN 2017 AND 2031",
            name="ck_dimensao_indicador_ano_ref",
        ),
    )

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    rede_id = Column(String, ForeignKey("painel_config.rede_id"), nullable=False)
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
    plano_acao_id = Column(
        UUID(as_uuid=True), ForeignKey("plano_acao.id", ondelete="CASCADE"), nullable=True
    )
    tema_id = Column(String, nullable=True)
    marco_ano_avaliacao = Column(String, nullable=True)
    ano_referencia = Column(Integer, nullable=True)
    arquivo_id = Column(
        UUID(as_uuid=True), ForeignKey("arquivos.id", ondelete="SET NULL"), nullable=True
    )
    fase_projeto = Column(String(32), nullable=True)
    situacao_atual_qualitativa = Column(String(64), nullable=True)
    meta_intermediaria_texto = Column(Text, nullable=True)
    meta_final_texto = Column(Text, nullable=True)

    # Indicadores calculados (coletor dimensoes_calcular)
    chave = Column(String(128), nullable=True)
    formula = Column(Text, nullable=True)
    limitacao = Column(Text, nullable=True)
    calculado_em = Column(DateTime(timezone=True), nullable=True)
    valor_mudou_em = Column(DateTime(timezone=True), nullable=True)


class DimensaoBaselineItem(Base):
    """Itens de linha de base por dimensão e subdimensão (2017-2024)."""

    __tablename__ = "dimensao_baseline_item"
    __table_args__ = (
        UniqueConstraint(
            "rede_id",
            "ies",
            "dimensao",
            "subdimensao_codigo",
            "ano_referencia",
            name="uq_dim_baseline_item",
        ),
        CheckConstraint("dimensao BETWEEN 1 AND 7", name="ck_dim_baseline_item_dimensao"),
        CheckConstraint(
            "ano_referencia IS NULL OR ano_referencia BETWEEN 2017 AND 2024",
            name="ck_dim_baseline_item_ano",
        ),
    )

    id = Column(
        UUID(as_uuid=True),
        primary_key=True,
        default=uuid.uuid4,
        server_default=text("gen_random_uuid()"),
    )
    rede_id = Column(
        String, ForeignKey("painel_config.rede_id", ondelete="CASCADE"), nullable=False
    )
    ies = Column(String, nullable=False)
    dimensao = Column(Integer, nullable=False)
    subdimensao_codigo = Column(String(64), nullable=False)
    ano_referencia = Column(Integer, nullable=True)
    valor = Column(Numeric, nullable=True)
    unidade = Column(String(16), nullable=True)
    fonte = Column(String(64), nullable=True)
    arquivo_id = Column(
        UUID(as_uuid=True), ForeignKey("arquivos.id", ondelete="SET NULL"), nullable=True
    )
    criado_em = Column(DateTime(timezone=True), default=agora_utc, server_default=text("now()"))


class DimensaoBaseline(Base):
    """DEPRECATED (M4 / DIM-12): tabela migrada para dimensao_baseline_item."""

    __tablename__ = "dimensao_baseline"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    rede_id = Column(String, ForeignKey("painel_config.rede_id"), nullable=False)
    ies = Column(String, nullable=False)
    label = Column(String)
    vals = Column(ARRAY(Integer))
    ordem = Column(Integer)


__all__ = [
    "DimensaoIndicador",
    "DimensaoBaselineItem",
    "DimensaoBaseline",
]
