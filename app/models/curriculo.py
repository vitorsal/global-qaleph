# -*- coding: utf-8 -*-
"""
curriculo.py — Modelos da Dimensão 3: Internacionalização do Currículo (IoC).
"""

import uuid

from sqlalchemy import (
    CheckConstraint,
    Column,
    Date,
    DateTime,
    ForeignKey,
    Integer,
    String,
    text,
)
from sqlalchemy.dialects.postgresql import UUID

from app.models.base import Base, agora_utc


class DisciplinaIoc(Base):
    """Disciplinas ministradas em língua estrangeira (Dimensão 3 - IoC)."""

    __tablename__ = "disciplinas_ioc"
    __table_args__ = (
        CheckConstraint("semestre IN (1, 2)", name="ck_disciplinas_ioc_semestre"),
        CheckConstraint("matriculados >= 0", name="ck_disciplinas_ioc_matriculados"),
    )

    id = Column(
        UUID(as_uuid=True),
        primary_key=True,
        default=uuid.uuid4,
        server_default=text("gen_random_uuid()"),
    )
    rede_id = Column(String, ForeignKey("painel_config.rede_id"), nullable=False)
    instituicao_id = Column(String, nullable=True)
    tema_id = Column(UUID(as_uuid=True), ForeignKey("tema.id", ondelete="SET NULL"), nullable=True)
    ppg_id = Column(String, nullable=False)
    nome = Column(String, nullable=False)
    idioma = Column(String, nullable=False)
    ano_letivo = Column(Integer, nullable=False)
    semestre = Column(Integer, nullable=False)
    matriculados = Column(Integer, nullable=False, default=0)
    arquivo_id = Column(
        UUID(as_uuid=True), ForeignKey("arquivos.id", ondelete="SET NULL"), nullable=True
    )
    criado_em = Column(DateTime, default=agora_utc)
    atualizado_em = Column(DateTime, default=agora_utc, onupdate=agora_utc)


class IniciativaIoc(Base):
    """Iniciativas de multilinguismo e capacitação linguística/curricular (Dimensão 3 - IoC)."""

    __tablename__ = "iniciativas_ioc"
    __table_args__ = (
        CheckConstraint(
            "docentes >= 0 AND discentes >= 0 AND tecnicos >= 0",
            name="ck_iniciativas_ioc_participantes_positivos",
        ),
    )

    id = Column(
        UUID(as_uuid=True),
        primary_key=True,
        default=uuid.uuid4,
        server_default=text("gen_random_uuid()"),
    )
    rede_id = Column(String, ForeignKey("painel_config.rede_id"), nullable=False)
    instituicao_id = Column(String, nullable=False)
    ppg_id = Column(String, nullable=True)
    tema_id = Column(UUID(as_uuid=True), ForeignKey("tema.id", ondelete="SET NULL"), nullable=True)
    ano = Column(Integer, nullable=True)
    nome = Column(String, nullable=False)
    tipo = Column(
        String, nullable=False
    )  # TIPOS_INICIATIVA_VALIDOS (ex: 'LINGUA_ESTRANGEIRA', 'PLE_PLA_ESTRANGEIROS', ...)
    data_inicio = Column(Date, nullable=False)
    docentes = Column(Integer, nullable=False, default=0)
    discentes = Column(Integer, nullable=False, default=0)
    tecnicos = Column(Integer, nullable=False, default=0)
    arquivo_id = Column(
        UUID(as_uuid=True), ForeignKey("arquivos.id", ondelete="SET NULL"), nullable=True
    )
    criado_em = Column(DateTime, default=agora_utc)
    atualizado_em = Column(DateTime, default=agora_utc, onupdate=agora_utc)


__all__ = [
    "DisciplinaIoc",
    "IniciativaIoc",
]
