# -*- coding: utf-8 -*-
"""
onda0_entidades.py — Modelos relacionais PostgreSQL para as entidades que
anteriormente persistiam apenas em colecoes_documentos (JSONB).
"""

import uuid

from sqlalchemy import Boolean, Column, Date, DateTime, ForeignKey, Integer, Numeric, String, Text, text
from sqlalchemy.dialects.postgresql import JSONB, UUID

from app.models.base import Base, agora_utc


class RiscoInstitucional(Base):
    """Matriz de riscos e mitigação da Rede (Dimensão 1)."""

    __tablename__ = "riscos"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4, server_default=text("gen_random_uuid()"))
    rede_id = Column(String, ForeignKey("painel_config.rede_id", ondelete="CASCADE"), nullable=False, index=True)
    instituicao_id = Column(String, nullable=True)
    tema_id = Column(String, nullable=True)
    ano_referencia = Column(Integer, nullable=True)
    titulo = Column(String, nullable=False)
    categoria = Column(String, nullable=True)
    probabilidade = Column(String, nullable=True)
    impacto = Column(String, nullable=True)
    responsavel = Column(String, nullable=True)
    status = Column(String, default="identificado", nullable=True)
    mitigacao = Column(Text, nullable=True)
    prazo_mitigacao = Column(Date, nullable=True)
    evidencia_arquivo_id = Column(String, nullable=True)
    criado_em = Column(DateTime(timezone=True), default=agora_utc)
    atualizado_em = Column(DateTime(timezone=True), default=agora_utc, onupdate=agora_utc)


class ReuniaoRede(Base):
    """Atas e deliberações de reuniões dos comitês (Dimensão 1)."""

    __tablename__ = "reunioes"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4, server_default=text("gen_random_uuid()"))
    rede_id = Column(String, ForeignKey("painel_config.rede_id", ondelete="CASCADE"), nullable=False, index=True)
    ies = Column(String, nullable=True)
    instancia = Column(String, nullable=True)
    data = Column(Date, nullable=True)
    primeira_reuniao = Column(Boolean, default=False)
    pauta = Column(Text, nullable=True)
    participantes = Column(JSONB, nullable=True)
    deliberacoes = Column(Text, nullable=True)
    arquivo_ata = Column(String, nullable=True)
    data_envio_capes = Column(Date, nullable=True)
    tema_id = Column(String, nullable=True)
    ano = Column(Integer, nullable=True)
    arquivo_id = Column(UUID(as_uuid=True), ForeignKey("arquivos.id", ondelete="SET NULL"), nullable=True)
    criado_em = Column(DateTime(timezone=True), default=agora_utc)
    atualizado_em = Column(DateTime(timezone=True), default=agora_utc, onupdate=agora_utc)


class TermoOutorga(Base):
    """Termos de adesão, outorga e compromisso (Anexos VIII a XII)."""

    __tablename__ = "termos"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4, server_default=text("gen_random_uuid()"))
    rede_id = Column(String, ForeignKey("painel_config.rede_id", ondelete="CASCADE"), nullable=False, index=True)
    ies = Column(String, nullable=True)
    tipo = Column(String, nullable=True)
    numero_processo = Column(String, nullable=True)
    parte_tipo = Column(String, nullable=True)
    parte_id = Column(String, nullable=True)
    data_assinatura = Column(Date, nullable=True)
    local_assinatura = Column(String, nullable=True)
    vigencia_inicio = Column(Date, nullable=True)
    vigencia_fim = Column(Date, nullable=True)
    data_envio_capes = Column(Date, nullable=True)
    arquivo_assinado = Column(String, nullable=True)
    codigo_validacao_capes = Column(String, nullable=True)
    status = Column(String, default="vigente", nullable=True)
    tema_id = Column(String, nullable=True)
    ano = Column(Integer, nullable=True)
    arquivo_id = Column(UUID(as_uuid=True), ForeignKey("arquivos.id", ondelete="SET NULL"), nullable=True)
    criado_em = Column(DateTime(timezone=True), default=agora_utc)
    atualizado_em = Column(DateTime(timezone=True), default=agora_utc, onupdate=agora_utc)


