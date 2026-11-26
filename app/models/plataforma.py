# -*- coding: utf-8 -*-
"""
plataforma.py — Tabelas de operação da plataforma (suporte, coletores, filas).

Substituem as últimas coleções do antigo armazenamento JSONB genérico
(removido): solicitações ao Comitê Gestor, chamados de suporte,
câmbio PTAX, estado dos coletores, travas diárias dos crons, receitas de
raspagem, filas de PPG, domínios das IES e o comparativo Scopus × OpenAlex.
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
    text,
)
from sqlalchemy.dialects.postgresql import ARRAY, JSONB, UUID

from app.models.base import Base, agora_utc


def _uuid_pk() -> Column:
    return Column(
        UUID(as_uuid=True),
        primary_key=True,
        default=uuid.uuid4,
        server_default=text("gen_random_uuid()"),
    )


class SolicitacaoComiteGestor(Base):
    """Indicação de membro do Comitê Gestor pelo formulário público."""

    __tablename__ = "solicitacoes_comite_gestor"

    id = _uuid_pk()
    rede_id = Column(
        String(64),
        ForeignKey("painel_config.rede_id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    email = Column(String(255), nullable=False)
    nome = Column(String(255), nullable=False)
    ies = Column(String(64), nullable=True)
    cargo = Column(String(255), nullable=True)
    papel = Column(String(32), nullable=False, default="comite_gestor")
    documento = Column(String(255), nullable=True)
    status = Column(String(32), nullable=False, default="pendente")
    criado_em = Column(DateTime(timezone=True), default=agora_utc)


class Chamado(Base):
    """Chamado de suporte aberto por qualquer usuário (rede_id '__global__')."""

    __tablename__ = "chamados"

    id = _uuid_pk()
    rede_id = Column(String(64), nullable=False, default="__global__")
    tipo = Column(String(32), nullable=True)
    texto = Column(Text, nullable=True)
    situacao = Column(String(32), nullable=False, default="aberto")
    uid = Column(String(255), nullable=True)
    email = Column(String(255), nullable=True)
    nome = Column(String(255), nullable=True)
    rede = Column(String(64), nullable=True)  # rede de onde o chamado foi aberto
    assunto = Column(String(512), nullable=True)
    resposta = Column(Text, nullable=True)
    resolvido_em = Column(DateTime(timezone=True), nullable=True)
    resolvido_por = Column(String(255), nullable=True)
    avisado_em = Column(DateTime(timezone=True), nullable=True)
    dados_extras = Column(JSONB, nullable=True)
    criado_em = Column(DateTime(timezone=True), default=agora_utc)
    atualizado_em = Column(DateTime(timezone=True), default=agora_utc, onupdate=agora_utc)


class CambioCotacao(Base):
    """Cotação PTAX de fechamento por dia e moeda."""

    __tablename__ = "cambio_cotacoes"

    data = Column(Date, primary_key=True)
    moeda = Column(String(8), primary_key=True)
    compra = Column(Numeric(14, 6), nullable=True)
    venda = Column(Numeric(14, 6), nullable=True)
    fonte = Column(String(32), nullable=True)
    coletado_em = Column(DateTime(timezone=True), default=agora_utc)


class ColetorExecucao(Base):
    """Estado da última execução de cada coletor (e do ciclo, nome '_execucao')."""

    __tablename__ = "coletor_execucoes"

    rede_id = Column(String(64), primary_key=True)
    nome = Column(String(64), primary_key=True)
    descricao = Column(Text, nullable=True)
    ultima_execucao = Column(DateTime(timezone=True), nullable=True)
    duracao_s = Column(Numeric(10, 1), nullable=True)
    lidos = Column(Integer, nullable=True)
    escritos = Column(Integer, nullable=True)
    erros = Column(Integer, nullable=True)
    total = Column(Integer, nullable=True)
    avisos = Column(ARRAY(Text), nullable=True)
    ok = Column(Boolean, nullable=True)


class ExecucaoTarefa(Base):
    """Trava idempotente: a tarefa já rodou neste dia."""

    __tablename__ = "execucoes_tarefas"

    tarefa = Column(String(64), primary_key=True)
    dia = Column(Date, primary_key=True)
    criado_em = Column(DateTime(timezone=True), default=agora_utc)


class ReceitaScraping(Base):
    """Como achar a página de PPG (e a tradução) no site de um domínio de IES."""

    __tablename__ = "receitas_scraping"

    dominio = Column(String(255), primary_key=True)
    estrategia = Column(String(16), nullable=False, default="manual")
    padroes_ppg = Column(ARRAY(Text), nullable=True)
    catalogo_url = Column(String(1024), nullable=True)
    catalogo_regex_link = Column(Text, nullable=True)
    deteccao = Column(String(16), nullable=True)
    rotas_idioma = Column(ARRAY(Text), nullable=True)
    seletor_link_idioma = Column(Text, nullable=True)
    observacao = Column(Text, nullable=True)
    validada_em = Column(DateTime(timezone=True), nullable=True)
    ppgs_atendidos = Column(Integer, nullable=True, default=0)
    ativa = Column(Boolean, nullable=False, default=False)


class FilaReceitasDominio(Base):
    """Domínio de IES com PPGs esperando uma receita de raspagem."""

    __tablename__ = "fila_receitas_dominio"

    dominio = Column(String(255), primary_key=True)
    rede_id = Column(String(64), nullable=True)
    ppgs_aguardando = Column(Integer, nullable=True)
    detectado_em = Column(DateTime(timezone=True), nullable=True)
    status = Column(String(32), nullable=False, default="pendente")


class FilaReceitaPpg(Base):
    """PPG com URL nova a ser processada pela receita do seu domínio."""

    __tablename__ = "fila_receita_ppg"

    id = Column(String(512), primary_key=True)  # "<dominio>--<ppg_id>"
    rede_id = Column(String(64), nullable=False)
    ppg_id = Column(String(255), nullable=True)
    ies = Column(String(64), nullable=True)
    url = Column(String(1024), nullable=True)
    dominio = Column(String(255), nullable=True)
    processado = Column(Boolean, nullable=False, default=False)
    criado_em = Column(DateTime(timezone=True), default=agora_utc)


class ConfigColetaIes(Base):
    """Domínio institucional de cada IES, usado para descobrir páginas de PPG."""

    __tablename__ = "config_coleta_ies"

    rede_id = Column(String(64), primary_key=True)
    ies = Column(String(64), primary_key=True)
    dominio = Column(String(255), nullable=False)


class ComparativoProducaoBases(Base):
    """Comparativo da produção 2017–2024 por IES: Scopus × OpenAlex."""

    __tablename__ = "comparativo_producao_bases"

    rede_id = Column(String(64), primary_key=True)
    ies = Column(String(64), primary_key=True)
    nome = Column(String(255), nullable=True)
    papel = Column(String(32), nullable=True)
    openalex_id = Column(String(64), nullable=True)
    ror = Column(String(64), nullable=True)
    scopus_total = Column(Integer, nullable=True)
    scopus_coautoria_int = Column(Integer, nullable=True)
    scopus_pct_coautoria = Column(Numeric(6, 1), nullable=True)
    scopus_nota_d6 = Column(Integer, nullable=True)
    openalex_total = Column(Integer, nullable=True)
    openalex_coautoria_int = Column(Integer, nullable=True)
    openalex_pct_coautoria = Column(Numeric(6, 1), nullable=True)
    openalex_nota_d6 = Column(Integer, nullable=True)
    openalex_por_ano = Column(JSONB, nullable=True)
    periodo = Column(String(32), nullable=True)
    atualizado_em = Column(DateTime(timezone=True), default=agora_utc)


class IngestaoInstitucional(Base):
    """
    Estadiamento de dados coletados em escala de toda a IES (Sucupira, CKAN CAPES,
    OpenAlex, DOU, Periódicos CAPES) antes de promoção/triagem para a rede cadastrada no QAleph.
    """

    __tablename__ = "ingestao_institucional"

    id = _uuid_pk()
    rede_id = Column(
        String(64),
        ForeignKey("painel_config.rede_id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    ies = Column(String(64), nullable=False)
    fonte = Column(
        String(48), nullable=False
    )  # sucupira_observatorio, capes_ckan, openalex, dou_secao2, periodicos_capes
    categoria = Column(
        String(48), nullable=False
    )  # ppg, docente, discente, producao, bolsa_dri, projeto_scba, financiador, tecnica, tese, afastamento, catalogo_periodico
    chave_externa = Column(String(255), nullable=False)
    ano_referencia = Column(Integer, nullable=True)
    codigo_ppg = Column(String(64), nullable=True)
    pertence_rede = Column(Boolean, nullable=False, default=False, server_default=text("false"))
    tema_id = Column(UUID(as_uuid=True), ForeignKey("tema.id", ondelete="SET NULL"), nullable=True)
    status_triagem = Column(
        String(32), nullable=False, default="geral_ies"
    )  # auto_rede | geral_ies | pendente_triagem | promovido | descartado
    titulo = Column(String(512), nullable=True)
    dados = Column(JSONB, nullable=False, default=dict, server_default=text("'{}'::jsonb"))
    coletado_em = Column(DateTime(timezone=True), default=agora_utc)
    atualizado_em = Column(DateTime(timezone=True), default=agora_utc, onupdate=agora_utc)


class FilaColetor(Base):
    """Fila PostgreSQL de execuções de coletores (consumida pelo contêiner `qaleph_coletores`)."""

    __tablename__ = "fila_coletores"

    id = _uuid_pk()
    rede_id = Column(
        String(64),
        ForeignKey("painel_config.rede_id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    modulo = Column(String(64), nullable=False)  # nova_ies | ciclo | nome do coletor
    ies = Column(String(64), nullable=True)
    parametros = Column(JSONB, nullable=False, default=dict, server_default=text("'{}'::jsonb"))
    status = Column(String(24), nullable=False, default="pendente", server_default="pendente")
    tentativas = Column(Integer, nullable=False, default=0, server_default=text("0"))
    erro = Column(Text, nullable=True)
    resultado = Column(JSONB, nullable=True)
    solicitado_por = Column(String(255), nullable=True)
    criado_em = Column(DateTime(timezone=True), default=agora_utc, nullable=False)
    iniciado_em = Column(DateTime(timezone=True), nullable=True)
    finalizado_em = Column(DateTime(timezone=True), nullable=True)


__all__ = [
    "SolicitacaoComiteGestor",
    "Chamado",
    "CambioCotacao",
    "ColetorExecucao",
    "ExecucaoTarefa",
    "ReceitaScraping",
    "FilaReceitasDominio",
    "FilaReceitaPpg",
    "ConfigColetaIes",
    "ComparativoProducaoBases",
    "IngestaoInstitucional",
    "FilaColetor",
]
