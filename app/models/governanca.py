# -*- coding: utf-8 -*-
"""
governanca.py — Modelos da Dimensão 1: Governança, Comitês, Gestão e Acompanhamento de Marcos.
"""

import uuid

from sqlalchemy import (
    Boolean,
    CheckConstraint,
    Column,
    Date,
    DateTime,
    Float,
    ForeignKey,
    Index,
    Integer,
    String,
    Text,
    text,
)
from sqlalchemy.dialects.postgresql import ARRAY, JSONB, UUID
from sqlalchemy.orm import relationship

from app.models.base import Base, agora_utc


class PlanoAcaoPei(Base):
    """Plano Estratégico de Internacionalização (PEI) por IES."""

    __tablename__ = "plano_acao_pei"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    rede_id = Column(String, ForeignKey("redes.id"), nullable=False)
    ies = Column(String, nullable=False)
    papel = Column(String)
    status = Column(String)
    data_envio = Column(Date)
    alinhamento_pdi = Column(JSONB)
    anuencia = Column(JSONB)
    pdi_referencia = Column(JSONB)
    ato_normativo = Column(String, nullable=True)
    ano_inicio = Column(Integer, nullable=True)
    ano_fim = Column(Integer, nullable=True)
    link_publico = Column(String, nullable=True)
    eixos = Column(JSONB, nullable=True)
    metas_resumo = Column(Text, nullable=True)
    arquivo_id = Column(
        UUID(as_uuid=True), ForeignKey("arquivos.id", ondelete="SET NULL"), nullable=True
    )
    ano_referencia = Column(Integer, nullable=True)
    pdi_inicio = Column(Integer, nullable=True)
    pdi_fim = Column(Integer, nullable=True)
    pdi_link = Column(String(512), nullable=True)
    anuencia_responsavel_nome = Column(String(255), nullable=True)
    anuencia_cargo = Column(String(128), nullable=True)
    anuencia_data = Column(Date, nullable=True)
    anuencia_arquivo_id = Column(
        UUID(as_uuid=True), ForeignKey("arquivos.id", ondelete="SET NULL"), nullable=True
    )


class GovernancaIes(Base):
    """Governança e infraestrutura de cada IES por ano (Dimensão 1)."""

    __tablename__ = "governanca_ies"
    __table_args__ = (
        CheckConstraint(
            "ppgs_nota_3 >= 0 AND ppgs_nota_4 >= 0",
            name="ck_governanca_ies_ppgs_notas_3_4",
        ),
    )

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    rede_id = Column(String, ForeignKey("redes.id"), nullable=False)
    ies = Column(String, nullable=False)
    ano = Column(Integer)
    unidade_ri = Column(String)
    centro_linguistico = Column(String)
    recursos = Column(ARRAY(String))
    recursos_descricao = Column(Text)
    sem_recursos = Column(Boolean)
    ppgs_nota_3 = Column(Integer, default=0, server_default=text("0"))
    ppgs_nota_4 = Column(Integer, default=0, server_default=text("0"))
    ppgs_nota_5 = Column(Integer)
    ppgs_nota_6 = Column(Integer)
    ppgs_nota_7 = Column(Integer)
    ppgs_total_porte = Column(Integer, default=0, server_default=text("0"))
    observacoes = Column(Text)
    semeado_de = Column(String)
    unidade_ri_arquivo_id = Column(
        UUID(as_uuid=True), ForeignKey("arquivos.id", ondelete="SET NULL"), nullable=True
    )
    centro_linguistico_arquivo_id = Column(
        UUID(as_uuid=True), ForeignKey("arquivos.id", ondelete="SET NULL"), nullable=True
    )
    recursos_arquivo_id = Column(
        UUID(as_uuid=True), ForeignKey("arquivos.id", ondelete="SET NULL"), nullable=True
    )


