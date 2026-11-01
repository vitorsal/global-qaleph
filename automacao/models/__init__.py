# -*- coding: utf-8 -*-
"""
models — Declaração dos modelos relacionais do PostgreSQL via SQLAlchemy 2.0.
"""

import uuid
from datetime import datetime
from sqlalchemy import Column, String, Integer, Numeric, Boolean, Date, DateTime, ForeignKey, Text, text, CheckConstraint, Float
from sqlalchemy.dialects.postgresql import JSONB, ARRAY, UUID
from sqlalchemy.orm import relationship

from automacao.core.database import Base


class Usuario(Base):
    """Usuários autenticados via Google OAuth nativo."""
    __tablename__ = 'usuarios'

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4, server_default=text("gen_random_uuid()"))
    google_id = Column(String, nullable=True)
    email = Column(String, unique=True, nullable=False, index=True)
    nome = Column(String, nullable=True)
    foto = Column(String, nullable=True)
    plataforma = Column(Boolean, default=False)
    criado_em = Column(DateTime, default=datetime.utcnow)
    atualizado_em = Column(DateTime, default=datetime.utcnow)


class PainelConfig(Base):
    """Configuração e cabeçalho do painel da rede (marco zero, vigência, técnico CAPES)."""
    __tablename__ = 'painel_config'

    rede_id = Column(String, primary_key=True)
    periodo_inicio = Column(String)
    periodo_fim = Column(String)
    atualizado_em = Column(Date)
    rede_nome = Column(String)
    tecnico_capes = Column(JSONB)
    data_assinatura_termo_outorga = Column(Date)
    data_ata_primeira_reuniao = Column(Date)


class DiagnosticoIes(Base):
    """Diagnóstico inicial e cadastral por IES associada ou coordenadora."""
    __tablename__ = 'diagnostico_ies'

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
    __tablename__ = 'projeto'

    id = Column(String, primary_key=True)
    rede_id = Column(String, ForeignKey('painel_config.rede_id'), nullable=False)
    tema_id = Column(String, nullable=False)
    titulo = Column(String, nullable=False)
    descricao = Column(Text, nullable=True)
    coordenador = Column(String, nullable=True)
    ies_executora = Column(String, nullable=True)
    status = Column(String, default="ativo")
    criado_em = Column(DateTime, default=datetime.utcnow)
    atualizado_em = Column(DateTime, default=datetime.utcnow)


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


class Tema(Base):
    """Temas estratégicos da rede."""
    __tablename__ = 'tema'

    nome = Column(String, primary_key=True)
    rede_id = Column(String, ForeignKey('painel_config.rede_id'), primary_key=True)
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
    __tablename__ = 'plano_acao'

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    rede_id = Column(String, ForeignKey('painel_config.rede_id'), nullable=False)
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
    indicadores_metas = Column(JSONB, nullable=True)
    # Plano de Comunicação e Transferência de Conhecimento (CAPES)
    estrategias_comunicacao_externa = Column(Text, nullable=True)
    mecanismos_transferencia_conhecimento = Column(Text, nullable=True)


class TemaPpg(Base):
    """Vínculo formal entre Tema Estratégico e Programa de Pós-Graduação (PPG)."""
    __tablename__ = 'tema_ppg'

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    rede_id = Column(String, ForeignKey('painel_config.rede_id'), nullable=False)
    tema_nome = Column(String, nullable=False)
    ies = Column(String, nullable=False)
    codigo_ppg = Column(String, nullable=False)
    nome_ppg = Column(String, nullable=True)
    nota = Column(Integer, nullable=False)  # Nota CAPES (3, 4, 5, 6, 7)
    is_ies_coordenadora = Column(Boolean, default=False, nullable=False)
    area_avaliacao = Column(String, nullable=True)
    modalidade = Column(String, nullable=True)
    criado_em = Column(DateTime, default=datetime.utcnow)
    atualizado_em = Column(DateTime, default=datetime.utcnow)


class PlanoAcaoPei(Base):
    """Plano Estratégico de Internacionalização (PEI) por IES."""
    __tablename__ = 'plano_acao_pei'

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    rede_id = Column(String, ForeignKey('painel_config.rede_id'), nullable=False)
    ies = Column(String, nullable=False)
    papel = Column(String)
    status = Column(String)
    data_envio = Column(Date)
    arquivo = Column(String, nullable=True)
    tamanho = Column(String, nullable=True)
    alinhamento_pdi = Column(JSONB)
    anuencia = Column(JSONB)
    pdi_referencia = Column(JSONB)


