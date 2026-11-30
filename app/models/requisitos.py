# -*- coding: utf-8 -*-
"""
requisitos.py — Modelos para o módulo de fórum de revisão de Requisitos do Sistema.

Tabelas criadas exclusivamente para /requisitos/ — sem relação com as redes/membros.
"""

import uuid

from sqlalchemy import (
    CheckConstraint,
    Column,
    DateTime,
    ForeignKey,
    Index,
    String,
    Text,
    text,
)
from sqlalchemy.dialects.postgresql import UUID

from app.models.base import Base, agora_utc


STATUS_THREAD = ("aberta", "em_analise", "incorporada", "recusada")


class ReqThread(Base):
    """Thread de discussão ancorada num trecho ou seção de uma página de requisitos."""

    __tablename__ = "req_threads"
    __table_args__ = (
        Index("ix_req_threads_slug_status", "page_slug", "status"),
        CheckConstraint(
            "status IN ('aberta','em_analise','incorporada','recusada')",
            name="ck_req_threads_status",
        ),
    )

    id = Column(
        UUID(as_uuid=True),
        primary_key=True,
        default=uuid.uuid4,
        server_default=text("gen_random_uuid()"),
    )
    page_slug = Column(String(255), nullable=False)
    section_anchor = Column(String(255), nullable=True)
    # TextQuoteSelector W3C — ancoragem resiliente ao texto
    quote_exact = Column(Text, nullable=True)
    quote_prefix = Column(String(64), nullable=True)
    quote_suffix = Column(String(64), nullable=True)
    doc_version = Column(String(32), nullable=False, default="v1.0", server_default="v1.0")
    status = Column(
        String(32),
        nullable=False,
        default="aberta",
        server_default="aberta",
    )
    autor_email = Column(String(255), nullable=False)
    criado_em = Column(
        DateTime(timezone=True),
        nullable=False,
        default=agora_utc,
        server_default=text("now()"),
    )
    atualizado_em = Column(
        DateTime(timezone=True),
        nullable=False,
        default=agora_utc,
        server_default=text("now()"),
    )
    resolvido_por = Column(String(255), nullable=True)
    resolvido_em = Column(DateTime(timezone=True), nullable=True)


class ReqMensagem(Base):
    """Mensagem dentro de uma thread de requisitos."""

    __tablename__ = "req_mensagens"
    __table_args__ = (
        Index("ix_req_mensagens_thread_criado", "thread_id", "criado_em"),
    )

    id = Column(
        UUID(as_uuid=True),
        primary_key=True,
        default=uuid.uuid4,
        server_default=text("gen_random_uuid()"),
    )
    thread_id = Column(
        UUID(as_uuid=True),
        ForeignKey("req_threads.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    autor_email = Column(String(255), nullable=False)
    autor_nome = Column(String(255), nullable=True)
    # Snapshot do perfil no momento do comentário
    autor_perfil = Column(String(64), nullable=True)
    autor_ies = Column(String(64), nullable=True)
    corpo = Column(Text, nullable=False)
    criado_em = Column(
        DateTime(timezone=True),
        nullable=False,
        default=agora_utc,
        server_default=text("now()"),
    )
    editado_em = Column(DateTime(timezone=True), nullable=True)


__all__ = ["ReqThread", "ReqMensagem", "STATUS_THREAD"]
