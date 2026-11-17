# -*- coding: utf-8 -*-
"""
casa.py — Schemas Pydantic para a Dimensão 4: Internacionalização em Casa (IaH).
Engloba Eventos Internacionais no Campus, Presença de Estrangeiros (Não-Mobilidade)
e Projetos de Cooperação na Pós-Graduação (Anexo III 6.2.4).
"""

from datetime import date, datetime
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field, field_validator, model_validator


# ── 1. Eventos Internacionais no Campus ────────────────────────────────────────

TIPOS_EVENTO_VALIDOS = {
    "seminario": "seminario",
    "seminário": "seminario",
    "congresso": "congresso",
    "conferencia": "conferencia",
    "conferência": "conferencia",
    "reuniao_rede": "reuniao_rede",
    "reunião de rede": "reuniao_rede",
    "reuniao de rede": "reuniao_rede",
    "aula_magna": "aula_magna",
    "aula magna": "aula_magna",
    "coloquio": "coloquio",
    "colóquio": "coloquio",
}


class EventoIaHBase(BaseModel):
    """Atributos estritamente locais de eventos acadêmicos internacionais no campus."""

    instituicao_id: str = Field(..., description="Sigla da IES promotora/anfitriã no campus")
    titulo: str = Field(
        ..., min_length=2, max_length=255, description="Título do evento internacional"
    )
    tipo_evento: str = Field(
        ...,
        description="Tipo: 'seminario', 'congresso', 'conferencia', 'reuniao_rede', 'aula_magna', 'coloquio'",
    )
    data_realizacao: date = Field(
        ..., description="Data de realização no campus (corte 2017-2024 vs >=2026)"
    )
    descricao: str = Field(
        ...,
        min_length=5,
        description="Descrição resumida das atividades acadêmicas realizadas no campus",
    )
    publico_estimado: int = Field(0, ge=0, description="Público total estimado presente no campus")
    publico_internacional: int = Field(
        0, ge=0, description="Parcela de público estrangeiro participante"
    )
    tema_id: str | None = Field(None, description="Tema Estratégico vinculado")
    ano: int | None = Field(None, description="Ano de realização")
    arquivo_id: UUID | None = Field(None, description="ID da programação/lista de presença (PDF)")

    @field_validator("tipo_evento")
    @classmethod
    def normalizar_tipo_evento(cls, v: str) -> str:
        chave = v.strip().lower()
        if chave in TIPOS_EVENTO_VALIDOS:
            return TIPOS_EVENTO_VALIDOS[chave]
        raise ValueError(
            f"Tipo de evento '{v}' inválido. Permitidos: seminario, congresso, conferencia, reuniao_rede, aula_magna, coloquio."
        )


class EventoIaHCreate(EventoIaHBase):
    """Payload para criação de evento internacional no campus."""

    pass


class EventoIaHUpdate(BaseModel):
    """Campos permitidos para atualização de evento no campus."""

    instituicao_id: str | None = None
    titulo: str | None = None
    tipo_evento: str | None = None
    data_realizacao: date | None = None
    descricao: str | None = None
    publico_estimado: int | None = Field(None, ge=0)
    publico_internacional: int | None = Field(None, ge=0)
    tema_id: str | None = None
    ano: int | None = None
    arquivo_id: UUID | None = None

    @field_validator("tipo_evento")
    @classmethod
    def normalizar_tipo_evento_update(cls, v: str | None) -> str | None:
        if v is None:
            return None
        chave = v.strip().lower()
        if chave in TIPOS_EVENTO_VALIDOS:
            return TIPOS_EVENTO_VALIDOS[chave]
        raise ValueError(
            f"Tipo de evento '{v}' inválido. Permitidos: seminario, congresso, conferencia, reuniao_rede, aula_magna, coloquio."
        )


