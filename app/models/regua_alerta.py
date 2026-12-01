"""Trava de deduplicação da régua de alertas (4.4): um disparo por evento × entidade × marco."""

import uuid

from sqlalchemy import Column, DateTime, ForeignKey, Integer, String, UniqueConstraint, text
from sqlalchemy.dialects.postgresql import UUID

from app.models.base import Base, agora_utc


class AlertaReguaDisparo(Base):
    __tablename__ = "alertas_regua_disparos"
    __table_args__ = (
        UniqueConstraint("rede_id", "evento", "entidade_id", "marco", name="uq_alertas_regua"),
    )

    id = Column(
        UUID(as_uuid=True),
        primary_key=True,
        default=uuid.uuid4,
        server_default=text("gen_random_uuid()"),
    )
    rede_id = Column(String, ForeignKey("redes.id", ondelete="CASCADE"), nullable=False, index=True)
    evento = Column(String(64), nullable=False)
    entidade_id = Column(String(128), nullable=False)
    marco = Column(Integer, nullable=False)  # deslocamento em dias relativo à âncora (D±n)
    disparado_em = Column(DateTime(timezone=True), default=agora_utc, server_default=text("now()"))