class DespesaRede(Base):
    """Registro de despesas executadas (Manual AUXPE / Cartão Pesquisador)."""

    __tablename__ = "despesas"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4, server_default=text("gen_random_uuid()"))
    rede_id = Column(String, ForeignKey("painel_config.rede_id", ondelete="CASCADE"), nullable=False, index=True)
    ies = Column(String, nullable=True)
    tema = Column(String, nullable=True)
    projeto_id = Column(String, nullable=True)
    pedido_id = Column(String, nullable=True)
    data_despesa = Column(Date, nullable=True)
    tipo_despesa = Column(String, nullable=True)
    subtipo_despesa = Column(Text, nullable=True)
    forma_pagamento = Column(String, nullable=True)
    numero_comprovante = Column(String, nullable=True)
    declaracao_ausencia_parentesco = Column(Boolean, default=False)
    valor = Column(Numeric(14, 2), nullable=True)
    orcamento_id = Column(String, nullable=True)
    instituicao_id = Column(String, nullable=True)
    tema_id = Column(String, nullable=True)
    exercicio = Column(Integer, nullable=True)
    rubrica = Column(String, nullable=True)
    meio_pagamento_auxpe = Column(String, nullable=True)
    vedacao_verificada = Column(Boolean, default=False)
    arquivo_id = Column(String, nullable=True)
    criado_por = Column(String(255), nullable=True)
    atualizado_por = Column(String(255), nullable=True)
    criado_em = Column(DateTime(timezone=True), default=agora_utc)
    atualizado_em = Column(DateTime(timezone=True), default=agora_utc, onupdate=agora_utc)


class RepasseRecurso(Base):
    """Repasses e instrumentos AUXPE/TED/Convênio."""

    __tablename__ = "repasses"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4, server_default=text("gen_random_uuid()"))
    rede_id = Column(String, ForeignKey("painel_config.rede_id", ondelete="CASCADE"), nullable=False, index=True)
    ies = Column(String, nullable=True)
    numero_auxpe = Column(String, nullable=True)
    numero_processo = Column(String, nullable=True)
    situacao = Column(String, nullable=True)
    tipo_instrumento = Column(String, nullable=True)
    valor_repassado = Column(Numeric(14, 2), nullable=True)
    tema_id = Column(String, nullable=True)
    ano = Column(Integer, nullable=True)
    arquivo_id = Column(UUID(as_uuid=True), ForeignKey("arquivos.id", ondelete="SET NULL"), nullable=True)
    criado_por = Column(String(255), nullable=True)
    atualizado_por = Column(String(255), nullable=True)
    criado_em = Column(DateTime(timezone=True), default=agora_utc)
    atualizado_em = Column(DateTime(timezone=True), default=agora_utc, onupdate=agora_utc)


class ComunicacaoPpg(Base):
    """Páginas Web dos PPGs em Língua Estrangeira (Contrapartida II / D3)."""

    __tablename__ = "comunicacao_ppgs"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4, server_default=text("gen_random_uuid()"))
    rede_id = Column(String, ForeignKey("painel_config.rede_id", ondelete="CASCADE"), nullable=False, index=True)
    ies = Column(String, nullable=True)
    ppg = Column(String, nullable=True)
    nota = Column(String, nullable=True)
    idiomas = Column(JSONB, nullable=True)
    link = Column(String, nullable=True)
    traducao_verificada_em = Column(Date, nullable=True)
    situacao_pagina = Column(String, nullable=True)
    observacoes = Column(Text, nullable=True)
    tema_id = Column(String, nullable=True)
    ano = Column(Integer, nullable=True)
    arquivo_id = Column(UUID(as_uuid=True), ForeignKey("arquivos.id", ondelete="SET NULL"), nullable=True)
    criado_em = Column(DateTime(timezone=True), default=agora_utc)
    atualizado_em = Column(DateTime(timezone=True), default=agora_utc, onupdate=agora_utc)