class GovernancaIes(Base):
    """Governança e infraestrutura de cada IES por ano (Dimensão 1)."""
    __tablename__ = 'governanca_ies'

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    rede_id = Column(String, ForeignKey('painel_config.rede_id'), nullable=False)
    ies = Column(String, nullable=False)
    ano = Column(Integer)
    pei_publicado = Column(String)
    pei_arquivo = Column(String)
    unidade_ri = Column(String)
    centro_linguistico = Column(String)
    recursos = Column(ARRAY(String))
    recursos_descricao = Column(Text)
    sem_recursos = Column(Boolean)
    ppgs_nota_5 = Column(Integer)
    ppgs_nota_6 = Column(Integer)
    ppgs_nota_7 = Column(Integer)
    observacoes = Column(Text)
    semeado_de = Column(String)


class DimensaoIndicador(Base):
    """Indicadores das 7 Dimensões do Anexo III da CAPES."""
    __tablename__ = 'dimensao_indicador'

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    rede_id = Column(String, ForeignKey('painel_config.rede_id'), nullable=False)
    dim = Column(Integer)
    nome = Column(String)
    valor = Column(Numeric)
    meta = Column(Numeric)
    label = Column(String)
    ies = Column(String, nullable=True)
    ppg = Column(String, nullable=True)
    data_inicio = Column(Date)
    atualizado_em = Column(Date)
    atualizado_por = Column(String)
    fonte_auto = Column(String)
    tipo = Column(String)
    unidade = Column(String)
    proxima = Column(Date, nullable=True)
    observacao = Column(Text)
    periodo_referencia = Column(String)


class DimensaoBaseline(Base):
    """Diagnóstico inicial das dimensões (baseline 0-100) por IES."""
    __tablename__ = 'dimensao_baseline'

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    rede_id = Column(String, ForeignKey('painel_config.rede_id'), nullable=False)
    ies = Column(String, nullable=False)
    label = Column(String)
    vals = Column(ARRAY(Integer))
    ordem = Column(Integer)


class DisciplinaIoc(Base):
    """Disciplinas ministradas em língua estrangeira (Dimensão 3 - IoC)."""
    __tablename__ = 'disciplinas_ioc'
    __table_args__ = (
        CheckConstraint("semestre IN (1, 2)", name="ck_disciplinas_ioc_semestre"),
        CheckConstraint("matriculados >= 0", name="ck_disciplinas_ioc_matriculados"),
    )

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4, server_default=text("gen_random_uuid()"))
    rede_id = Column(String, ForeignKey('painel_config.rede_id'), nullable=False)
    ppg_id = Column(String, nullable=False)
    nome = Column(String, nullable=False)
    idioma = Column(String, nullable=False)
    ano_letivo = Column(Integer, nullable=False)
    semestre = Column(Integer, nullable=False)
    matriculados = Column(Integer, nullable=False, default=0)
    criado_em = Column(DateTime, default=datetime.utcnow)
    atualizado_em = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)


class IniciativaIoc(Base):
    """Iniciativas de multilinguismo e capacitação linguística/curricular (Dimensão 3 - IoC)."""
    __tablename__ = 'iniciativas_ioc'
    __table_args__ = (
        CheckConstraint("docentes >= 0 AND discentes >= 0 AND tecnicos >= 0", name="ck_iniciativas_ioc_participantes_positivos"),
    )

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4, server_default=text("gen_random_uuid()"))
    rede_id = Column(String, ForeignKey('painel_config.rede_id'), nullable=False)
    instituicao_id = Column(String, nullable=False)
    nome = Column(String, nullable=False)
    tipo = Column(String, nullable=False)  # 'diversificacao_curricular' | 'capacitacao_linguistica'
    data_inicio = Column(Date, nullable=False)
    docentes = Column(Integer, nullable=False, default=0)
    discentes = Column(Integer, nullable=False, default=0)
    tecnicos = Column(Integer, nullable=False, default=0)
    criado_em = Column(DateTime, default=datetime.utcnow)
    atualizado_em = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)