class ComiteRede(Base):
    """Comitês da Rede (Gestor e Administrativo)."""

    __tablename__ = "comites"
    __table_args__ = (
        CheckConstraint(
            "tipo_comite IN ('GESTOR', 'ADMINISTRATIVO')",
            name="ck_comites_tipo",
        ),
    )

    id = Column(
        UUID(as_uuid=True),
        primary_key=True,
        default=uuid.uuid4,
        server_default=text("gen_random_uuid()"),
    )
    rede_id = Column(String, ForeignKey("redes.id", ondelete="CASCADE"), nullable=False)
    tipo_comite = Column(String, nullable=False)  # 'GESTOR', 'ADMINISTRATIVO'
    descricao = Column(Text, nullable=True)
    ano_vigencia = Column(Integer, nullable=True)
    arquivo_ato_criacao_id = Column(
        UUID(as_uuid=True), ForeignKey("arquivos.id", ondelete="SET NULL"), nullable=True
    )
    criado_em = Column(DateTime, default=agora_utc)
    atualizado_em = Column(DateTime, default=agora_utc, onupdate=agora_utc)

    membros = relationship("MembroComite", back_populates="comite", cascade="all, delete-orphan")


class MembroComite(Base):
    """Membros integrantes de cada comitê da Rede."""

    __tablename__ = "membros_comite"
    __table_args__ = (
        CheckConstraint(
            "papel_comite IN ('PRESIDENTE', 'MEMBRO_PRO_REITORIA', 'MEMBRO_RI', 'MEMBRO_EXTERNO', 'COORDENADOR_TEMA', 'REPRESENTANTE_PROGRAMA', 'REPRESENTANTE_PPG')",
            name="ck_membros_comite_papel",
        ),
        Index(
            "uq_membros_comite_ies_papel",
            "comite_id",
            "instituicao_id",
            "papel_comite",
            unique=True,
            postgresql_where=text(
                "status = 'ativo' AND papel_comite IN ('MEMBRO_PRO_REITORIA', 'MEMBRO_RI')"
            ),
        ),
    )

    id = Column(
        UUID(as_uuid=True),
        primary_key=True,
        default=uuid.uuid4,
        server_default=text("gen_random_uuid()"),
    )
    comite_id = Column(
        UUID(as_uuid=True), ForeignKey("comites.id", ondelete="CASCADE"), nullable=False
    )
    rede_id = Column(String, ForeignKey("redes.id", ondelete="CASCADE"), nullable=True)
    instituicao_id = Column(String, nullable=False)  # IES de origem
    nome_representante = Column(String, nullable=False)
    cargo_institucional = Column(String, nullable=True)
    papel_comite = Column(
        String, nullable=False
    )  # 'PRESIDENTE', 'MEMBRO_PRO_REITORIA', 'MEMBRO_RI', 'MEMBRO_EXTERNO', 'COORDENADOR_TEMA', 'REPRESENTANTE_PPG'
    email = Column(String, nullable=True)
    tema_id = Column(UUID(as_uuid=True), ForeignKey("tema.id", ondelete="SET NULL"), nullable=True)
    ppg_id = Column(String, nullable=True)
    funcao_rede = Column(String, nullable=True)
    data_inicio = Column(Date, nullable=True)
    data_fim = Column(Date, nullable=True)
    status = Column(String, nullable=False, default="ativo")
    motivo_saida = Column(Text, nullable=True)
    # 4.1 A.1 (item 17.5): no fim do mandato do Pró-Reitor, situação da prestação de contas
    # dos repasses sob sua responsabilidade; `pendente` abre cobrança na régua até regularizar.
    situacao_prestacao_contas = Column(String(16), nullable=True)
    prestacao_contas_arquivo_id = Column(
        UUID(as_uuid=True), ForeignKey("arquivos.id", ondelete="SET NULL"), nullable=True
    )
    prestacao_contas_regularizada_em = Column(Date, nullable=True)
    portaria_arquivo_id = Column(
        UUID(as_uuid=True), ForeignKey("arquivos.id", ondelete="SET NULL"), nullable=True
    )
    nacionalidade = Column(String(64), nullable=True)
    possui_visto_permanente = Column(Boolean, nullable=True)
    data_comunicacao_capes = Column(Date, nullable=True)
    indicado_por_reuniao_id = Column(
        UUID(as_uuid=True), ForeignKey("reunioes.id", ondelete="SET NULL"), nullable=True
    )
    criado_em = Column(DateTime, default=agora_utc)
    atualizado_em = Column(DateTime, default=agora_utc, onupdate=agora_utc)

    comite = relationship("ComiteRede", back_populates="membros")


