# -*- coding: utf-8 -*-
"""
cooperacao.py — Schemas Pydantic para a Dimensão 2: Cooperação e Visibilidade Internacional.
Modelos e validações para:
1. Parcerias e Acordos de Cooperação (sem upload obrigatório de PDF, com Enums de região e tipo).
2. Cotutela e Dupla Titulação (computados por PPG e com contagem de alunos beneficiados).
3. Produção Intelectual Relevante (limite de até 3 por tema, teto global da rede e impacto não acadêmico).
"""

import contextlib
from datetime import date, datetime
from enum import Enum
from typing import Any
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field, field_validator, model_validator

from app.core.geografia import derivar_continente_por_pais, is_pais_brics


# ── Enums do Edital CAPES ───────────────────────────────────────────────────


class RegiaoGeograficaEnum(str, Enum):
    AFRICA = "AFRICA"
    AMERICA_NORTE = "AMERICA_NORTE"
    AMERICA_LATINA_CARIBE = "AMERICA_LATINA_CARIBE"
    ASIA = "ASIA"
    EUROPA = "EUROPA"
    OCEANIA = "OCEANIA"


class TipoParceriaEnum(str, Enum):
    ACADEMICA_CIENTIFICA = "ACADEMICA_CIENTIFICA"
    MULTISSETORIAL_INOVACAO = "MULTISSETORIAL_INOVACAO"


class TipoTitulacaoEnum(str, Enum):
    COTUTELA = "COTUTELA"
    DUPLA_TITULACAO = "DUPLA_TITULACAO"


class TipoParticipacaoBancaEnum(str, Enum):
    EXAMINADOR_EXTERNO = "examinador_externo"
    COORIENTADOR_ESTRANGEIRO = "coorientador_estrangeiro"
    PRESIDENTE_CONVIDADO = "presidente_convidado"


class NivelAbrangenciaEnum(str, Enum):
    INSTITUCIONAL = "institucional"
    PPG = "ppg"
    REDE_TEMATICA = "rede_tematica"


# ── 1. Parcerias e Acordos de Cooperação ────────────────────────────────────


class AcordoCooperacaoBase(BaseModel):
    """Cadastro institucional de parceria/acordo sem exigência de anexo/PDF."""

    instituicao_id: str = Field(
        ..., description="Sigla da IES vinculada à parceria (ex: 'UFG', 'USP')"
    )
    nome_parceiro: str = Field(
        ..., min_length=2, description="Nome da instituição estrangeira ou parceira"
    )
    pais: str = Field(..., min_length=2, description="País da instituição parceira")
    regiao_geografica: RegiaoGeograficaEnum | None = Field(
        None, description="Continente (derivado automaticamente do país quando omitido)"
    )
    is_brics: bool = Field(False, description="Derivado do país (classificação transversal)")
    tipo_parceria: TipoParceriaEnum = Field(
        TipoParceriaEnum.ACADEMICA_CIENTIFICA,
        description="Tipo da parceria: ACADEMICA_CIENTIFICA ou MULTISSETORIAL_INOVACAO",
    )
    is_parceiro_nao_academico: bool | None = Field(
        None,
        description="Checkbox de parceiro não acadêmico (mapeia para MULTISSETORIAL_INOVACAO)",
    )
    finalidade: str | None = Field(
        None,
        description="Detalhamento da finalidade/natureza do acordo (ex: COTUTELA_DUPLA_TITULACAO, MOBILIDADE, PESQUISA_CONJUNTA, REDES_CONSORCIOS)",
    )
    tema_id: str | None = Field(
        None, description="Vínculo opcional com Tema Estratégico para a fase de execução"
    )
    ppg_id: str | None = Field(None, description="PPG vinculado quando aplicável")
    nivel_abrangencia: str | None = Field(
        "institucional",
        description="Alcance do acordo: institucional, ppg ou rede_tematica",
    )
    data_inicio: date | None = Field(None, description="Data de início ou assinatura")
    data_fim: date | None = Field(
        None, description="Data de término (vazio = vigência indeterminada)"
    )
    status: str | None = Field("ativo", description="'ativo', 'em_negociacao', 'encerrado'")
    descricao: str | None = Field(None, description="Objeto resumido da parceria")
    arquivo_id: UUID | None = Field(None, description="ID do documento comprobatório (PDF)")

    @model_validator(mode="before")
    @classmethod
    def mapear_checkbox_nao_academico(cls, data: Any):
        if (
            isinstance(data, dict)
            and "is_parceiro_nao_academico" in data
            and not data.get("tipo_parceria")
        ):
            out = dict(data)
            val = out["is_parceiro_nao_academico"]
            marcado = (
                val
                if isinstance(val, bool)
                else str(val).strip().lower() in ("true", "1", "sim", "on")
            )
            out["tipo_parceria"] = "MULTISSETORIAL_INOVACAO" if marcado else "ACADEMICA_CIENTIFICA"
            return out
        return data

    @field_validator("nivel_abrangencia")
    @classmethod
    def validar_nivel_abrangencia(cls, v: str | None) -> str:
        if not v or not str(v).strip():
            return "institucional"
        s = str(v).strip().lower()
        permitidos = {"institucional", "ppg", "rede_tematica"}
        if s not in permitidos:
            raise ValueError(
                f"nivel_abrangencia '{v}' inválido. Permitidos: {', '.join(sorted(permitidos))}."
            )
        return s

    @field_validator("data_inicio", "data_fim", "tema_id", "descricao", "finalidade", mode="before")
    @classmethod
    def limpar_strings_vazias(cls, v):
        if isinstance(v, str) and not v.strip():
            return None
        return v

    @field_validator("regiao_geografica", mode="before")
    @classmethod
    def normalizar_regiao(cls, v):
        if isinstance(v, str):
            v_upper = v.strip().upper()
            if v_upper == "AMERICA_SUL":
                return "AMERICA_LATINA_CARIBE"
            return v_upper or None
        return v

    @field_validator("tipo_parceria", mode="before")
    @classmethod
    def normalizar_tipo_parceria(cls, v):
        if isinstance(v, str):
            v_upper = v.strip().upper()
            return v_upper
        return v


