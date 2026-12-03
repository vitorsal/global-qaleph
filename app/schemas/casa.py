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


def _para_bool(v):
    """Aceita booleano, 'sim'/'nao' e 'true'/'false' vindos do formulário."""
    if isinstance(v, str):
        return v.strip().lower() in ("sim", "true", "1", "on")
    return bool(v)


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
    tema_id: UUID | str | None = Field(None, description="Tema Estratégico vinculado")
    ano: int | None = Field(None, description="Ano de realização")
    arquivo_id: UUID | None = Field(None, description="ID da programação/lista de presença (PDF)")
    is_seminario_anual_rede: bool = Field(
        False,
        description="Seminário anual de intercâmbio de melhores práticas da Rede (Edital 7.3)",
    )

    @model_validator(mode="before")
    @classmethod
    def normalizar_aliases_evento(cls, data):
        if isinstance(data, dict):
            out = dict(data)
            if not out.get("instituicao_id") and out.get("ies"):
                out["instituicao_id"] = out["ies"]
            for num_campo in ("publico_estimado", "publico_internacional"):
                if out.get(num_campo) is None or (
                    isinstance(out.get(num_campo), str) and not out[num_campo].strip()
                ):
                    out[num_campo] = 0
            return out
        return data

    @field_validator("tema_id", "ano", "arquivo_id", mode="before")
    @classmethod
    def limpar_strings_vazias_evento(cls, v):
        if isinstance(v, str) and not v.strip():
            return None
        return v

    @field_validator("instituicao_id", "titulo", "descricao", mode="before")
    @classmethod
    def limpar_espacos_evento(cls, v):
        return v.strip() if isinstance(v, str) else v

    @field_validator("is_seminario_anual_rede", mode="before")
    @classmethod
    def _sim_nao_para_bool(cls, v):
        return _para_bool(v)

    @field_validator("tipo_evento")
    @classmethod
    def normalizar_tipo_evento(cls, v: str) -> str:
        chave = v.strip().lower()
        if chave in TIPOS_EVENTO_VALIDOS:
            return TIPOS_EVENTO_VALIDOS[chave]
        raise ValueError(
            f"Tipo de evento '{v}' inválido. Permitidos: seminario, congresso, conferencia, reuniao_rede, aula_magna, coloquio."
        )

    @model_validator(mode="after")
    def validar_publico_evento(self):
        if self.publico_estimado > 0 and self.publico_internacional > self.publico_estimado:
            raise ValueError(
                "O público internacional não pode ser maior que o público total estimado."
            )
        return self


class EventoIaHCreate(EventoIaHBase):
    """Payload para criação de evento internacional no campus."""

    pass


class EventoIaHUpdate(BaseModel):
    """Campos permitidos para atualização de evento no campus."""

    instituicao_id: str | None = None
    titulo: str | None = None
    tipo_evento: str | None = None
    data_realizacao: date | None = None
    descricao: str | None = Field(None, min_length=5)
    publico_estimado: int | None = Field(None, ge=0)
    publico_internacional: int | None = Field(None, ge=0)
    tema_id: UUID | str | None = None
    ano: int | None = None
    arquivo_id: UUID | None = None
    is_seminario_anual_rede: bool | None = None

    @field_validator(
        "instituicao_id",
        "titulo",
        "descricao",
        "tema_id",
        "ano",
        "arquivo_id",
        mode="before",
    )
    @classmethod
    def limpar_strings_vazias_evento_upd(cls, v):
        if isinstance(v, str):
            s = v.strip()
            return s or None
        return v

    @field_validator("is_seminario_anual_rede", mode="before")
    @classmethod
    def _sim_nao_para_bool_update(cls, v):
        return None if v is None else _para_bool(v)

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
    tema_id: UUID | str | None = Field(None, description="Tema Estratégico vinculado")
    ano: int | None = Field(None, description="Ano de início")
    arquivo_id: UUID | None = None

    @model_validator(mode="before")
    @classmethod
    def normalizar_aliases_presenca(cls, data):
        if isinstance(data, dict):
            out = dict(data)
            if not out.get("instituicao_id") and out.get("ies"):
                out["instituicao_id"] = out["ies"]
            if not out.get("pais_origem") and out.get("pais"):
                out["pais_origem"] = out["pais"]
            if not out.get("data_inicio") and out.get("inicio"):
                out["data_inicio"] = out["inicio"]
            if not out.get("data_fim") and out.get("fim"):
                out["data_fim"] = out["fim"]
            return out
        return data

    @field_validator(
        "data_fim",
        "identificador",
        "observacao",
        "ppg_id",
        "tema_id",
        "ano",
        "arquivo_id",
        mode="before",
    )
    @classmethod
    def limpar_strings_vazias(cls, v):
        if isinstance(v, str) and not v.strip():
            return None
        return v

    @field_validator("instituicao_id", "nome", "pais_origem", mode="before")
    @classmethod
    def limpar_espacos_presenca(cls, v):
        return v.strip() if isinstance(v, str) else v

    @field_validator("is_mobilidade_formal", mode="before")
    @classmethod
    def _mobilidade_para_bool(cls, v):
        return _para_bool(v)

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
        if (
            self.data_fim is not None
            and self.data_inicio is not None
            and self.data_fim < self.data_inicio
        ):
            raise ValueError("A data de término não pode ser anterior à data de início.")
        return self