class PlanoGovernanca(Base):
    """Instrumentos operacionais e estratégicos de gestão da Rede (1:1 com Rede)."""

    __tablename__ = "plano_governanca"

    id = Column(
        UUID(as_uuid=True),
        primary_key=True,
        default=uuid.uuid4,
        server_default=text("gen_random_uuid()"),
    )
    rede_id = Column(
        String, ForeignKey("redes.id", ondelete="CASCADE"), unique=True, nullable=False
    )
    organograma_deliberativo = Column(Text, nullable=True)
    politica_distribuicao_recursos = Column(Text, nullable=True)
    diretrizes_inclusao_assimetrias = Column(Text, nullable=True)
    plano_comunicacao_difusao = Column(Text, nullable=True)
    gestao_riscos_mitigacao = Column(Text, nullable=True)
    contrapartidas_institucionais = Column(Text, nullable=True)
    compartilhamento_conhecimento_sociedade = Column(Text, nullable=True)
    compartilhamento_praticas_gestao = Column(Text, nullable=True)
    justificativa_composicao_rede = Column(Text, nullable=True)
    responsabilidades_comite_gestor = Column(Text, nullable=True)
    responsabilidades_comite_administrativo = Column(Text, nullable=True)
    responsabilidades_coordenadores_tema = Column(Text, nullable=True)
    controle_monitoramento = Column(Text, nullable=True)
    ano_vigencia = Column(Integer, nullable=True)
    arquivo_id = Column(
        UUID(as_uuid=True), ForeignKey("arquivos.id", ondelete="SET NULL"), nullable=True
    )
    criado_em = Column(DateTime, default=agora_utc)
    atualizado_em = Column(DateTime, default=agora_utc, onupdate=agora_utc)


class MarcoGovernanca(Base):
    """Acompanhamento de entregas e marcos obrigatórios dos 5 anos de projeto."""

    __tablename__ = "marcos_governanca"
    __table_args__ = (
        CheckConstraint(
            "tipo_marco IN ('ATA_INICIAL_60_DIAS', 'RELATORIO_ANO_1', 'AVALIACAO_INTERMEDIARIA_ANO_2', 'RELATORIO_ANO_3', 'AVALIACAO_FINAL_ANO_5', 'INDICADORES_EVOLUCAO', 'PRESTACAO_CONTAS_ANUAL', 'PRESTACAO_CONTAS_FINAL', 'RELATORIO_FINAL_PROJETO_30_DIAS', 'RELATORIO_PARCIAL_PROJETO', 'DESISTENCIA_30_DIAS')",
            name="ck_marcos_governanca_tipo",
        ),
        CheckConstraint(
            "status_entrega IN ('PENDENTE', 'ENTREGUE', 'APROVADA_CAPES', 'REJEITADA')",
            name="ck_marcos_governanca_status",
        ),
        CheckConstraint(
            "percentual_cumprimento_metas IS NULL OR percentual_cumprimento_metas BETWEEN 0 AND 100",
            name="ck_marcos_percentual",
        ),
        # Onda 2.6 / M-05: exercício do marco, dentro da vigência do Edital.
        CheckConstraint(
            "ano_referencia IS NULL OR ano_referencia BETWEEN 2026 AND 2031",
            name="ck_marcos_governanca_ano_ref",
        ),
        Index("ix_marcos_governanca_rede_ano", "rede_id", "ano_referencia"),
    )

    id = Column(
        UUID(as_uuid=True),
        primary_key=True,
        default=uuid.uuid4,
        server_default=text("gen_random_uuid()"),
    )
    rede_id = Column(String, ForeignKey("redes.id", ondelete="CASCADE"), nullable=False)
    tipo_marco = Column(String, nullable=False)
    ano_referencia = Column(Integer, nullable=True)
    data_limite_capes = Column(Date, nullable=False)
    data_entrega_efetiva = Column(Date, nullable=True)
    status_entrega = Column(String, default="PENDENTE", nullable=False)
    percentual_cumprimento_metas = Column(Float, nullable=True)
    ies = Column(String, nullable=True)
    tema_id = Column(UUID(as_uuid=True), ForeignKey("tema.id", ondelete="SET NULL"), nullable=True)
    projeto_id = Column(String, ForeignKey("projeto.id", ondelete="SET NULL"), nullable=True)
    arquivo_comprobatorio_id = Column(
        UUID(as_uuid=True), ForeignKey("arquivos.id", ondelete="SET NULL"), nullable=True
    )
    reuniao_id = Column(
        UUID(as_uuid=True), ForeignKey("reunioes.id", ondelete="SET NULL"), nullable=True
    )
    liberacao_recursos_suspensa = Column(
        Boolean, nullable=False, default=False, server_default=text("false")
    )
    # Form 1.7: protocolo SEI da entrega e justificativa quando o marco não é executado.
    protocolo_sei = Column(String(64), nullable=True)
    justificativa_nao_execucao = Column(Text, nullable=True)
    observacoes = Column(Text, nullable=True)
    criado_em = Column(DateTime, default=agora_utc)
    atualizado_em = Column(DateTime, default=agora_utc, onupdate=agora_utc)


