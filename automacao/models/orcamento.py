# -*- coding: utf-8 -*-
"""
orcamento.py — Modelo de Linhas Orçamentárias, fontes de recurso, rubricas e repasses.
"""

from sqlalchemy import (
    Column,
    String,
    Integer,
    Numeric,
    ForeignKey,
    CheckConstraint,
)
from sqlalchemy.dialects.postgresql import JSONB

from automacao.models.base import Base


class Orcamento(Base):
    """Linhas orçamentárias anuais por rubrica, fonte, tema e IES."""
    __tablename__ = 'orcamento'
    __table_args__ = (
        CheckConstraint(
            "(CASE WHEN instituicao_id IS NOT NULL THEN 1 ELSE 0 END + "
            "CASE WHEN tema_id IS NOT NULL THEN 1 ELSE 0 END + "
            "CASE WHEN projeto_id IS NOT NULL THEN 1 ELSE 0 END) = 1",
            name="ck_orcamento_recurso_nivel_exclusivo",
        ),
    )

    id = Column(String, primary_key=True)
    rede_id = Column(String, ForeignKey('painel_config.rede_id'), nullable=False)
    escopo = Column(String)
    nome = Column(String)
    coordenador = Column(String, nullable=True)
    papel = Column(String, nullable=True)
    aprovado = Column(Numeric)
    executado = Column(Numeric)
    exercicio = Column(Integer)
    ano_exercicio = Column(Integer, nullable=True)
    fonte = Column(String)
    fonte_nome = Column(String)
    instrumento_repasse = Column(String)
    missao_parametros = Column(JSONB)
    natureza_despesa = Column(String)
    nivel = Column(String)
    instituicao_id = Column(String, nullable=True)
    tema_id = Column(String, nullable=True)
    projeto_id = Column(String, ForeignKey('projeto.id', ondelete='SET NULL'), nullable=True)
    rubrica = Column(String)
    solicitado = Column(Numeric)
    valor_empenhado = Column(Numeric)
    tema = Column(String, nullable=True)
    ies = Column(String, nullable=True)


__all__ = ["Orcamento"]
