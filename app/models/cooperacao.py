# -*- coding: utf-8 -*-
"""
cooperacao.py — Modelos da Dimensão 2: Cooperação e Visibilidade Internacional.
"""

import uuid

from sqlalchemy import (
    Boolean,
    CheckConstraint,
    Column,
    Date,
    DateTime,
    ForeignKey,
    Index,
    Integer,
    Numeric,
    String,
    Text,
    text,
)
from sqlalchemy.dialects.postgresql import UUID

from app.models.base import Base, agora_utc


class ProjetoCooperacaoAcademica(Base):
    """Projetos de cooperação internacional na pós-graduação com membro estrangeiro (Anexo III 6.2.4)."""

    __tablename__ = "projetos_cooperacao_academica"
    __table_args__ = (
        CheckConstraint(
            "fomento IN ('nacional', 'internacional', 'ambos')",
            name="ck_projetos_cooperacao_fomento",
        ),
        CheckConstraint(
            "data_inicio IS NOT NULL OR data_assinatura IS NOT NULL",
            name="ck_projetos_cooperacao_data",
        ),
        CheckConstraint(
            "regiao_geografica IS NULL "
            "OR regiao_geografica IN ("
            "'AFRICA', 'AMERICA_NORTE', 'AMERICA_LATINA_CARIBE', 'ASIA', 'EUROPA', 'OCEANIA'"
            ")",
            name="ck_projetos_coop_regiao",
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
    nome_projeto = Column(String, nullable=False)
    fomento = Column(String, nullable=False)  # 'nacional', 'internacional', 'ambos'
    ies_estrangeira_parceira = Column(String, nullable=False)
    pais_parceiro = Column(String, nullable=True)
    regiao_geografica = Column(String(32), nullable=True)
    is_brics = Column(Boolean, nullable=False, default=False, server_default=text("false"))
    data_inicio = Column(Date, nullable=True)
    data_assinatura = Column(Date, nullable=True)
    data_fim = Column(Date, nullable=True)
    descricao = Column(Text, nullable=True)
    tema_id = Column(UUID(as_uuid=True), ForeignKey("tema.id", ondelete="SET NULL"), nullable=True)
    ano = Column(Integer, nullable=True)
    ano_inicio = Column(Integer, nullable=True)
    status = Column(String, default="ativo")
    valor_captado = Column(Numeric, nullable=True)
    moeda = Column(String, default="BRL")
    arquivo_id = Column(
        UUID(as_uuid=True), ForeignKey("arquivos.id", ondelete="SET NULL"), nullable=True
    )
    criado_em = Column(DateTime, default=agora_utc)
    atualizado_em = Column(DateTime, default=agora_utc, onupdate=agora_utc)


class AcordoCooperacao(Base):
    """Parcerias e acordos internacionais de cooperação (Dimensão 2 - Cooperação e Visibilidade)."""

    __tablename__ = "acordos_cooperacao"
    __table_args__ = (
        CheckConstraint(
            "regiao_geografica IN ('AFRICA', 'AMERICA_NORTE', 'AMERICA_LATINA_CARIBE', 'ASIA', 'EUROPA', 'OCEANIA')",
            name="ck_acordos_cooperacao_regiao",
        ),
        CheckConstraint(
            "tipo_parceria IN ('ACADEMICA_CIENTIFICA', 'MULTISSETORIAL_INOVACAO')",
            name="ck_acordos_cooperacao_tipo",
        ),
        CheckConstraint(
            "instrumento IS NULL OR instrumento IN ('MOU', 'ACORDO_CONVENIO', 'COTUTELA_DUPLA', "
            "'PROJETO_FINANCIADO', 'COLABORACAO', 'PROSPECCAO')",
            name="ck_acordos_cooperacao_instrumento",
        ),
        Index(
            "uq_acordos_cooperacao_fonte_externa",
            "rede_id",
            "instituicao_id",
            "fonte_externa_id",
            unique=True,
            postgresql_where=text("fonte_externa_id IS NOT NULL"),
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
    nome_parceiro = Column(String, nullable=False)
    pais = Column(String, nullable=False)
    regiao_geografica = Column(
        String, nullable=False
    )  # AFRICA, AMERICA_NORTE, AMERICA_LATINA_CARIBE, ASIA, EUROPA, OCEANIA
    is_brics = Column(Boolean, nullable=False, default=False, server_default=text("false"))
    tipo_parceria = Column(String, nullable=False)  # ACADEMICA_CIENTIFICA, MULTISSETORIAL_INOVACAO
    finalidade = Column(
        String, nullable=True
    )  # Ex: COTUTELA_DUPLA_TITULACAO, MOBILIDADE, PESQUISA_CONJUNTA, REDES_CONSORCIOS
    tema_id = Column(
        UUID(as_uuid=True), ForeignKey("tema.id", ondelete="SET NULL"), nullable=True
    )  # Vínculo opcional para acompanhamento na fase de execução
    ppg_id = Column(String, nullable=True)
    nivel_abrangencia = Column(
        String, nullable=True, default="institucional"
    )  # institucional, ppg, rede_tematica
    data_inicio = Column(Date, nullable=True)
    data_fim = Column(Date, nullable=True)
    status = Column(String, default="ativo", nullable=False)
    descricao = Column(Text, nullable=True)
    ano = Column(Integer, nullable=True)
    # Tipo de vínculo: MOU, ACORDO_CONVENIO, COTUTELA_DUPLA, PROJETO_FINANCIADO,
    # COLABORACAO (sem acordo formal), PROSPECCAO
    instrumento = Column(String(32), nullable=True)
    # De onde veio o registro (ex.: PROPOSTA_2026 = linha de base da proposta CAPES Global)
    origem = Column(String(32), nullable=True)
    fonte_externa_id = Column(String(120), nullable=True)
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


class CotutelaDuplaTitulacao(Base):
    """Programas conjuntos de cotutela e dupla titulação (Dimensão 2 - Cooperação e Visibilidade)."""

    __tablename__ = "cotutelas_dupla_titulacao"
    __table_args__ = (
        CheckConstraint(
            "tipo_titulacao IN ('COTUTELA', 'DUPLA_TITULACAO')",
            name="ck_cotutelas_tipo",
        ),
        CheckConstraint("qtd_alunos_beneficiados >= 0", name="ck_cotutelas_qtd_beneficiados"),
    )

    id = Column(
        UUID(as_uuid=True),
        primary_key=True,
        default=uuid.uuid4,
        server_default=text("gen_random_uuid()"),
    )
    rede_id = Column(String, ForeignKey("painel_config.rede_id"), nullable=False)
    ppg_id = Column(String, nullable=False)
    instituicao_id = Column(String, nullable=True)
    tipo_titulacao = Column(String, nullable=False)  # COTUTELA, DUPLA_TITULACAO
    ies_estrangeira = Column(String, nullable=False)
    qtd_alunos_beneficiados = Column(Integer, default=0, nullable=False)
    ano_referencia = Column(Integer, nullable=True)  # Linha de base 2017-2024 e monitoramento anual
    tema_id = Column(UUID(as_uuid=True), ForeignKey("tema.id", ondelete="SET NULL"), nullable=True)
    arquivo_id = Column(
        UUID(as_uuid=True), ForeignKey("arquivos.id", ondelete="SET NULL"), nullable=True
    )
    descricao = Column(Text, nullable=True)
    criado_em = Column(DateTime, default=agora_utc)
    atualizado_em = Column(DateTime, default=agora_utc, onupdate=agora_utc)


class BancaInternacional(Base):
    """Defesas e bancas com participação de membro estrangeiro (Dimensão 2 - Cooperação)."""

    __tablename__ = "bancas_internacionais"
    __table_args__ = (
        CheckConstraint(
            "regiao_geografica IS NULL "
            "OR regiao_geografica IN ("
            "'AFRICA', 'AMERICA_NORTE', 'AMERICA_LATINA_CARIBE', 'ASIA', 'EUROPA', 'OCEANIA'"
            ")",
            name="ck_bancas_regiao",
        ),
    )

    id = Column(
        UUID(as_uuid=True),
        primary_key=True,
        default=uuid.uuid4,
        server_default=text("gen_random_uuid()"),
    )
    rede_id = Column(String, ForeignKey("painel_config.rede_id"), nullable=False)
    ppg_id = Column(String, nullable=False)
    nivel = Column(String, nullable=False)  # Mestrado | Doutorado
    titulo_trabalho = Column(String, nullable=False)
    discente_nome = Column(String, nullable=False)
    membro_estrangeiro_nome = Column(String, nullable=False)
    ies_estrangeira = Column(String, nullable=False)
    pais_estrangeiro = Column(String, nullable=False)
    regiao_geografica = Column(String(32), nullable=True)
    is_brics = Column(Boolean, nullable=False, default=False, server_default=text("false"))
    data_defesa = Column(Date, nullable=False)
    formato = Column(String, nullable=False)  # Presencial | Remota / Videoconferência | Híbrida
    tipo_participacao = Column(String, nullable=True, default="examinador_externo")
    instituicao_id = Column(String, nullable=True)
    tema_id = Column(UUID(as_uuid=True), ForeignKey("tema.id", ondelete="SET NULL"), nullable=True)
    ano = Column(Integer, nullable=True)
    arquivo_id = Column(
        UUID(as_uuid=True), ForeignKey("arquivos.id", ondelete="SET NULL"), nullable=True
    )
    criado_em = Column(DateTime, default=agora_utc)
    atualizado_em = Column(DateTime, default=agora_utc, onupdate=agora_utc)


class RedeInternacional(Base):
    """Participação em Redes e Consórcios Internacionais (Dimensão 2 - Cooperação e Visibilidade)."""

    __tablename__ = "redes_internacionais"

    id = Column(
        UUID(as_uuid=True),
        primary_key=True,
        default=uuid.uuid4,
        server_default=text("gen_random_uuid()"),
    )
    rede_id = Column(
        String, ForeignKey("painel_config.rede_id", ondelete="CASCADE"), nullable=False
    )
    instituicao_id = Column(String, nullable=False)
    ppg_id = Column(String, nullable=True)
    tema_id = Column(UUID(as_uuid=True), ForeignKey("tema.id", ondelete="SET NULL"), nullable=True)
    nome_rede = Column(String, nullable=False)
    sigla = Column(String, nullable=True)
    pais_sede = Column(String, nullable=True)
    regiao_geografica = Column(String, nullable=True)
    is_brics = Column(Boolean, default=False, nullable=False)
    papel_ies = Column(String, default="membro_pleno", nullable=False)
    qtd_paises = Column(Integer, nullable=True)
    ano_ingresso = Column(Integer, nullable=True)
    ano = Column(Integer, nullable=True)
    status = Column(String, default="ativa", nullable=False)
    evidencia_arquivo_id = Column(
        UUID(as_uuid=True), ForeignKey("arquivos.id", ondelete="SET NULL"), nullable=True
    )
    criado_em = Column(DateTime, default=agora_utc)
    atualizado_em = Column(DateTime, default=agora_utc, onupdate=agora_utc)


class VisibilidadeInternacional(Base):
    """Eventos internacionais no exterior e marcos de visibilidade internacional (Dimensão 2)."""

    __tablename__ = "visibilidade_internacional"
    __table_args__ = (
        CheckConstraint(
            "categoria_participante IS NULL "
            "OR categoria_participante IN ('pos_graduando', 'docente', 'pesquisador', 'gestor', 'tecnico')",
            name="ck_visibilidade_cat_part",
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
    tipo_registro = Column(
        String, nullable=False
    )  # evento_exterior, premio_internacional, catedra_internacional, comite_editorial, outro
    titulo = Column(String, nullable=False)
    entidade_organizadora = Column(String, nullable=True)
    pais = Column(String, nullable=True)
    regiao_geografica = Column(String, nullable=True)
    is_brics = Column(Boolean, default=False, nullable=False)
    cidade = Column(String, nullable=True)
    data_evento = Column(Date, nullable=True)
    ano = Column(Integer, nullable=True)
    papel_participacao = Column(String, nullable=True)
    categoria_participante = Column(String(24), nullable=True)
    publico_estimado = Column(Integer, default=0)
    descricao = Column(Text, nullable=True)
    evidencia_arquivo_id = Column(
        UUID(as_uuid=True), ForeignKey("arquivos.id", ondelete="SET NULL"), nullable=True
    )
    criado_em = Column(DateTime, default=agora_utc)
    atualizado_em = Column(DateTime, default=agora_utc, onupdate=agora_utc)


# Aliases semânticos
ProjetoCooperacao = ProjetoCooperacaoAcademica
Parceria = AcordoCooperacao
Cotutela = CotutelaDuplaTitulacao


__all__ = [
    "ProjetoCooperacaoAcademica",
    "ProjetoCooperacao",
    "AcordoCooperacao",
    "Parceria",
    "CotutelaDuplaTitulacao",
    "Cotutela",
    "BancaInternacional",
    "RedeInternacional",
    "VisibilidadeInternacional",
]
