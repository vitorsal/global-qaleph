# -*- coding: utf-8 -*-
"""
usuario.py — Modelo de Usuários autenticados via Google OAuth nativo.
"""

import uuid
from datetime import datetime
from sqlalchemy import Column, String, Boolean, DateTime, text
from sqlalchemy.dialects.postgresql import UUID

from automacao.models.base import Base


class Usuario(Base):
    """Usuários autenticados via Google OAuth nativo."""
    __tablename__ = 'usuarios'

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4, server_default=text("gen_random_uuid()"))
    google_id = Column(String, nullable=True)
    email = Column(String, unique=True, nullable=False, index=True)
    nome = Column(String, nullable=True)
    foto = Column(String, nullable=True)
    plataforma = Column(Boolean, default=False)
    criado_em = Column(DateTime, default=datetime.utcnow)
    atualizado_em = Column(DateTime, default=datetime.utcnow)


__all__ = ["Usuario"]
