# -*- coding: utf-8 -*-
"""
casa.py — Modelos da Dimensão 4: Internacionalização em Casa (IaH).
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
    String,
    Text,
    text,
)
from sqlalchemy.dialects.postgresql import UUID

from app.models.base import Base, agora_utc


class EventoIaH(Base):
    """Eventos internacionais sediados no campus (Dimensão 4 - Internacionalização em Casa)."""

    __tablename__ = "eventos_iah"
    __table_args__ = (
        CheckConstraint(
            "tipo_evento IN ('seminario', 'congresso', 'conferencia', 'reuniao_rede', 'aula_magna', 'coloquio')",
            name="ck_eventos_iah_tipo_evento",
        ),
        CheckConstraint("publico_estimado >= 0", name="ck_eventos_iah_publico_estimado"),
        CheckConstraint(
            "publico_internacional >= 0 AND (publico_estimado = 0 OR publico_internacional <= publico_estimado)",
            name="ck_eventos_iah_publico_internacional",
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
    titulo = Column(String, nullable=False)
    tipo_evento = Column(
        String, nullable=False
    )  # seminario, congresso, conferencia, reuniao_rede, aula_magna, coloquio
    data_realizacao = Column(
        Date, nullable=False
    )  # essencial para o corte temporal 2017-2024 vs >=2026
    descricao = Column(Text, nullable=False)
    publico_estimado = Column(Integer, default=0, nullable=False)
    publico_internacional = Column(Integer, default=0, nullable=False)
    tema_id = Column(UUID(as_uuid=True), ForeignKey("tema.id", ondelete="SET NULL"), nullable=True)
    ano = Column(Integer, nullable=True)
    is_seminario_anual_rede = Column(
        Boolean, nullable=False, default=False, server_default=text("false")
    )
    arquivo_id = Column(
        UUID(as_uuid=True), ForeignKey("arquivos.id", ondelete="SET NULL"), nullable=True
    )
    criado_em = Column(DateTime, default=agora_utc)
    atualizado_em = Column(DateTime, default=agora_utc, onupdate=agora_utc)


class PresencaEstrangeiro(Base):
    """Presença de estrangeiros na instituição sem mobilidade formal (Dimensão 4 - IaH)."""

    __tablename__ = "presencas_estrangeiros"
    __table_args__ = (
        CheckConstraint(
            "categoria IN ('docente', 'pesquisador', 'tecnico', 'pos_graduando')",
            name="ck_presencas_estrangeiros_categoria",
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
    identificador = Column(String, nullable=True)  # matrícula, passaporte ou SIAPE
    nome = Column(String, nullable=False)
    categoria = Column(String, nullable=False)  # docente, pesquisador, tecnico, pos_graduando
    pais_origem = Column(String, nullable=False)
    tipo_vinculo = Column(
        String, nullable=False
    )  # contratado, pos_doc, matriculado, cooperacao_sem_bolsa, visitante_convidado, mobilidade_formal, outro
    is_mobilidade_formal = Column(
        Boolean, default=False, nullable=False
    )  # Excluído do cômputo da Dimensão 4
    data_inicio = Column(Date, nullable=False)  # corte temporal 2017-2024 vs >=2026
    data_fim = Column(Date, nullable=True)
    observacao = Column(Text, nullable=True)
    ppg_id = Column(String, nullable=True)
    tema_id = Column(UUID(as_uuid=True), ForeignKey("tema.id", ondelete="SET NULL"), nullable=True)
    ano = Column(Integer, nullable=True)
    arquivo_id = Column(
        UUID(as_uuid=True), ForeignKey("arquivos.id", ondelete="SET NULL"), nullable=True
    )
    criado_em = Column(DateTime, default=agora_utc)
    atualizado_em = Column(DateTime, default=agora_utc, onupdate=agora_utc)


__all__ = [
    "EventoIaH",
    "PresencaEstrangeiro",
]