class EventoIaH(Base):
    """Eventos internacionais sediados no campus (Dimensão 4 - Internacionalização em Casa)."""
    __tablename__ = 'eventos_iah'
    __table_args__ = (
        CheckConstraint(
            "tipo_evento IN ('seminario', 'congresso', 'conferencia', 'reuniao_rede', 'aula_magna', 'coloquio')",
            name="ck_eventos_iah_tipo_evento"
        ),
        CheckConstraint("publico_estimado >= 0", name="ck_eventos_iah_publico_estimado"),
        CheckConstraint("publico_internacional >= 0", name="ck_eventos_iah_publico_internacional"),
    )

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4, server_default=text("gen_random_uuid()"))
    rede_id = Column(String, ForeignKey('painel_config.rede_id'), nullable=False)
    instituicao_id = Column(String, nullable=False)
    titulo = Column(String, nullable=False)
    tipo_evento = Column(String, nullable=False)  # seminario, congresso, conferencia, reuniao_rede, aula_magna, coloquio
    data_realizacao = Column(Date, nullable=False)  # essencial para o corte temporal 2017-2024 vs >=2026
    descricao = Column(Text, nullable=False)
    publico_estimado = Column(Integer, default=0, nullable=False)
    publico_internacional = Column(Integer, default=0, nullable=False)
    criado_em = Column(DateTime, default=datetime.utcnow)
    atualizado_em = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)


class PresencaEstrangeiro(Base):
    """Presença de estrangeiros na instituição sem mobilidade formal (Dimensão 4 - IaH)."""
    __tablename__ = 'presencas_estrangeiros'
    __table_args__ = (
        CheckConstraint(
            "categoria IN ('docente', 'pesquisador', 'tecnico', 'pos_graduando')",
            name="ck_presencas_estrangeiros_categoria"
        ),
    )

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4, server_default=text("gen_random_uuid()"))
    rede_id = Column(String, ForeignKey('painel_config.rede_id'), nullable=False)
    instituicao_id = Column(String, nullable=False)
    identificador = Column(String, nullable=True)  # matrícula, passaporte ou SIAPE
    nome = Column(String, nullable=False)
    categoria = Column(String, nullable=False)  # docente, pesquisador, tecnico, pos_graduando
    pais_origem = Column(String, nullable=False)
    tipo_vinculo = Column(String, nullable=False)  # contratado, pos_doc, matriculado, cooperacao_sem_bolsa, visitante_convidado, mobilidade_formal, outro
    is_mobilidade_formal = Column(Boolean, default=False, nullable=False)  # Excluído do cômputo da Dimensão 4
    data_inicio = Column(Date, nullable=False)  # corte temporal 2017-2024 vs >=2026
    data_fim = Column(Date, nullable=True)
    observacao = Column(Text, nullable=True)
    criado_em = Column(DateTime, default=datetime.utcnow)
    atualizado_em = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)


class ProjetoCooperacaoAcademica(Base):
    """Projetos de cooperação internacional na pós-graduação com membro estrangeiro (Anexo III 6.2.4)."""
    __tablename__ = 'projetos_cooperacao_academica'
    __table_args__ = (
        CheckConstraint(
            "fomento IN ('nacional', 'internacional', 'ambos')",
            name="ck_projetos_cooperacao_fomento"
        ),
        CheckConstraint(
            "data_inicio IS NOT NULL OR data_assinatura IS NOT NULL",
            name="ck_projetos_cooperacao_data"
        ),
    )

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4, server_default=text("gen_random_uuid()"))
    rede_id = Column(String, ForeignKey('painel_config.rede_id'), nullable=False)
    instituicao_id = Column(String, nullable=False)
    ppg_id = Column(String, nullable=True)
    nome_projeto = Column(String, nullable=False)
    fomento = Column(String, nullable=False)  # 'nacional', 'internacional', 'ambos'
    ies_estrangeira_parceira = Column(String, nullable=False)
    pais_parceiro = Column(String, nullable=True)
    data_inicio = Column(Date, nullable=True)
    data_assinatura = Column(Date, nullable=True)
    data_fim = Column(Date, nullable=True)
    descricao = Column(Text, nullable=True)
    criado_em = Column(DateTime, default=datetime.utcnow)
    atualizado_em = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)


class DiagnosticoMobilidade(Base):
    """Diagnóstico agregado de mobilidade (linha de base 2017-2024) sem dados nominais."""
    __tablename__ = 'diagnostico_mobilidade'
    __table_args__ = (
        CheckConstraint(
            "continente IN ('AMERICA_NORTE', 'AMERICA_SUL', 'EUROPA', 'ASIA', 'AFRICA', 'OCEANIA')",
            name="ck_diagnostico_mobilidade_continente",
        ),
        CheckConstraint("tipo_fluxo IN ('IN', 'OUT')", name="ck_diagnostico_mobilidade_tipo_fluxo"),
        CheckConstraint("qtd_bolsas >= 0", name="ck_diagnostico_mobilidade_qtd_bolsas"),
    )

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4, server_default=text("gen_random_uuid()"))
    rede_id = Column(String, ForeignKey('painel_config.rede_id'), nullable=False)
    instituicao_id = Column(String, nullable=False)
    continente = Column(String, nullable=False)  # AMERICA_NORTE, AMERICA_SUL, EUROPA, ASIA, AFRICA, OCEANIA
    tipo_fluxo = Column(String, nullable=False)  # IN, OUT
    modalidade = Column(String, nullable=False)
    qtd_bolsas = Column(Integer, nullable=False, default=0)
    ano_referencia = Column(Integer, nullable=True)
    criado_em = Column(DateTime, default=datetime.utcnow)
    atualizado_em = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)


