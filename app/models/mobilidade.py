# -*- coding: utf-8 -*-
"""
mobilidade.py — Modelos da Dimensão 5: Mobilidade Acadêmica Internacional e Missões de Trabalho.
"""

import uuid

from sqlalchemy import (
    Boolean,
    CheckConstraint,
    Column,
    Date,
    DateTime,
    ForeignKey,
    Integer,
    Numeric,
    String,
    Text,
    text,
)
from sqlalchemy.dialects.postgresql import UUID

from app.models.base import Base, agora_utc


class DiagnosticoMobilidade(Base):
    """Diagnóstico agregado de mobilidade (linha de base 2017-2024) sem dados nominais."""

    __tablename__ = "diagnostico_mobilidade"
    __table_args__ = (
        CheckConstraint(
            "continente IN ('AFRICA', 'AMERICA_NORTE', 'AMERICA_LATINA_CARIBE', 'ASIA', 'EUROPA', 'OCEANIA')",
            name="ck_diagnostico_mobilidade_continente",
        ),
        CheckConstraint("tipo_fluxo IN ('IN', 'OUT')", name="ck_diagnostico_mobilidade_tipo_fluxo"),
        CheckConstraint("qtd_bolsas >= 0", name="ck_diagnostico_mobilidade_qtd_bolsas"),
    )

    id = Column(
        UUID(as_uuid=True),
        primary_key=True,
        default=uuid.uuid4,
        server_default=text("gen_random_uuid()"),
    )
    rede_id = Column(String, ForeignKey("painel_config.rede_id"), nullable=False)
    instituicao_id = Column(String, nullable=False)
    continente = Column(
        String, nullable=False
    )  # AFRICA, AMERICA_NORTE, AMERICA_LATINA_CARIBE, ASIA, EUROPA, OCEANIA
    tipo_fluxo = Column(String, nullable=False)  # IN, OUT
    modalidade = Column(String, nullable=False)
    qtd_bolsas = Column(Integer, nullable=False, default=0)
    ano_referencia = Column(Integer, nullable=True)
    tema_id = Column(String, nullable=True)
    categoria_beneficiario = Column(String, nullable=True)
    agencia_fomento = Column(String, nullable=True)
    com_acordo = Column(Boolean, nullable=True)
    arquivo_id = Column(UUID(as_uuid=True), ForeignKey("arquivos.id", ondelete="SET NULL"), nullable=True)
    criado_em = Column(DateTime, default=agora_utc)
    atualizado_em = Column(DateTime, default=agora_utc, onupdate=agora_utc)


class BolsaMobilidade(Base):
    """Execução e planejamento de bolsas futuras (Dimensão 5 - Mobilidade, Modelo Híbrido)."""

    __tablename__ = "bolsas_mobilidade"
    __table_args__ = (
        CheckConstraint("tipo_fluxo IN ('IN', 'OUT')", name="ck_bolsas_mobilidade_tipo_fluxo"),
        CheckConstraint(
            "origem_registro IN ('SISTEMA_PEDIDOS', 'MANUAL_EXTERNO')",
            name="ck_bolsas_origem_registro",
        ),
    )

    id = Column(
        UUID(as_uuid=True),
        primary_key=True,
        default=uuid.uuid4,
        server_default=text("gen_random_uuid()"),
    )
    rede_id = Column(String, ForeignKey("painel_config.rede_id"), nullable=False)
    instituicao_id = Column(String, nullable=False)
    beneficiario_id = Column(String, nullable=True)
    beneficiario_nome = Column(String, nullable=True)
    modalidade = Column(String, nullable=False)
    duracao_meses = Column(Numeric, nullable=True)
    duracao_dias = Column(Integer, nullable=True)
    tipo_fluxo = Column(String, nullable=False)  # IN, OUT
    pais_destino = Column(String, nullable=True)
    pais_origem = Column(String, nullable=True)
    continente = Column(String, nullable=True)
    is_brics = Column(Boolean, default=False, nullable=False)
    com_acordo = Column(Boolean, default=False, nullable=False)
    acordo_id = Column(UUID(as_uuid=True), ForeignKey("acordos_cooperacao.id", ondelete="SET NULL"), nullable=True)
    categoria_beneficiario = Column(String, nullable=True)
    ppg_id = Column(String, nullable=True)
    fonte_recurso = Column(String, nullable=True)
    data_inicio = Column(Date, nullable=True)
    data_fim = Column(Date, nullable=True)
    status = Column(String, default="planejada")
    valor_mensal = Column(Numeric, nullable=True)
    tema_id = Column(String, nullable=True)
    projeto_id = Column(String, nullable=True)
    ano = Column(Integer, nullable=True)
    arquivo_id = Column(UUID(as_uuid=True), ForeignKey("arquivos.id", ondelete="SET NULL"), nullable=True)
    origem_registro = Column(
        String, default="MANUAL_EXTERNO", nullable=False
    )  # SISTEMA_PEDIDOS, MANUAL_EXTERNO
    criado_por = Column(String(255), nullable=True)
    atualizado_por = Column(String(255), nullable=True)
    criado_em = Column(DateTime, default=agora_utc)
    atualizado_em = Column(DateTime, default=agora_utc, onupdate=agora_utc)