class AcordoCooperacaoCreate(AcordoCooperacaoBase):
    ppg_id: str | None = Field(
        None, description="PPG vinculado quando finalidade é cotutela/dupla titulação"
    )
    tipo_titulacao: TipoTitulacaoEnum | None = Field(
        None, description="COTUTELA ou DUPLA_TITULACAO"
    )
    qtd_alunos_beneficiados: int | None = Field(
        None, ge=0, description="Quantidade de discentes beneficiados"
    )

    @field_validator("ppg_id", "tipo_titulacao", mode="before")
    @classmethod
    def limpar_cotutela_vazios(cls, v):
        if isinstance(v, str) and not v.strip():
            return None
        return v

    @model_validator(mode="after")
    def derivar_regiao_e_brics(self):
        """Deriva continente e is_brics a partir do país (BRICS nunca é continente)."""
        continente = derivar_continente_por_pais(self.pais)
        if continente:
            self.regiao_geografica = RegiaoGeograficaEnum(continente)
        if self.regiao_geografica is None:
            raise ValueError("Não foi possível derivar o continente a partir do país informado.")
        self.is_brics = is_pais_brics(self.pais)
        return self


class AcordoCooperacaoUpdate(BaseModel):
    instituicao_id: str | None = None
    nome_parceiro: str | None = None
    pais: str | None = None
    regiao_geografica: RegiaoGeograficaEnum | None = None
    is_brics: bool | None = None
    tipo_parceria: TipoParceriaEnum | None = None
    finalidade: str | None = None
    tema_id: str | None = None
    data_inicio: date | None = None
    data_fim: date | None = None
    status: str | None = None
    descricao: str | None = None
    ppg_id: str | None = None
    nivel_abrangencia: str | None = None
    is_parceiro_nao_academico: bool | None = None
    tipo_titulacao: TipoTitulacaoEnum | None = None
    qtd_alunos_beneficiados: int | None = Field(None, ge=0)

    @field_validator(
        "data_inicio",
        "data_fim",
        "tema_id",
        "descricao",
        "finalidade",
        "ppg_id",
        "tipo_titulacao",
        mode="before",
    )
    @classmethod
    def limpar_strings_vazias_update(cls, v):
        if isinstance(v, str) and not v.strip():
            return None
        return v


class AcordoCooperacaoResponse(AcordoCooperacaoBase):
    id: UUID
    rede_id: str
    criado_em: datetime | None = None
    atualizado_em: datetime | None = None

    model_config = ConfigDict(from_attributes=True)


class EstatisticasAcordosResponse(BaseModel):
    rede_id: str
    total_acordos: int
    por_regiao: dict[str, int]
    por_tipo: dict[str, int]
    por_instituicao: dict[str, int]
    acordos_com_tema: int
    total_brics: int = 0


# ── 2. Cotutela e Dupla Titulação ───────────────────────────────────────────


