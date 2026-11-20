# -*- coding: utf-8 -*-
"""
arquivo.py — Modelo relacional de metadados de arquivos enviados via upload.
Regra de arquitetura: NUNCA armazenar o conteúdo binário do arquivo no PostgreSQL.
"""

import uuid

from sqlalchemy import BigInteger, Column, DateTime, ForeignKey, Index, String
from sqlalchemy.dialects.postgresql import UUID

from app.models.base import Base, agora_utc


class Arquivo(Base):
    """
    Tabela: arquivos
    Armazena apenas os metadados e o caminho relativo do arquivo físico salvo em UPLOAD_DIR.
    """

    __tablename__ = "arquivos"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    nome_original = Column(String(500), nullable=False)
    caminho_relativo = Column(String(500), nullable=False, unique=True)
    mime_type = Column(String(255), nullable=False, default="application/octet-stream")
    tamanho_bytes = Column(BigInteger, nullable=False)
    data_upload = Column(DateTime(timezone=True), default=agora_utc, nullable=False)
    rede_id = Column(
        String, ForeignKey("painel_config.rede_id", ondelete="SET NULL"), nullable=True
    )

    __table_args__ = (Index("idx_arquivos_data_upload", "data_upload"),)
