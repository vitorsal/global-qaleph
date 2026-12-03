# -*- coding: utf-8 -*-
"""
impacto.py — Modelos da Dimensão 7: Ações com o Setor Não Acadêmico e Impacto na Sociedade.
"""

import uuid

from sqlalchemy import (
    Boolean,
    CheckConstraint,
    Column,
    Date,
    DateTime,
    ForeignKey,
    Integer,
    Numeric,
    String,
    Text,
    text,
)
from sqlalchemy.dialects.postgresql import ARRAY, UUID

from app.models.base import Base, agora_utc


class ParceiroNaoAcademico(Base):
    """Parcerias com o setor não acadêmico e sociedade civil (Dimensão 7 - Setor Não Acadêmico)."""

    __tablename__ = "parceiros_nao_academicos"
    __table_args__ = (
        CheckConstraint(
            "status IN ('ativa', 'em_prospeccao', 'encerrada')",
            name="ck_parceiros_status",
        ),
        CheckConstraint(
            "tipo_entidade IN ('EMPRESA', 'GOVERNO', 'TERCEIRO_SETOR', 'SOCIEDADE_CIVIL', 'POLO_INOVACAO', 'POLO_DESENVOLVIMENTO', 'INSTITUICAO_CULTURAL')",
            name="ck_parceiros_tipo",
        ),
    )

    id = Column(
        UUID(as_uuid=True),
        primary_key=True,
        default=uuid.uuid4,
        server_default=text("gen_random_uuid()"),
    )
    rede_id = Column(String, ForeignKey("redes.id"), nullable=False)
    instituicao_id = Column(String, nullable=False)
    tema_id = Column(UUID(as_uuid=True), ForeignKey("tema.id", ondelete="RESTRICT"), nullable=False)
    nome_entidade = Column(String, nullable=False)
    tipo_entidade = Column(
        String, nullable=False
    )  # EMPRESA, GOVERNO, TERCEIRO_SETOR, SOCIEDADE_CIVIL, POLO_INOVACAO, INSTITUICAO_CULTURAL
    eixos_atuacao = Column(ARRAY(String), nullable=False, server_default=text("'{}'"))
    justificativa = Column(Text, nullable=False)
    data_inicio = Column(Date, nullable=True)
    data_fim = Column(Date, nullable=True)
    status = Column(String, default="ativa", server_default=text("'ativa'"), nullable=False)
    pais = Column(String, nullable=True, default="Brasil")
    is_internacional = Column(Boolean, default=False, nullable=False, server_default=text("false"))
    instrumento_formalizacao = Column(String, nullable=True)
    ano = Column(Integer, nullable=True)
    arquivo_id = Column(
        UUID(as_uuid=True), ForeignKey("arquivos.id", ondelete="SET NULL"), nullable=True
    )
    criado_em = Column(DateTime, default=agora_utc)
    atualizado_em = Column(DateTime, default=agora_utc, onupdate=agora_utc)

    # Enriquecimento ROR (coletor instituicoes_ror)
    ror_id = Column(String(64), nullable=True)
    ror_nome = Column(String(512), nullable=True)
    ror_pais = Column(String(128), nullable=True)
    ror_score = Column(Numeric(6, 3), nullable=True)


class ProducaoImpactoSociedade(Base):
    """Produções intelectuais e tecnológicas de impacto socioeconômico (Acompanhamento e Gestão - registros ilimitados)."""

    __tablename__ = "producoes_impacto_sociedade"

    id = Column(
        UUID(as_uuid=True),
        primary_key=True,
        default=uuid.uuid4,
        server_default=text("gen_random_uuid()"),
    )
    rede_id = Column(String, ForeignKey("redes.id"), nullable=False)
    instituicao_id = Column(String, nullable=False)  # IES participante
    tema_id = Column(
        UUID(as_uuid=True), ForeignKey("tema.id", ondelete="SET NULL"), nullable=True
    )  # Tema Estratégico (opcional)
    parceiro_id = Column(
        UUID(as_uuid=True),
        ForeignKey("parceiros_nao_academicos.id", ondelete="SET NULL"),
        nullable=True,
    )
    nome_parceiro = Column(String, nullable=True)
    # Espelhamento automático de produções D6 (destaque de impacto / parceiro não acadêmico).
    producao_origem_id = Column(
        UUID(as_uuid=True),
        ForeignKey("producoes_intelectuais.id", ondelete="CASCADE"),
        nullable=True,
        unique=True,
    )
    titulo = Column(String, nullable=False)
    tipo_producao = Column(
        String, nullable=True, default="tecnica"
    )  # patente, tecnica, artigo, software, relatorio_tecnico, politica_publica, outro
    impacto_gerado = Column(Text, nullable=True)
    ano = Column(Integer, nullable=True)
    autores = Column(Text, nullable=True)
    arquivo_id = Column(
        UUID(as_uuid=True), ForeignKey("arquivos.id", ondelete="SET NULL"), nullable=True
    )
    criado_em = Column(DateTime, default=agora_utc)
    atualizado_em = Column(DateTime, default=agora_utc, onupdate=agora_utc)


# Aliases semânticos
ParceriaNaoAcademica = ParceiroNaoAcademico
ProducaoImpacto = ProducaoImpactoSociedade


__all__ = [
    "ParceiroNaoAcademico",
    "ParceriaNaoAcademica",
    "ProducaoImpactoSociedade",
    "ProducaoImpacto",
]