class CotutelaDuplaTitulacaoBase(BaseModel):
    """Registro de titulação conjunta por PPG com contagem de alunos beneficiados."""

    ppg_id: str = Field(..., description="Código ou identificador do PPG")
    tipo_titulacao: TipoTitulacaoEnum = Field(..., description="'COTUTELA' ou 'DUPLA_TITULACAO'")
    ies_estrangeira: str = Field(
        ..., min_length=2, description="Nome da IES estrangeira conveniada"
    )
    qtd_alunos_beneficiados: int = Field(
        0, ge=0, description="Quantidade de discentes beneficiados"
    )
    ano_referencia: int | None = Field(
        None, description="Ano de referência (ex: 2017 a 2024 para linha de base)"
    )
    instituicao_id: str | None = Field(None, description="Sigla da IES brasileira promotora")
    tema_id: str | None = Field(None, description="Tema Estratégico vinculado")
    arquivo_id: UUID | None = Field(None, description="ID do documento comprobatório (PDF)")
    descricao: str | None = Field(
        None, description="Detalhes adicionais ou título do programa conjunto"
    )

    @field_validator("tipo_titulacao", mode="before")
    @classmethod
    def normalizar_tipo_titulacao(cls, v):
        if isinstance(v, str):
            v_upper = v.strip().upper()
            return v_upper
        return v


class CotutelaDuplaTitulacaoCreate(CotutelaDuplaTitulacaoBase):
    pass


class CotutelaDuplaTitulacaoUpdate(BaseModel):
    ppg_id: str | None = None
    nivel_abrangencia: str | None = None
    is_parceiro_nao_academico: bool | None = None
    tipo_titulacao: TipoTitulacaoEnum | None = None
    ies_estrangeira: str | None = None
    qtd_alunos_beneficiados: int | None = Field(None, ge=0)
    ano_referencia: int | None = None
    instituicao_id: str | None = None
    tema_id: str | None = None
    arquivo_id: UUID | None = None
    descricao: str | None = None


class CotutelaDuplaTitulacaoResponse(CotutelaDuplaTitulacaoBase):
    id: UUID
    rede_id: str
    criado_em: datetime | None = None
    atualizado_em: datetime | None = None

    model_config = ConfigDict(from_attributes=True)


class ResumoCotutelaPpgItem(BaseModel):
    ppg_id: str
    instituicao_id: str | None = None
    total_programas: int
    total_cotutelas: int
    total_dupla_titulacao: int
    alunos_cotutela: int
    alunos_dupla_titulacao: int
    total_beneficiados: int
    ies_estrangeiras: list[str]


class ResumoCotutelasResponse(BaseModel):
    rede_id: str
    total_programas: int
    total_cotutelas: int
    total_dupla_titulacao: int
    total_alunos_beneficiados: int
    linha_base_2017_2024: dict[str, Any]
    execucao_2026_em_diante: dict[str, Any]
    por_ppg: list[ResumoCotutelaPpgItem]


# ── 3. Produção Intelectual Relevante (Com Travas de Edital) ────────────────


class ProducaoDestaqueBase(BaseModel):
    """Produção intelectual indicada como destaque vinculada a um Tema Estratégico."""

    tema_id: str = Field(
        ...,
        min_length=1,
        description="Tema Estratégico ao qual a produção se vincula (máximo 3 por tema)",
    )
    titulo: str = Field(..., min_length=2, description="Título da produção intelectual")
    tipo_producao: str = Field(
        "artigo", description="Tipo de produção: artigo, livro, capitulo, patente, tecnica"
    )
    instituicao_id: str | None = Field(None, description="Sigla da IES que indicou a produção")
    ano: int | None = Field(None, description="Ano da publicação")
    doi: str | None = Field(None, description="DOI ou identificador único")
    veiculo: str | None = Field(None, description="Periódico, livro ou evento de publicação")
    autores: str | None = Field(None, description="Nomes dos autores ou identificadores")
    is_impacto_nao_academico: bool = Field(
        False, description="Destaque de impacto no setor multissetorial/sociedade"
    )
    detalhes_impacto: str | None = Field(
        None, description="Descrição dos impactos econômicos, sociais ou tecnológicos"
    )


class ProducaoDestaqueCreate(ProducaoDestaqueBase):
    pass


class ProducaoDestaqueUpdate(BaseModel):
    tema_id: str | None = None
    titulo: str | None = None
    tipo_producao: str | None = None
    instituicao_id: str | None = None
    ano: int | None = None
    doi: str | None = None
    veiculo: str | None = None
    autores: str | None = None
    is_impacto_nao_academico: bool | None = None
    detalhes_impacto: str | None = None


class ProducaoDestaqueResponse(ProducaoDestaqueBase):
    id: UUID
    rede_id: str
    criado_em: datetime | None = None
    atualizado_em: datetime | None = None

    model_config = ConfigDict(from_attributes=True)


