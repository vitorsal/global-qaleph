# -*- coding: utf-8 -*-
"""
db — Módulo de banco de dados e persistência do QAleph Global.
Centraliza a infraestrutura de conexão, sessões e migrações do Alembic.
"""

from automacao.core.database import Base, SessionLocal, engine, get_db

__all__ = ["Base", "SessionLocal", "engine", "get_db"]