class AcolhimentoIah(Base):
    """Ações de acolhimento institucional em casa (Dimensão 4)."""

    __tablename__ = "acolhimento_iah"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4, server_default=text("gen_random_uuid()"))
    rede_id = Column(String, ForeignKey("painel_config.rede_id", ondelete="CASCADE"), nullable=False, index=True)
    ies = Column(String, nullable=True)
    instituicao_id = Column(String, nullable=True)
    tipo = Column(String, nullable=True)
    titulo = Column(String, nullable=True)
    data_inicio = Column(Date, nullable=True)
    data_fim = Column(Date, nullable=True)
    publico_alvo = Column(String, nullable=True)
    qtd_atendidos = Column(Integer, nullable=True)
    descricao = Column(Text, nullable=True)
    arquivo_id = Column(String, nullable=True)
    tema_id = Column(String, nullable=True)
    ano = Column(Integer, nullable=True)
    dados_extras = Column(JSONB, nullable=True)
    criado_em = Column(DateTime(timezone=True), default=agora_utc)
    atualizado_em = Column(DateTime(timezone=True), default=agora_utc, onupdate=agora_utc)


class PropriedadeIntelectual(Base):
    """Registros de Propriedade Intelectual e patentes (Dimensão 7)."""

    __tablename__ = "propriedade_intelectual"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4, server_default=text("gen_random_uuid()"))
    rede_id = Column(String, ForeignKey("painel_config.rede_id", ondelete="CASCADE"), nullable=False, index=True)
    ies = Column(String, nullable=True)
    projeto_id = Column(String, nullable=True)
    tipo = Column(String, nullable=True)
    titulo = Column(String, nullable=False)
    numero_deposito = Column(String, nullable=True)
    data_deposito = Column(Date, nullable=True)
    orgao = Column(String, nullable=True)
    pais = Column(String, nullable=True)
    status = Column(String, nullable=True)
    vantagens_auferidas = Column(Text, nullable=True)
    data_comunicacao_capes = Column(Date, nullable=True)
    tema_id = Column(String, nullable=True)
    ano = Column(Integer, nullable=True)
    arquivo_id = Column(UUID(as_uuid=True), ForeignKey("arquivos.id", ondelete="SET NULL"), nullable=True)
    criado_em = Column(DateTime(timezone=True), default=agora_utc)
    atualizado_em = Column(DateTime(timezone=True), default=agora_utc, onupdate=agora_utc)


class DocumentoRede(Base):
    """Documentos e entregas formais da Rede."""

    __tablename__ = "documentos"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4, server_default=text("gen_random_uuid()"))
    rede_id = Column(String, ForeignKey("painel_config.rede_id", ondelete="CASCADE"), nullable=False, index=True)
    ies = Column(String, nullable=True)
    escopo = Column(String, nullable=True)
    vinculo_id = Column(String, nullable=True)
    tipo = Column(String, nullable=True)
    etapa = Column(String, nullable=True)
    obrigatorio_para = Column(String, nullable=True)
    prazo = Column(Date, nullable=True)
    data_envio = Column(Date, nullable=True)
    status = Column(String, nullable=True)
    arquivo = Column(String, nullable=True)
    tema_id = Column(String, nullable=True)
    ano = Column(Integer, nullable=True)
    arquivo_id = Column(UUID(as_uuid=True), ForeignKey("arquivos.id", ondelete="SET NULL"), nullable=True)
    criado_em = Column(DateTime(timezone=True), default=agora_utc)
    atualizado_em = Column(DateTime(timezone=True), default=agora_utc, onupdate=agora_utc)


class EditalInterno(Base):
    """Editais internos de seleção publicados pelas IES da Rede."""

    __tablename__ = "editais_internos"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4, server_default=text("gen_random_uuid()"))
    rede_id = Column(String, ForeignKey("painel_config.rede_id", ondelete="CASCADE"), nullable=False, index=True)
    ies_emissora = Column(String, nullable=True)
    numero = Column(String, nullable=True)
    titulo = Column(String, nullable=False)
    tipo_fluxo = Column(String, nullable=True)
    publico_alvo = Column(String, nullable=True)
    vagas = Column(Integer, nullable=True)
    data_publicacao = Column(Date, nullable=True)
    data_resultado = Column(Date, nullable=True)
    link = Column(String, nullable=True)
    tema_id = Column(String, nullable=True)
    ano = Column(Integer, nullable=True)
    arquivo_id = Column(UUID(as_uuid=True), ForeignKey("arquivos.id", ondelete="SET NULL"), nullable=True)
    criado_em = Column(DateTime(timezone=True), default=agora_utc)
    atualizado_em = Column(DateTime(timezone=True), default=agora_utc, onupdate=agora_utc)