class BolsaMobilidade(Base):
    """Execução e planejamento de bolsas futuras (Dimensão 5 - Mobilidade, Modelo Híbrido)."""
    __tablename__ = 'bolsas_mobilidade'
    __table_args__ = (
        CheckConstraint("tipo_fluxo IN ('IN', 'OUT')", name="ck_bolsas_mobilidade_tipo_fluxo"),
        CheckConstraint("origem_registro IN ('SISTEMA_PEDIDOS', 'MANUAL_EXTERNO')", name="ck_bolsas_origem_registro"),
    )

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4, server_default=text("gen_random_uuid()"))
    rede_id = Column(String, ForeignKey('painel_config.rede_id'), nullable=False)
    instituicao_id = Column(String, nullable=False)
    beneficiario_id = Column(String, nullable=True)
    beneficiario_nome = Column(String, nullable=True)
    modalidade = Column(String, nullable=False)
    duracao_meses = Column(Numeric, nullable=True)
    duracao_dias = Column(Integer, nullable=True)
    tipo_fluxo = Column(String, nullable=False)  # IN, OUT
    pais_destino = Column(String, nullable=True)
    data_inicio = Column(Date, nullable=True)
    data_fim = Column(Date, nullable=True)
    status = Column(String, default="planejada")
    valor_mensal = Column(Numeric, nullable=True)
    tema_id = Column(String, nullable=True)
    projeto_id = Column(String, nullable=True)
    origem_registro = Column(String, default="MANUAL_EXTERNO", nullable=False)  # SISTEMA_PEDIDOS, MANUAL_EXTERNO
    criado_em = Column(DateTime, default=datetime.utcnow)
    atualizado_em = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)


class MissaoTrabalho(Base):
    """Missões de trabalho internacionais (Dimensão 5 - Mobilidade e Comitê Gestor)."""
    __tablename__ = 'missoes_trabalho'
    __table_args__ = (
        CheckConstraint("duracao_dias >= 7 AND duracao_dias <= 20", name="ck_missoes_trabalho_duracao_dias"),
        CheckConstraint("origem_registro IN ('SISTEMA_PEDIDOS', 'MANUAL_EXTERNO')", name="ck_missoes_origem_registro"),
        CheckConstraint(
            "(CASE WHEN instituicao_id IS NOT NULL THEN 1 ELSE 0 END + "
            "CASE WHEN tema_id IS NOT NULL THEN 1 ELSE 0 END + "
            "CASE WHEN projeto_id IS NOT NULL THEN 1 ELSE 0 END) = 1",
            name="ck_missoes_trabalho_nivel_exclusivo",
        ),
    )

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4, server_default=text("gen_random_uuid()"))
    rede_id = Column(String, ForeignKey('painel_config.rede_id'), nullable=False)
    titulo = Column(String, nullable=False)
    descricao = Column(Text, nullable=True)
    membro_nome = Column(String, nullable=True)
    pais_destino = Column(String, nullable=False)
    duracao_dias = Column(Integer, nullable=False)  # obrigatório entre 7 e 20 dias
    auxilio_deslocamento = Column(Boolean, default=False, nullable=False)
    seguro_viagem = Column(Boolean, default=False, nullable=False)
    instituicao_id = Column(String, nullable=True)  # Comitê Gestor / IES
    tema_id = Column(String, nullable=True)  # Nível Tema
    projeto_id = Column(String, nullable=True)  # Nível Projeto
    data_inicio = Column(Date, nullable=True)
    data_fim = Column(Date, nullable=True)
    valor_total = Column(Numeric, nullable=True)
    origem_registro = Column(String, default="MANUAL_EXTERNO", nullable=False)  # SISTEMA_PEDIDOS, MANUAL_EXTERNO
    criado_em = Column(DateTime, default=datetime.utcnow)
    atualizado_em = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)


