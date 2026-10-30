# -*- coding: utf-8 -*-
"""
relatorios.py — Schemas Pydantic para cronograma e prestação de contas de relatórios CAPES.
"""

from typing import List
from pydantic import BaseModel, Field


class GerarCronogramaPayload(BaseModel):
    """Payload para geração do calendário obrigatório de relatórios."""
    rede: str = Field(..., description="Slug da rede")


class GerarCronogramaResponse(BaseModel):
    ok: bool = True
    relatorios: List[str] = Field(..., description="IDs dos relatórios gerados")
