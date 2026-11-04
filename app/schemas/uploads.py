# -*- coding: utf-8 -*-
"""
uploads.py — Schemas Pydantic para retorno e controle de uploads de arquivos.
"""

from datetime import datetime
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field


class UploadArquivoResponse(BaseModel):
    """Resposta padronizada com metadados do arquivo gravado no volume local e registrado no PostgreSQL."""

    model_config = ConfigDict(from_attributes=True)

    id: UUID = Field(..., description="ID único (UUIDv4) do arquivo registrado no PostgreSQL")
    nome_original: str = Field(..., description="Nome original do arquivo enviado pelo cliente")
    caminho_relativo: str = Field(
        ..., description="Caminho relativo com nome único UUIDv4 dentro de UPLOAD_DIR"
    )
    mime_type: str = Field(..., description="MIME type do arquivo")
    tamanho_bytes: int = Field(..., description="Tamanho do arquivo em bytes")
    data_upload: datetime = Field(..., description="Data/hora do upload (UTC)")

    # Campos de conveniência e retrocompatibilidade
    ok: bool = True
    url: str = Field(..., description="Rota de acesso ao arquivo (/api/files/{id})")
    filename: str = Field(..., description="Nome único gerado em disco via UUIDv4")
    size: int = Field(..., description="Tamanho do arquivo em bytes (alias)")
    content_type: str | None = Field(None, description="MIME type detectado (alias)")