class EventoIaHResponse(EventoIaHBase):
    """Retorno completo do evento no campus com classificação de cortes temporais."""

    id: UUID
    rede_id: str
    is_periodo_historico: bool
    is_vigencia_edital: bool
    criado_em: datetime | None = None
    atualizado_em: datetime | None = None

    model_config = ConfigDict(from_attributes=True)


class EstatisticasEventosIaHResponse(BaseModel):
    """Consolidação estatística de eventos internacionais sediados no campus."""

    rede_id: str
    total_eventos: int
    por_tipo: dict[str, int]
    por_periodo: dict[str, int]
    total_publico: int
    total_publico_internacional: int


# ── 2. Presença de Estrangeiros (Não-Mobilidade) ───────────────────────────────

CATEGORIAS_ESTRANGEIRO_VALIDAS = {"docente", "pesquisador", "tecnico", "pos_graduando"}


class PresencaEstrangeiroBase(BaseModel):
    """Presença de estrangeiros na instituição com trava contra contagem de mobilidade formal."""

    instituicao_id: str = Field(
        ..., description="Sigla da IES onde a pessoa estrangeira está atuando"
    )
    identificador: str | None = Field(
        None, description="Matrícula, SIAPE ou passaporte para distinguir pessoas únicas"
    )
    nome: str = Field(..., min_length=2, max_length=255, description="Nome completo do estrangeiro")
    categoria: str = Field(..., description="'docente', 'pesquisador', 'tecnico', 'pos_graduando'")
    pais_origem: str = Field(
        ..., min_length=2, max_length=128, description="País de origem do estrangeiro"
    )
    tipo_vinculo: str = Field(
        ...,
        description="'contratado', 'pos_doc', 'matriculado', 'cooperacao_sem_bolsa', 'visitante_convidado', 'mobilidade_formal', 'outro'",
    )
    is_mobilidade_formal: bool = Field(
        False,
        description="Se True, registro é mobilidade formal (dimensão 5) e será estritamente EXCLUÍDO da contagem da IaH",
    )
    data_inicio: date = Field(
        ..., description="Data de início da presença (corte 2017-2024 vs >=2026)"
    )
    data_fim: date | None = Field(None, description="Data de término (ou nulo se em andamento)")
    observacao: str | None = None
    ppg_id: str | None = Field(None, description="ID do PPG vinculado")
    tema_id: str | None = Field(None, description="Tema Estratégico vinculado")
    ano: int | None = Field(None, description="Ano de início")
    arquivo_id: UUID | None = None

    @field_validator("data_fim", "identificador", "observacao", mode="before")
    @classmethod
    def limpar_strings_vazias(cls, v):
        if isinstance(v, str) and not v.strip():
            return None
        return v

    @field_validator("categoria")
    @classmethod
    def normalizar_categoria(cls, v: str) -> str:
        s = v.strip().lower()
        if "docente" in s or "professor" in s:
            return "docente"
        if "pesquisador" in s:
            return "pesquisador"
        if "tecnico" in s or "técnico" in s:
            return "tecnico"
        if "pos" in s or "graduando" in s or "aluno" in s or "discente" in s:
            return "pos_graduando"
        if s in CATEGORIAS_ESTRANGEIRO_VALIDAS:
            return s
        raise ValueError(
            f"Categoria '{v}' inválida. Permitidas: docente, pesquisador, tecnico, pos_graduando."
        )

    @model_validator(mode="after")
    def sincronizar_flag_mobilidade(self):
        # Garante coerência entre tipo_vinculo e is_mobilidade_formal
        if self.tipo_vinculo and self.tipo_vinculo.strip().lower() in (
            "mobilidade_formal",
            "mobilidade",
        ):
            self.is_mobilidade_formal = True
        return self


class PresencaEstrangeiroCreate(PresencaEstrangeiroBase):
    """Payload para registro de presença de estrangeiro."""

    pass