class MissaoTrabalho(Base):
    """Missões de trabalho internacionais (Dimensão 5 - Mobilidade e Comitê Gestor)."""

    __tablename__ = "missoes_trabalho"
    __table_args__ = (
        CheckConstraint(
            "duracao_dias >= 7 AND duracao_dias <= 20", name="ck_missoes_trabalho_duracao_dias"
        ),
        CheckConstraint(
            "origem_registro IN ('SISTEMA_PEDIDOS', 'MANUAL_EXTERNO')",
            name="ck_missoes_origem_registro",
        ),
        CheckConstraint(
            "(CASE WHEN instituicao_id IS NOT NULL THEN 1 ELSE 0 END + "
            "CASE WHEN tema_id IS NOT NULL THEN 1 ELSE 0 END + "
            "CASE WHEN projeto_id IS NOT NULL THEN 1 ELSE 0 END) = 1",
            name="ck_missoes_trabalho_nivel_exclusivo",
        ),
    )

    id = Column(
        UUID(as_uuid=True),
        primary_key=True,
        default=uuid.uuid4,
        server_default=text("gen_random_uuid()"),
    )
    rede_id = Column(String, ForeignKey("painel_config.rede_id"), nullable=False)
    titulo = Column(String, nullable=False)
    descricao = Column(Text, nullable=True)
    membro_nome = Column(String, nullable=True)
    pais_destino = Column(String, nullable=False)
    duracao_dias = Column(Integer, nullable=False)  # obrigatório entre 7 e 20 dias
    auxilio_deslocamento = Column(Boolean, default=False, nullable=False)
    seguro_viagem = Column(Boolean, default=False, nullable=False)
    instituicao_id = Column(String, nullable=True)  # Comitê Gestor / IES
    tema_id = Column(String, nullable=True)  # Nível Tema
    projeto_id = Column(String, nullable=True)  # Nível Projeto
    data_inicio = Column(Date, nullable=True)
    data_fim = Column(Date, nullable=True)
    valor_total = Column(Numeric, nullable=True)
    categoria_membro = Column(String, nullable=True)
    tipo_missao = Column(String, nullable=True)
    com_acordo = Column(Boolean, default=False, nullable=False)
    acordo_id = Column(UUID(as_uuid=True), ForeignKey("acordos_cooperacao.id", ondelete="SET NULL"), nullable=True)
    valor_passagens = Column(Numeric(14, 2), nullable=True)
    valor_diarias = Column(Numeric(14, 2), nullable=True)
    valor_seguro = Column(Numeric(14, 2), nullable=True)
    ano = Column(Integer, nullable=True)
    arquivo_id = Column(UUID(as_uuid=True), ForeignKey("arquivos.id", ondelete="SET NULL"), nullable=True)
    origem_registro = Column(
        String, default="MANUAL_EXTERNO", nullable=False
    )  # SISTEMA_PEDIDOS, MANUAL_EXTERNO
    criado_por = Column(String(255), nullable=True)
    atualizado_por = Column(String(255), nullable=True)
    criado_em = Column(DateTime, default=agora_utc)
    atualizado_em = Column(DateTime, default=agora_utc, onupdate=agora_utc)


# Aliases semânticos
Bolsa = BolsaMobilidade
Missao = MissaoTrabalho


__all__ = [
    "DiagnosticoMobilidade",
    "BolsaMobilidade",
    "Bolsa",
    "MissaoTrabalho",
    "Missao",
]
