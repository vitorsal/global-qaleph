# -*- coding: utf-8 -*-
"""
database.py — Configuração de conexão com o banco de dados PostgreSQL via SQLAlchemy 2.0.
Fornece a engine, a fábrica de sessões SessionLocal e a dependência get_db().
"""

from typing import Generator
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker, declarative_base, Session
from automacao.core.config import settings

# Normalização de URL para garantir driver psycopg3
db_url = settings.DATABASE_URL
if db_url.startswith("postgresql://"):
    db_url = db_url.replace("postgresql://", "postgresql+psycopg://", 1)

# Criação da Engine SQLAlchemy 2.0
engine = create_engine(
    db_url,
    pool_pre_ping=True,
    pool_size=10,
    max_overflow=20,
    future=True
)

# Fábrica de sessões síncronas
SessionLocal = sessionmaker(
    bind=engine,
    autocommit=False,
    autoflush=False,
    expire_on_commit=False,
    future=True
)

Base = declarative_base()


def get_db() -> Generator[Session, None, None]:
    """
    Dependência FastAPI que injeta uma sessão do banco de dados na rota
    e garante seu fechamento ao término da requisição.
    """
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()

