# -*- coding: utf-8 -*-
"""
relatorios.py — Modelos de Peças e Relatórios de Prestação de Contas (Edital CAPES-Global.edu).
"""

import uuid

from sqlalchemy import (
    CheckConstraint,
    Column,
    Date,
    DateTime,
    Float,
    ForeignKey,
    Integer,
    String,
    Text,
    text,
)
from sqlalchemy.dialects.postgresql import JSONB, UUID

from app.models.base import Base, agora_utc


class RelatorioPrestacaoContas(Base):
    """Peças e relatórios de prestação de contas do Edital CAPES-Global.edu."""

    __tablename__ = "relatorios_prestacao_contas"
    __table_args__ = (
        CheckConstraint(
            "tipo_relatorio IN ('PRESTACAO_CONTAS_ANUAL', 'PRESTACAO_CONTAS_FINAL', 'PRESTACAO_CONTAS_FINANCEIRA', 'RELATORIO_ANUAL_MONITORAMENTO', 'AVALIACAO_INTERMEDIARIA', 'AVALIACAO_FINAL', 'INDICADORES_EVOLUCAO')",
            name="ck_relatorios_tipo",
        ),
        CheckConstraint(
            "status IN ('PENDENTE', 'EM_PREENCHIMENTO', 'CONCLUIDO', 'ENVIADO', 'APROVADO')",
            name="ck_relatorios_status",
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
    ies = Column(String, nullable=True)
    tema_id = Column(UUID(as_uuid=True), ForeignKey("tema.id", ondelete="SET NULL"), nullable=True)
    tipo_relatorio = Column(String, nullable=False)
    ano_referencia = Column(Integer, nullable=True)
    titulo = Column(String, nullable=True)
    prazo_limite = Column(Date, nullable=True)
    status = Column(String, default="PENDENTE", nullable=False)
    conteudo = Column(JSONB, nullable=False, default=dict)
    percentual_completude = Column(Float, default=0.0, nullable=False)
    campos_preenchidos = Column(Integer, default=0, nullable=False)
    campos_totais = Column(Integer, default=0, nullable=False)
    arquivo_id = Column(
        UUID(as_uuid=True), ForeignKey("arquivos.id", ondelete="SET NULL"), nullable=True
    )
    criado_em = Column(DateTime, default=agora_utc)
    atualizado_em = Column(DateTime, default=agora_utc, onupdate=agora_utc)
    # Chave legível do fluxo de entrega (ex.: anual_2026)
    chave = Column(String(64), nullable=True)
    data_envio = Column(Date, nullable=True)
    protocolo_sei = Column(String(64), nullable=True)
    percentual_metas_cumpridas = Column(Float, nullable=True)
    justificativa_nao_execucao = Column(Text, nullable=True)
    parecer_capes = Column(Text, nullable=True)
    pendencias = Column(JSONB, nullable=True, default=list)


# Aliases semânticos
Relatorio = RelatorioPrestacaoContas


__all__ = [
    "RelatorioPrestacaoContas",
    "Relatorio",
]