MSG_MOBILIDADE_FORMAL_MANUAL = (
    "Mobilidade formal não pode ser cadastrada manualmente na Dimensão 4: "
    "ela é projetada automaticamente das bolsas IN da Dimensão 5."
)


def _rejeitar_mobilidade_formal_manual(data):
    """Bloqueia tipo_vinculo='mobilidade_formal' / is_mobilidade_formal=True vindos do cliente."""
    if not isinstance(data, dict):
        return data
    tipo = str(data.get("tipo_vinculo") or "").strip().lower()
    flag = data.get("is_mobilidade_formal")
    if flag is not None and _para_bool(flag):
        raise ValueError(MSG_MOBILIDADE_FORMAL_MANUAL)
    if tipo in ("mobilidade_formal", "mobilidade"):
        raise ValueError(MSG_MOBILIDADE_FORMAL_MANUAL)
    return data


class PresencaEstrangeiroCreate(PresencaEstrangeiroBase):
    """Payload para registro de presença de estrangeiro."""

    @model_validator(mode="before")
    @classmethod
    def bloquear_mobilidade_formal(cls, data):
        return _rejeitar_mobilidade_formal_manual(data)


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
    ppg_id: str | None = None
    tema_id: UUID | str | None = None
    ano: int | None = None
    arquivo_id: UUID | None = None

    @field_validator(
        "instituicao_id",
        "nome",
        "pais_origem",
        "tipo_vinculo",
        "data_inicio",
        "data_fim",
        "identificador",
        "observacao",
        "ppg_id",
        "tema_id",
        "ano",
        "arquivo_id",
        mode="before",
    )
    @classmethod
    def limpar_strings_vazias_update(cls, v):
        if isinstance(v, str):
            s = v.strip()
            return s or None
        return v

    @field_validator("is_mobilidade_formal", mode="before")
    @classmethod
    def _mobilidade_para_bool_update(cls, v):
        return None if v is None else _para_bool(v)

    @model_validator(mode="before")
    @classmethod
    def bloquear_mobilidade_formal(cls, data):
        return _rejeitar_mobilidade_formal_manual(data)

    @model_validator(mode="after")
    def validar_datas_update(self):
        if (
            self.data_fim is not None
            and self.data_inicio is not None
            and self.data_fim < self.data_inicio
        ):
            raise ValueError("A data de término não pode ser anterior à data de início.")
        return self


class PresencaEstrangeiroResponse(PresencaEstrangeiroBase):
    """Retorno detalhado de presença de estrangeiro com verificação de cortes temporais."""

    id: UUID
    rede_id: str
    is_periodo_historico: bool
    is_vigencia_edital: bool
    em_andamento: bool
    somente_leitura: bool = False
    origem_projecao: str | None = None
    projeto_id: str | None = None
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


# ── 3. Acolhimento Institucional em Casa (acolhimento_iah) ─────────────────────


CAMPOS_EXTRAS_ACOLHIMENTO = ("periodicidade", "equipe_responsavel", "paises_representados")