class AcaoComunicacao(Base):
    """Rastreamento de ações de comunicação e divulgação científica (subdomínio de Governança)."""

    __tablename__ = "acoes_comunicacao"
    __table_args__ = (
        CheckConstraint(
            "tipo_midia IN ('SITE_INSTITUCIONAL', 'REDE_SOCIAL', 'IMPRENSA', 'EVENTO', 'OUTRO')",
            name="ck_acoes_comunicacao_tipo_midia",
        ),
        CheckConstraint(
            "idioma IN ('PORTUGUES', 'INGLES', 'ESPANHOL', 'OUTRO')",
            name="ck_acoes_comunicacao_idioma",
        ),
    )

    id = Column(
        UUID(as_uuid=True),
        primary_key=True,
        default=uuid.uuid4,
        server_default=text("gen_random_uuid()"),
    )
    rede_id = Column(String, ForeignKey("redes.id", ondelete="CASCADE"), nullable=False)
    data_publicacao = Column(Date, nullable=False)
    tipo_midia = Column(
        String, nullable=False
    )  # 'SITE_INSTITUCIONAL', 'REDE_SOCIAL', 'IMPRENSA', 'EVENTO', 'OUTRO'
    idioma = Column(String, nullable=False)  # 'PORTUGUES', 'INGLES', 'ESPANHOL', 'OUTRO'
    titulo_acao = Column(String, nullable=False)
    url_comprovacao = Column(String, nullable=True)
    cita_capes = Column(Boolean, nullable=False, default=False, server_default=text("false"))
    # Form 1.6: processo/texto da citação à CAPES na peça.
    citacao_capes_texto = Column(Text, nullable=True)
    instituicao_id = Column(String, nullable=True)
    tema_id = Column(UUID(as_uuid=True), ForeignKey("tema.id", ondelete="SET NULL"), nullable=True)
    ano = Column(Integer, nullable=True)
    canal = Column(String, nullable=True)
    autor = Column(String, nullable=True)
    destaque = Column(Boolean, default=False, nullable=False, server_default=text("false"))
    resumo = Column(Text, nullable=True)
    arquivo_id = Column(
        UUID(as_uuid=True), ForeignKey("arquivos.id", ondelete="SET NULL"), nullable=True
    )
    criado_em = Column(DateTime, default=agora_utc)
    atualizado_em = Column(DateTime, default=agora_utc, onupdate=agora_utc)

    # Verificação do link (coletor comunicacao_link — Formulário 1.6)
    link_ok = Column(Boolean, nullable=True)
    link_status = Column(Integer, nullable=True)
    link_verificado_em = Column(DateTime(timezone=True), nullable=True)
    # 'ativo' | 'fora_do_ar' | None (não verificado)
    link_situacao = Column(String(16), nullable=True)
    link_falhas_consecutivas = Column(Integer, nullable=False, default=0, server_default=text("0"))
    # 'automatico' | 'manual'
    link_origem_status = Column(
        String(16), nullable=False, default="automatico", server_default=text("'automatico'")
    )
    link_marcado_manualmente_em = Column(DateTime(timezone=True), nullable=True)
    link_marcado_manualmente_por = Column(String(255), nullable=True)


