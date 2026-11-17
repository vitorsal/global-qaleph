# -*- coding: utf-8 -*-
"""
db — Módulo de banco de dados e persistência do QAleph Global.
Centraliza a infraestrutura de conexão, sessões e migrações do Alembic.
"""

from app.core.database import Base, SessionLocal, engine, get_db
import app.db.session  # noqa: F401 - garante registro do listener before_flush

__all__ = ["Base", "SessionLocal", "engine", "get_db"]

