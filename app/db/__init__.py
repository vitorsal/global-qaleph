# -*- coding: utf-8 -*-
"""
db — Módulo de banco de dados e persistência do QAleph Global.
Centraliza a infraestrutura de conexão, sessões e migrações do Alembic.
"""

import app.db.session  # noqa: F401 - garante registro do listener before_flush
from app.core.database import Base, SessionLocal, engine, get_db


__all__ = ["Base", "SessionLocal", "engine", "get_db"]