class AcordoCooperacao(Base):
    """Parcerias e acordos internacionais de cooperação (Dimensão 2 - Cooperação e Visibilidade)."""
    __tablename__ = 'acordos_cooperacao'
    __table_args__ = (
        CheckConstraint(
            "regiao_geografica IN ('AFRICA', 'AMERICA_NORTE', 'AMERICA_LATINA_CARIBE', 'ASIA', 'EUROPA', 'OCEANIA', 'BRICS')",
            name="ck_acordos_cooperacao_regiao",
        ),
        CheckConstraint(
            "tipo_parceria IN ('ACADEMICA_CIENTIFICA', 'MULTISSETORIAL_INOVACAO')",
            name="ck_acordos_cooperacao_tipo",
        ),
    )

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4, server_default=text("gen_random_uuid()"))
    rede_id = Column(String, ForeignKey('painel_config.rede_id'), nullable=False)
    instituicao_id = Column(String, nullable=False)
    nome_parceiro = Column(String, nullable=False)
    pais = Column(String, nullable=False)
    regiao_geografica = Column(String, nullable=False)  # AFRICA, AMERICA_NORTE, AMERICA_LATINA_CARIBE, ASIA, EUROPA, OCEANIA, BRICS
    tipo_parceria = Column(String, nullable=False)  # ACADEMICA_CIENTIFICA, MULTISSETORIAL_INOVACAO
    tema_id = Column(String, nullable=True)  # Vínculo opcional para acompanhamento na fase de execução
    data_inicio = Column(Date, nullable=True)
    data_fim = Column(Date, nullable=True)
    status = Column(String, default="ativo", nullable=False)
    descricao = Column(Text, nullable=True)
    criado_em = Column(DateTime, default=datetime.utcnow)
    atualizado_em = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)


class CotutelaDuplaTitulacao(Base):
    """Programas conjuntos de cotutela e dupla titulação (Dimensão 2 - Cooperação e Visibilidade)."""
    __tablename__ = 'cotutelas_dupla_titulacao'
    __table_args__ = (
        CheckConstraint(
            "tipo_titulacao IN ('COTUTELA', 'DUPLA_TITULACAO')",
            name="ck_cotutelas_tipo",
        ),
        CheckConstraint("qtd_alunos_beneficiados >= 0", name="ck_cotutelas_qtd_beneficiados"),
    )

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4, server_default=text("gen_random_uuid()"))
    rede_id = Column(String, ForeignKey('painel_config.rede_id'), nullable=False)
    ppg_id = Column(String, nullable=False)
    instituicao_id = Column(String, nullable=True)
    tipo_titulacao = Column(String, nullable=False)  # COTUTELA, DUPLA_TITULACAO
    ies_estrangeira = Column(String, nullable=False)
    qtd_alunos_beneficiados = Column(Integer, default=0, nullable=False)
    ano_referencia = Column(Integer, nullable=True)  # Linha de base 2017-2024 e monitoramento anual
    descricao = Column(Text, nullable=True)
    criado_em = Column(DateTime, default=datetime.utcnow)
    atualizado_em = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)


class ProducaoDestaque(Base):
    """Produções intelectuais de maior relevância / destaque (Dimensão 2 - Cooperação e Visibilidade)."""
    __tablename__ = 'producoes_destaque'

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4, server_default=text("gen_random_uuid()"))
    rede_id = Column(String, ForeignKey('painel_config.rede_id'), nullable=False)
    tema_id = Column(String, nullable=False)  # Vínculo obrigatório com Tema Estratégico (máximo 3 por tema)
    instituicao_id = Column(String, nullable=True)
    titulo = Column(String, nullable=False)
    tipo_producao = Column(String, nullable=False)  # artigo, livro, capitulo, patente, tecnica, etc.
    ano = Column(Integer, nullable=True)
    doi = Column(String, nullable=True)
    veiculo = Column(String, nullable=True)
    autores = Column(Text, nullable=True)
    is_impacto_nao_academico = Column(Boolean, default=False, nullable=False)  # Flag para setor multissetorial
    detalhes_impacto = Column(Text, nullable=True)
    criado_em = Column(DateTime, default=datetime.utcnow)
    atualizado_em = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)


