# -*- coding: utf-8 -*-
"""
rede.py — Modelos da Rede, IES associadas, Temas estratégicos e Planos de Ação.
"""

import uuid

from sqlalchemy import (
    Boolean,
    CheckConstraint,
    Column,
    Computed,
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
from sqlalchemy.dialects.postgresql import ARRAY, JSONB, UUID

from app.models.base import Base, agora_utc


class CpfCoordenadorMixin:
    """CPF do coordenador só em hash (5.5): `coordenador_cpf_hash` + 2 dígitos finais.

    `coordenador_cpf` é uma propriedade: a leitura devolve a máscara `***.***.***-NN`; a
    escrita aceita o CPF ou o token `<hash>|<NN>` dos schemas e grava só hash e final.
    """

    @property
    def coordenador_cpf(self) -> str | None:
        final = getattr(self, "coordenador_cpf_final", None)
        if final:
            return f"***.***.***-{final}"
        return "***.***.***-**" if getattr(self, "coordenador_cpf_hash", None) else None

    @coordenador_cpf.setter
    def coordenador_cpf(self, valor: str | None) -> None:
        import re

        from app.core.security import gerar_hash_cpf

        texto = str(valor or "").strip()
        if not texto:
            self.coordenador_cpf_hash = None
            self.coordenador_cpf_final = None
            return
        if "*" in texto:
            return  # máscara reenviada: preserva o que está gravado
        token = re.fullmatch(r"([0-9a-f]{64})\|(\d{2})", texto)
        if token:
            self.coordenador_cpf_hash, self.coordenador_cpf_final = token.group(1), token.group(2)
            return
        digitos = re.sub(r"\D", "", texto)
        if len(digitos) != 11:
            raise ValueError("CPF do coordenador deve ter 11 dígitos.")
        self.coordenador_cpf_hash = gerar_hash_cpf(digitos)
        self.coordenador_cpf_final = digitos[-2:]


class Rede(Base):
    """
    Cadastro unificado e configuração executiva da Rede (tabela física `redes`).

    Consolida as antigas tabelas `redes` e `painel_config` com colunas tipadas,
    eliminando o JSONB `config` e mantendo `id` como chave primária única.
    """

    __tablename__ = "redes"
    __table_args__ = (
        CheckConstraint(
            "nota_merito IS NULL OR (nota_merito >= 0 AND nota_merito <= 100)",
            name="ck_redes_nota_merito",
        ),
        CheckConstraint(
            "periodo_inicio IS NULL OR periodo_fim IS NULL OR periodo_fim > periodo_inicio",
            name="ck_redes_vigencia",
        ),
    )

    id = Column(String(64), primary_key=True)
    nome = Column(String(255), nullable=False)
    ativa = Column(Boolean, nullable=True, default=True, server_default=text("true"))
    criado_em = Column(DateTime(timezone=True), default=agora_utc)
    atualizado_em = Column(DateTime(timezone=True), default=agora_utc, onupdate=agora_utc)

    # Metadados cadastrais (migrados do antigo JSONB `redes.config`)
    sigla = Column(String(64), nullable=True)
    descricao = Column(Text, nullable=True)
    ies_coordenadora = Column(String(128), nullable=True)
    plano = Column(String(64), nullable=True, default="completo", server_default=text("'completo'"))
    modulos = Column(ARRAY(Text), nullable=True)
    contrato_inicio = Column(Date, nullable=True)
    contrato_fim = Column(Date, nullable=True)

    # Configuração executiva e dados CAPES (migrados da antiga `painel_config`)
    periodo_inicio = Column(Date, nullable=True)
    periodo_fim = Column(Date, nullable=True)
    data_assinatura_termo_outorga = Column(Date, nullable=True)
    data_ata_primeira_reuniao = Column(Date, nullable=True)
    numero_processo_capes = Column(String(32), nullable=True)
    resultado_final_colocacao = Column(Integer, nullable=True)
    resultado_final_data = Column(Date, nullable=True)
    resultado_final_sei = Column(String(32), nullable=True)
    resultado_final_arquivo_id = Column(
        UUID(as_uuid=True), ForeignKey("arquivos.id", ondelete="SET NULL"), nullable=True
    )
    tecnico_capes_nome = Column(String(255), nullable=True)
    tecnico_capes_email = Column(String(255), nullable=True)
    nota_merito = Column(Numeric(5, 2), nullable=True)
    parecer_merito_arquivo_id = Column(
        UUID(as_uuid=True), ForeignKey("arquivos.id", ondelete="SET NULL"), nullable=True
    )

    @property
    def rede_id(self) -> str:
        return self.id

    @property
    def rede_nome(self) -> str:
        return self.nome

    @rede_nome.setter
    def rede_nome(self, valor: str) -> None:
        self.nome = valor


class DiagnosticoIes(Base):
    """Diagnóstico inicial e cadastral por IES associada ou coordenadora."""

    __tablename__ = "diagnostico_ies"
    __table_args__ = (
        CheckConstraint(
            "regiao IS NULL OR regiao IN ('NORTE','NORDESTE','CENTRO_OESTE','SUDESTE','SUL')",
            name="ck_diagnostico_ies_regiao",
        ),
        CheckConstraint(
            "natureza_juridica IS NULL OR natureza_juridica IN ("
            "'PUBLICA_FEDERAL','PUBLICA_ESTADUAL','PUBLICA_MUNICIPAL',"
            "'PRIVADA_SEM_FINS_LUCRATIVOS','IP_PUBLICA','IP_PRIVADA_SEM_FINS_LUCRATIVOS')",
            name="ck_diagnostico_natureza",
        ),
        Index(
            "uq_diagnostico_ies_coordenadora",
            "rede_id",
            unique=True,
            postgresql_where=text("is_coordenadora"),
        ),
    )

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
    cnpj = Column(String(14))
    endereco_sede = Column(String)
    instrumento_repasse = Column(JSONB)
    natureza_juridica = Column(String)
    nome_completo = Column(String)
    outras_iniciativas = Column(Text)
    # Onda 2.8 (Seção 3.4): os 9 JSONB legados desta tabela foram removidos.
    # `anuencia_proposta`, `apoio_fap`, `contrapartidas`,
    # `cotutela_dupla_titulacao`, `curriculo_lingua_estrangeira`,
    # `dirigente_maximo`, `integracao_sociedade_civil` e `pdi` já tinham
    # substituto relacional (`termos`, `faps`, `contrapartidas`,
    # `cotutelas_dupla_titulacao`, `disciplinas_ioc` + `iniciativas_ioc`,
    # `dirigente_nome`/`dirigente_cargo`/`dirigente_inicio_mandato`,
    # `parceiros_nao_academicos` e `plano_acao_pei`); `outras_redes` passou a
    # `ies_outra_rede`. O conteúdo anterior está em `migracao_jsonb_legado`.
    periodos_apurados = Column(ARRAY(String))
    regiao = Column(String(12), nullable=True)
    uf_sede = Column(String(2), nullable=True)
    municipio_sede = Column(String(255), nullable=True)
    homologada_resultado_final = Column(
        Boolean, default=False, nullable=False, server_default=text("false")
    )
    data_homologacao = Column(Date, nullable=True)
    dirigente_nome = Column(String(255), nullable=True)
    dirigente_cargo = Column(String(128), nullable=True)
    dirigente_inicio_mandato = Column(Date, nullable=True)
    openalex_id = Column(String(32), nullable=True)
    ror_id = Column(String(255), nullable=True)


class Projeto(CpfCoordenadorMixin, Base):
    """Projetos de cooperação vinculados opcionalmente a um Tema."""

    __tablename__ = "projeto"
    __table_args__ = (
        CheckConstraint(
            "regime_vinculo IS NULL OR regime_vinculo = 'efetivo_permanente'",
            name="ck_projeto_regime_vinculo",
        ),
        Index("uq_projeto_coordenador_rede", "rede_id", "coordenador_cpf_hash", unique=True),
    )

    id = Column(String, primary_key=True)
    rede_id = Column(String, ForeignKey("redes.id"), nullable=False)
    tema_id = Column(UUID(as_uuid=True), ForeignKey("tema.id", ondelete="RESTRICT"), nullable=False)
    titulo = Column(String, nullable=False)
    descricao = Column(Text, nullable=True)
    coordenador = Column(String, nullable=True)
    ies_executora = Column(String, nullable=True)
    status = Column(String, default="ativo")
    criado_em = Column(DateTime, default=agora_utc)
    atualizado_em = Column(DateTime, default=agora_utc)
    coordenador_cpf_hash = Column(String(64), nullable=True)
    coordenador_cpf_final = Column(String(2), nullable=True)
    coordenador_beneficiario_id = Column(
        UUID(as_uuid=True), ForeignKey("beneficiarios.id", ondelete="SET NULL"), nullable=True
    )
    data_titulacao_doutorado = Column(Date, nullable=True)
    regime_vinculo = Column(String(32), nullable=True)
    ppg_vinculado = Column(String(64), nullable=True)
    declaracao_nacionalidade = Column(Boolean, default=False)
    declaracao_militar = Column(Boolean, default=False)
    declaracao_eleitoral = Column(Boolean, default=False)
    declaracao_sem_impedimento_saida = Column(Boolean, default=False)
    declaracao_sem_restricao_cadin = Column(Boolean, default=False)
    declaracao_adimplente_capes = Column(Boolean, default=False)
    declaracao_saude = Column(Boolean, nullable=False, default=False, server_default=text("false"))
    vigencia_inicio = Column(Date, nullable=True)
    vigencia_fim = Column(Date, nullable=True)
    numero_auxpe = Column(String(64), nullable=True)
    arquivo_id = Column(
        UUID(as_uuid=True), ForeignKey("arquivos.id", ondelete="SET NULL"), nullable=True
    )
    evento_impeditivo_data = Column(Date, nullable=True)
    evento_impeditivo_tipo = Column(String(64), nullable=True)
    data_comunicacao_capes = Column(Date, nullable=True)
    # 4.1 A.1: quem já coordenou o projeto continua impedido de ser bolsista dele.
    coordenadores_anteriores_ids = Column(ARRAY(UUID(as_uuid=True)), nullable=True)


class Tema(CpfCoordenadorMixin, Base):
    """Temas estratégicos da rede."""

    __tablename__ = "tema"
    __table_args__ = (
        CheckConstraint("coordenador_aposentado = false", name="ck_tema_coordenador_aposentado"),
        CheckConstraint(
            "ods IS NULL OR ods <@ ARRAY[1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17]",
            name="ck_tema_ods",
        ),
        Index("uq_tema_rede_nome", "rede_id", "nome", unique=True),
    )

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    nome = Column(String, nullable=False)
    rede_id = Column(String, ForeignKey("redes.id"), nullable=False)
    numero = Column(Integer)
    coordenador = Column(String, nullable=True)
    coordenador_id = Column(
        UUID(as_uuid=True), ForeignKey("membros_comite.id", ondelete="SET NULL"), nullable=True
    )
    ods = Column(ARRAY(Integer))
    politicas = Column(ARRAY(String))
    coordenadores = Column(JSONB)
    grandes_areas = Column(ARRAY(String))
    ies_participantes = Column(ARRAY(String))
    justificativa = Column(Text)
    objetivos = Column(Text)
    coordenador_cpf_hash = Column(String(64), nullable=True)
    coordenador_cpf_final = Column(String(2), nullable=True)
    coordenador_regime_vinculo = Column(String(32), nullable=True)
    coordenador_ppg = Column(String(64), nullable=True)
    coordenador_aposentado = Column(
        Boolean, nullable=False, default=False, server_default=text("false")
    )
    ano_referencia = Column(Integer, nullable=True)
    arquivo_id = Column(
        UUID(as_uuid=True), ForeignKey("arquivos.id", ondelete="SET NULL"), nullable=True
    )
    indicado_por_reuniao_id = Column(
        UUID(as_uuid=True), ForeignKey("reunioes.id", ondelete="SET NULL"), nullable=True
    )
    coordenador_data_titulacao = Column(Date, nullable=True)
    coordenador_declaracao_cadin = Column(Boolean, default=False)
    coordenador_adimplente_capes = Column(Boolean, default=False)
    numero_auxpe = Column(String(64), nullable=True)


class PlanoAcao(Base):
    """Ações do plano de ação de cada tema."""

    __tablename__ = "plano_acao"
    __table_args__ = (
        CheckConstraint(
            "progresso IS NULL OR progresso BETWEEN 0 AND 100",
            name="ck_plano_acao_progresso",
        ),
        CheckConstraint(
            "marco_ano_avaliacao IS NULL OR marco_ano_avaliacao IN ('ano_1','ano_2_intermediario','ano_3','ano_5_final')",
            name="ck_plano_acao_marco",
        ),
        CheckConstraint(
            "responsavel_email IS NULL OR responsavel_email = LOWER(responsavel_email)",
            name="ck_plano_acao_responsavel_email_lower",
        ),
        Index("ix_plano_acao_rede_responsavel_email", "rede_id", "responsavel_email"),
    )

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    rede_id = Column(String, ForeignKey("redes.id"), nullable=False)
    tema_id = Column(UUID(as_uuid=True), ForeignKey("tema.id", ondelete="CASCADE"), nullable=False)
    tema_nome = Column(String, nullable=True)
    ies = Column(String)
    numero = Column(Integer)
    titulo = Column(String)
    descricao = Column(Text)
    tipo = Column(String)
    responsavel = Column(String)
    responsavel_email = Column(String(255), nullable=True)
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
    ies_participantes = Column(ARRAY(String), nullable=True)
    marco_ano_avaliacao = Column(String, nullable=True)
    meta_1_ano = Column(Numeric, nullable=True)
    meta_2_ano = Column(Numeric, nullable=True)
    meta_3_ano = Column(Numeric, nullable=True)
    meta_5_ano = Column(Numeric, nullable=True)
    valor_atingido_1_ano = Column(Numeric, nullable=True)
    valor_atingido_2_ano = Column(Numeric, nullable=True)
    valor_atingido_3_ano = Column(Numeric, nullable=True)
    valor_atingido_5_ano = Column(Numeric, nullable=True)
    arquivo_id = Column(
        UUID(as_uuid=True), ForeignKey("arquivos.id", ondelete="SET NULL"), nullable=True
    )
    indicadores_metas = Column(JSONB, nullable=True)
    # Plano de Comunicação e Transferência de Conhecimento (CAPES)
    estrategias_comunicacao_externa = Column(Text, nullable=True)
    mecanismos_transferencia_conhecimento = Column(Text, nullable=True)


class TemaPpg(Base):
    """Vínculo formal entre Tema Estratégico e Programa de Pós-Graduação (PPG)."""

    __tablename__ = "tema_ppg"
    __table_args__ = (
        CheckConstraint("nota IN ('A','3','4','5','6','7')", name="ck_tema_ppg_nota"),
        CheckConstraint(
            "situacao_ppg IN ('em_funcionamento','em_desativacao','desativado')",
            name="ck_tema_ppg_situacao",
        ),
        CheckConstraint("situacao_ppg = 'em_funcionamento'", name="ck_tema_ppg_em_funcionamento"),
        CheckConstraint(
            "natureza_ppg IS NULL OR natureza_ppg IN ('ACADEMICO','PROFISSIONAL')",
            name="ck_tema_ppg_natureza",
        ),
        CheckConstraint(
            "nota <> 'A' OR elegivel_fomento = false "
            "OR (status_validacao_quadrienal = 'validado' AND comprovante_quadrienal_id IS NOT NULL)",
            name="ck_tema_ppg_elegivel_nota_a",
        ),
        CheckConstraint(
            "status_validacao_quadrienal IN ('pendente','validado','reprovado')",
            name="ck_tema_ppg_status_quadrienal",
        ),
        Index("uq_tema_ppg_codigo_rede", "rede_id", "codigo_ppg", "tema_id", unique=True),
    )

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    rede_id = Column(String, ForeignKey("redes.id"), nullable=False)
    tema_id = Column(UUID(as_uuid=True), ForeignKey("tema.id", ondelete="CASCADE"), nullable=False)
    tema_nome = Column(String, nullable=True)
    ies = Column(String, nullable=False)
    codigo_ppg = Column(String, nullable=False)
    nome_ppg = Column(String, nullable=True)
    nota = Column(String(2), nullable=False)  # Nota CAPES ('A', '3', '4', '5', '6', '7')
    is_ies_coordenadora = Column(Boolean, default=False, nullable=False)
    area_avaliacao = Column(String, nullable=True)
    modalidade = Column(String, nullable=True)
    situacao_ppg = Column(
        String(24),
        nullable=False,
        default="em_funcionamento",
        server_default=text("'em_funcionamento'"),
    )
    natureza_ppg = Column(String(16), nullable=True)
    is_ppg_em_rede = Column(Boolean, nullable=False, default=False, server_default=text("false"))
    ies_representante_sucupira = Column(String(64), nullable=True)
    quadrienio_referencia = Column(String(16), nullable=True)
    elegivel_fomento = Column(Boolean, nullable=False, default=True, server_default=text("true"))
    # Validação Quadrienal 2021–2024 (PPG nota 'A', Form 10.4): libera o fomento
    status_validacao_quadrienal = Column(
        String(16), nullable=False, default="pendente", server_default=text("'pendente'")
    )
    comprovante_quadrienal_id = Column(
        UUID(as_uuid=True), ForeignKey("arquivos.id", ondelete="SET NULL"), nullable=True
    )
    arquivo_id = Column(
        UUID(as_uuid=True), ForeignKey("arquivos.id", ondelete="SET NULL"), nullable=True
    )
    declaracao_sem_sombreamento = Column(
        Boolean, nullable=False, default=False, server_default=text("false")
    )
    municipio_ppg = Column(String(255), nullable=True)
    uf_ppg = Column(String(2), nullable=True)
    idhm_municipio = Column(Numeric(5, 4), nullable=True)
    idhm_ate_0699 = Column(Boolean, Computed("idhm_municipio <= 0.699", persisted=True))
    criado_em = Column(DateTime, default=agora_utc)
    atualizado_em = Column(DateTime, default=agora_utc)


class CatalogoIdhmMunicipio(Base):
    """Catálogo de IDHM municipal para enquadramento de assimetrias regionais."""

    __tablename__ = "catalogo_idhm_municipio"

    codigo_ibge = Column(String(7), primary_key=True)
    municipio = Column(String(255), nullable=False)
    uf = Column(String(2), nullable=False)
    idhm = Column(Numeric(5, 4), nullable=False)
    ano_referencia = Column(Integer, nullable=True)


class DiagnosticoBlocoStatus(Base):
    """Status de preenchimento dos blocos do diagnóstico por IES."""

    __tablename__ = "diagnostico_bloco_status"

    rede_id = Column(String, ForeignKey("redes.id", ondelete="CASCADE"), primary_key=True)
    ies = Column(String, primary_key=True)
    bloco = Column(String(48), primary_key=True)
    nao_possui = Column(Boolean, nullable=False, default=False, server_default=text("false"))
    concluido = Column(Boolean, nullable=False, default=False, server_default=text("false"))
    atualizado_em = Column(
        DateTime(timezone=True), default=agora_utc, onupdate=agora_utc, server_default=text("now()")
    )


class CatalogoPoliticaPublica(Base):
    """Catálogo de Políticas Públicas (Anexo IV CAPES)."""

    __tablename__ = "catalogo_politica_publica"

    codigo = Column(String(16), primary_key=True)
    nome = Column(String(255), nullable=False)
    ativo = Column(Boolean, nullable=False, default=True, server_default=text("true"))


class CatalogoGrandeAreaCapes(Base):
    """Catálogo das Grandes Áreas do Conhecimento CAPES."""

    __tablename__ = "catalogo_grande_area_capes"

    codigo = Column(String(16), primary_key=True)
    nome = Column(String(128), nullable=False)


# Aliases semânticos
InstituicaoRede = DiagnosticoIes


__all__ = [
    "Rede",
    "DiagnosticoIes",
    "InstituicaoRede",
    "Projeto",
    "Tema",
    "PlanoAcao",
    "TemaPpg",
    "CatalogoIdhmMunicipio",
    "DiagnosticoBlocoStatus",
    "CatalogoPoliticaPublica",
    "CatalogoGrandeAreaCapes",
]