class EstatisticasProducoesDestaqueResponse(BaseModel):
    rede_id: str
    total_cadastradas: int
    limite_global_rede: int
    qtd_associadas: int
    vagas_restantes_rede: int
    is_teto_rede_atingido: bool
    por_tema: dict[str, int]
    com_impacto_nao_academico: int


# ── 4. Acordos e Convênios Internacionais (Coleção legada 'convenios') ──────


_CAMPOS_OBRIGATORIOS_CONVENIOS_LEGACY: tuple[tuple[str, str], ...] = (
    ("instituicao_id", "IES da rede"),
    ("nome_parceiro", "Nome do parceiro internacional"),
    ("pais", "País"),
    ("tipo_parceria", "Tipo de parceria"),
    ("inicio", "Data de início"),
)


def _parse_data_convenio(valor: str | None) -> date | None:
    """Converte string ISO (YYYY-MM-DD) ou BR (DD/MM/YYYY) para date, quando válida."""
    if not isinstance(valor, str):
        return None
    s = valor.strip()
    if not s:
        return None
    for fmt in ("%Y-%m-%d", "%d/%m/%Y"):
        try:
            return datetime.strptime(s[:10], fmt).date()
        except ValueError:
            continue
    return None


class ConvenioCooperacaoLegacyCreate(BaseModel):
    """DEPRECATED (Onda 2.4 / ARQ-020): remoção prevista na Onda 5 (5.4).

    Payload de validação para a coleção 'convenios' (Acordos e convênios internacionais).
    """

    instituicao_id: str | None = Field(None, description="IES da rede")
    nome_parceiro: str | None = Field(None, description="Nome do parceiro internacional")
    pais: str | None = Field(None, description="País")
    numero_processo: str | None = Field(None, description="Número do processo")
    tipo_parceria: str | None = Field(None, description="Tipo de parceria")
    tema_id: str | None = Field(None, description="Tema estratégico")
    inicio: str | None = Field(None, description="Data de início")
    fim: str | None = Field(None, description="Data de fim")
    descricao: str | None = Field(None, description="Objeto / Descrição resumida")
    regiao_geografica: str | None = Field(None, description="Continente (derivado do país)")
    is_brics: bool = Field(False, description="Derivado do país (classificação transversal)")

    model_config = ConfigDict(extra="allow")

    @model_validator(mode="before")
    @classmethod
    def sincronizar_aliases_convenio(cls, data: Any):
        """Preserva compatibilidade com chaves legadas em documentos existentes."""
        if isinstance(data, dict):
            aliases = (
                ("instituicao_id", ("ies",)),
                ("nome_parceiro", ("instituicao", "titulo")),
                ("tipo_parceria", ("tipo",)),
                ("inicio", ("data_inicio",)),
                ("fim", ("data_fim",)),
                ("tema_id", ("tema",)),
                ("descricao", ("objeto",)),
            )
            for principal, fontes in aliases:
                atual = data.get(principal)
                if not isinstance(atual, str) or not atual.strip():
                    for fonte in fontes:
                        val = data.get(fonte)
                        if isinstance(val, str) and val.strip():
                            data[principal] = val
                            break
        return data

    @model_validator(mode="after")
    def validar_convenio_legacy(self):
        """Exige campos obrigatórios preenchidos e valida consistência cronológica das datas."""
        faltando = [
            rotulo
            for campo, rotulo in _CAMPOS_OBRIGATORIOS_CONVENIOS_LEGACY
            if not isinstance(getattr(self, campo, None), str) or not getattr(self, campo).strip()
        ]
        if len(faltando) == 1:
            raise ValueError(f"O campo '{faltando[0]}' é obrigatório.")
        if faltando:
            lista = ", ".join(f"'{r}'" for r in faltando)
            raise ValueError(f"Os seguintes campos obrigatórios devem ser preenchidos: {lista}.")

        continente = derivar_continente_por_pais(self.pais)
        if continente:
            self.regiao_geografica = continente
        elif isinstance(self.regiao_geografica, str):
            reg = self.regiao_geografica.strip().upper()
            self.regiao_geografica = (
                "AMERICA_LATINA_CARIBE"
                if reg == "AMERICA_SUL"
                else (reg if reg in RegiaoGeograficaEnum.__members__ else None)
            )
        self.is_brics = is_pais_brics(self.pais)

        if isinstance(self.fim, str) and self.fim.strip():
            dt_inicio = _parse_data_convenio(self.inicio)
            dt_fim = _parse_data_convenio(self.fim)
            if dt_inicio is not None and dt_fim is not None and dt_fim < dt_inicio:
                raise ValueError("A 'Data de fim' deve ser maior ou igual à 'Data de início'.")
        return self


