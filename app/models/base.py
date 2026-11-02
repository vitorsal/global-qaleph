# -*- coding: utf-8 -*-
"""
base.py — Declarative Base do SQLAlchemy e utilitários de modelo.
"""

from datetime import UTC, datetime

from app.core.database import Base


def agora_utc():
    """Retorna datetime ciente de fuso em UTC (compatível com Python 3.12+)."""
    return datetime.now(UTC)


__all__ = ["Base", "agora_utc"]
