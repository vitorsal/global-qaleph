# -*- coding: utf-8 -*-
"""
rede.py — Modelos da Rede, IES associadas, Temas estratégicos e Planos de Ação.
"""

import uuid

from sqlalchemy import (
    Boolean,
    Column,
    Date,
    DateTime,
    ForeignKey,
    Integer,
    Numeric,
    String,
    Text,
)
from sqlalchemy.dialects.postgresql import ARRAY, JSONB, UUID

from app.models.base import Base, agora_utc


class PainelConfig(Base):
    """Configuração e cabeçalho do painel da rede (marco zero, vigência, técnico CAPES)."""

    __tablename__ = "painel_config"

    rede_id = Column(String, primary_key=True)
    periodo_inicio = Column(Date, nullable=True)
    periodo_fim = Column(Date, nullable=True)
    atualizado_em = Column(Date)
    rede_nome = Column(String)
    tecnico_capes = Column(JSONB)
    data_assinatura_termo_outorga = Column(Date)
    data_ata_primeira_reuniao = Column(Date)


class DiagnosticoIes(Base):
    """Diagnóstico inicial e cadastral por IES associada ou coordenadora."""

    __tablename__ = "diagnostico_ies"

    ies = Column(String, primary_key=True)
    rede_id = Column(String, primary_key=True)
    papel = Column(String)
    is_coordenadora = Column(Boolean, default=False, nullable=False)
    possui_centro_idiomas = Column(Boolean, default=False, nullable=False)
    possui_unidade_relacoes_internacionais = Column(Boolean, default=False, nullable=False)
    municipio = Column(String)
    uf = Column(String(2))
    status = Column(String)
    data_envio = Column(Date)
    base = Column(ARRAY(Integer))
    atual = Column(ARRAY(Integer))
    ppgs = Column(JSONB)
    infraestrutura = Column(JSONB)
    anuencia_proposta = Column(JSONB)
    apoio_fap = Column(JSONB)
    cnpj = Column(String(14))
    contrapartidas = Column(JSONB)
    cotutela_dupla_titulacao = Column(JSONB)
    curriculo_lingua_estrangeira = Column(JSONB)
    dirigente_maximo = Column(JSONB)
    endereco_sede = Column(String)
    governanca_institucional = Column(JSONB)
    instrumento_repasse = Column(JSONB)
    integracao_sociedade_civil = Column(JSONB)
    nao_possui = Column(JSONB)
    natureza_juridica = Column(String)
    nome_completo = Column(String)
    outras_iniciativas = Column(Text)
    outras_redes = Column(JSONB)
    pdi = Column(JSONB)
    periodos_apurados = Column(ARRAY(String))


class Projeto(Base):
    """Projetos de cooperação vinculados opcionalmente a um Tema."""

    __tablename__ = "projeto"

    id = Column(String, primary_key=True)
    rede_id = Column(String, ForeignKey("painel_config.rede_id"), nullable=False)
    tema_id = Column(String, nullable=False)
    titulo = Column(String, nullable=False)
    descricao = Column(Text, nullable=True)
    coordenador = Column(String, nullable=True)
    ies_executora = Column(String, nullable=True)
    status = Column(String, default="ativo")
    criado_em = Column(DateTime, default=agora_utc)
    atualizado_em = Column(DateTime, default=agora_utc)


class Tema(Base):
    """Temas estratégicos da rede."""

    __tablename__ = "tema"

    nome = Column(String, primary_key=True)
    rede_id = Column(String, ForeignKey("painel_config.rede_id"), primary_key=True)
    numero = Column(Integer)
    coordenador = Column(String, nullable=True)
    coordenador_id = Column(String, nullable=True)
    ods = Column(ARRAY(Integer))
    politicas = Column(ARRAY(String))
    coordenadores = Column(JSONB)
    grandes_areas = Column(ARRAY(String))
    ies_participantes = Column(ARRAY(String))
    justificativa = Column(Text)
    objetivos = Column(Text)
    ppgs = Column(JSONB)


class PlanoAcao(Base):
    """Ações do plano de ação de cada tema."""

    __tablename__ = "plano_acao"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    rede_id = Column(String, ForeignKey("painel_config.rede_id"), nullable=False)
    tema_nome = Column(String, nullable=False)
    ies = Column(String)
    numero = Column(Integer)
    titulo = Column(String)
    descricao = Column(Text)
    tipo = Column(String)
    responsavel = Column(String)
    parceiro = Column(String, nullable=True)
    status = Column(String)
    progresso = Column(Integer)
    data_inicio = Column(Date)
    data_fim = Column(Date)
    prazo = Column(Date)
    orcamento = Column(Numeric, nullable=True)
    ods = Column(ARRAY(Integer))
    politicas = Column(ARRAY(String))
    reduz_assimetrias = Column(Boolean)
    justificativa_nao_execucao = Column(Text, nullable=True)
    indicadores = Column(JSONB)
    # Campos exigidos pela CAPES para detalhamento estratégico (estritamente nullable)
    justificativa = Column(Text, nullable=True)
    objetivos = Column(Text, nullable=True)
    alinhamento_ods = Column(JSONB, nullable=True)
    acoes_inclusao = Column(Text, nullable=True)
    ano_meta = Column(Integer, nullable=True)
    ies_participantes = Column(ARRAY(String), nullable=True)
    marco_ano_avaliacao = Column(String, nullable=True)
    meta_2_ano = Column(Numeric, nullable=True)
    meta_5_ano = Column(Numeric, nullable=True)
    valor_atingido_2_ano = Column(Numeric, nullable=True)
    valor_atingido_5_ano = Column(Numeric, nullable=True)
    arquivo_id = Column(UUID(as_uuid=True), ForeignKey("arquivos.id", ondelete="SET NULL"), nullable=True)
    indicadores_metas = Column(JSONB, nullable=True)
    # Plano de Comunicação e Transferência de Conhecimento (CAPES)
    estrategias_comunicacao_externa = Column(Text, nullable=True)
    mecanismos_transferencia_conhecimento = Column(Text, nullable=True)


class TemaPpg(Base):
    """Vínculo formal entre Tema Estratégico e Programa de Pós-Graduação (PPG)."""

    __tablename__ = "tema_ppg"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    rede_id = Column(String, ForeignKey("painel_config.rede_id"), nullable=False)
    tema_nome = Column(String, nullable=False)
    ies = Column(String, nullable=False)
    codigo_ppg = Column(String, nullable=False)
    nome_ppg = Column(String, nullable=True)
    nota = Column(Integer, nullable=False)  # Nota CAPES (3, 4, 5, 6, 7)
    is_ies_coordenadora = Column(Boolean, default=False, nullable=False)
    area_avaliacao = Column(String, nullable=True)
    modalidade = Column(String, nullable=True)
    criado_em = Column(DateTime, default=agora_utc)
    atualizado_em = Column(DateTime, default=agora_utc)


# Aliases semânticos
InstituicaoRede = DiagnosticoIes


__all__ = [
    "PainelConfig",
    "DiagnosticoIes",
    "InstituicaoRede",
    "Projeto",
    "Tema",
    "PlanoAcao",
    "TemaPpg",
]