EIXOS_ACOLHIMENTO_VALIDOS = {"ALJ", "AUX", "PSI", "PLE", "VAM"}
ALIAS_EIXO_ACOLHIMENTO = {
    "moradia": "ALJ",
    "alojamento_moradia": "ALJ",
    "curso_portugues": "PLE",
    "documentacao": "VAM",
    "suporte_visto_documentacao": "VAM",
    "recepcao": "PSI",
    "tutoria": "PSI",
    "integracao": "PSI",
    "outro": "PSI",
}


class AcolhimentoIahBase(BaseModel):
    """Ações de acolhimento institucional em casa (Dimensão 4)."""

    ies: str | None = None
    instituicao_id: str | None = None
    tipo: str | None = None
    titulo: str | None = None
    data_inicio: date | None = None
    data_fim: date | None = None
    publico_alvo: str | None = None
    qtd_atendidos: int | None = Field(None, ge=0)
    descricao: str | None = None
    arquivo_id: str | None = None
    tema_id: UUID | str | None = None
    ano: int | None = None
    # Sem coluna própria: gravados em dados_extras pelo serviço.
    periodicidade: str | None = None
    equipe_responsavel: str | None = None
    paises_representados: str | list[str] | None = None

    model_config = ConfigDict(extra="ignore")

    @model_validator(mode="before")
    @classmethod
    def _mapear_atendidos(cls, data):
        """O formulário envia `atendidos`; a coluna é `qtd_atendidos`. Também sincroniza `ies`/`instituicao_id`."""
        if not isinstance(data, dict):
            return data
        out = dict(data)
        if out.get("qtd_atendidos") in (None, "") and out.get("atendidos") not in (None, ""):
            out["qtd_atendidos"] = out["atendidos"]
        if not out.get("instituicao_id") and out.get("ies"):
            out["instituicao_id"] = out["ies"]
        if not out.get("ies") and out.get("instituicao_id"):
            out["ies"] = out["instituicao_id"]
        return out

    @field_validator(
        "ies",
        "instituicao_id",
        "tipo",
        "titulo",
        "data_inicio",
        "data_fim",
        "publico_alvo",
        "qtd_atendidos",
        "descricao",
        "tema_id",
        "ano",
        "arquivo_id",
        "periodicidade",
        "equipe_responsavel",
        mode="before",
    )
    @classmethod
    def _vazio_para_none(cls, v):
        if isinstance(v, str):
            s = v.strip()
            return s or None
        if isinstance(v, UUID):
            return str(v)
        return v

    @field_validator("tipo")
    @classmethod
    def _normalizar_eixo_acolhimento(cls, v: str | None) -> str | None:
        if v is None:
            return None
        s = v.strip()
        if not s:
            return None
        up = s.upper()
        if up in EIXOS_ACOLHIMENTO_VALIDOS:
            return up
        alias = ALIAS_EIXO_ACOLHIMENTO.get(s.lower())
        if alias:
            return alias
        raise ValueError(
            f"Eixo de acolhimento '{v}' inválido. Permitidos: {', '.join(sorted(EIXOS_ACOLHIMENTO_VALIDOS))}."
        )

    @model_validator(mode="after")
    def _validar_datas_acolhimento(self):
        if (
            self.data_fim is not None
            and self.data_inicio is not None
            and self.data_fim < self.data_inicio
        ):
            raise ValueError("A data de término não pode ser anterior à data de início.")
        return self


class AcolhimentoIahCreate(AcolhimentoIahBase):
    pass


class AcolhimentoIahUpdate(AcolhimentoIahBase):
    pass


class AcolhimentoIahResponse(AcolhimentoIahBase):
    id: UUID
    rede_id: str
    dados_extras: dict | None = None
    criado_em: datetime | None = None
    atualizado_em: datetime | None = None

    model_config = ConfigDict(from_attributes=True)

    @model_validator(mode="after")
    def _expor_extras(self):
        extras = self.dados_extras or {}
        for campo in CAMPOS_EXTRAS_ACOLHIMENTO:
            if getattr(self, campo) in (None, "") and extras.get(campo) not in (None, ""):
                setattr(self, campo, extras[campo])
        return self