# ── 5. Bancas com Participação Internacional ────────────────────────────────


class NivelBancaEnum(str, Enum):
    MESTRADO = "Mestrado"
    DOUTORADO = "Doutorado"


class FormatoBancaEnum(str, Enum):
    PRESENCIAL = "Presencial"
    REMOTA = "Remota / Videoconferência"
    HIBRIDA = "Híbrida"


def _derivar_regiao_e_brics_por_pais(instancia: Any, campo_pais: str) -> None:
    """Deriva regiao_geografica e is_brics a partir do país (Manual 6.2.8: México em América Latina/Caribe)."""
    pais = getattr(instancia, campo_pais, None)
    if not pais:
        return
    pais_norm = pais.strip().lower()
    if pais_norm in ("mexico", "méxico"):
        instancia.regiao_geografica = RegiaoGeograficaEnum.AMERICA_LATINA_CARIBE.value
    else:
        cont = derivar_continente_por_pais(pais)
        if cont:
            instancia.regiao_geografica = cont
    instancia.is_brics = is_pais_brics(pais)


class BancaInternacionalBase(BaseModel):
    """Registro leve de banca/defesa com participação de membro estrangeiro."""

    ppg_id: str = Field(
        ..., min_length=1, description="Programa de Pós-Graduação (tabela tema_ppg)"
    )
    nivel: NivelBancaEnum = Field(..., description="'Mestrado' ou 'Doutorado'")
    titulo_trabalho: str = Field(..., min_length=2, description="Título da dissertação ou tese")
    discente_nome: str = Field(..., min_length=2, description="Nome do discente")
    membro_estrangeiro_nome: str = Field(
        ..., min_length=2, description="Nome do membro estrangeiro na banca"
    )
    ies_estrangeira: str = Field(..., min_length=2, description="Instituição estrangeira do membro")
    pais_estrangeiro: str = Field(..., min_length=2, description="País da instituição estrangeira")
    regiao_geografica: str | None = Field(None, description="Região geográfica derivada do país")
    is_brics: bool = Field(False, description="Indica se o país pertence ao BRICS")
    data_defesa: date = Field(..., description="Data da defesa")
    formato: FormatoBancaEnum = Field(
        ..., description="'Presencial', 'Remota / Videoconferência' ou 'Híbrida'"
    )
    instituicao_id: str | None = Field(None, description="Sigla da IES")
    tema_id: str | None = Field(None, description="Tema Estratégico vinculado")
    ano: int | None = Field(None, description="Ano da defesa")
    tipo_participacao: str | None = Field(
        "examinador_externo",
        description="examinador_externo, coorientador_estrangeiro, presidente_convidado",
    )
    arquivo_id: UUID | None = Field(None, description="ID da ata/comprovante (PDF)")

    @field_validator("tipo_participacao")
    @classmethod
    def validar_tipo_participacao(cls, v: str | None) -> str | None:
        if v is None:
            return "examinador_externo"
        s = v.strip().lower()
        permitidos = {"examinador_externo", "coorientador_estrangeiro", "presidente_convidado"}
        if s not in permitidos:
            raise ValueError(
                f"tipo_participacao '{v}' inválido. Permitidos: {', '.join(sorted(permitidos))}."
            )
        return s

    @field_validator("nivel", mode="before")
    @classmethod
    def normalizar_nivel(cls, v):
        if isinstance(v, str):
            s = v.strip().lower()
            if s == "mestrado":
                return "Mestrado"
            if s == "doutorado":
                return "Doutorado"
        return v

    @field_validator("formato", mode="before")
    @classmethod
    def normalizar_formato(cls, v):
        if isinstance(v, str):
            s = v.strip().lower()
            if s == "presencial":
                return "Presencial"
            if "remota" in s or "video" in s:
                return "Remota / Videoconferência"
            if "hibrid" in s or "híbrid" in s:
                return "Híbrida"
        return v

    @model_validator(mode="after")
    def derivar_brics_de_continente_e_pais(self):
        _derivar_regiao_e_brics_por_pais(self, "pais_estrangeiro")
        return self


class BancaInternacionalCreate(BancaInternacionalBase):
    pass


class BancaInternacionalUpdate(BaseModel):
    ppg_id: str | None = None
    nivel: NivelBancaEnum | None = None
    titulo_trabalho: str | None = None
    discente_nome: str | None = None
    membro_estrangeiro_nome: str | None = None
    ies_estrangeira: str | None = None
    pais_estrangeiro: str | None = None
    data_defesa: date | None = None
    formato: FormatoBancaEnum | None = None
    instituicao_id: str | None = None
    tema_id: str | None = None
    ano: int | None = None
    tipo_participacao: str | None = None
    arquivo_id: UUID | None = None

    @field_validator("tipo_participacao")
    @classmethod
    def validar_tipo_participacao_upd(cls, v: str | None) -> str | None:
        if v is None:
            return None
        return BancaInternacionalBase.validar_tipo_participacao(v)