class CompartilhamentoInfraestrutura(Base):
    """Compartilhamento efetivo de infraestrutura entre IES cedente e IES beneficiária (Edital 7.2.II)."""

    __tablename__ = "compartilhamento_infraestrutura"
    __table_args__ = (
        CheckConstraint(
            "ies_cedente_id <> ies_beneficiaria_id",
            name="ck_compartilhamento_ies_distintas",
        ),
    )

    id = Column(
        UUID(as_uuid=True),
        primary_key=True,
        default=uuid.uuid4,
        server_default=text("gen_random_uuid()"),
    )
    rede_id = Column(String, ForeignKey("redes.id", ondelete="CASCADE"), nullable=False)
    ies_cedente_id = Column(String, nullable=False)
    ies_beneficiaria_id = Column(String, nullable=False)
    tema_id = Column(UUID(as_uuid=True), ForeignKey("tema.id", ondelete="SET NULL"), nullable=True)
    tipo_infraestrutura = Column(String, nullable=False)
    descricao_uso = Column(Text, nullable=True)
    qtd_beneficiarios = Column(Integer, default=0)
    ano = Column(Integer, nullable=True)
    evidencia_arquivo_id = Column(
        UUID(as_uuid=True), ForeignKey("arquivos.id", ondelete="SET NULL"), nullable=True
    )
    criado_em = Column(DateTime, default=agora_utc)
    atualizado_em = Column(DateTime, default=agora_utc, onupdate=agora_utc)


# Aliases semânticos
Comite = ComiteRede
Marco = MarcoGovernanca
Comunicacao = AcaoComunicacao


__all__ = [
    "PlanoAcaoPei",
    "GovernancaIes",
    "ComiteRede",
    "Comite",
    "MembroComite",
    "PlanoGovernanca",
    "MarcoGovernanca",
    "Marco",
    "AcaoComunicacao",
    "Comunicacao",
    "CompartilhamentoInfraestrutura",
]


class SolicitacaoCapes(Base):
    """Solicitações de informações adicionais ou justificativas da CAPES (MET-07, MET-09)."""

    __tablename__ = "solicitacoes_capes"

    id = Column(
        UUID(as_uuid=True),
        primary_key=True,
        default=uuid.uuid4,
        server_default=text("gen_random_uuid()"),
    )
    rede_id = Column(String, ForeignKey("redes.id", ondelete="CASCADE"), nullable=False)
    projeto_id = Column(String, ForeignKey("projeto.id", ondelete="SET NULL"), nullable=True)
    bolsa_id = Column(
        UUID(as_uuid=True), ForeignKey("bolsas_mobilidade.id", ondelete="SET NULL"), nullable=True
    )
    tipo = Column(String(64), nullable=False, default="informacoes_adicionais")
    descricao = Column(Text, nullable=True)
    data_solicitacao = Column(Date, nullable=False)
    prazo = Column(Date, nullable=False)
    data_resposta = Column(Date, nullable=True)
    status = Column(String(32), nullable=False, default="pendente")
    arquivo_id = Column(
        UUID(as_uuid=True), ForeignKey("arquivos.id", ondelete="SET NULL"), nullable=True
    )
    criado_em = Column(DateTime(timezone=True), default=agora_utc)
    atualizado_em = Column(DateTime(timezone=True), default=agora_utc, onupdate=agora_utc)