class ParceiroNaoAcademico(Base):
    """Parcerias com o setor não acadêmico e sociedade civil (Dimensão 6 - Impacto Social/Tecnológico)."""
    __tablename__ = 'parceiros_nao_academicos'
    __table_args__ = (
        CheckConstraint(
            "tipo_entidade IN ('EMPRESA', 'GOVERNO', 'TERCEIRO_SETOR', 'SOCIEDADE_CIVIL', 'POLO_INOVACAO')",
            name="ck_parceiros_nao_academicos_tipo",
        ),
    )

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4, server_default=text("gen_random_uuid()"))
    rede_id = Column(String, ForeignKey('painel_config.rede_id'), nullable=False)
    instituicao_id = Column(String, nullable=False)
    tema_id = Column(String, nullable=False)
    nome_entidade = Column(String, nullable=False)
    tipo_entidade = Column(String, nullable=False)  # EMPRESA, GOVERNO, TERCEIRO_SETOR, SOCIEDADE_CIVIL, POLO_INOVACAO
    justificativa = Column(Text, nullable=False)
    data_inicio = Column(Date, nullable=True)
    data_fim = Column(Date, nullable=True)
    status = Column(String, default="ativo", nullable=False)
    criado_em = Column(DateTime, default=datetime.utcnow)
    atualizado_em = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)


class ProducaoImpactoSociedade(Base):
    """Produções intelectuais e tecnológicas de impacto socioeconômico (Acompanhamento e Gestão - registros ilimitados)."""
    __tablename__ = 'producoes_impacto_sociedade'

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4, server_default=text("gen_random_uuid()"))
    rede_id = Column(String, ForeignKey('painel_config.rede_id'), nullable=False)
    instituicao_id = Column(String, nullable=False)  # IES participante
    tema_id = Column(String, nullable=True)  # Tema Estratégico (opcional)
    parceiro_id = Column(UUID(as_uuid=True), ForeignKey('parceiros_nao_academicos.id', ondelete='SET NULL'), nullable=True)
    nome_parceiro = Column(String, nullable=True)
    parceiro_envolvido = Column(String, nullable=True)
    titulo = Column(String, nullable=True)
    titulo_producao = Column(String, nullable=True)
    tipo_producao = Column(String, nullable=True, default='tecnica')  # patente, tecnica, artigo, software, relatorio_tecnico, politica_publica, outro
    impacto_gerado = Column(Text, nullable=True)
    descricao_impacto = Column(Text, nullable=True)
    ano = Column(Integer, nullable=True)
    autores = Column(Text, nullable=True)
    detalhes = Column(Text, nullable=True)
    criado_em = Column(DateTime, default=datetime.utcnow)
    atualizado_em = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)


class ProducaoIntelectual(Base):
    """Produção Intelectual e Tecnológica da Rede (Fases de Diagnóstico e Execução da Vigência)."""
    __tablename__ = 'producoes_intelectuais'
    __table_args__ = (
        CheckConstraint(
            "fase_projeto IN ('DIAGNOSTICO_2017_2024', 'EXECUCAO_VIGENCIA')",
            name="ck_producoes_intelectuais_fase",
        ),
        CheckConstraint(
            "categoria IN ('CIENTIFICA', 'TECNOLOGICA', 'IMPACTO_SOCIEDADE', 'DIVULGACAO')",
            name="ck_producoes_intelectuais_categoria",
        ),
    )

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4, server_default=text("gen_random_uuid()"))
    rede_id = Column(String, ForeignKey('painel_config.rede_id'), nullable=False)
    instituicao_id = Column(String, nullable=False)  # IES de origem
    tema_id = Column(String, nullable=False)  # Vínculo com o tema do projeto
    fase_projeto = Column(String, default="EXECUCAO_VIGENCIA", nullable=False)  # DIAGNOSTICO_2017_2024, EXECUCAO_VIGENCIA
    categoria = Column(String, default="CIENTIFICA", nullable=False)  # CIENTIFICA, TECNOLOGICA, IMPACTO_SOCIEDADE, DIVULGACAO
    subtipo = Column(String, nullable=True)  # artigo, livro, patente, software, etc.
    titulo = Column(String, nullable=False)
    is_destaque_impacto = Column(Boolean, default=False, nullable=False)  # Flag: Destaque de impacto na sociedade
    descricao = Column(Text, nullable=True)  # Resumo e contexto da cooperação
    resultados_obtidos_esperados = Column(Text, nullable=True)
    impactos_obtidos_esperados = Column(Text, nullable=True)
    agencias_fomentadoras = Column(String, nullable=True)  # Entidades que financiaram/apoiam
    possui_credito_capes = Column(Boolean, default=False, nullable=False)  # Menção obrigatória Código 001
    registrado_lattes_inpi = Column(Boolean, default=False, nullable=False)  # Validação de PI e Currículo Lattes
    criado_em = Column(DateTime, default=datetime.utcnow)
    atualizado_em = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)