class PresencaEstrangeiroUpdate(BaseModel):
    """Campos permitidos para atualização de presença de estrangeiro."""

    instituicao_id: str | None = None
    identificador: str | None = None
    nome: str | None = None
    categoria: str | None = None
    pais_origem: str | None = None
    tipo_vinculo: str | None = None
    is_mobilidade_formal: bool | None = None
    data_inicio: date | None = None
    data_fim: date | None = None
    observacao: str | None = None
    tema_id: str | None = None
    ano: int | None = None
    arquivo_id: UUID | None = None

    @field_validator("data_inicio", "data_fim", "identificador", "observacao", mode="before")
    @classmethod
    def limpar_strings_vazias_update(cls, v):
        if isinstance(v, str) and not v.strip():
            return None
        return v


class PresencaEstrangeiroResponse(PresencaEstrangeiroBase):
    """Retorno detalhado de presença de estrangeiro com verificação de cortes temporais."""

    id: UUID
    rede_id: str
    is_periodo_historico: bool
    is_vigencia_edital: bool
    em_andamento: bool
    somente_leitura: bool = False
    origem_projecao: str | None = None
    criado_em: datetime | None = None
    atualizado_em: datetime | None = None

    model_config = ConfigDict(from_attributes=True)


class ContagemEstrangeirosResponse(BaseModel):
    """
    Contagem oficial de presença de estrangeiros segundo as regras da CAPES:
    Exclui estritamente mobilidade formal e quantifica pessoas distintas.
    """

    rede_id: str
    criterio: str = Field(
        "Presença de docentes internacionais, pesquisadores e técnicos estrangeiros na IES/IP (exceto mobilidade internacional - CAPES Anexo III 6.2.9)",
        description="Regra de negócio do Edital",
    )
    total_presencas_computadas: int
    pessoas_distintas: int
    por_categoria: dict[str, int]
    por_periodo: dict[str, int]
    total_mobilidade_formal_excluida: int
    nota_auditoria: str


# ── 3. Projetos de Cooperação na Pós-Graduação (Anexo III 6.2.4) ──────────────

FOMENTOS_VALIDOS = {"nacional", "internacional", "ambos"}


class ProjetoCooperacaoAcademicaBase(BaseModel):
    """Projetos de cooperação internacional na pós-graduação (não confundir com projetos orçamentários da rede)."""

    instituicao_id: str = Field(..., description="Sigla da IES da pós-graduação executora")
    ppg_id: str | None = Field(
        None, description="Código ou nome do Programa de Pós-Graduação (PPG)"
    )
    nome_projeto: str = Field(
        ..., min_length=2, max_length=255, description="Nome do projeto de cooperação acadêmica"
    )
    fomento: str = Field(
        ..., description="Origem do fomento: 'nacional', 'internacional' ou 'ambos'"
    )
    ies_estrangeira_parceira: str = Field(
        ..., min_length=2, max_length=255, description="Nome da IES estrangeira parceira"
    )
    pais_parceiro: str | None = Field(
        None, max_length=128, description="País da IES estrangeira parceira"
    )
    data_inicio: date | None = Field(None, description="Data de início do projeto")
    data_assinatura: date | None = Field(
        None, description="Data de assinatura do instrumento/convênio do projeto"
    )
    data_fim: date | None = None
    descricao: str | None = Field(None, description="Descrição do que o projeto investiga")

    @field_validator("fomento")
    @classmethod
    def normalizar_fomento(cls, v: str) -> str:
        s = v.strip().lower()
        if s in ("ambos", "misto", "ambas"):
            return "ambos"
        if "nacional" in s and "internacional" in s and (" e " in s or " e/ou " in s or "/" in s):
            return "ambos"
        if s == "internacional" or s.startswith("inter") or "estrangeir" in s:
            return "internacional"
        if s == "nacional":
            return "nacional"
        if "internacional" in s:
            return "internacional"
        if "nacional" in s:
            return "nacional"
        if s in FOMENTOS_VALIDOS:
            return s
        raise ValueError(f"Fomento '{v}' inválido. Permitidos: nacional, internacional, ambos.")

    @model_validator(mode="after")
    def validar_ao_menos_uma_data(self):
        if not self.data_inicio and not self.data_assinatura:
            raise ValueError(
                "O projeto de cooperação exige ao menos 'data_inicio' ou 'data_assinatura'."
            )
        return self


