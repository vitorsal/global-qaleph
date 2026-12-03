# -*- coding: utf-8 -*-
"""Conversão de valores vindos do JSON para o tipo de uma coluna SQLAlchemy.

Usada pelo CRUD genérico de coleções (`app.services.colecoes_relacionais_service`) e pelos
adaptadores do worker (`app.tasks.lib.adaptadores`). Fica em `app/models/` porque depende só
dos tipos de coluna e precisa ser importável pelas duas camadas.
"""

import re
import uuid
from datetime import date
from decimal import Decimal
from typing import Any

from sqlalchemy import Boolean, Date, DateTime, Integer, Numeric
from sqlalchemy.dialects.postgresql import UUID as PG_UUID


_UUID_EXTRACT_RE = re.compile(
    r"([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12})"
)


def extrair_uuid(valor: Any) -> uuid.UUID | None:
    if valor is None or valor == "":
        return None
    if isinstance(valor, uuid.UUID):
        return valor
    m = _UUID_EXTRACT_RE.search(str(valor).strip())
    if not m:
        return None
    try:
        return uuid.UUID(m.group(1))
    except ValueError:
        return None


def converter_para_coluna(col: Any, valor: Any) -> Any:
    if valor is None or valor == "":
        return None
    tipo = col.type
    if isinstance(tipo, PG_UUID):
        return extrair_uuid(valor)
    if isinstance(tipo, Boolean):
        if isinstance(valor, bool):
            return valor
        return str(valor).strip().lower() in ("true", "1", "sim", "yes", "s")
    if isinstance(tipo, Integer):
        try:
            return int(float(valor))
        except (TypeError, ValueError):
            return None
    if isinstance(tipo, Numeric):
        try:
            return Decimal(str(valor))
        except Exception:
            return None
    if isinstance(tipo, Date) and not isinstance(tipo, DateTime):
        if isinstance(valor, date):
            return valor
        s = str(valor).strip()[:10]
        try:
            return date.fromisoformat(s)
        except ValueError:
            return None
    return valor
