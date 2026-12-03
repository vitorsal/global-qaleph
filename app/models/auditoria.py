# -*- coding: utf-8 -*-
"""
auditoria.py — Modelo relacional de trilha de auditoria de mutações (SEG-002).
"""

import uuid

from sqlalchemy import Column, DateTime, ForeignKey, String, Text, text
from sqlalchemy.dialects.postgresql import JSONB, UUID

from app.models.base import Base, agora_utc


class AuditoriaMutacao(Base):
    """Registro imutável de mutações (INSERT/UPDATE/DELETE) capturadas via SQLAlchemy before_flush."""

    __tablename__ = "auditoria_mutacao"

    id = Column(
        UUID(as_uuid=True),
        primary_key=True,
        default=uuid.uuid4,
        server_default=text("gen_random_uuid()"),
    )
    rede_id = Column(String, nullable=True, index=True)
    tabela = Column(String(64), nullable=False, index=True)
    registro_id = Column(String, nullable=True)
    operacao = Column(String(8), nullable=False)
    estado_anterior = Column(JSONB, nullable=True)
    estado_novo = Column(JSONB, nullable=True)
    motivo = Column(Text, nullable=True)
    usuario_id = Column(UUID(as_uuid=True), nullable=True)
    # 4.3: perfil ativo no momento da ação e IP de origem.
    papel = Column(String(64), nullable=True)
    ip = Column(String(45), nullable=True)
    ocorrido_em = Column(
        DateTime(timezone=True),
        nullable=False,
        default=agora_utc,
        server_default=text("now()"),
        index=True,
    )


class AuditoriaAcessoDados(Base):
    """Trilha de auditoria de acesso/leitura a dados pessoais (LGPD / SEG-001)."""

    __tablename__ = "auditoria_acesso_dados"

    id = Column(
        UUID(as_uuid=True),
        primary_key=True,
        default=uuid.uuid4,
        server_default=text("gen_random_uuid()"),
    )
    usuario_id = Column(
        UUID(as_uuid=True),
        ForeignKey("usuarios.id", ondelete="SET NULL"),
        nullable=True,
        index=True,
    )
    tabela = Column(String(64), nullable=False, index=True)
    registro_id = Column(String, nullable=True)
    operacao = Column(String(8), nullable=False, default="READ")
    rede_id = Column(String, nullable=True, index=True)
    papel = Column(String(64), nullable=True)
    ip = Column(String(45), nullable=True)
    ocorrido_em = Column(
        DateTime(timezone=True),
        nullable=False,
        default=agora_utc,
        server_default=text("now()"),
        index=True,
    )


__all__ = ["AuditoriaMutacao", "AuditoriaAcessoDados"]