class ProjetoCooperacaoAcademicaCreate(ProjetoCooperacaoAcademicaBase):
    """Payload para cadastro de projeto de cooperação na pós-graduação."""

    pass


class ProjetoCooperacaoAcademicaUpdate(BaseModel):
    """Campos permitidos para atualização de projeto de cooperação na pós-graduação."""

    instituicao_id: str | None = None
    ppg_id: str | None = None
    nome_projeto: str | None = None
    fomento: str | None = None
    ies_estrangeira_parceira: str | None = None
    pais_parceiro: str | None = None
    data_inicio: date | None = None
    data_assinatura: date | None = None
    data_fim: date | None = None
    descricao: str | None = None

    @field_validator("fomento")
    @classmethod
    def normalizar_fomento_update(cls, v: str | None) -> str | None:
        if v is None:
            return None
        s = v.strip().lower()
        if s in ("ambos", "misto", "ambas"):
            return "ambos"
        if "nacional" in s and "internacional" in s and (" e " in s or " e/ou " in s or "/" in s):
            return "ambos"
        if s == "internacional" or s.startswith("inter") or "estrangeir" in s:
            return "internacional"
        if s == "nacional":
            return "nacional"
        if "internacional" in s:
            return "internacional"
        if "nacional" in s:
            return "nacional"
        if s in FOMENTOS_VALIDOS:
            return s
        raise ValueError(f"Fomento '{v}' inválido. Permitidos: nacional, internacional, ambos.")


class ProjetoCooperacaoAcademicaResponse(ProjetoCooperacaoAcademicaBase):
    """Retorno completo do projeto de cooperação na pós-graduação."""

    id: UUID
    rede_id: str
    data_referencia: date
    is_periodo_historico: bool
    is_vigencia_edital: bool
    criado_em: datetime | None = None
    atualizado_em: datetime | None = None

    model_config = ConfigDict(from_attributes=True)


class EstatisticasProjetosCooperacaoResponse(BaseModel):
    """Consolidação estatística dos projetos de cooperação na pós-graduação."""

    rede_id: str
    total_projetos: int
    por_fomento: dict[str, int]
    por_periodo: dict[str, int]
    ies_parceiras_distintas: int


# ── 4. Acolhimento Institucional em Casa (acolhimento_iah) ─────────────────────


class AcolhimentoIahBase(BaseModel):
    """Ações de acolhimento institucional em casa (Dimensão 4)."""

    ies: str | None = None
    instituicao_id: str | None = None
    tipo: str | None = None
    titulo: str | None = None
    data_inicio: date | None = None
    data_fim: date | None = None
    publico_alvo: str | None = None
    qtd_atendidos: int | None = None
    descricao: str | None = None
    arquivo_id: str | None = None
    tema_id: str | None = None
    ano: int | None = None

    model_config = ConfigDict(extra="ignore")

    @field_validator(
        "data_inicio",
        "data_fim",
        "qtd_atendidos",
        "ano",
        "arquivo_id",
        mode="before",
    )
    @classmethod
    def _vazio_para_none(cls, v):
        if isinstance(v, str) and not v.strip():
            return None
        if isinstance(v, UUID):
            return str(v)
        return v


class AcolhimentoIahCreate(AcolhimentoIahBase):
    pass


class AcolhimentoIahUpdate(AcolhimentoIahBase):
    pass


class AcolhimentoIahResponse(AcolhimentoIahBase):
    id: UUID
    rede_id: str
    criado_em: datetime | None = None
    atualizado_em: datetime | None = None

    model_config = ConfigDict(from_attributes=True)
