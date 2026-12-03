# -*- coding: utf-8 -*-
"""
onda0_entidades.py — Modelos relacionais PostgreSQL para as entidades que
anteriormente persistiam no antigo armazenamento JSONB genérico (removido).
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
    UniqueConstraint,
    text,
)
from sqlalchemy.dialects.postgresql import ARRAY, JSONB, UUID

from app.models.base import Base, agora_utc


class RiscoInstitucional(Base):
    """Matriz de riscos e mitigação da Rede (Dimensão 1)."""

    __tablename__ = "riscos"

    id = Column(
        UUID(as_uuid=True),
        primary_key=True,
        default=uuid.uuid4,
        server_default=text("gen_random_uuid()"),
    )
    rede_id = Column(
        String, ForeignKey("redes.id", ondelete="CASCADE"), nullable=False, index=True
    )
    instituicao_id = Column(String, nullable=True)
    tema_id = Column(UUID(as_uuid=True), ForeignKey("tema.id", ondelete="SET NULL"), nullable=True)
    ano_referencia = Column(Integer, nullable=True)
    titulo = Column(String, nullable=False)
    categoria = Column(String, nullable=True)
    probabilidade = Column(String, nullable=True)
    impacto = Column(String, nullable=True)
    responsavel = Column(String, nullable=True)
    status = Column(String, default="identificado", nullable=True)
    mitigacao = Column(Text, nullable=True)
    prazo_mitigacao = Column(Date, nullable=True)
    evidencia_arquivo_id = Column(
        UUID(as_uuid=True), ForeignKey("arquivos.id", ondelete="RESTRICT"), nullable=True
    )
    criado_em = Column(DateTime(timezone=True), default=agora_utc)
    atualizado_em = Column(DateTime(timezone=True), default=agora_utc, onupdate=agora_utc)


class ReuniaoRede(Base):
    """Atas, checkpoints e deliberações de reuniões dos comitês e coordenações de tema (Dimensão 1)."""

    __tablename__ = "reunioes"
    __table_args__ = (
        CheckConstraint(
            "instancia IS NULL OR instancia IN ('comite_gestor', 'comite_administrativo', 'coordenacao_tema', 'assembleia_rede', 'outro')",
            name="ck_reunioes_instancia",
        ),
        CheckConstraint(
            "tipo_reuniao IS NULL OR tipo_reuniao IN ('ordinaria', 'extraordinaria', 'checkpoint_semestral', 'checkpoint_trimestral_tema', 'comite_internacionalizacao')",
            name="ck_reunioes_tipo",
        ),
    )

    id = Column(
        UUID(as_uuid=True),
        primary_key=True,
        default=uuid.uuid4,
        server_default=text("gen_random_uuid()"),
    )
    rede_id = Column(
        String, ForeignKey("redes.id", ondelete="CASCADE"), nullable=False, index=True
    )
    ies = Column(String, nullable=True)
    instancia = Column(String, nullable=True)
    tipo_reuniao = Column(String(48), nullable=True, default="ordinaria")
    periodo_referencia = Column(String(24), nullable=True)
    data = Column(Date, nullable=True)
    primeira_reuniao = Column(Boolean, default=False)
    pauta = Column(Text, nullable=True)
    participantes = Column(JSONB, nullable=True)
    deliberacoes = Column(Text, nullable=True)
    data_envio_capes = Column(Date, nullable=True)
    tema_id = Column(UUID(as_uuid=True), ForeignKey("tema.id", ondelete="SET NULL"), nullable=True)
    ano = Column(Integer, nullable=True)
    url_gravacao = Column(String(1024), nullable=True)
    arquivo_id = Column(
        UUID(as_uuid=True), ForeignKey("arquivos.id", ondelete="SET NULL"), nullable=True
    )
    criado_em = Column(DateTime(timezone=True), default=agora_utc)
    atualizado_em = Column(DateTime(timezone=True), default=agora_utc, onupdate=agora_utc)


class ReuniaoAnexo(Base):
    """Múltiplos comprovantes anexados a uma reunião ou checkpoint (ata, lista, slides, painel)."""

    __tablename__ = "reuniao_anexos"
    __table_args__ = (
        CheckConstraint(
            "tipo_anexo IN ('ata_assinada', 'lista_presenca', 'apresentacao', 'painel_previo', 'outro')",
            name="ck_reuniao_anexos_tipo",
        ),
        Index("ix_reuniao_anexos_reuniao", "reuniao_id"),
    )

    id = Column(
        UUID(as_uuid=True),
        primary_key=True,
        default=uuid.uuid4,
        server_default=text("gen_random_uuid()"),
    )
    rede_id = Column(
        String, ForeignKey("redes.id", ondelete="CASCADE"), nullable=False, index=True
    )
    reuniao_id = Column(
        UUID(as_uuid=True), ForeignKey("reunioes.id", ondelete="CASCADE"), nullable=False
    )
    arquivo_id = Column(
        UUID(as_uuid=True), ForeignKey("arquivos.id", ondelete="CASCADE"), nullable=False
    )
    tipo_anexo = Column(String(48), nullable=False, default="outro")
    descricao = Column(String(255), nullable=True)
    criado_em = Column(DateTime(timezone=True), default=agora_utc)


class ReuniaoParticipante(Base):
    """Participantes estruturados de reuniões de governança (JSN-01)."""

    __tablename__ = "reuniao_participantes"

    id = Column(
        UUID(as_uuid=True),
        primary_key=True,
        default=uuid.uuid4,
        server_default=text("gen_random_uuid()"),
    )
    reuniao_id = Column(
        UUID(as_uuid=True), ForeignKey("reunioes.id", ondelete="CASCADE"), nullable=False
    )
    membro_comite_id = Column(
        UUID(as_uuid=True), ForeignKey("membros_comite.id", ondelete="SET NULL"), nullable=True
    )
    nome = Column(String(255), nullable=False)
    instituicao_id = Column(String(64), nullable=True)
    papel = Column(String(64), nullable=True)
    presente = Column(Boolean, nullable=False, default=True, server_default=text("true"))
    criado_em = Column(DateTime(timezone=True), default=agora_utc)


class TermoOutorga(Base):
    """Termos de adesão, outorga e compromisso (Anexos VIII a XII)."""

    __tablename__ = "termos"
    __table_args__ = (
        CheckConstraint(
            "tipo IS NULL OR tipo IN ('adesao_coordenadora','adesao_associada','outorga_projeto','outorga_bolsista_exterior','outorga_bolsista_brasil')",
            name="ck_termos_tipo",
        ),
        CheckConstraint(
            "tipo IS NULL OR parte_tipo IS NULL OR (tipo LIKE 'adesao%' AND parte_tipo='ies') OR (tipo='outorga_projeto' AND parte_tipo='projeto') OR (tipo LIKE 'outorga_bolsista%' AND parte_tipo='beneficiario')",
            name="ck_termos_coerencia",
        ),
    )

    id = Column(
        UUID(as_uuid=True),
        primary_key=True,
        default=uuid.uuid4,
        server_default=text("gen_random_uuid()"),
    )
    rede_id = Column(
        String, ForeignKey("redes.id", ondelete="CASCADE"), nullable=False, index=True
    )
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
    codigo_validacao_capes = Column(String, nullable=True)
    status = Column(String, default="vigente", nullable=True)
    tema_id = Column(UUID(as_uuid=True), ForeignKey("tema.id", ondelete="SET NULL"), nullable=True)
    ano = Column(Integer, nullable=True)
    arquivo_id = Column(
        UUID(as_uuid=True), ForeignKey("arquivos.id", ondelete="SET NULL"), nullable=True
    )
    bolsa_id = Column(
        UUID(as_uuid=True), ForeignKey("bolsas_mobilidade.id", ondelete="SET NULL"), nullable=True
    )
    assinatura_dirigente_maximo = Column(
        Boolean, nullable=False, default=False, server_default=text("false")
    )
    assinatura_pro_reitor = Column(
        Boolean, nullable=False, default=False, server_default=text("false")
    )
    nome_dirigente = Column(String(160), nullable=True)
    data_assinatura_dirigente = Column(Date, nullable=True)
    nome_pro_reitor = Column(String(160), nullable=True)
    data_assinatura_pro_reitor = Column(Date, nullable=True)
    data_envio_pela_capes = Column(Date, nullable=True)
    projeto_id = Column(String(128), ForeignKey("projeto.id", ondelete="SET NULL"), nullable=True)
    beneficiario_id = Column(
        UUID(as_uuid=True), ForeignKey("beneficiarios.id", ondelete="SET NULL"), nullable=True
    )
    ies_parte = Column(String(64), nullable=True)
    criado_em = Column(DateTime(timezone=True), default=agora_utc)
    atualizado_em = Column(DateTime(timezone=True), default=agora_utc, onupdate=agora_utc)


class PlanoTrabalhoAnual(Base):
    """Plano de Trabalho Anual aprovado (MET-16)."""

    __tablename__ = "plano_trabalho_anual"

    id = Column(
        UUID(as_uuid=True),
        primary_key=True,
        default=uuid.uuid4,
        server_default=text("gen_random_uuid()"),
    )
    rede_id = Column(
        String(64), ForeignKey("redes.id", ondelete="CASCADE"), nullable=False
    )
    nivel = Column(String(32), nullable=False)
    referencia_id = Column(String(128), nullable=True)
    exercicio = Column(Integer, nullable=False)
    arquivo_id = Column(
        UUID(as_uuid=True), ForeignKey("arquivos.id", ondelete="SET NULL"), nullable=True
    )
    aprovado_capes_em = Column(Date, nullable=True)
    criado_em = Column(DateTime(timezone=True), default=agora_utc)


class DespesaRede(Base):
    """Registro de despesas executadas (Manual AUXPE / Cartão Pesquisador)."""

    __tablename__ = "despesas"
    __table_args__ = (
        CheckConstraint(
            "tipo_despesa IS NULL OR tipo_despesa IN ('custeio', 'devolucao')",
            name="ck_despesas_tipo",
        ),
        CheckConstraint(
            "rubrica IS NULL OR rubrica IN ('missoes_trabalho', 'manutencao_projetos', 'acoes_institucionais')",
            name="ck_despesas_rubrica",
        ),
        CheckConstraint(
            "meio_pagamento_auxpe IS NULL OR meio_pagamento_auxpe IN ("
            "'CARTAO_CREDITO', 'SAQUE_TAA_BB', 'SAQUE_VISA_PLUS_EXTERIOR', "
            "'BOLETO_GRU_TAA', 'BOLETO_GRU_CAIXA', 'TED_TAA_BB')",
            name="ck_despesas_meio_pagamento",
        ),
        CheckConstraint(
            "meio_pagamento_auxpe IS NULL OR meio_pagamento_auxpe NOT IN ('SAQUE_TAA_BB', 'saque_bb_autorizado') OR valor <= 1000",
            name="ck_despesas_saque_limite",
        ),
        CheckConstraint(
            "meio_pagamento_auxpe IS NULL OR meio_pagamento_auxpe NOT IN ('TED_TAA_BB', 'BOLETO_GRU_TAA', 'ted_convenio') OR valor <= 20000",
            name="ck_despesas_ted_limite",
        ),
        CheckConstraint(
            "exercicio IS NULL OR exercicio BETWEEN 2026 AND 2031",
            name="ck_despesas_exercicio",
        ),
    )

    id = Column(
        UUID(as_uuid=True),
        primary_key=True,
        default=uuid.uuid4,
        server_default=text("gen_random_uuid()"),
    )
    rede_id = Column(
        String, ForeignKey("redes.id", ondelete="CASCADE"), nullable=False, index=True
    )
    ies = Column(String, nullable=True)
    tema = Column(String, nullable=True)
    projeto_id = Column(String, ForeignKey("projeto.id", ondelete="SET NULL"), nullable=True)
    pedido_id = Column(
        UUID(as_uuid=True), ForeignKey("pedidos.id", ondelete="SET NULL"), nullable=True
    )
    data_despesa = Column(Date, nullable=True)
    tipo_despesa = Column(String, nullable=True)
    subtipo_despesa = Column(Text, nullable=True)
    forma_pagamento = Column(String, nullable=True)
    numero_comprovante = Column(String, nullable=True)
    declaracao_ausencia_parentesco = Column(
        Boolean, nullable=False, default=False, server_default=text("false")
    )
    valor = Column(Numeric(14, 2), nullable=True)
    orcamento_id = Column(String, ForeignKey("orcamento.id", ondelete="RESTRICT"), nullable=True)
    repasse_id = Column(
        UUID(as_uuid=True),
        ForeignKey("repasses.id", ondelete="RESTRICT"),
        nullable=True,  # opcional na despesa gerada pela aprovação de pedido
        index=True,
    )
    instituicao_id = Column(String, nullable=True)
    tema_id = Column(UUID(as_uuid=True), ForeignKey("tema.id", ondelete="SET NULL"), nullable=True)
    exercicio = Column(Integer, nullable=True)
    rubrica = Column(String, nullable=True)
    subrubrica_codigo = Column(
        String(64), ForeignKey("catalogo_subrubrica_auxpe.codigo"), nullable=True
    )
    justificativa_necessidade = Column(Text, nullable=True)
    meio_pagamento_auxpe = Column(String, nullable=True)
    favorecido_documento = Column(String(20), nullable=True)
    favorecido_nome = Column(String(255), nullable=True)
    favorecido_tipo_documento = Column(String(8), nullable=True)
    vedacao_verificada = Column(Boolean, default=False)
    arquivo_id = Column(
        UUID(as_uuid=True), ForeignKey("arquivos.id", ondelete="RESTRICT"), nullable=True
    )
    criado_por = Column(String(255), nullable=True)
    atualizado_por = Column(String(255), nullable=True)
    criado_em = Column(DateTime(timezone=True), default=agora_utc)
    atualizado_em = Column(DateTime(timezone=True), default=agora_utc, onupdate=agora_utc)

    # Lançamento (registrarDespesa / fluxo do pedido)
    chave = Column(String(160), nullable=True)
    status = Column(String(32), nullable=True)
    descricao = Column(Text, nullable=True)
    fonte = Column(String(32), nullable=True)
    natureza_despesa = Column(String(32), nullable=True)
    beneficiario_id = Column(
        UUID(as_uuid=True), ForeignKey("beneficiarios.id", ondelete="SET NULL"), nullable=True
    )
    cancelada = Column(Boolean, nullable=True, default=False)
    moeda = Column(String(8), nullable=True, default="BRL")
    valor_moeda_original = Column(Numeric(15, 2), nullable=True)
    taxa_conversao = Column(Numeric(12, 6), nullable=True)
    # Onda 2.6 / F-09: o Manual AUXPE Seção 4 prevê o dólar turismo do BB e o
    # sistema converte por PTAX/BCB; a fonte declarada torna a divergência auditável.
    fonte_taxa = Column(String(32), nullable=True)
    favorecido_socios_declarados = Column(
        Boolean, nullable=False, default=False, server_default=text("false")
    )
    plano_trabalho_id = Column(
        UUID(as_uuid=True),
        ForeignKey("plano_trabalho_anual.id", ondelete="SET NULL"),
        nullable=True,
    )
    dados_extras = Column(JSONB, nullable=True)


class RepasseRecurso(Base):
    """Repasses e instrumentos AUXPE/TED/Convênio."""

    __tablename__ = "repasses"
    __table_args__ = (
        CheckConstraint(
            "tipo_instrumento IS NULL OR tipo_instrumento IN ("
            "'auxpe', 'ted_simec', 'convenio_transfere_gov', 'descentralizacao_orcamentaria', "
            "'ted', 'convenio', 'outro')",
            name="ck_repasses_instrumento",
        ),
        CheckConstraint(
            "ano IS NULL OR ano BETWEEN 2026 AND 2029",
            name="ck_repasses_ano",
        ),
    )

    id = Column(
        UUID(as_uuid=True),
        primary_key=True,
        default=uuid.uuid4,
        server_default=text("gen_random_uuid()"),
    )
    rede_id = Column(
        String, ForeignKey("redes.id", ondelete="CASCADE"), nullable=False, index=True
    )
    ies = Column(String, nullable=True)
    numero_auxpe = Column(String, nullable=True)
    numero_processo = Column(String, nullable=True)
    situacao = Column(String, nullable=True)
    tipo_instrumento = Column(String, nullable=True)
    valor_repassado = Column(Numeric(14, 2), nullable=True)
    tema_id = Column(UUID(as_uuid=True), ForeignKey("tema.id", ondelete="SET NULL"), nullable=True)
    ano = Column(Integer, nullable=True)
    arquivo_id = Column(
        UUID(as_uuid=True), ForeignKey("arquivos.id", ondelete="SET NULL"), nullable=True
    )
    # Campos do instrumento que antes viviam só no JSONB legado (registrarRepasse).
    chave = Column(String(128), nullable=True)  # nº do processo/AUXPE normalizado
    fonte = Column(String(32), nullable=True)
    projeto_id = Column(String, ForeignKey("projeto.id", ondelete="SET NULL"), nullable=True)
    vigencia_inicio = Column(Date, nullable=True)
    vigencia_fim = Column(Date, nullable=True)
    prazo_prestacao_contas = Column(Date, nullable=True)
    parcelas = Column(JSONB, nullable=True)
    cronograma_desembolso = Column(JSONB, nullable=True)
    data_repasse = Column(Date, nullable=True)
    valor_bruto = Column(Numeric(15, 2), nullable=True)
    valor_liquido = Column(Numeric(15, 2), nullable=True)
    numero_ordem_bancaria = Column(String(64), nullable=True)
    habilitacao_exterior_ate = Column(Date, nullable=True)
    anexos_formalizacao = Column(JSONB, nullable=True)
    historico = Column(JSONB, nullable=True)
    criado_por = Column(String(255), nullable=True)
    atualizado_por = Column(String(255), nullable=True)
    criado_em = Column(DateTime(timezone=True), default=agora_utc)
    atualizado_em = Column(DateTime(timezone=True), default=agora_utc, onupdate=agora_utc)


class ComunicacaoPpg(Base):
    """Páginas Web dos PPGs em Língua Estrangeira (Contrapartida II / D3)."""

    __tablename__ = "comunicacao_ppgs"

    id = Column(
        UUID(as_uuid=True),
        primary_key=True,
        default=uuid.uuid4,
        server_default=text("gen_random_uuid()"),
    )
    rede_id = Column(
        String, ForeignKey("redes.id", ondelete="CASCADE"), nullable=False, index=True
    )
    ies = Column(String, nullable=True)
    ppg = Column(String, nullable=True)
    nota = Column(String, nullable=True)
    idiomas = Column(JSONB, nullable=True)
    link = Column(String, nullable=True)
    traducao_verificada_em = Column(Date, nullable=True)
    situacao_pagina = Column(String, nullable=True)
    observacoes = Column(Text, nullable=True)
    tema_id = Column(UUID(as_uuid=True), ForeignKey("tema.id", ondelete="SET NULL"), nullable=True)
    ano = Column(Integer, nullable=True)
    arquivo_id = Column(
        UUID(as_uuid=True), ForeignKey("arquivos.id", ondelete="SET NULL"), nullable=True
    )
    criado_em = Column(DateTime(timezone=True), default=agora_utc)
    atualizado_em = Column(DateTime(timezone=True), default=agora_utc, onupdate=agora_utc)

    # Carga Sucupira e verificação de página/tradução (coletores ppgs_*)
    codigo_sucupira = Column(String(32), nullable=True)
    area = Column(String(255), nullable=True)
    nota_ciclo = Column(String(16), nullable=True)
    uf = Column(String(2), nullable=True)
    municipio = Column(String(255), nullable=True)
    link_original = Column(String(1024), nullable=True)
    link_original_ok = Column(Boolean, nullable=True)
    link_original_candidatos = Column(JSONB, nullable=True)
    dominio = Column(String(255), nullable=True)
    traduzido = Column(Boolean, nullable=True)
    traducao_confianca = Column(String(32), nullable=True)


class AcolhimentoIah(Base):
    """Ações de acolhimento institucional em casa (Dimensão 4)."""

    __tablename__ = "acolhimento_iah"
    __table_args__ = (
        CheckConstraint(
            "tipo IS NULL OR tipo IN ('ALJ', 'AUX', 'PSI', 'PLE', 'VAM')",
            name="ck_acolhimento_tipo",
        ),
        CheckConstraint(
            "qtd_atendidos_internacional >= 0 AND (qtd_atendidos IS NULL OR qtd_atendidos_internacional <= qtd_atendidos)",
            name="ck_acolhimento_qtd_int",
        ),
    )

    id = Column(
        UUID(as_uuid=True),
        primary_key=True,
        default=uuid.uuid4,
        server_default=text("gen_random_uuid()"),
    )
    rede_id = Column(
        String, ForeignKey("redes.id", ondelete="CASCADE"), nullable=False, index=True
    )
    ies = Column(String, nullable=True)
    instituicao_id = Column(String, nullable=True)
    tipo = Column(String, nullable=True)
    titulo = Column(String, nullable=True)
    data_inicio = Column(Date, nullable=True)
    data_fim = Column(Date, nullable=True)
    publico_alvo = Column(String, nullable=True)
    qtd_atendidos = Column(Integer, nullable=True)
    qtd_atendidos_internacional = Column(
        Integer, nullable=False, default=0, server_default=text("0")
    )
    descricao = Column(Text, nullable=True)
    arquivo_id = Column(
        UUID(as_uuid=True), ForeignKey("arquivos.id", ondelete="RESTRICT"), nullable=True
    )
    tema_id = Column(UUID(as_uuid=True), ForeignKey("tema.id", ondelete="SET NULL"), nullable=True)
    ano = Column(Integer, nullable=True)
    dados_extras = Column(JSONB, nullable=True)
    criado_em = Column(DateTime(timezone=True), default=agora_utc)
    atualizado_em = Column(DateTime(timezone=True), default=agora_utc, onupdate=agora_utc)


class PropriedadeIntelectual(Base):
    """Registros de Propriedade Intelectual e patentes (Dimensão 7)."""

    __tablename__ = "propriedade_intelectual"
    __table_args__ = (
        CheckConstraint(
            "tipo IS NULL OR tipo IN ('patente_invencao','modelo_utilidade','desenho_industrial','programa_computador','cultivar','topografia','marca')",
            name="ck_pi_tipo",
        ),
        CheckConstraint(
            "status IS NULL OR status IN ('depositado','concedido','licenciado','comercializado')",
            name="ck_pi_status",
        ),
    )

    id = Column(
        UUID(as_uuid=True),
        primary_key=True,
        default=uuid.uuid4,
        server_default=text("gen_random_uuid()"),
    )
    rede_id = Column(
        String, ForeignKey("redes.id", ondelete="CASCADE"), nullable=False, index=True
    )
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
    tema_id = Column(UUID(as_uuid=True), ForeignKey("tema.id", ondelete="SET NULL"), nullable=True)
    ano = Column(Integer, nullable=True)
    arquivo_id = Column(
        UUID(as_uuid=True), ForeignKey("arquivos.id", ondelete="SET NULL"), nullable=True
    )
    valor_custo_deposito = Column(Numeric(14, 2), nullable=True)
    valor_custo_manutencao = Column(Numeric(14, 2), nullable=True)
    fonte_custeio = Column(String(32), nullable=True)
    percentual_participacao_criadores = Column(Numeric(5, 2), nullable=True)
    norma_interna_referencia = Column(String(255), nullable=True)
    valor_ganho_economico = Column(Numeric(14, 2), nullable=True)
    registrado_lattes = Column(Boolean, nullable=False, default=False, server_default=text("false"))
    data_comunicacao_licenciamento = Column(Date, nullable=True)
    possui_credito_capes = Column(
        Boolean, nullable=False, default=False, server_default=text("false")
    )
    criado_em = Column(DateTime(timezone=True), default=agora_utc)
    atualizado_em = Column(DateTime(timezone=True), default=agora_utc, onupdate=agora_utc)


class DocumentoRede(Base):
    """Documentos e entregas formais da Rede."""

    __tablename__ = "documentos"

    id = Column(
        UUID(as_uuid=True),
        primary_key=True,
        default=uuid.uuid4,
        server_default=text("gen_random_uuid()"),
    )
    rede_id = Column(
        String, ForeignKey("redes.id", ondelete="CASCADE"), nullable=False, index=True
    )
    ies = Column(String, nullable=True)
    escopo = Column(String, nullable=True)
    vinculo_id = Column(String, nullable=True)
    bolsa_id = Column(
        UUID(as_uuid=True), ForeignKey("bolsas_mobilidade.id", ondelete="SET NULL"), nullable=True
    )
    tipo = Column(String, nullable=True)
    etapa = Column(String, nullable=True)
    obrigatorio_para = Column(String, nullable=True)
    prazo = Column(Date, nullable=True)
    data_envio = Column(Date, nullable=True)
    status = Column(String, nullable=True)
    tema_id = Column(UUID(as_uuid=True), ForeignKey("tema.id", ondelete="SET NULL"), nullable=True)
    ano = Column(Integer, nullable=True)
    arquivo_id = Column(
        UUID(as_uuid=True), ForeignKey("arquivos.id", ondelete="SET NULL"), nullable=True
    )
    criado_em = Column(DateTime(timezone=True), default=agora_utc)
    atualizado_em = Column(DateTime(timezone=True), default=agora_utc, onupdate=agora_utc)


class EditalInterno(Base):
    """Editais internos de seleção publicados pelas IES da Rede."""

    __tablename__ = "editais_internos"

    id = Column(
        UUID(as_uuid=True),
        primary_key=True,
        default=uuid.uuid4,
        server_default=text("gen_random_uuid()"),
    )
    rede_id = Column(
        String, ForeignKey("redes.id", ondelete="CASCADE"), nullable=False, index=True
    )
    ies_emissora = Column(String, nullable=True)
    numero = Column(String, nullable=True)
    titulo = Column(String, nullable=False)
    tipo_fluxo = Column(String, nullable=True)
    publico_alvo = Column(String, nullable=True)
    vagas = Column(Integer, nullable=True)
    data_publicacao = Column(Date, nullable=True)
    data_resultado = Column(Date, nullable=True)
    link = Column(String, nullable=True)
    tema_id = Column(UUID(as_uuid=True), ForeignKey("tema.id", ondelete="SET NULL"), nullable=True)
    ano = Column(Integer, nullable=True)
    arquivo_id = Column(
        UUID(as_uuid=True), ForeignKey("arquivos.id", ondelete="SET NULL"), nullable=True
    )
    criterios_merito = Column(Text, nullable=True)
    criterios_inelegibilidade = Column(Text, nullable=True)
    prazo_recurso_dias = Column(Integer, nullable=True)
    data_limite_recurso = Column(Date, nullable=True)
    qtd_recursos_interpostos = Column(Integer, default=0, server_default=text("0"))
    data_resposta_recursos = Column(Date, nullable=True)
    arquivo_decisao_recursos_id = Column(
        UUID(as_uuid=True), ForeignKey("arquivos.id", ondelete="SET NULL"), nullable=True
    )
    meios_divulgacao = Column(ARRAY(String), nullable=True)
    declaracao_lei_15124 = Column(
        Boolean, nullable=False, default=False, server_default=text("false")
    )
    # 4.1 A.1 (item 17.6) e 2.3: comissão de avaliação da chamada — lista de {nome, email}.
    comissao_avaliacao = Column(JSONB, nullable=True)
    criado_em = Column(DateTime(timezone=True), default=agora_utc)
    atualizado_em = Column(DateTime(timezone=True), default=agora_utc, onupdate=agora_utc)


class BolsaCota(Base):
    """Cotas planejadas de bolsas de mobilidade (2026+)."""

    __tablename__ = "bolsas_cotas"
    __table_args__ = (
        CheckConstraint(
            "modalidade IS NULL OR modalidade IN ("
            "'DOUTORADO_SANDUICHE_EXTERIOR', 'PROFESSOR_VISITANTE_SENIOR', "
            "'PROFESSOR_VISITANTE_JUNIOR', 'CAPACITACAO_CURTA_DURACAO', "
            "'PROFESSOR_VISITANTE_BRASIL', 'JOVEM_TALENTO_BRASIL', "
            "'POS_DOUTORADO_BRASIL', 'DOUTORADO_SANDUICHE_BRASIL', "
            "'DOUTORADO_SANDUICHE', 'PROFESSOR_VISITANTE_OUT', 'CAPACITACAO_CURTA', "
            "'PROFESSOR_VISITANTE_IN', 'JOVEM_TALENTO', 'POS_DOC_IN'"
            ")",
            name="ck_bolsas_cotas_modalidade",
        ),
        CheckConstraint(
            "valor_total IS NULL OR quantidade IS NULL OR valor_unitario IS NULL OR valor_total = ROUND(quantidade * valor_unitario, 2)",
            name="ck_bolsas_cotas_valor_total_consistente",
        ),
    )

    id = Column(
        UUID(as_uuid=True),
        primary_key=True,
        default=uuid.uuid4,
        server_default=text("gen_random_uuid()"),
    )
    rede_id = Column(
        String, ForeignKey("redes.id", ondelete="CASCADE"), nullable=False, index=True
    )
    ies = Column(String, nullable=True)
    tema = Column(String, nullable=True)
    projeto_id = Column(String, nullable=True)
    ano = Column(Integer, nullable=True)
    modalidade = Column(String, nullable=True)
    destino = Column(String, nullable=True)
    duracao_meses = Column(Numeric(5, 1), nullable=True)
    # 4.1 B.1: Capacitação de Curta Duração é capturada em dias; demais em meses.
    duracao_dias = Column(Integer, nullable=True)
    duracao_dias_corridos = Column(Integer, nullable=True)
    duracao_mensalidades = Column(Numeric(6, 1), nullable=True)
    quantidade = Column(Integer, nullable=True)
    valor_unitario = Column(Numeric(14, 2), nullable=True)
    valor_total = Column(Numeric(14, 2), nullable=True)
    valor_original_aprovado = Column(Numeric(14, 2), nullable=True)
    alocacao_instancia = Column(String, nullable=True)
    alocacao_tema = Column(String, nullable=True)
    alocacao_projeto_id = Column(String, nullable=True)
    arquivo_id = Column(
        UUID(as_uuid=True), ForeignKey("arquivos.id", ondelete="SET NULL"), nullable=True
    )
    criado_por = Column(String(255), nullable=True)
    atualizado_por = Column(String(255), nullable=True)
    criado_em = Column(DateTime(timezone=True), default=agora_utc)
    atualizado_em = Column(DateTime(timezone=True), default=agora_utc, onupdate=agora_utc)


class JanelaIndicacao(Base):
    """Formulário 10.10 — janelas de indicação de bolsas por exercício."""

    __tablename__ = "janelas_indicacao"
    __table_args__ = (
        UniqueConstraint("rede_id", "exercicio", "janela", name="uq_janelas_indicacao_rede_ex_jan"),
        CheckConstraint("exercicio BETWEEN 2026 AND 2031", name="ck_janelas_indicacao_exercicio"),
        CheckConstraint("janela IN ('1_janela', '2_janela')", name="ck_janelas_indicacao_janela"),
        CheckConstraint(
            "data_encerramento >= data_abertura", name="ck_janelas_indicacao_periodo"
        ),
    )

    id = Column(
        UUID(as_uuid=True),
        primary_key=True,
        default=uuid.uuid4,
        server_default=text("gen_random_uuid()"),
    )
    rede_id = Column(
        String, ForeignKey("redes.id", ondelete="CASCADE"), nullable=False, index=True
    )
    exercicio = Column(Integer, nullable=False)
    janela = Column(String(16), nullable=False)
    data_abertura = Column(Date, nullable=False)
    data_encerramento = Column(Date, nullable=False)
    # Reabertura pelo Comitê Gestor/Administrativo: indicações aceitas até esta data.
    reaberta_ate = Column(Date, nullable=True)
    cotas_previstas = Column(Integer, nullable=True)
    regra_agrupamento_lotes = Column(Text, nullable=True)
    criado_por = Column(String(255), nullable=True)
    atualizado_por = Column(String(255), nullable=True)
    criado_em = Column(DateTime(timezone=True), default=agora_utc)
    atualizado_em = Column(DateTime(timezone=True), default=agora_utc, onupdate=agora_utc)


class BeneficiarioRede(Base):
    """Cadastro nominal de beneficiários (discentes, docentes, pesquisadores)."""

    __tablename__ = "beneficiarios"
    __table_args__ = (
        CheckConstraint(
            "pcd IS NULL OR pcd IN ('nao_declarado', 'nao_possui', 'fisica', 'visual', 'auditiva', 'intelectual', 'multipla')",
            name="ck_beneficiarios_pcd",
        ),
        CheckConstraint(
            "uf_brasil IS NULL OR uf_brasil ~ '^[A-Z]{2}$'",
            name="ck_beneficiarios_uf_brasil",
        ),
        CheckConstraint(
            "tipo_conta_bancaria IS NULL OR tipo_conta_bancaria IN ('conta_corrente_individual')",
            name="ck_beneficiarios_tipo_conta",
        ),
        # Onda 1.3 (parte de P-04): domínios de dados pessoais sensíveis.
        # Edital 12.1.13 (inclusão/diversidade), Anexo XII (situação migratória)
        # e Edital 28.3 / Portaria 289/2018 art. 22 (prestação de contas).
        # Espelham `app/schemas/membros.py`, fechando a trava dupla ORM + banco.
        CheckConstraint(
            "genero IS NULL OR genero IN "
            "('feminino', 'masculino', 'nao_binario', 'outro', 'nao_informado')",
            name="ck_beneficiarios_genero",
        ),
        CheckConstraint(
            "raca_cor IS NULL OR raca_cor IN "
            "('branca', 'preta', 'parda', 'amarela', 'indigena', 'nao_declarado')",
            name="ck_beneficiarios_raca_cor",
        ),
        CheckConstraint(
            "situacao_migratoria IS NULL OR situacao_migratoria IN ("
            "'brasileiro_nato_naturalizado', 'residencia_permanente_brasil', "
            "'visto_temporario_compativel', 'residente_exterior_sem_visto', 'nao_aplicavel')",
            name="ck_beneficiarios_situacao_migratoria",
        ),
        CheckConstraint(
            "situacao_prestacao_contas IS NULL OR situacao_prestacao_contas IN "
            "('adimplente', 'pendente', 'inadimplente')",
            name="ck_beneficiarios_situacao_prestacao_contas",
        ),
    )

    id = Column(
        UUID(as_uuid=True),
        primary_key=True,
        default=uuid.uuid4,
        server_default=text("gen_random_uuid()"),
    )
    rede_id = Column(
        String, ForeignKey("redes.id", ondelete="CASCADE"), nullable=False, index=True
    )
    nome = Column(String, nullable=False)
    vinculo = Column(String, nullable=True)
    ies = Column(String, nullable=True)
    ppg = Column(String, nullable=True)
    genero = Column(String, nullable=True)
    pcd = Column(String, nullable=True)
    faixa_socioeconomica = Column(String, nullable=True)
    ordem = Column(Integer, nullable=True)
    aposentado = Column(Boolean, default=False)
    # 4.1 A.4 (Form. 9.9): declaração de não acumulação com outra bolsa pública federal do
    # mesmo nível; exigida para a bolsa passar a `concedida`/`implementada`.
    declaracao_nao_acumulacao = Column(
        Boolean, nullable=False, default=False, server_default=text("false")
    )
    declaracao_nao_acumulacao_em = Column(DateTime(timezone=True), nullable=True)
    # 5.5: só o hash do CPF (a coluna `cpf` em claro foi removida pela migration w5d6e7f8a9b0).
    cpf_hash = Column(String(64), nullable=True, index=True)
    base_legal_tratamento = Column(String(64), nullable=True)
    finalidade_tratamento = Column(Text, nullable=True)
    data_consentimento = Column(Date, nullable=True)
    data_expurgo_prevista = Column(Date, nullable=True)
    data_nascimento = Column(Date, nullable=True)
    email = Column(String, nullable=True)
    endereco_brasil = Column(Text, nullable=True)
    cep_brasil = Column(String(16), nullable=True)
    cidade_brasil = Column(String(120), nullable=True)
    uf_brasil = Column(String(2), nullable=True)
    endereco_exterior = Column(Text, nullable=True)
    instituicao_exterior = Column(String, nullable=True)
    nacionalidade = Column(String, nullable=True)
    orcid_id = Column(String, nullable=True)
    pais_residencia = Column(String, nullable=True)
    passaporte = Column(String, nullable=True)
    raca_cor = Column(String, nullable=True)
    regime_vinculo = Column(String, nullable=True)
    situacao_migratoria = Column(String(64), nullable=True)
    servidor_publico = Column(Boolean, nullable=True)
    afastamento_dou_publicado = Column(Boolean, nullable=True)
    aceite_domicilio_eletronico = Column(
        Boolean, nullable=False, default=False, server_default=text("false")
    )
    lattes_id = Column(String, nullable=True)
    codigo_sucupira_ppg = Column(String, nullable=True)
    cadastro_completo = Column(Boolean, default=False)
    origem = Column(String, nullable=True)
    criado_por_pedido = Column(String, nullable=True)
    tema_id = Column(UUID(as_uuid=True), ForeignKey("tema.id", ondelete="SET NULL"), nullable=True)
    ano = Column(Integer, nullable=True)
    arquivo_id = Column(
        UUID(as_uuid=True), ForeignKey("arquivos.id", ondelete="SET NULL"), nullable=True
    )
    situacao_prestacao_contas = Column(String(32), nullable=True, default="adimplente")
    procurador_nome = Column(String(255), nullable=True)
    procurador_documento = Column(String(64), nullable=True)
    procuracao_arquivo_id = Column(
        UUID(as_uuid=True), ForeignKey("arquivos.id", ondelete="SET NULL"), nullable=True
    )
    endereco_profissional = Column(Text, nullable=True)
    telefone = Column(String(32), nullable=True)
    banco = Column(String(120), nullable=True)
    agencia = Column(String(32), nullable=True)
    conta = Column(String(32), nullable=True)
    tipo_conta_bancaria = Column(String(32), nullable=True)
    beneficiario_acoes_afirmativas = Column(Boolean, nullable=True)
    carta_anuencia_brasil_arquivo_id = Column(
        UUID(as_uuid=True), ForeignKey("arquivos.id", ondelete="SET NULL"), nullable=True
    )
    carta_anuencia_exterior_arquivo_id = Column(
        UUID(as_uuid=True), ForeignKey("arquivos.id", ondelete="SET NULL"), nullable=True
    )
    criado_em = Column(DateTime(timezone=True), default=agora_utc)
    atualizado_em = Column(DateTime(timezone=True), default=agora_utc, onupdate=agora_utc)

    # Enriquecimento ORCID (coletor beneficiarios_orcid) e pendências derivadas
    orcid_valido = Column(Boolean, nullable=True)
    orcid_nome = Column(String(255), nullable=True)
    orcid_afiliacao_atual = Column(String(512), nullable=True)
    orcid_divergencias = Column(ARRAY(Text), nullable=True)
    data_titulacao_doutorado = Column(Date, nullable=True)
    has_pendencia_orcid = Column(Boolean, nullable=True)
    has_pendencia_lattes = Column(Boolean, nullable=True)


class DiagnosticoSwot(Base):
    """Matriz SWOT institucional da Rede."""

    __tablename__ = "diagnostico_swot"

    id = Column(
        UUID(as_uuid=True),
        primary_key=True,
        default=uuid.uuid4,
        server_default=text("gen_random_uuid()"),
    )
    rede_id = Column(
        String, ForeignKey("redes.id", ondelete="CASCADE"), nullable=False, index=True
    )
    forcas = Column(Text, nullable=True)
    fraquezas = Column(Text, nullable=True)
    oportunidades = Column(Text, nullable=True)
    ameacas = Column(Text, nullable=True)
    ano_referencia = Column(Integer, nullable=True)
    criado_em = Column(DateTime(timezone=True), default=agora_utc)
    atualizado_em = Column(DateTime(timezone=True), default=agora_utc, onupdate=agora_utc)

    criado_por = Column(String(255), nullable=True)
    atualizado_por = Column(String(255), nullable=True)
    historico = Column(JSONB, nullable=True)


class CatalogoSubrubricaAuxpe(Base):
    """Catálogo normativo de subrubricas AUXPE (Manual AUXPE 3.1 / 3.2)."""

    __tablename__ = "catalogo_subrubrica_auxpe"

    codigo = Column(String(64), primary_key=True)
    categoria = Column(String(32), nullable=False)
    descricao = Column(Text, nullable=False)
    exige_justificativa = Column(
        Boolean, nullable=False, default=False, server_default=text("false")
    )
    base_normativa = Column(String(64), nullable=False)
    ativo = Column(Boolean, nullable=False, default=True, server_default=text("true"))


class CatalogoVedacao(Base):
    """Catálogo normativo de vedações de despesa (Manual AUXPE 3.2.4 / Edital 13.5)."""

    __tablename__ = "catalogo_vedacao"

    codigo = Column(String(32), primary_key=True)
    descricao = Column(Text, nullable=False)
    base_normativa = Column(String(128), nullable=False)
    contrapartida_obrigatoria = Column(
        Boolean, nullable=False, default=False, server_default=text("false")
    )
    ativo = Column(Boolean, nullable=False, default=True, server_default=text("true"))


class DespesaVedacaoChecklist(Base):
    """Checklist de verificação de vedações por despesa executada."""

    __tablename__ = "despesa_vedacao_checklist"

    despesa_id = Column(
        UUID(as_uuid=True), ForeignKey("despesas.id", ondelete="CASCADE"), primary_key=True
    )
    vedacao_codigo = Column(String(32), ForeignKey("catalogo_vedacao.codigo"), primary_key=True)
    verificado = Column(Boolean, nullable=False)
    verificado_por = Column(String(255), nullable=True)
    verificado_em = Column(DateTime(timezone=True), default=agora_utc, server_default=text("now()"))


class RepasseParcela(Base):
    """
    Cronograma de desembolso e parcelas de um repasse (Edital 12.1.19 e 26.1).

    Onda 2.8 / **J-01**: a tabela física existe desde `32c8f7e8f9a0` e nunca
    teve modelo ORM, de modo que o cronograma vivia em JSONB livre
    (`repasses.cronograma_desembolso` e `repasses.parcelas`). `tipo` separa as
    duas naturezas: `cronograma` é a previsão por exercício e `parcela` é a
    parcela numerada efetivamente liberada.
    """

    __tablename__ = "repasse_parcelas"
    __table_args__ = (
        CheckConstraint("tipo IN ('cronograma', 'parcela')", name="ck_repasse_parcelas_tipo"),
        Index(
            "uq_repasse_parcelas_cronograma",
            "repasse_id",
            "exercicio",
            unique=True,
            postgresql_where=text("tipo = 'cronograma'"),
        ),
        Index(
            "uq_repasse_parcelas_ordem",
            "repasse_id",
            "ordem",
            unique=True,
            postgresql_where=text("tipo = 'parcela'"),
        ),
    )

    id = Column(
        UUID(as_uuid=True),
        primary_key=True,
        default=uuid.uuid4,
        server_default=text("gen_random_uuid()"),
    )
    repasse_id = Column(
        UUID(as_uuid=True),
        ForeignKey("repasses.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    tipo = Column(String(16), nullable=False, default="cronograma", server_default="cronograma")
    exercicio = Column(Integer, nullable=False)
    ordem = Column(Integer, nullable=True)
    valor_previsto = Column(Numeric(15, 2), nullable=False, default=0, server_default=text("0"))
    valor_liberado = Column(Numeric(15, 2), nullable=False, default=0, server_default=text("0"))
    data_prevista = Column(Date, nullable=True)
    data_liberacao = Column(Date, nullable=True)
    liberada = Column(Boolean, nullable=False, default=False, server_default=text("false"))
    quantidade_dias = Column(Integer, nullable=True)
    extrato_bancario_arquivo_id = Column(
        UUID(as_uuid=True), ForeignKey("arquivos.id", ondelete="SET NULL"), nullable=True
    )
    relatorio_execucao_arquivo_id = Column(
        UUID(as_uuid=True), ForeignKey("arquivos.id", ondelete="SET NULL"), nullable=True
    )
    criado_em = Column(DateTime(timezone=True), nullable=False, default=agora_utc)


class IesOutraRede(Base):
    """
    Participação de uma IES da rede em outras redes (item 5 do Edital).

    Onda 2.8 (Seção 3.4 item 13): substitui o JSONB
    `diagnostico_ies.outras_redes`, o único dos 14 JSONB indocumentados que não
    tinha equivalente relacional.
    """

    __tablename__ = "ies_outra_rede"
    __table_args__ = (Index("ix_ies_outra_rede_rede_ies", "rede_id", "ies"),)

    id = Column(
        UUID(as_uuid=True),
        primary_key=True,
        default=uuid.uuid4,
        server_default=text("gen_random_uuid()"),
    )
    rede_id = Column(
        String(64),
        ForeignKey("redes.id", ondelete="CASCADE"),
        nullable=False,
    )
    ies = Column(String(64), nullable=False)
    rede_externa = Column(String(255), nullable=False)
    papel = Column(String(64), nullable=True)
    tema = Column(String(255), nullable=True)
    ppg = Column(String(255), nullable=True)
    criado_em = Column(DateTime(timezone=True), nullable=False, default=agora_utc)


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
    "CatalogoSubrubricaAuxpe",
    "CatalogoVedacao",
    "DespesaVedacaoChecklist",
    "RepasseParcela",
    "IesOutraRede",
]