class BancaInternacionalResponse(BancaInternacionalBase):
    id: UUID
    rede_id: str
    criado_em: datetime | None = None
    atualizado_em: datetime | None = None

    model_config = ConfigDict(from_attributes=True)


# ── 6. Projetos de Cooperação Acadêmica (Anexo III 6.2.4) ───────────────────

FOMENTOS_VALIDOS = {"nacional", "internacional", "ambos"}
STATUS_PROJETO_VALIDOS = {"em_negociacao", "ativo", "concluido", "suspenso"}


class ProjetoCooperacaoAcademicaBase(BaseModel):
    """Projetos de cooperação internacional na pós-graduação (Anexo III 6.2.4)."""

    instituicao_id: str = Field(..., description="Sigla da IES da pós-graduação executora")
    ppg_id: str | None = Field(None, description="Código ou nome do PPG")
    nome_projeto: str = Field(..., min_length=2, max_length=255, description="Nome do projeto")
    fomento: str = Field(
        ..., description="Origem do fomento: 'nacional', 'internacional' ou 'ambos'"
    )
    ies_estrangeira_parceira: str = Field(
        ..., min_length=2, max_length=255, description="Nome da IES estrangeira parceira"
    )
    pais_parceiro: str | None = Field(None, max_length=128)
    regiao_geografica: str | None = Field(None, description="Região geográfica derivada do país")
    is_brics: bool = Field(False, description="Indica se o país pertence ao BRICS")
    data_inicio: date | None = None
    data_assinatura: date | None = None
    data_fim: date | None = None
    descricao: str | None = None
    tema_id: str | None = None
    ano: int | None = Field(None, ge=2017, le=2035)
    ano_inicio: int | None = Field(None, ge=2017, le=2035)
    status: str = Field("ativo", description="em_negociacao, ativo, concluido, suspenso")
    valor_captado: float | None = Field(None, ge=0)
    moeda: str | None = Field("BRL", max_length=16)
    arquivo_id: UUID | None = None

    @model_validator(mode="before")
    @classmethod
    def normalizar_aliases(cls, data: Any):
        if isinstance(data, dict):
            out = dict(data)
            if not out.get("instituicao_id") and out.get("ies"):
                out["instituicao_id"] = out["ies"]
            if not out.get("nome_projeto") and out.get("titulo"):
                out["nome_projeto"] = out["titulo"]
            if not out.get("ies_estrangeira_parceira") and out.get("parceiro_estrangeiro"):
                out["ies_estrangeira_parceira"] = out["parceiro_estrangeiro"]
            if not out.get("data_inicio") and out.get("ano_inicio"):
                with contextlib.suppress(TypeError, ValueError):
                    out["data_inicio"] = f"{int(out['ano_inicio'])}-01-01"
            return out
        return data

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

    @field_validator("status")
    @classmethod
    def validar_status_proj(cls, v: str) -> str:
        s = v.strip().lower()
        if s not in STATUS_PROJETO_VALIDOS:
            raise ValueError(
                f"Status '{v}' inválido. Permitidos: {', '.join(sorted(STATUS_PROJETO_VALIDOS))}."
            )
        return s

    @model_validator(mode="after")
    def validar_ao_menos_uma_data(self):
        if not self.data_inicio and not self.data_assinatura:
            raise ValueError(
                "O projeto de cooperação exige ao menos 'data_inicio' ou 'data_assinatura'."
            )
        return self

    @model_validator(mode="after")
    def derivar_brics_de_continente_e_pais(self):
        _derivar_regiao_e_brics_por_pais(self, "pais_parceiro")
        return self


class ProjetoCooperacaoAcademicaCreate(ProjetoCooperacaoAcademicaBase):
    pass


class ProjetoCooperacaoAcademicaUpdate(BaseModel):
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
    tema_id: str | None = None
    ano: int | None = Field(None, ge=2017, le=2035)
    ano_inicio: int | None = Field(None, ge=2017, le=2035)
    status: str | None = None
    valor_captado: float | None = Field(None, ge=0)
    moeda: str | None = None
    arquivo_id: UUID | None = None

    @field_validator("fomento")
    @classmethod
    def normalizar_fomento_update(cls, v: str | None) -> str | None:
        if v is None:
            return None
        return ProjetoCooperacaoAcademicaBase.normalizar_fomento(v)

    @field_validator("status")
    @classmethod
    def validar_status_update(cls, v: str | None) -> str | None:
        if v is None:
            return None
        return ProjetoCooperacaoAcademicaBase.validar_status_proj(v)


