# -*- coding: utf-8 -*-
"""
orcamento.py — Modelo de Linhas Orçamentárias, fontes de recurso, rubricas e repasses.
"""

import uuid

from sqlalchemy import (
    Boolean,
    CheckConstraint,
    Column,
    DateTime,
    ForeignKey,
    Integer,
    Numeric,
    String,
    Text,
    text,
)
from sqlalchemy.dialects.postgresql import ARRAY, JSONB, UUID

from app.models.base import Base, agora_utc


class Orcamento(Base):
    """Linhas orçamentárias anuais por rubrica, fonte, tema e IES."""

    __tablename__ = "orcamento"
    __table_args__ = (
        CheckConstraint(
            "(CASE WHEN instituicao_id IS NOT NULL THEN 1 ELSE 0 END + "
            "CASE WHEN tema_id IS NOT NULL THEN 1 ELSE 0 END + "
            "CASE WHEN projeto_id IS NOT NULL THEN 1 ELSE 0 END) = 1",
            name="ck_orcamento_recurso_nivel_exclusivo",
        ),
    )

    id = Column(String, primary_key=True)
    rede_id = Column(String, ForeignKey("painel_config.rede_id"), nullable=False)
    escopo = Column(String)
    nome = Column(String)
    coordenador = Column(String, nullable=True)
    papel = Column(String, nullable=True)
    aprovado = Column(Numeric)
    executado = Column(Numeric)
    exercicio = Column(Integer)
    ano_exercicio = Column(Integer, nullable=True)
    fonte = Column(String)
    fonte_nome = Column(String)
    instrumento_repasse = Column(String)
    missao_parametros = Column(JSONB)
    natureza_despesa = Column(String)
    nivel = Column(String)
    instituicao_id = Column(String, nullable=True)
    tema_id = Column(String, nullable=True)
    projeto_id = Column(String, ForeignKey("projeto.id", ondelete="SET NULL"), nullable=True)
    rubrica = Column(String)
    solicitado = Column(Numeric)
    valor_empenhado = Column(Numeric)
    tema = Column(String, nullable=True)
    ies = Column(String, nullable=True)
    tipo_recurso_auxpe = Column(String, nullable=True)
    vedacao_verificada = Column(Boolean, default=False)
    arquivo_id = Column(UUID(as_uuid=True), ForeignKey("arquivos.id", ondelete="SET NULL"), nullable=True)
    criado_por = Column(String(255), nullable=True)
    atualizado_por = Column(String(255), nullable=True)


class Contrapartida(Base):
    """Contrapartidas institucionais ofertadas e comprovadas pelas IES da Rede."""

    __tablename__ = "contrapartidas"

    id = Column(
        UUID(as_uuid=True),
        primary_key=True,
        default=uuid.uuid4,
        server_default=text("gen_random_uuid()"),
    )
    rede_id = Column(String(64), ForeignKey("painel_config.rede_id"), nullable=False)
    ies = Column(String(64), nullable=False)
    tipo = Column(String(64), nullable=False)
    codigo_contrapartida = Column(String(64), nullable=True)
    descricao = Column(Text, nullable=False)
    valor_estimado = Column(Numeric(12, 2), nullable=False, default=0)
    exercicio = Column(Integer, nullable=False)
    responsavel = Column(String(255), nullable=True)
    status = Column(String(32), nullable=False, default="ofertada")
    comprovacao = Column(Text, nullable=True)
    arquivo_url = Column(String(500), nullable=True)
    tema_id = Column(String, nullable=True)
    arquivo_id = Column(UUID(as_uuid=True), ForeignKey("arquivos.id", ondelete="SET NULL"), nullable=True)
    criado_por = Column(String(255), nullable=True)
    atualizado_por = Column(String(255), nullable=True)
    criado_em = Column(DateTime(timezone=True), default=agora_utc)
    atualizado_em = Column(DateTime(timezone=True), default=agora_utc, onupdate=agora_utc)


class Fap(Base):
    """Aportes financeiros das Fundações de Amparo à Pesquisa (FAPs) às IES."""

    __tablename__ = "faps"

    id = Column(
        UUID(as_uuid=True),
        primary_key=True,
        default=uuid.uuid4,
        server_default=text("gen_random_uuid()"),
    )
    rede_id = Column(String(64), ForeignKey("painel_config.rede_id"), nullable=False)
    fap = Column(String(128), nullable=False)
    ies_beneficiaria = Column(String(64), nullable=False)
    itens_fomentados = Column(ARRAY(String), nullable=True)
    valor_estimado = Column(Numeric(12, 2), nullable=False, default=0)
    valor_repassado = Column(Numeric(12, 2), default=0)
    valor_executado = Column(Numeric(12, 2), default=0)
    exercicio = Column(Integer, nullable=False)
    status = Column(String(32), nullable=False, default="vigente")
    tema_id = Column(String, nullable=True)
    arquivo_id = Column(UUID(as_uuid=True), ForeignKey("arquivos.id", ondelete="SET NULL"), nullable=True)
    criado_por = Column(String(255), nullable=True)
    atualizado_por = Column(String(255), nullable=True)
    criado_em = Column(DateTime(timezone=True), default=agora_utc)
    atualizado_em = Column(DateTime(timezone=True), default=agora_utc, onupdate=agora_utc)


__all__ = ["Orcamento", "Contrapartida", "Fap"]