class ComiteRede(Base):
    """Comitês da Rede (Gestor e Administrativo)."""
    __tablename__ = 'comites'
    __table_args__ = (
        CheckConstraint(
            "tipo_comite IN ('GESTOR', 'ADMINISTRATIVO')",
            name="ck_comites_tipo",
        ),
    )

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4, server_default=text("gen_random_uuid()"))
    rede_id = Column(String, ForeignKey('painel_config.rede_id', ondelete='CASCADE'), nullable=False)
    tipo_comite = Column(String, nullable=False)  # 'GESTOR', 'ADMINISTRATIVO'
    descricao = Column(Text, nullable=True)
    criado_em = Column(DateTime, default=datetime.utcnow)
    atualizado_em = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    membros = relationship("MembroComite", back_populates="comite", cascade="all, delete-orphan")


class MembroComite(Base):
    """Membros integrantes de cada comitê da Rede."""
    __tablename__ = 'membros_comite'
    __table_args__ = (
        CheckConstraint(
            "papel_comite IN ('PRESIDENTE', 'MEMBRO_PRO_REITORIA', 'MEMBRO_RI', 'MEMBRO_EXTERNO')",
            name="ck_membros_comite_papel",
        ),
    )

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4, server_default=text("gen_random_uuid()"))
    comite_id = Column(UUID(as_uuid=True), ForeignKey('comites.id', ondelete='CASCADE'), nullable=False)
    instituicao_id = Column(String, nullable=False)  # IES de origem
    nome_representante = Column(String, nullable=False)
    cargo_institucional = Column(String, nullable=True)
    papel_comite = Column(String, nullable=False)  # 'PRESIDENTE', 'MEMBRO_PRO_REITORIA', 'MEMBRO_RI', 'MEMBRO_EXTERNO'
    email = Column(String, nullable=True)
    criado_em = Column(DateTime, default=datetime.utcnow)
    atualizado_em = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    comite = relationship("ComiteRede", back_populates="membros")


class PlanoGovernanca(Base):
    """Instrumentos operacionais e estratégicos de gestão da Rede (1:1 com Rede)."""
    __tablename__ = 'plano_governanca'

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4, server_default=text("gen_random_uuid()"))
    rede_id = Column(String, ForeignKey('painel_config.rede_id', ondelete='CASCADE'), unique=True, nullable=False)
    organograma_deliberativo = Column(Text, nullable=True)
    politica_distribuicao_recursos = Column(Text, nullable=True)
    diretrizes_inclusao_assimetrias = Column(Text, nullable=True)
    plano_comunicacao_difusao = Column(Text, nullable=True)
    gestao_riscos_mitigacao = Column(Text, nullable=True)
    contrapartidas_institucionais = Column(Text, nullable=True)
    criado_em = Column(DateTime, default=datetime.utcnow)
    atualizado_em = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)


class MarcoGovernanca(Base):
    """Acompanhamento de entregas e marcos obrigatórios dos 5 anos de projeto."""
    __tablename__ = 'marcos_governanca'
    __table_args__ = (
        CheckConstraint(
            "tipo_marco IN ('ATA_INICIAL_60_DIAS', 'RELATORIO_ANO_1', 'AVALIACAO_INTERMEDIARIA_ANO_2', 'RELATORIO_ANO_3', 'AVALIACAO_FINAL_ANO_5', 'INDICADORES_EVOLUCAO')",
            name="ck_marcos_governanca_tipo",
        ),
        CheckConstraint(
            "status_entrega IN ('PENDENTE', 'ENTREGUE', 'APROVADA_CAPES', 'REJEITADA')",
            name="ck_marcos_governanca_status",
        ),
    )

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4, server_default=text("gen_random_uuid()"))
    rede_id = Column(String, ForeignKey('painel_config.rede_id', ondelete='CASCADE'), nullable=False)
    tipo_marco = Column(String, nullable=False)
    data_limite_capes = Column(Date, nullable=False)
    data_entrega_efetiva = Column(Date, nullable=True)
    status_entrega = Column(String, default="PENDENTE", nullable=False)
    percentual_cumprimento_metas = Column(Float, nullable=True)
    arquivo_comprobatorio_url = Column(String, nullable=True)
    observacoes = Column(Text, nullable=True)
    criado_em = Column(DateTime, default=datetime.utcnow)
    atualizado_em = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)