class ProjetoCooperacaoAcademicaResponse(ProjetoCooperacaoAcademicaBase):
    id: UUID
    rede_id: str
    data_referencia: date
    is_periodo_historico: bool
    is_vigencia_edital: bool
    criado_em: datetime | None = None
    atualizado_em: datetime | None = None

    model_config = ConfigDict(from_attributes=True)


class EstatisticasProjetosCooperacaoResponse(BaseModel):
    rede_id: str
    total_projetos: int
    por_fomento: dict[str, int]
    por_periodo: dict[str, int]
    ies_parceiras_distintas: int


# ── 7. Redes e Consórcios Internacionais (Dimensão 2) ───────────────────────

PAPEIS_REDE_VALIDOS = {"coordenadora", "membro_pleno", "membro_associado", "observadora"}
STATUS_REDE_VALIDOS = {"ativa", "inativa"}


class RedeInternacionalBase(BaseModel):
    instituicao_id: str = Field(..., min_length=2, description="Sigla da IES participante")
    ppg_id: str | None = None
    tema_id: str | None = None
    nome_rede: str = Field(..., min_length=2, max_length=500, description="Nome da rede/consórcio")
    sigla: str | None = Field(None, max_length=64)
    pais_sede: str | None = Field(None, max_length=128)
    regiao_geografica: str | None = None
    is_brics: bool = False
    papel_ies: str = Field(
        "membro_pleno", description="coordenadora, membro_pleno, membro_associado, observadora"
    )
    qtd_paises: int | None = Field(None, ge=1)
    ano_ingresso: int | None = Field(None, ge=1950, le=2035)
    ano: int | None = Field(None, ge=1950, le=2035)
    status: str = Field("ativa", description="ativa ou inativa")
    evidencia_arquivo_id: UUID | None = None

    @model_validator(mode="before")
    @classmethod
    def normalizar_aliases_e_geo(cls, data: Any):
        if isinstance(data, dict):
            out = dict(data)
            if not out.get("instituicao_id") and out.get("ies"):
                out["instituicao_id"] = out["ies"]
            if not out.get("evidencia_arquivo_id") and out.get("arquivo_id"):
                out["evidencia_arquivo_id"] = out["arquivo_id"]
            if not out.get("ano") and out.get("ano_ingresso"):
                out["ano"] = out["ano_ingresso"]
            pais = out.get("pais_sede")
            if pais and not out.get("regiao_geografica"):
                reg = derivar_continente_por_pais(pais)
                if reg:
                    out["regiao_geografica"] = reg
            if pais and out.get("is_brics") is None:
                out["is_brics"] = is_pais_brics(pais)
            return out
        return data

    @field_validator("papel_ies")
    @classmethod
    def validar_papel(cls, v: str) -> str:
        s = v.strip().lower()
        if s not in PAPEIS_REDE_VALIDOS:
            raise ValueError(
                f"Papel '{v}' inválido. Permitidos: {', '.join(sorted(PAPEIS_REDE_VALIDOS))}."
            )
        return s

    @field_validator("status")
    @classmethod
    def validar_status_rede(cls, v: str) -> str:
        s = v.strip().lower()
        if s not in STATUS_REDE_VALIDOS:
            raise ValueError(
                f"Status '{v}' inválido. Permitidos: {', '.join(sorted(STATUS_REDE_VALIDOS))}."
            )
        return s


class RedeInternacionalCreate(RedeInternacionalBase):
    pass


class RedeInternacionalUpdate(BaseModel):
    instituicao_id: str | None = None
    ppg_id: str | None = None
    tema_id: str | None = None
    nome_rede: str | None = None
    sigla: str | None = None
    pais_sede: str | None = None
    regiao_geografica: str | None = None
    is_brics: bool | None = None
    papel_ies: str | None = None
    qtd_paises: int | None = Field(None, ge=1)
    ano_ingresso: int | None = Field(None, ge=1950, le=2035)
    ano: int | None = Field(None, ge=1950, le=2035)
    status: str | None = None
    evidencia_arquivo_id: UUID | None = None

    @field_validator("papel_ies")
    @classmethod
    def validar_papel_upd(cls, v: str | None) -> str | None:
        if v is None:
            return None
        return RedeInternacionalBase.validar_papel(v)

    @field_validator("status")
    @classmethod
    def validar_status_upd(cls, v: str | None) -> str | None:
        if v is None:
            return None
        return RedeInternacionalBase.validar_status_rede(v)


