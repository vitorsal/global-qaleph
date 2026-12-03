# -*- coding: utf-8 -*-
"""
orcamento.py — Modelo de Linhas Orçamentárias, fontes de recurso, rubricas e repasses.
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
from sqlalchemy.dialects.postgresql import ARRAY, JSONB, UUID
from sqlalchemy.orm import relationship

from app.models.base import Base, agora_utc


class Orcamento(Base):
    """Linhas orçamentárias anuais por rubrica, fonte, tema e IES."""

    __tablename__ = "orcamento"
    __table_args__ = (
        CheckConstraint(
            "(CASE WHEN instituicao_id IS NOT NULL THEN 1 ELSE 0 END + "
            "CASE WHEN tema_id IS NOT NULL THEN 1 ELSE 0 END + "
            "CASE WHEN projeto_id IS NOT NULL THEN 1 ELSE 0 END) = 1",
            name="ck_orcamento_recurso_nivel_exclusivo",
        ),
        CheckConstraint(
            "natureza_despesa IS NULL OR natureza_despesa IN ('custeio', 'missoes', 'bolsas')",
            name="ck_orcamento_natureza",
        ),
        CheckConstraint(
            "instrumento_repasse IS NULL OR instrumento_repasse IN ("
            "'descentralizacao_orcamentaria', 'transferencia_voluntaria', 'auxpe', "
            "'ted_simec', 'convenio_transfere_gov', 'ted', 'convenio', 'outro')",
            name="ck_orcamento_instrumento",
        ),
        CheckConstraint(
            "exercicio IS NULL OR exercicio BETWEEN 2026 AND 2031",
            name="ck_orcamento_exercicio",
        ),
        CheckConstraint(
            "permitir_remanejamento = false OR autorizacao_previa_capes_numero IS NOT NULL",
            name="ck_orcamento_remanejamento_autorizacao",
        ),
    )

    id = Column(String, primary_key=True)
    rede_id = Column(String, ForeignKey("redes.id"), nullable=False)
    coordenador = Column(String, nullable=True)
    papel = Column(String, nullable=True)
    aprovado = Column(Numeric)
    executado = Column(Numeric)
    devolvido = Column(Numeric(14, 2), default=0, server_default=text("0"))
    exercicio = Column(Integer)
    fonte = Column(String)
    fonte_nome = Column(String)
    instrumento_repasse = Column(String)
    missao_parametros = Column(JSONB)
    natureza_despesa = Column(String)
    nivel = Column(String)
    instituicao_id = Column(String, nullable=True)
    tema_id = Column(UUID(as_uuid=True), ForeignKey("tema.id", ondelete="SET NULL"), nullable=True)
    projeto_id = Column(String, ForeignKey("projeto.id", ondelete="SET NULL"), nullable=True)
    rubrica = Column(String)
    solicitado = Column(Numeric)
    valor_empenhado = Column(Numeric)
    tema = Column(String, nullable=True)
    ies = Column(String, nullable=True)
    tipo_recurso_auxpe = Column(String, nullable=True)
    vedacao_verificada = Column(Boolean, default=False)
    autorizacao_previa_capes_numero = Column(String(64), nullable=True)
    autorizacao_previa_capes_data = Column(Date, nullable=True)
    arquivo_autorizacao_id = Column(
        UUID(as_uuid=True), ForeignKey("arquivos.id", ondelete="SET NULL"), nullable=True
    )
    permitir_remanejamento = Column(
        Boolean, nullable=False, default=False, server_default=text("false")
    )
    arquivo_id = Column(
        UUID(as_uuid=True), ForeignKey("arquivos.id", ondelete="SET NULL"), nullable=True
    )
    criado_por = Column(String(255), nullable=True)
    atualizado_por = Column(String(255), nullable=True)


class Contrapartida(Base):
    """Contrapartidas institucionais ofertadas e comprovadas pelas IES da Rede."""

    __tablename__ = "contrapartidas"
    __table_args__ = (
        CheckConstraint(
            "codigo_contrapartida IS NULL OR codigo_contrapartida IN ("
            "'I_ATIVIDADES_LETIVAS_INT', 'II_PAGINAS_PPG_IDIOMAS', 'III_TREINAMENTO_CAPACITACAO', "
            "'IV_ACOLHIMENTO_VISITANTES', 'V_COMPARTILHAMENTO_IDIOMAS', 'VI_MANUTENCAO_INSTITUCIONAL', "
            "'VII_ASSINATURAS_ANUIDADES', 'VIII_LOCACAO_EQUIPAMENTOS_ROTINEIROS')",
            name="ck_contrapartidas_codigo",
        ),
        CheckConstraint(
            "status IN ('ofertada', 'em_execucao', 'cumprida', 'nao_cumprida')",
            name="ck_contrapartidas_status",
        ),
        CheckConstraint(
            "exercicio BETWEEN 2026 AND 2031",
            name="ck_contrapartidas_exercicio",
        ),
    )

    id = Column(
        UUID(as_uuid=True),
        primary_key=True,
        default=uuid.uuid4,
        server_default=text("gen_random_uuid()"),
    )
    rede_id = Column(String(64), ForeignKey("redes.id"), nullable=False)
    ies = Column(String(64), nullable=False)
    codigo_contrapartida = Column(String(64), nullable=True)
    obrigatoria = Column(Boolean, nullable=False, default=False, server_default=text("false"))
    descricao = Column(Text, nullable=False)
    valor_estimado = Column(Numeric(12, 2), nullable=False, default=0)
    exercicio = Column(Integer, nullable=False)
    responsavel = Column(String(255), nullable=True)
    status = Column(String(32), nullable=False, default="ofertada")
    comprovacao = Column(Text, nullable=True)
    tema_id = Column(UUID(as_uuid=True), ForeignKey("tema.id", ondelete="SET NULL"), nullable=True)
    arquivo_id = Column(
        UUID(as_uuid=True), ForeignKey("arquivos.id", ondelete="SET NULL"), nullable=True
    )
    criado_por = Column(String(255), nullable=True)
    atualizado_por = Column(String(255), nullable=True)
    criado_em = Column(DateTime(timezone=True), default=agora_utc)
    atualizado_em = Column(DateTime(timezone=True), default=agora_utc, onupdate=agora_utc)


class Fap(Base):
    """Aportes financeiros das Fundações de Amparo à Pesquisa (FAPs) às IES."""

    __tablename__ = "faps"
    __table_args__ = (
        CheckConstraint(
            "status IN ('negociacao', 'vigente', 'encerrado')",
            name="ck_faps_status",
        ),
        CheckConstraint(
            "exercicio BETWEEN 2026 AND 2031",
            name="ck_faps_exercicio",
        ),
    )

    id = Column(
        UUID(as_uuid=True),
        primary_key=True,
        default=uuid.uuid4,
        server_default=text("gen_random_uuid()"),
    )
    rede_id = Column(String(64), ForeignKey("redes.id"), nullable=False)
    fap = Column(String(128), nullable=False)
    ies_beneficiaria = Column(String(64), nullable=False)
    itens_fomentados = Column(ARRAY(String), nullable=True)
    valor_estimado = Column(Numeric(12, 2), nullable=False, default=0)
    valor_repassado = Column(Numeric(12, 2), default=0)
    valor_executado = Column(Numeric(12, 2), default=0)
    exercicio = Column(Integer, nullable=False)
    status = Column(String(32), nullable=False, default="vigente")
    tema_id = Column(UUID(as_uuid=True), ForeignKey("tema.id", ondelete="SET NULL"), nullable=True)
    numero_act = Column(String(64), nullable=True)
    data_assinatura_act = Column(Date, nullable=True)
    vigencia_act_inicio = Column(Date, nullable=True)
    vigencia_act_fim = Column(Date, nullable=True)
    arquivo_act_id = Column(
        UUID(as_uuid=True), ForeignKey("arquivos.id", ondelete="SET NULL"), nullable=True
    )
    arquivo_plano_trabalho_id = Column(
        UUID(as_uuid=True), ForeignKey("arquivos.id", ondelete="SET NULL"), nullable=True
    )
    arquivo_id = Column(
        UUID(as_uuid=True), ForeignKey("arquivos.id", ondelete="SET NULL"), nullable=True
    )
    criado_por = Column(String(255), nullable=True)
    atualizado_por = Column(String(255), nullable=True)
    criado_em = Column(DateTime(timezone=True), default=agora_utc)
    atualizado_em = Column(DateTime(timezone=True), default=agora_utc, onupdate=agora_utc)


class RedeParametrosOrcamentarios(Base):
    """Parâmetros orçamentários da Rede (porte agregado limitado a 200 PPGs e teto anual/4 anos)."""

    __tablename__ = "rede_parametros_orcamentarios"
    __table_args__ = (
        CheckConstraint("porte_agregado_limitado <= 200", name="ck_rede_param_porte_200"),
        CheckConstraint(
            "percentual_reducao IS NULL OR percentual_reducao <= 30",
            name="ck_rede_param_reducao_30",
        ),
    )

    rede_id = Column(String, ForeignKey("redes.id", ondelete="CASCADE"), primary_key=True)
    qtd_ies = Column(Integer, nullable=False)
    porte_agregado_ppgs = Column(Integer, nullable=False)
    porte_agregado_limitado = Column(Integer, nullable=False)
    teto_anual = Column(Numeric(16, 2), nullable=False)
    teto_total_4_anos = Column(Numeric(16, 2), nullable=False)
    valor_solicitado = Column(Numeric(16, 2), nullable=True)
    valor_aprovado = Column(Numeric(16, 2), nullable=True)
    percentual_reducao = Column(Numeric(5, 2), nullable=True)
    data_readequacao = Column(Date, nullable=True)
    arquivo_readequacao_id = Column(
        UUID(as_uuid=True), ForeignKey("arquivos.id", ondelete="SET NULL"), nullable=True
    )
    criado_em = Column(DateTime(timezone=True), default=agora_utc, server_default=text("now()"))
    atualizado_em = Column(
        DateTime(timezone=True), default=agora_utc, onupdate=agora_utc, server_default=text("now()")
    )


class Devolucao(Base):
    """Registros de devolução de recursos via GRU ao Tesouro/CAPES."""

    __tablename__ = "devolucoes"
    __table_args__ = (
        CheckConstraint("valor > 0", name="ck_devolucoes_valor_positivo"),
        CheckConstraint(
            "natureza IN ('saldo_nao_executado', 'valor_ja_executado')",
            name="ck_devolucoes_natureza",
        ),
    )

    id = Column(
        UUID(as_uuid=True),
        primary_key=True,
        default=uuid.uuid4,
        server_default=text("gen_random_uuid()"),
    )
    rede_id = Column(String, ForeignKey("redes.id", ondelete="CASCADE"), nullable=False)
    relatorio_id = Column(
        UUID(as_uuid=True),
        ForeignKey("relatorios_prestacao_contas.id", ondelete="SET NULL"),
        nullable=True,
    )
    orcamento_id = Column(String, ForeignKey("orcamento.id", ondelete="SET NULL"), nullable=True)
    repasse_id = Column(
        UUID(as_uuid=True), ForeignKey("repasses.id", ondelete="SET NULL"), nullable=True
    )
    ies = Column(String, nullable=True)
    tema_id = Column(UUID(as_uuid=True), ForeignKey("tema.id", ondelete="SET NULL"), nullable=True)
    exercicio = Column(Integer, nullable=False)
    valor = Column(Numeric(14, 2), nullable=False)
    motivo = Column(Text, nullable=False)
    # 4.1 C.3: `saldo_nao_executado` abate o saldo; `valor_ja_executado` (glosa) não abate de novo.
    natureza = Column(
        String(32),
        nullable=False,
        default="saldo_nao_executado",
        server_default=text("'saldo_nao_executado'"),
    )
    numero_gru = Column(String(64), nullable=True)
    data_devolucao = Column(Date, nullable=False)
    comprovante_arquivo_id = Column(
        UUID(as_uuid=True), ForeignKey("arquivos.id", ondelete="RESTRICT"), nullable=True
    )
    criado_em = Column(DateTime(timezone=True), default=agora_utc, server_default=text("now()"))
    atualizado_em = Column(
        DateTime(timezone=True), default=agora_utc, onupdate=agora_utc, server_default=text("now()")
    )


class CatalogoItemFomentoFap(Base):
    """Catálogo normativo de itens elegíveis para fomento pelas FAPs (Edital 15.1)."""

    __tablename__ = "catalogo_item_fomento_fap"

    codigo = Column(String(48), primary_key=True)
    descricao = Column(Text, nullable=False)
    base_normativa = Column(String(32), nullable=False)


class CatalogoContrapartidaObrigatoria(Base):
    """Catálogo, por rede, das contrapartidas obrigatórias do edital (configurável)."""

    __tablename__ = "catalogo_contrapartida_obrigatoria"

    rede_id = Column(String(64), ForeignKey("redes.id", ondelete="CASCADE"), primary_key=True)
    codigo = Column(String(64), primary_key=True)
    tipo = Column(String(128), nullable=False)
    descricao = Column(Text, nullable=False)
    ordem = Column(Integer, nullable=False, default=0)


__all__ = [
    "Orcamento",
    "Contrapartida",
    "Fap",
    "RedeParametrosOrcamentarios",
    "Devolucao",
    "CatalogoItemFomentoFap",
    "CatalogoContrapartidaObrigatoria",
]


class OrcamentoEnvelope(Base):
    """Envelope orçamentário por agência financiadora (rateio do Comitê Gestor)."""

    __tablename__ = "orcamento_envelopes"

    id = Column(String(64), primary_key=True)
    rede_id = Column(
        String(64),
        ForeignKey("redes.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    agencia_financiadora = Column(String(128), nullable=False)
    fonte = Column(String(32), nullable=True)
    fonte_nome = Column(String(128), nullable=True)
    valor_total_aprovado = Column(Numeric(16, 2), nullable=False)
    vigencia_inicio = Column(String(10), nullable=True)  # AAAA-MM
    vigencia_fim = Column(String(10), nullable=True)  # AAAA-MM
    exercicio = Column(Integer, nullable=True)
    criado_por = Column(String(255), nullable=True)
    atualizado_por = Column(String(255), nullable=True)
    criado_em = Column(DateTime(timezone=True), default=agora_utc)
    atualizado_em = Column(DateTime(timezone=True), default=agora_utc, onupdate=agora_utc)

    linhas = relationship(
        "OrcamentoEnvelopeLinha",
        back_populates="envelope",
        cascade="all, delete-orphan",
        order_by="OrcamentoEnvelopeLinha.ordem",
    )


class OrcamentoEnvelopeLinha(Base):
    """Linha de rateio de um envelope (tema × rubrica × ano)."""

    __tablename__ = "orcamento_envelope_linhas"

    id = Column(
        UUID(as_uuid=True),
        primary_key=True,
        default=uuid.uuid4,
        server_default=text("gen_random_uuid()"),
    )
    envelope_id = Column(
        String(64),
        ForeignKey("orcamento_envelopes.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    ordem = Column(Integer, nullable=False, default=0)
    tema = Column(String(255), nullable=True)
    rubrica = Column(String(64), nullable=True)
    ano = Column(Integer, nullable=True)
    valor = Column(Numeric(16, 2), nullable=False, default=0)

    envelope = relationship("OrcamentoEnvelope", back_populates="linhas")