class AcaoComunicacao(Base):
    """Rastreamento de ações de comunicação e divulgação científica (subdomínio de Governança)."""
    __tablename__ = 'acoes_comunicacao'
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

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4, server_default=text("gen_random_uuid()"))
    rede_id = Column(String, ForeignKey('painel_config.rede_id', ondelete='CASCADE'), nullable=False)
    data_publicacao = Column(Date, nullable=False)
    tipo_midia = Column(String, nullable=False)  # 'SITE_INSTITUCIONAL', 'REDE_SOCIAL', 'IMPRENSA', 'EVENTO', 'OUTRO'
    idioma = Column(String, nullable=False)  # 'PORTUGUES', 'INGLES', 'ESPANHOL', 'OUTRO'
    titulo_acao = Column(String, nullable=False)
    url_comprovacao = Column(String, nullable=True)
    criado_em = Column(DateTime, default=datetime.utcnow)
    atualizado_em = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)


class RelatorioPrestacaoContas(Base):
    """Peças e relatórios de prestação de contas do Edital CAPES-Global.edu."""
    __tablename__ = 'relatorios_prestacao_contas'
    __table_args__ = (
        CheckConstraint(
            "tipo_relatorio IN ('PRESTACAO_CONTAS_FINANCEIRA', 'RELATORIO_ANUAL_MONITORAMENTO', 'AVALIACAO_INTERMEDIARIA', 'AVALIACAO_FINAL', 'INDICADORES_EVOLUCAO')",
            name="ck_relatorios_tipo",
        ),
        CheckConstraint(
            "status IN ('PENDENTE', 'EM_PREENCHIMENTO', 'CONCLUIDO', 'ENVIADO', 'APROVADO')",
            name="ck_relatorios_status",
        ),
    )

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4, server_default=text("gen_random_uuid()"))
    rede_id = Column(String, ForeignKey('painel_config.rede_id', ondelete='CASCADE'), nullable=False)
    tipo_relatorio = Column(String, nullable=False)
    ano_referencia = Column(Integer, nullable=True)
    titulo = Column(String, nullable=True)
    prazo_limite = Column(Date, nullable=True)
    status = Column(String, default="PENDENTE", nullable=False)
    conteudo = Column(JSONB, nullable=False, default=dict)
    percentual_completude = Column(Float, default=0.0, nullable=False)
    campos_preenchidos = Column(Integer, default=0, nullable=False)
    campos_totais = Column(Integer, default=0, nullable=False)
    criado_em = Column(DateTime, default=datetime.utcnow)
    atualizado_em = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)


# Aliases semânticos para compatibilidade e clareza da modelagem
InstituicaoRede = DiagnosticoIes
ProjetoCooperacao = ProjetoCooperacaoAcademica
Bolsa = BolsaMobilidade
Missao = MissaoTrabalho
Parceria = AcordoCooperacao
Cotutela = CotutelaDuplaTitulacao
ParceriaNaoAcademica = ParceiroNaoAcademico
ProducaoImpacto = ProducaoImpactoSociedade
ProducaoCientifica = ProducaoIntelectual
Comite = ComiteRede
Marco = MarcoGovernanca
Comunicacao = AcaoComunicacao
Relatorio = RelatorioPrestacaoContas


__all__ = [
    "Base",
    "Usuario",
    "PainelConfig",
    "DiagnosticoIes",
    "InstituicaoRede",
    "Projeto",
    "Orcamento",
    "Tema",
    "PlanoAcao",
    "TemaPpg",
    "PlanoAcaoPei",
    "GovernancaIes",
    "DimensaoIndicador",
    "DimensaoBaseline",
    "DisciplinaIoc",
    "IniciativaIoc",
    "EventoIaH",
    "PresencaEstrangeiro",
    "ProjetoCooperacaoAcademica",
    "ProjetoCooperacao",
    "DiagnosticoMobilidade",
    "BolsaMobilidade",
    "Bolsa",
    "MissaoTrabalho",
    "Missao",
    "AcordoCooperacao",
    "Parceria",
    "CotutelaDuplaTitulacao",
    "Cotutela",
    "ProducaoDestaque",
    "ParceiroNaoAcademico",
    "ParceriaNaoAcademica",
    "ProducaoImpactoSociedade",
    "ProducaoImpacto",
    "ProducaoIntelectual",
    "ProducaoCientifica",
    "ComiteRede",
    "Comite",
    "MembroComite",
    "PlanoGovernanca",
    "MarcoGovernanca",
    "Marco",
    "AcaoComunicacao",
    "Comunicacao",
    "RelatorioPrestacaoContas",
    "Relatorio",
]

