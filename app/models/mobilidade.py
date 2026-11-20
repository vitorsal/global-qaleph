# -*- coding: utf-8 -*-
"""
mobilidade.py — Modelos da Dimensão 5: Mobilidade Acadêmica Internacional e Missões de Trabalho.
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
from sqlalchemy.dialects.postgresql import UUID

from app.models.base import Base, agora_utc


class DiagnosticoMobilidade(Base):
    """Diagnóstico agregado de mobilidade (linha de base 2017-2024) sem dados nominais."""

    __tablename__ = "diagnostico_mobilidade"
    __table_args__ = (
        CheckConstraint(
            "continente IN ('AFRICA', 'AMERICA_NORTE', 'AMERICA_LATINA_CARIBE', 'ASIA', 'EUROPA', 'OCEANIA')",
            name="ck_diagnostico_mobilidade_continente",
        ),
        CheckConstraint("tipo_fluxo IN ('IN', 'OUT')", name="ck_diagnostico_mobilidade_tipo_fluxo"),
        CheckConstraint("qtd_bolsas >= 0", name="ck_diagnostico_mobilidade_qtd_bolsas"),
        CheckConstraint(
            "formato IS NULL OR formato IN ('presencial', 'virtual', 'hibrido')",
            name="ck_diag_mob_formato",
        ),
        CheckConstraint(
            "categoria_beneficiario IS NULL "
            "OR categoria_beneficiario IN ('pos_graduando', 'docente', 'pesquisador', 'gestor', 'tecnico')",
            name="ck_diag_mob_categoria",
        ),
        CheckConstraint(
            "ano_referencia IS NULL OR ano_referencia BETWEEN 2017 AND 2024",
            name="ck_diag_mob_ano",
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
    continente = Column(
        String, nullable=False
    )  # AFRICA, AMERICA_NORTE, AMERICA_LATINA_CARIBE, ASIA, EUROPA, OCEANIA
    tipo_fluxo = Column(String, nullable=False)  # IN, OUT
    modalidade = Column(String, nullable=False)
    qtd_bolsas = Column(Integer, nullable=False, default=0)
    ano_referencia = Column(Integer, nullable=True)
    tema_id = Column(String, nullable=True)
    categoria_beneficiario = Column(String, nullable=True)
    agencia_fomento = Column(String, nullable=True)
    com_acordo = Column(Boolean, nullable=True)
    is_brics = Column(Boolean, nullable=False, default=False, server_default=text("false"))
    # País de destino (OUT) ou de origem (IN). Continente e BRICS derivam dele;
    # BRICS é ortogonal (o país conta no continente e também em BRICS).
    pais = Column(String(128), nullable=True)
    formato = Column(
        String(12), nullable=True
    )  # presencial, virtual, hibrido (NULL = não informado)
    mantenedora = Column(String(128), nullable=True)
    arquivo_id = Column(
        UUID(as_uuid=True), ForeignKey("arquivos.id", ondelete="SET NULL"), nullable=True
    )
    criado_em = Column(DateTime, default=agora_utc)
    atualizado_em = Column(DateTime, default=agora_utc, onupdate=agora_utc)


class BolsaMobilidade(Base):
    """Execução e planejamento de bolsas futuras (Dimensão 5 - Mobilidade, Modelo Híbrido)."""

    __tablename__ = "bolsas_mobilidade"
    __table_args__ = (
        CheckConstraint("tipo_fluxo IN ('IN', 'OUT')", name="ck_bolsas_mobilidade_tipo_fluxo"),
        CheckConstraint(
            "origem_registro IN ('SISTEMA_PEDIDOS', 'MANUAL_EXTERNO')",
            name="ck_bolsas_origem_registro",
        ),
        CheckConstraint(
            "ano IS NULL OR ano BETWEEN 2026 AND 2030",
            name="ck_bolsas_mobilidade_ano",
        ),
        CheckConstraint(
            "modalidade IN ("
            "'DOUTORADO_SANDUICHE_EXTERIOR', 'PROFESSOR_VISITANTE_SENIOR', 'PROFESSOR_VISITANTE_JUNIOR', 'CAPACITACAO_CURTA_DURACAO', "
            "'PROFESSOR_VISITANTE_BRASIL', 'JOVEM_TALENTO_BRASIL', 'POS_DOUTORADO_BRASIL', 'DOUTORADO_SANDUICHE_BRASIL', "
            "'DOUTORADO_SANDUICHE', 'PROFESSOR_VISITANTE_OUT', 'CAPACITACAO_CURTA', "
            "'PROFESSOR_VISITANTE_IN', 'JOVEM_TALENTO', 'POS_DOC_IN'"
            ")",
            name="ck_bolsas_modalidade",
        ),
        CheckConstraint(
            "(modalidade IN ('DOUTORADO_SANDUICHE_EXTERIOR', 'PROFESSOR_VISITANTE_SENIOR', 'PROFESSOR_VISITANTE_JUNIOR', 'CAPACITACAO_CURTA_DURACAO', 'DOUTORADO_SANDUICHE', 'PROFESSOR_VISITANTE_OUT', 'CAPACITACAO_CURTA') AND tipo_fluxo = 'OUT') "
            "OR "
            "(modalidade IN ('PROFESSOR_VISITANTE_BRASIL', 'JOVEM_TALENTO_BRASIL', 'POS_DOUTORADO_BRASIL', 'DOUTORADO_SANDUICHE_BRASIL', 'PROFESSOR_VISITANTE_IN', 'JOVEM_TALENTO', 'POS_DOC_IN') AND tipo_fluxo = 'IN')",
            name="ck_bolsas_modalidade_fluxo",
        ),
        CheckConstraint(
            "(modalidade IN ('DOUTORADO_SANDUICHE_EXTERIOR', 'DOUTORADO_SANDUICHE') AND (duracao_meses IS NULL OR duracao_meses BETWEEN 4 AND 9)) "
            "OR (modalidade IN ('PROFESSOR_VISITANTE_SENIOR', 'PROFESSOR_VISITANTE_JUNIOR', 'PROFESSOR_VISITANTE_OUT') AND (duracao_meses IS NULL OR duracao_meses BETWEEN 2 AND 10)) "
            "OR (modalidade IN ('CAPACITACAO_CURTA_DURACAO', 'CAPACITACAO_CURTA') AND (duracao_dias IS NULL OR duracao_dias BETWEEN 15 AND 90)) "
            "OR (modalidade IN ('PROFESSOR_VISITANTE_BRASIL', 'PROFESSOR_VISITANTE_IN') AND (duracao_meses IS NULL OR duracao_meses BETWEEN 0.5 AND 12)) "
            "OR (modalidade IN ('JOVEM_TALENTO_BRASIL', 'POS_DOUTORADO_BRASIL', 'JOVEM_TALENTO', 'POS_DOC_IN') AND (duracao_meses IS NULL OR duracao_meses BETWEEN 6 AND 12)) "
            "OR (modalidade = 'DOUTORADO_SANDUICHE_BRASIL' AND (duracao_meses IS NULL OR duracao_meses BETWEEN 6 AND 10))",
            name="ck_bolsas_duracao_modalidade",
        ),
        CheckConstraint(
            "qtd_periodos_fracionamento BETWEEN 1 AND 3",
            name="ck_bolsas_fracionamento_range",
        ),
        CheckConstraint(
            "qtd_periodos_fracionamento = 1 OR modalidade IN ('PROFESSOR_VISITANTE_BRASIL', 'PROFESSOR_VISITANTE_IN')",
            name="ck_bolsas_fracionamento_pvb",
        ),
        CheckConstraint(
            "duracao_acumulada_meses IS NULL OR duracao_acumulada_meses <= 36",
            name="ck_bolsas_duracao_acumulada_36",
        ),
        CheckConstraint(
            "status IS NULL OR status IN ('planejada', 'concedida', 'implementada', 'em_andamento', 'em_curso', 'suspensa_licenca_parental', 'concluida', 'cancelada', 'desistencia', 'em_intersticio', 'finalizada')",
            name="ck_bolsas_status",
        ),
        CheckConstraint(
            "formato IN ('presencial', 'virtual', 'hibrido')",
            name="ck_bolsas_formato",
        ),
        CheckConstraint(
            "categoria_beneficiario IS NULL "
            "OR categoria_beneficiario IN ('pos_graduando', 'docente', 'pesquisador', 'gestor', 'tecnico')",
            name="ck_bolsas_categoria",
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
    beneficiario_id = Column(String, nullable=True)
    beneficiario_nome = Column(String, nullable=True)
    modalidade = Column(String, nullable=False)
    duracao_meses = Column(Numeric, nullable=True)
    duracao_dias = Column(Integer, nullable=True)
    tipo_fluxo = Column(String, nullable=False)  # IN, OUT
    pais_destino = Column(String, nullable=True)
    pais_origem = Column(String, nullable=True)
    continente = Column(String, nullable=True)
    is_brics = Column(Boolean, default=False, nullable=False)
    formato = Column(
        String(12), nullable=False, default="presencial", server_default=text("'presencial'")
    )
    com_acordo = Column(Boolean, default=False, nullable=False)
    acordo_id = Column(
        UUID(as_uuid=True), ForeignKey("acordos_cooperacao.id", ondelete="SET NULL"), nullable=True
    )
    categoria_beneficiario = Column(String, nullable=True)
    ppg_id = Column(String, nullable=True)
    fonte_recurso = Column(String, nullable=True)
    data_inicio = Column(Date, nullable=True)
    data_fim = Column(Date, nullable=True)
    status = Column(String, default="planejada")
    valor_mensal = Column(Numeric, nullable=True)
    tema_id = Column(String, nullable=True)
    projeto_id = Column(String, nullable=True)
    ano = Column(Integer, nullable=True)
    arquivo_id = Column(
        UUID(as_uuid=True), ForeignKey("arquivos.id", ondelete="SET NULL"), nullable=True
    )
    edital_interno_id = Column(
        UUID(as_uuid=True), ForeignKey("editais_internos.id", ondelete="SET NULL"), nullable=True
    )
    origem_registro = Column(
        String, default="MANUAL_EXTERNO", nullable=False
    )  # SISTEMA_PEDIDOS, MANUAL_EXTERNO
    declaracao_ausencia_parentesco = Column(
        Boolean, nullable=False, default=False, server_default=text("false")
    )
    valor_mensalidade = Column(Numeric(14, 2), nullable=True)
    valor_auxilio_deslocamento = Column(Numeric(14, 2), nullable=True)
    valor_auxilio_instalacao = Column(Numeric(14, 2), nullable=True)
    valor_seguro_saude = Column(Numeric(14, 2), nullable=True)
    valor_adicional_localidade = Column(Numeric(14, 2), nullable=True)
    is_cidade_alto_custo = Column(
        Boolean, nullable=False, default=False, server_default=text("false")
    )
    moeda = Column(String(8), nullable=False, default="BRL", server_default=text("'BRL'"))
    taxa_conversao = Column(Numeric(10, 4), nullable=True)
    valor_total_concessao = Column(Numeric(14, 2), nullable=True)
    qtd_periodos_fracionamento = Column(
        Integer, nullable=False, default=1, server_default=text("1")
    )
    duracao_acumulada_meses = Column(Numeric(5, 1), nullable=True)
    bolsa_origem_id = Column(
        UUID(as_uuid=True), ForeignKey("bolsas_mobilidade.id", ondelete="SET NULL"), nullable=True
    )
    data_retorno_brasil = Column(Date, nullable=True)
    intersticio_inicio = Column(Date, nullable=True)
    intersticio_fim = Column(Date, nullable=True)
    declaracao_nao_acumulacao = Column(
        Boolean, nullable=False, default=False, server_default=text("false")
    )
    data_suspensao = Column(Date, nullable=True)
    data_retomada = Column(Date, nullable=True)
    motivo_suspensao = Column(String(64), nullable=True)
    criado_por = Column(String(255), nullable=True)
    atualizado_por = Column(String(255), nullable=True)
    criado_em = Column(DateTime, default=agora_utc)
    atualizado_em = Column(DateTime, default=agora_utc, onupdate=agora_utc)


class MissaoTrabalho(Base):
    """Missões de trabalho internacionais (Dimensão 5 - Mobilidade e Comitê Gestor)."""

    __tablename__ = "missoes_trabalho"
    __table_args__ = (
        CheckConstraint(
            "duracao_dias >= 7 AND duracao_dias <= 20", name="ck_missoes_trabalho_duracao_dias"
        ),
        CheckConstraint(
            "origem_registro IN ('SISTEMA_PEDIDOS', 'MANUAL_EXTERNO')",
            name="ck_missoes_origem_registro",
        ),
        CheckConstraint(
            "(CASE WHEN instituicao_id IS NOT NULL THEN 1 ELSE 0 END + "
            "CASE WHEN tema_id IS NOT NULL THEN 1 ELSE 0 END + "
            "CASE WHEN projeto_id IS NOT NULL THEN 1 ELSE 0 END) = 1",
            name="ck_missoes_trabalho_nivel_exclusivo",
        ),
        CheckConstraint(
            "ano IS NULL OR ano BETWEEN 2026 AND 2030",
            name="ck_missoes_trabalho_ano",
        ),
        CheckConstraint(
            "tipo_fluxo IN ('IN', 'OUT')",
            name="ck_missoes_tipo_fluxo",
        ),
        CheckConstraint(
            "grupo_pais_portaria_132 IS NULL OR grupo_pais_portaria_132 IN ('A', 'B', 'C', 'D')",
            name="ck_missoes_grupo_portaria_132",
        ),
        CheckConstraint(
            "fonte_recurso IS NULL OR fonte_recurso IN ('capes', 'fap', 'contrapartida_ies', 'internacional', 'outra')",
            name="ck_missoes_fonte_recurso",
        ),
        CheckConstraint(
            "(tipo_fluxo = 'OUT' AND pais_destino IS NOT NULL AND lower(btrim(pais_destino)) <> 'brasil') "
            "OR (tipo_fluxo = 'IN' AND pais_origem IS NOT NULL)",
            name="ck_missoes_fluxo_pais",
        ),
        CheckConstraint(
            "recebe_diaria_outra_fonte = false",
            name="ck_missoes_sem_diaria_outra_fonte",
        ),
    )

    id = Column(
        UUID(as_uuid=True),
        primary_key=True,
        default=uuid.uuid4,
        server_default=text("gen_random_uuid()"),
    )
    rede_id = Column(String, ForeignKey("painel_config.rede_id"), nullable=False)
    titulo = Column(String, nullable=False)
    descricao = Column(Text, nullable=True)
    membro_nome = Column(String, nullable=True)
    pais_destino = Column(String, nullable=True)
    duracao_dias = Column(Integer, nullable=False)  # obrigatório entre 7 e 20 dias
    auxilio_deslocamento = Column(Boolean, default=False, nullable=False)
    seguro_viagem = Column(Boolean, default=False, nullable=False)
    instituicao_id = Column(String, nullable=True)  # Comitê Gestor / IES
    tema_id = Column(String, nullable=True)  # Nível Tema
    projeto_id = Column(String, nullable=True)  # Nível Projeto
    data_inicio = Column(Date, nullable=True)
    data_fim = Column(Date, nullable=True)
    valor_total = Column(Numeric, nullable=True)
    categoria_membro = Column(String, nullable=True)
    tipo_missao = Column(String, nullable=True)
    com_acordo = Column(Boolean, default=False, nullable=False)
    acordo_id = Column(
        UUID(as_uuid=True), ForeignKey("acordos_cooperacao.id", ondelete="SET NULL"), nullable=True
    )
    valor_passagens = Column(Numeric(14, 2), nullable=True)
    valor_diarias = Column(Numeric(14, 2), nullable=True)
    valor_seguro = Column(Numeric(14, 2), nullable=True)
    ano = Column(Integer, nullable=True)
    arquivo_id = Column(
        UUID(as_uuid=True), ForeignKey("arquivos.id", ondelete="SET NULL"), nullable=True
    )
    origem_registro = Column(
        String, default="MANUAL_EXTERNO", nullable=False
    )  # SISTEMA_PEDIDOS, MANUAL_EXTERNO
    declaracao_ausencia_parentesco = Column(
        Boolean, nullable=False, default=False, server_default=text("false")
    )
    tipo_fluxo = Column(String(3), nullable=False, default="OUT", server_default=text("'OUT'"))
    pais_origem = Column(String(128), nullable=True)
    grupo_pais_portaria_132 = Column(String(1), nullable=True)
    valor_diaria_unitario = Column(Numeric(10, 2), nullable=True)
    moeda_diaria = Column(String(8), nullable=True)
    qtd_diarias = Column(Numeric(5, 1), nullable=True)
    diarias_equivalentes_auxpe = Column(Numeric(5, 1), nullable=True)
    fonte_recurso = Column(String(32), nullable=True)
    recebe_diaria_outra_fonte = Column(
        Boolean, nullable=False, default=False, server_default=text("false")
    )
    membro_comite_id = Column(
        UUID(as_uuid=True), ForeignKey("membros_comite.id", ondelete="SET NULL"), nullable=True
    )
    criado_por = Column(String(255), nullable=True)
    atualizado_por = Column(String(255), nullable=True)
    criado_em = Column(DateTime, default=agora_utc)
    atualizado_em = Column(DateTime, default=agora_utc, onupdate=agora_utc)


# Aliases semânticos
Bolsa = BolsaMobilidade
Missao = MissaoTrabalho


__all__ = [
    "DiagnosticoMobilidade",
    "BolsaMobilidade",
    "Bolsa",
    "MissaoTrabalho",
    "Missao",
]