class BolsaCota(Base):
    """Cotas planejadas de bolsas de mobilidade (2026+)."""

    __tablename__ = "bolsas_cotas"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4, server_default=text("gen_random_uuid()"))
    rede_id = Column(String, ForeignKey("painel_config.rede_id", ondelete="CASCADE"), nullable=False, index=True)
    ies = Column(String, nullable=True)
    tema = Column(String, nullable=True)
    projeto_id = Column(String, nullable=True)
    ano = Column(Integer, nullable=True)
    modalidade = Column(String, nullable=True)
    destino = Column(String, nullable=True)
    duracao_meses = Column(Integer, nullable=True)
    quantidade = Column(Integer, nullable=True)
    valor_unitario = Column(Numeric(14, 2), nullable=True)
    valor_total = Column(Numeric(14, 2), nullable=True)
    valor_original_aprovado = Column(Numeric(14, 2), nullable=True)
    alocacao_instancia = Column(String, nullable=True)
    alocacao_tema = Column(String, nullable=True)
    alocacao_projeto_id = Column(String, nullable=True)
    criado_por = Column(String(255), nullable=True)
    atualizado_por = Column(String(255), nullable=True)
    criado_em = Column(DateTime(timezone=True), default=agora_utc)
    atualizado_em = Column(DateTime(timezone=True), default=agora_utc, onupdate=agora_utc)


class BeneficiarioRede(Base):
    """Cadastro nominal de beneficiários (discentes, docentes, pesquisadores)."""

    __tablename__ = "beneficiarios"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4, server_default=text("gen_random_uuid()"))
    rede_id = Column(String, ForeignKey("painel_config.rede_id", ondelete="CASCADE"), nullable=False, index=True)
    nome = Column(String, nullable=False)
    vinculo = Column(String, nullable=True)
    ies = Column(String, nullable=True)
    ppg = Column(String, nullable=True)
    genero = Column(String, nullable=True)
    pcd = Column(String, nullable=True)
    faixa_socioeconomica = Column(String, nullable=True)
    ordem = Column(Integer, nullable=True)
    aposentado = Column(Boolean, default=False)
    cpf = Column(String, nullable=True)
    data_nascimento = Column(Date, nullable=True)
    email = Column(String, nullable=True)
    endereco_brasil = Column(Text, nullable=True)
    instituicao_exterior = Column(String, nullable=True)
    nacionalidade = Column(String, nullable=True)
    orcid_id = Column(String, nullable=True)
    pais_residencia = Column(String, nullable=True)
    passaporte = Column(String, nullable=True)
    raca_cor = Column(String, nullable=True)
    regime_vinculo = Column(String, nullable=True)
    lattes_id = Column(String, nullable=True)
    codigo_sucupira_ppg = Column(String, nullable=True)
    cadastro_completo = Column(Boolean, default=False)
    origem = Column(String, nullable=True)
    criado_por_pedido = Column(String, nullable=True)
    criado_em = Column(DateTime(timezone=True), default=agora_utc)
    atualizado_em = Column(DateTime(timezone=True), default=agora_utc, onupdate=agora_utc)


class DiagnosticoSwot(Base):
    """Matriz SWOT institucional da Rede."""

    __tablename__ = "diagnostico_swot"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4, server_default=text("gen_random_uuid()"))
    rede_id = Column(String, ForeignKey("painel_config.rede_id", ondelete="CASCADE"), nullable=False, index=True)
    forcas = Column(Text, nullable=True)
    fraquezas = Column(Text, nullable=True)
    oportunidades = Column(Text, nullable=True)
    ameacas = Column(Text, nullable=True)
    criado_em = Column(DateTime(timezone=True), default=agora_utc)
    atualizado_em = Column(DateTime(timezone=True), default=agora_utc, onupdate=agora_utc)


__all__ = [
    "RiscoInstitucional",
    "ReuniaoRede",
    "TermoOutorga",
    "DespesaRede",
    "RepasseRecurso",
    "ComunicacaoPpg",
    "AcolhimentoIah",
    "PropriedadeIntelectual",
    "DocumentoRede",
    "EditalInterno",
    "BolsaCota",
    "BeneficiarioRede",
    "DiagnosticoSwot",
]