class RedeInternacionalResponse(RedeInternacionalBase):
    id: UUID
    rede_id: str
    criado_em: datetime | None = None
    atualizado_em: datetime | None = None

    model_config = ConfigDict(from_attributes=True)


class EstatisticasRedesInternacionaisResponse(BaseModel):
    rede_id: str
    total_redes: int
    redes_ativas: int
    por_papel: dict[str, int]
    por_regiao: dict[str, int]
    total_brics: int


# ── 8. Eventos no Exterior & Visibilidade Internacional (Dimensão 2) ─────────

TIPOS_VISIBILIDADE_VALIDOS = {
    "evento_exterior",
    "premio_internacional",
    "catedra_internacional",
    "comite_editorial",
    "outro",
}


class VisibilidadeInternacionalBase(BaseModel):
    instituicao_id: str = Field(..., min_length=2, description="Sigla da IES")
    ppg_id: str | None = None
    tema_id: str | None = None
    tipo_registro: str = Field(
        ...,
        description="evento_exterior, premio_internacional, catedra_internacional, comite_editorial, outro",
    )
    titulo: str = Field(..., min_length=2, max_length=500, description="Título do evento ou marco")
    entidade_organizadora: str | None = Field(None, max_length=255)
    pais: str | None = Field(None, max_length=128)
    regiao_geografica: str | None = None
    is_brics: bool = False
    cidade: str | None = Field(None, max_length=128)
    data_evento: date | None = None
    ano: int | None = Field(None, ge=2017, le=2035)
    papel_participacao: str | None = Field(None, max_length=128)
    publico_estimado: int = Field(0, ge=0)
    descricao: str | None = None
    evidencia_arquivo_id: UUID | None = None

    @model_validator(mode="before")
    @classmethod
    def normalizar_aliases_e_geo(cls, data: Any):
        if isinstance(data, dict):
            out = dict(data)
            if not out.get("instituicao_id") and out.get("ies"):
                out["instituicao_id"] = out["ies"]
            if not out.get("evidencia_arquivo_id") and out.get("arquivo_id"):
                out["evidencia_arquivo_id"] = out["arquivo_id"]
            if not out.get("ano") and out.get("data_evento"):
                with contextlib.suppress(ValueError):
                    out["ano"] = date.fromisoformat(str(out["data_evento"])[:10]).year
            pais = out.get("pais")
            if pais and not out.get("regiao_geografica"):
                reg = derivar_continente_por_pais(pais)
                if reg:
                    out["regiao_geografica"] = reg
            if pais and out.get("is_brics") is None:
                out["is_brics"] = is_pais_brics(pais)
            return out
        return data

    @field_validator("tipo_registro")
    @classmethod
    def validar_tipo_registro(cls, v: str) -> str:
        s = v.strip().lower()
        if s not in TIPOS_VISIBILIDADE_VALIDOS:
            raise ValueError(
                f"tipo_registro '{v}' inválido. Permitidos: {', '.join(sorted(TIPOS_VISIBILIDADE_VALIDOS))}."
            )
        return s


class VisibilidadeInternacionalCreate(VisibilidadeInternacionalBase):
    pass


class VisibilidadeInternacionalUpdate(BaseModel):
    instituicao_id: str | None = None
    ppg_id: str | None = None
    tema_id: str | None = None
    tipo_registro: str | None = None
    titulo: str | None = None
    entidade_organizadora: str | None = None
    pais: str | None = None
    regiao_geografica: str | None = None
    is_brics: bool | None = None
    cidade: str | None = None
    data_evento: date | None = None
    ano: int | None = Field(None, ge=2017, le=2035)
    papel_participacao: str | None = None
    publico_estimado: int | None = Field(None, ge=0)
    descricao: str | None = None
    evidencia_arquivo_id: UUID | None = None

    @field_validator("tipo_registro")
    @classmethod
    def validar_tipo_upd(cls, v: str | None) -> str | None:
        if v is None:
            return None
        return VisibilidadeInternacionalBase.validar_tipo_registro(v)


class VisibilidadeInternacionalResponse(VisibilidadeInternacionalBase):
    id: UUID
    rede_id: str
    criado_em: datetime | None = None
    atualizado_em: datetime | None = None

    model_config = ConfigDict(from_attributes=True)


class EstatisticasVisibilidadeInternacionalResponse(BaseModel):
    rede_id: str
    total_registros: int
    total_eventos_exterior: int
    total_marcos_visibilidade: int
    por_tipo: dict[str, int]
    por_regiao: dict[str, int]
    total_brics: int
