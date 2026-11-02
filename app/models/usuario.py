# -*- coding: utf-8 -*-
"""
usuario.py — Modelo de Usuários autenticados via Google OAuth nativo.
"""

import uuid

from sqlalchemy import Boolean, Column, DateTime, String, text
from sqlalchemy.dialects.postgresql import UUID

from app.models.base import Base, agora_utc


class Usuario(Base):
    """Usuários autenticados via Google OAuth nativo."""

    __tablename__ = "usuarios"

    id = Column(
        UUID(as_uuid=True),
        primary_key=True,
        default=uuid.uuid4,
        server_default=text("gen_random_uuid()"),
    )
    google_id = Column(String, nullable=True)
    email = Column(String, unique=True, nullable=False, index=True)
    nome = Column(String, nullable=True)
    foto = Column(String, nullable=True)
    plataforma = Column(Boolean, default=False)
    criado_em = Column(DateTime, default=agora_utc)
    atualizado_em = Column(DateTime, default=agora_utc)


__all__ = ["Usuario"]
