# -*- coding: utf-8 -*-
"""
uploads.py — Schemas Pydantic para retorno e controle de uploads de arquivos.
"""

from typing import Optional
from pydantic import BaseModel, Field


class UploadArquivoResponse(BaseModel):
    """Resposta com metadados do arquivo gravado no volume local."""
    ok: bool = True
    url: str = Field(..., description="Caminho relativo para acesso público do arquivo")
    filename: str = Field(..., description="Nome sanitizado e único gravado em disco")
    size: int = Field(..., description="Tamanho do arquivo em bytes")
    content_type: Optional[str] = Field(None, description="MIME type detectado")

