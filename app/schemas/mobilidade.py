# -*- coding: utf-8 -*-
"""
mobilidade.py — Schemas Pydantic para a Dimensão 5: Mobilidade (IN/OUT).
Inclui Diagnóstico de Mobilidade Agregado (sem dados nominais),
Execução de Bolsas Futuras (com validações estritas de duração por modalidade)
e Missões de Trabalho Internacionais (duração entre 7 e 20 dias e nível de alocação exclusivo).
"""

from datetime import date, datetime
from enum import Enum
from typing import Any, Literal
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field, field_validator, model_validator

from app.core.geografia import derivar_continente_por_pais, is_pais_brics


# ── Enums do Edital CAPES ───────────────────────────────────────────────────


class ModalidadeBolsaEnum(str, Enum):
    DOUTORADO_SANDUICHE_EXTERIOR = "DOUTORADO_SANDUICHE_EXTERIOR"
    PROFESSOR_VISITANTE_SENIOR = "PROFESSOR_VISITANTE_SENIOR"
    PROFESSOR_VISITANTE_JUNIOR = "PROFESSOR_VISITANTE_JUNIOR"
    CAPACITACAO_CURTA_DURACAO = "CAPACITACAO_CURTA_DURACAO"
    PROFESSOR_VISITANTE_BRASIL = "PROFESSOR_VISITANTE_BRASIL"
    JOVEM_TALENTO_BRASIL = "JOVEM_TALENTO_BRASIL"
    POS_DOUTORADO_BRASIL = "POS_DOUTORADO_BRASIL"
    DOUTORADO_SANDUICHE_BRASIL = "DOUTORADO_SANDUICHE_BRASIL"


class GrupoPaisPortaria132Enum(str, Enum):
    A = "A"
    B = "B"
    C = "C"
    D = "D"


class CategoriaBeneficiarioEnum(str, Enum):
    POS_GRADUANDO = "pos_graduando"
    DOCENTE = "docente"
    PESQUISADOR = "pesquisador"
    GESTOR = "gestor"
    TECNICO = "tecnico"


class FormatoMobilidadeEnum(str, Enum):
    PRESENCIAL = "presencial"
    VIRTUAL = "virtual"
    HIBRIDO = "hibrido"


class StatusBolsaEnum(str, Enum):
    PLANEJADA = "planejada"
    CONCEDIDA = "concedida"
    IMPLEMENTADA = "implementada"
    EM_ANDAMENTO = "em_andamento"
    SUSPENSA_LICENCA_PARENTAL = "suspensa_licenca_parental"
    CONCLUIDA = "concluida"
    CANCELADA = "cancelada"
    DESISTENCIA = "desistencia"
    EM_INTERSTICIO = "em_intersticio"
    FINALIZADA = "finalizada"


class FonteRecursoEnum(str, Enum):
    CAPES = "capes"
    FAP = "fap"
    CONTRAPARTIDA_IES = "contrapartida_ies"
    INTERNACIONAL = "internacional"
    OUTRA = "outra"


# ── 1. Diagnóstico de Mobilidade (Linha de Base 2017-2024) ──────────────────────

# Exatamente os 6 continentes. BRICS é classificação transversal (is_brics), nunca continente.
CONTINENTES_VALIDOS = {
    "AFRICA",
    "AMERICA_NORTE",
    "AMERICA_LATINA_CARIBE",
    "ASIA",
    "EUROPA",
    "OCEANIA",
}

MAPA_CONTINENTES = {
    "america_norte": "AMERICA_NORTE",
    "américa do norte": "AMERICA_NORTE",
    "america do norte": "AMERICA_NORTE",
    "north america": "AMERICA_NORTE",
    "america_sul": "AMERICA_LATINA_CARIBE",
    "américa do sul": "AMERICA_LATINA_CARIBE",
    "america do sul": "AMERICA_LATINA_CARIBE",
    "south america": "AMERICA_LATINA_CARIBE",
    "europa": "EUROPA",
    "europe": "EUROPA",
    "asia": "ASIA",
    "ásia": "ASIA",
    "africa": "AFRICA",
    "áfrica": "AFRICA",
    "oceania": "OCEANIA",
}


class DiagnosticoMobilidadeBase(BaseModel):
    """
    Linha de base agregada de mobilidade (2017-2024).
    NÃO contém nem aceita dados nominais de beneficiários (sem CPF, sem nome de discente).
    """

    instituicao_id: str = Field(
        ..., description="Sigla da IES associada ou coordenadora participante"
    )
    continente: str = Field(
        ...,
        description="Continente de destino/origem: AFRICA, AMERICA_NORTE, AMERICA_LATINA_CARIBE, ASIA, EUROPA, OCEANIA",
    )
    tipo_fluxo: str = Field(
        ..., description="Sentido da mobilidade: 'IN' (entrada) ou 'OUT' (saída)"
    )
    modalidade: str = Field(
        ..., min_length=2, max_length=128, description="Modalidade agregada da mobilidade"
    )
    qtd_bolsas: int = Field(..., ge=0, description="Quantidade de bolsas agregadas no período")
    ano_referencia: int | None = Field(
        None, ge=2017, le=2025, description="Ano letivo de referência (linha de base)"
    )
    tema_id: str | None = Field(None, description="Tema Estratégico vinculado")
    categoria_beneficiario: str | None = Field(
        None, description="pos_graduando, docente, pesquisador, tecnico"
    )
    agencia_fomento: str | None = Field(
        None, description="capes, fap, outras_agencias, recursos_proprios"
    )
    com_acordo: bool | None = Field(None, description="Mobilidade vinculada a acordo formal")
    arquivo_id: UUID | None = None

    @field_validator("continente")
    @classmethod
    def normalizar_continente(cls, v: str) -> str:
        s = v.strip().upper()
        if s == "AMERICA_SUL":
            return "AMERICA_LATINA_CARIBE"
        if s in CONTINENTES_VALIDOS:
            return s
        chave = v.strip().lower()
        if chave in MAPA_CONTINENTES:
            return MAPA_CONTINENTES[chave]
        raise ValueError(
            f"Continente '{v}' inválido. Permitidos: {', '.join(sorted(CONTINENTES_VALIDOS))}."
        )

    @field_validator("tipo_fluxo")
    @classmethod
    def normalizar_fluxo(cls, v: str) -> str:
        s = v.strip().upper()
        if s in ("IN", "ENTRADA"):
            return "IN"
        if s in ("OUT", "SAIDA", "SAÍDA"):
            return "OUT"
        raise ValueError(f"Tipo de fluxo '{v}' inválido. Use 'IN' ou 'OUT'.")


class DiagnosticoMobilidadeCreate(DiagnosticoMobilidadeBase):
    """Payload para registro de diagnóstico agregado de mobilidade."""

    pass


class DiagnosticoMobilidadeUpdate(BaseModel):
    """Campos permitidos para atualização de diagnóstico de mobilidade."""

    instituicao_id: str | None = None
    continente: str | None = None
    tipo_fluxo: str | None = None
    modalidade: str | None = None
    qtd_bolsas: int | None = Field(None, ge=0)
    ano_referencia: int | None = Field(None, ge=2017, le=2025)
    tema_id: str | None = None
    categoria_beneficiario: str | None = None
    agencia_fomento: str | None = None
    com_acordo: bool | None = None
    arquivo_id: UUID | None = None

    @field_validator("continente")
    @classmethod
    def normalizar_continente_upd(cls, v: str | None) -> str | None:
        if v is None:
            return None
        return DiagnosticoMobilidadeBase.normalizar_continente(v)

    @field_validator("tipo_fluxo")
    @classmethod
    def normalizar_fluxo_upd(cls, v: str | None) -> str | None:
        if v is None:
            return None
        return DiagnosticoMobilidadeBase.normalizar_fluxo(v)


class DiagnosticoMobilidadeResponse(DiagnosticoMobilidadeBase):
    """Retorno completo do diagnóstico agregado de mobilidade."""

    id: UUID
    rede_id: str
    criado_em: datetime | None = None
    atualizado_em: datetime | None = None

    model_config = ConfigDict(from_attributes=True)


class ResumoDiagnosticoMobilidadeResponse(BaseModel):
    """Consolidação agregada do diagnóstico de mobilidade da rede."""

    rede_id: str
    total_bolsas: int
    total_in: int
    total_out: int
    por_continente: dict[str, int]
    por_modalidade: dict[str, int]
    total_brics: int = 0  # contagem transversal (bolsas/missões em execução com país BRICS)


# ── 2. Execução de Mobilidade (Bolsas Futuras) ─────────────────────────────────

# Modalidades Canônicas
MODALIDADE_DOUTORADO_SANDUICHE = "DOUTORADO_SANDUICHE"
MODALIDADE_PROF_VISITANTE_OUT = "PROFESSOR_VISITANTE_OUT"
MODALIDADE_CAPACITACAO_CURTA = "CAPACITACAO_CURTA"
MODALIDADE_PROF_VISITANTE_IN = "PROFESSOR_VISITANTE_IN"
MODALIDADE_JOVEM_TALENTO = "JOVEM_TALENTO"
MODALIDADE_POS_DOC_IN = "POS_DOC_IN"


def normalizar_modalidade_bolsa(v: str) -> str:
    """Padroniza a modalidade de bolsa para formato canônico."""
    s = v.strip().lower()
    # Remove acentos comuns para normalização robusta
    s = (
        s.replace("ó", "o")
        .replace("í", "i")
        .replace("ê", "e")
        .replace("é", "e")
        .replace("ã", "a")
        .replace("á", "a")
        .replace("ç", "c")
    )
    if "doutorado" in s and "sandu" in s:
        return MODALIDADE_DOUTORADO_SANDUICHE
    if "professor" in s and ("out" in s or "senior" in s or "junior" in s or "exterior" in s):
        return MODALIDADE_PROF_VISITANTE_OUT
    if "capacita" in s:
        return MODALIDADE_CAPACITACAO_CURTA
    if "professor" in s and ("in" in s or "brasil" in s or "estrangeiro" in s):
        return MODALIDADE_PROF_VISITANTE_IN
    if "jovem" in s and "talento" in s:
        return MODALIDADE_JOVEM_TALENTO
    if ("pos" in s and "doc" in s) or "pos_doutorado" in s or "pos-doutorado" in s:
        return MODALIDADE_POS_DOC_IN
    return v.strip().upper().replace(" ", "_")


def validar_regras_duracao_bolsa(
    modalidade_norm: str, duracao_meses: float | None, duracao_dias: int | None
):
    """
    Aplica as travas estritas da CAPES para duração de bolsas:
    * DOUTORADO_SANDUÍCHE: 4 a 9 meses.
    * PROFESSOR_VISITANTE_OUT (Sênior/Júnior): 2 a 10 meses.
    * CAPACITACAO_CURTA: 15 dias a 3 meses (0.5 a 3 meses).
    * PROFESSOR_VISITANTE_IN: até 12 meses.
    * JOVEM_TALENTO / POS_DOC_IN: mínimo 6 meses.
    """
    # 1. DOUTORADO_SANDUÍCHE
    if modalidade_norm == MODALIDADE_DOUTORADO_SANDUICHE:
        if duracao_meses is not None and (duracao_meses < 4.0 or duracao_meses > 9.0):
            raise ValueError(
                f"A duração para DOUTORADO_SANDUÍCHE deve ser entre 4 e 9 meses. Informado: {duracao_meses} meses."
            )

    # 2. PROFESSOR_VISITANTE_OUT (Sênior / Júnior)
    elif modalidade_norm == MODALIDADE_PROF_VISITANTE_OUT:
        if duracao_meses is not None and (duracao_meses < 2.0 or duracao_meses > 10.0):
            raise ValueError(
                f"A duração para PROFESSOR_VISITANTE_OUT (Sênior/Júnior) deve ser entre 2 e 10 meses. Informado: {duracao_meses} meses."
            )

    # 3. CAPACITACAO_CURTA
    elif modalidade_norm == MODALIDADE_CAPACITACAO_CURTA:
        if duracao_meses is not None and (duracao_meses < 0.5 or duracao_meses > 3.0):
            raise ValueError(
                f"A duração para CAPACITACAO_CURTA deve ser entre 15 dias (0.5 mês) e 3 meses. Informado: {duracao_meses} meses."
            )
        if duracao_dias is not None and (duracao_dias < 15 or duracao_dias > 90):
            raise ValueError(
                f"A duração em dias para CAPACITACAO_CURTA deve ser entre 15 e 90 dias. Informado: {duracao_dias} dias."
            )

    # 4. PROFESSOR_VISITANTE_IN
    elif modalidade_norm == MODALIDADE_PROF_VISITANTE_IN:
        if duracao_meses is not None and (duracao_meses > 12.0 or duracao_meses <= 0):
            raise ValueError(
                f"A duração para PROFESSOR_VISITANTE_IN deve ser de até 12 meses. Informado: {duracao_meses} meses."
            )

    # 5. JOVEM_TALENTO / POS_DOC_IN
    elif (
        modalidade_norm in (MODALIDADE_JOVEM_TALENTO, MODALIDADE_POS_DOC_IN)
        and duracao_meses is not None
        and duracao_meses < 6.0
    ):
        raise ValueError(
            f"A duração para {modalidade_norm} exige no mínimo 6 meses. Informado: {duracao_meses} meses."
        )


class BolsaMobilidadeBase(BaseModel):
    """Estrutura da concessão e planejamento de bolsas de mobilidade (Modelo Híbrido)."""

    instituicao_id: str = Field(..., description="Sigla da IES que concede/indica a bolsa")
    beneficiario_id: str | None = Field(None, description="Identificador do beneficiário")
    beneficiario_nome: str | None = Field(None, description="Nome do beneficiário")
    modalidade: str = Field(
        ...,
        description="Modalidade da bolsa (ex: DOUTORADO_SANDUICHE, PROFESSOR_VISITANTE_OUT, CAPACITACAO_CURTA, PROFESSOR_VISITANTE_IN, JOVEM_TALENTO, POS_DOC_IN)",
    )
    duracao_meses: float | None = Field(None, ge=0.5, description="Duração em meses")
    duracao_dias: int | None = Field(
        None, ge=15, description="Duração em dias (usado em capacitação curta)"
    )
    tipo_fluxo: str = Field(..., description="'IN' ou 'OUT'")
    pais_destino: str | None = Field(None, description="País de destino (OUT) ou de origem (IN)")
    pais_origem: str | None = Field(None, description="País de origem (para fluxos IN)")
    continente: str | None = Field(
        None, description="Derivado automaticamente de pais_destino/pais_origem"
    )
    is_brics: bool | None = Field(
        None, description="Derivado automaticamente de pais_destino/pais_origem"
    )
    com_acordo: bool = Field(False, description="Se a mobilidade está vinculada a acordo vigente")
    acordo_id: UUID | None = Field(None, description="UUID do acordo de cooperação vinculado")
    categoria_beneficiario: str | None = Field(
        None, description="pos_graduando, docente, pesquisador, tecnico"
    )
    ppg_id: str | None = Field(None, description="PPG vinculado")
    fonte_recurso: str | None = Field(
        None, description="capes, fap, contrapartida_ies, internacional"
    )
    data_inicio: date | None = None
    data_fim: date | None = None
    status: str | None = Field(
        "planejada", description="'planejada', 'concedida', 'em_andamento', 'concluida'"
    )
    valor_mensal: float | None = Field(None, ge=0)
    tema_id: str | None = None
    projeto_id: str | None = None
    ano: int | None = Field(None, ge=2020, le=2040, description="Ano de referência da bolsa")
    arquivo_id: UUID | None = Field(None, description="ID do documento comprobatório (PDF)")
    origem_registro: Literal["SISTEMA_PEDIDOS", "MANUAL_EXTERNO"] = Field(
        "MANUAL_EXTERNO",
        description="Origem do registro: 'SISTEMA_PEDIDOS' (fluxo automático) ou 'MANUAL_EXTERNO' (lançamento excepcional)",
    )

    @model_validator(mode="before")
    @classmethod
    def mapear_aliases_frontend(cls, data: Any):
        if not isinstance(data, dict):
            return data
        out = dict(data)
        if not out.get("instituicao_id"):
            out["instituicao_id"] = out.get("ies") or out.get("nivel_alocacao") or "REDE"
        if not out.get("beneficiario_nome") and out.get("beneficiario"):
            out["beneficiario_nome"] = out["beneficiario"]
        if not out.get("modalidade") and out.get("tipo"):
            out["modalidade"] = out["tipo"]
        if not out.get("tipo_fluxo"):
            bruto_fluxo = str(out.get("sentido") or out.get("ambito") or "OUT").strip().upper()
            if bruto_fluxo in ("IN", "VINDO", "ENTRADA", "NO_BRASIL", "BRASIL"):
                out["tipo_fluxo"] = "IN"
            else:
                out["tipo_fluxo"] = "OUT"
        if not out.get("pais_destino"):
            out["pais_destino"] = out.get("pais") or out.get("destino")
        if not out.get("tema_id") and out.get("tema"):
            out["tema_id"] = out["tema"]
        if not out.get("ano") and out.get("exercicio"):
            out["ano"] = out["exercicio"]
        if not out.get("status") and out.get("situacao"):
            out["status"] = out["situacao"]
        if not out.get("categoria_beneficiario") and out.get("vinculo_tipo"):
            vt = str(out["vinculo_tipo"]).strip().lower()
            if "docente" in vt or "professor" in vt:
                out["categoria_beneficiario"] = "docente"
            elif "pesquisador" in vt:
                out["categoria_beneficiario"] = "pesquisador"
            elif "tecnico" in vt or "técnico" in vt:
                out["categoria_beneficiario"] = "tecnico"
            elif "discente" in vt or "doutorado" in vt or "mestrado" in vt or "pos" in vt:
                out["categoria_beneficiario"] = "pos_graduando"
        return out

    @field_validator("modalidade")
    @classmethod
    def normalizar_mod(cls, v: str) -> str:
        return normalizar_modalidade_bolsa(v)

    @field_validator("tipo_fluxo")
    @classmethod
    def normalizar_fluxo_bolsa(cls, v: str) -> str:
        s = v.strip().upper()
        if s in ("IN", "OUT"):
            return s
        raise ValueError("tipo_fluxo deve ser 'IN' ou 'OUT'.")

    @model_validator(mode="after")
    def derivar_continente_brics(self):
        pais_ref = (
            self.pais_origem
            if (self.tipo_fluxo == "IN" and self.pais_origem)
            else self.pais_destino
        )
        if pais_ref:
            self.continente = derivar_continente_por_pais(pais_ref)
            self.is_brics = is_pais_brics(pais_ref)
        return self

    @model_validator(mode="after")
    def validar_duracao_modalidade(self):
        validar_regras_duracao_bolsa(
            modalidade_norm=self.modalidade,
            duracao_meses=self.duracao_meses,
            duracao_dias=self.duracao_dias,
        )
        return self


class BolsaMobilidadeCreate(BolsaMobilidadeBase):
    """Payload para criação/lançamento manual de bolsa de mobilidade na execução (exige dados nominais mínimos)."""

    beneficiario_nome: str = Field(
        ...,
        min_length=2,
        description="Nome do beneficiário (obrigatório para cadastro nominal na execução)",
    )


class BolsaMobilidadeUpdate(BaseModel):
    """Campos permitidos para atualização de bolsa de mobilidade."""

    instituicao_id: str | None = None
    beneficiario_id: str | None = None
    beneficiario_nome: str | None = None
    modalidade: str | None = None
    duracao_meses: float | None = None
    duracao_dias: int | None = None
    tipo_fluxo: str | None = None
    pais_destino: str | None = None
    pais_origem: str | None = None
    com_acordo: bool | None = None
    acordo_id: UUID | None = None
    categoria_beneficiario: str | None = None
    ppg_id: str | None = None
    fonte_recurso: str | None = None
    data_inicio: date | None = None
    data_fim: date | None = None
    status: str | None = None
    valor_mensal: float | None = None
    tema_id: str | None = None
    projeto_id: str | None = None
    ano: int | None = Field(None, ge=2020, le=2040)
    arquivo_id: UUID | None = None
    origem_registro: Literal["SISTEMA_PEDIDOS", "MANUAL_EXTERNO"] | None = None

    @model_validator(mode="before")
    @classmethod
    def mapear_aliases_frontend(cls, data: Any):
        if not isinstance(data, dict):
            return data
        out = dict(data)
        if not out.get("instituicao_id"):
            out["instituicao_id"] = out.get("ies") or out.get("nivel_alocacao") or "REDE"
        if not out.get("beneficiario_nome") and out.get("beneficiario"):
            out["beneficiario_nome"] = out["beneficiario"]
        if not out.get("modalidade") and out.get("tipo"):
            out["modalidade"] = out["tipo"]
        if not out.get("tipo_fluxo"):
            bruto_fluxo = str(out.get("sentido") or out.get("ambito") or "OUT").strip().upper()
            if bruto_fluxo in ("IN", "VINDO", "ENTRADA", "NO_BRASIL", "BRASIL"):
                out["tipo_fluxo"] = "IN"
            else:
                out["tipo_fluxo"] = "OUT"
        if not out.get("pais_destino"):
            out["pais_destino"] = out.get("pais") or out.get("destino")
        if not out.get("tema_id") and out.get("tema"):
            out["tema_id"] = out["tema"]
        if not out.get("ano") and out.get("exercicio"):
            out["ano"] = out["exercicio"]
        if not out.get("status") and out.get("situacao"):
            out["status"] = out["situacao"]
        if not out.get("categoria_beneficiario") and out.get("vinculo_tipo"):
            vt = str(out["vinculo_tipo"]).strip().lower()
            if "docente" in vt or "professor" in vt:
                out["categoria_beneficiario"] = "docente"
            elif "pesquisador" in vt:
                out["categoria_beneficiario"] = "pesquisador"
            elif "tecnico" in vt or "técnico" in vt:
                out["categoria_beneficiario"] = "tecnico"
            elif "discente" in vt or "doutorado" in vt or "mestrado" in vt or "pos" in vt:
                out["categoria_beneficiario"] = "pos_graduando"
        return out

    @field_validator("modalidade")
    @classmethod
    def normalizar_mod_upd(cls, v: str | None) -> str | None:
        if v is None:
            return None
        return normalizar_modalidade_bolsa(v)

    @model_validator(mode="after")
    def validar_duracao_modalidade(self):
        if self.modalidade is not None and (
            self.duracao_meses is not None or self.duracao_dias is not None
        ):
            validar_regras_duracao_bolsa(
                modalidade_norm=self.modalidade,
                duracao_meses=self.duracao_meses,
                duracao_dias=self.duracao_dias,
            )
        return self

    @field_validator("tipo_fluxo")
    @classmethod
    def normalizar_fluxo_upd(cls, v: str | None) -> str | None:
        if v is None:
            return None
        s = v.strip().upper()
        if s in ("IN", "OUT"):
            return s
        raise ValueError("tipo_fluxo deve ser 'IN' ou 'OUT'.")


class BolsaMobilidadeResponse(BolsaMobilidadeBase):
    """Retorno completo da bolsa de mobilidade cadastrada."""

    id: UUID
    rede_id: str
    criado_em: datetime | None = None
    atualizado_em: datetime | None = None

    model_config = ConfigDict(from_attributes=True)


class EstatisticasBolsasResponse(BaseModel):
    """Métricas consolidadas de bolsas concedidas e planejadas."""

    rede_id: str
    total_bolsas: int
    por_tipo_fluxo: dict[str, int]
    por_modalidade: dict[str, int]
    por_status: dict[str, int]


# ── 3. Missões de Trabalho Internacionais ─────────────────────────────────────


class MissaoTrabalhoBase(BaseModel):
    """Missão de trabalho internacional com trava estrita de duração e nível de alocação."""

    titulo: str = Field(
        ..., min_length=3, max_length=255, description="Título da missão internacional"
    )
    descricao: str | None = Field(None, description="Objetivos e atividades da missão")
    membro_nome: str | None = Field(None, description="Nome do docente/pesquisador participante")
    pais_destino: str = Field(
        ..., min_length=2, max_length=128, description="País estrangeiro de destino"
    )
    continente: str | None = Field(None, description="Derivado automaticamente de pais_destino")
    is_brics: bool | None = Field(None, description="Derivado automaticamente de pais_destino")
    duracao_dias: int = Field(
        ...,
        description="Duração da missão em dias (estritamente de 7 a 20 dias conforme Portaria 132/2016 e Anexo V)",
    )
    auxilio_deslocamento: bool = Field(False, description="Concessão de auxílio deslocamento")
    seguro_viagem: bool = Field(False, description="Contratação de seguro de viagem internacional")
    instituicao_id: str | None = Field(None, description="Vínculo com Comitê Gestor / Instituição")
    tema_id: str | None = Field(None, description="Vínculo com Tema Estratégico")
    projeto_id: str | None = Field(None, description="Vínculo com Projeto de Cooperação")
    data_inicio: date | None = None
    data_fim: date | None = None
    valor_total: float | None = Field(
        None, ge=0, description="Custo total estimado/executado da missão"
    )
    categoria_membro: str | None = Field(
        None, description="'docente', 'pesquisador', 'tecnico', 'gestor_comite'"
    )
    tipo_missao: str | None = Field(
        None,
        description="'prospecao_parceria', 'pesquisa_campo', 'reuniao_rede', 'evento_cientifico'",
    )
    com_acordo: bool = Field(
        False, description="Indica se a missão está vinculada a acordo vigente"
    )
    acordo_id: UUID | None = Field(None, description="ID do acordo de cooperação vinculado")
    valor_passagens: float | None = Field(None, ge=0, description="Valor de passagens aéreas (R$)")
    valor_diarias: float | None = Field(None, ge=0, description="Valor total de diárias (R$)")
    valor_seguro: float | None = Field(None, ge=0, description="Valor do seguro viagem (R$)")
    diarias_equivalentes_auxpe: float | None = Field(
        None, description="Diárias equivalentes pela regra AUXPE (meia diária na ida e na volta)"
    )
    ano: int | None = Field(None, ge=2020, le=2040, description="Ano de referência da missão")
    arquivo_id: UUID | None = Field(None, description="ID do documento comprobatório (PDF)")
    origem_registro: Literal["SISTEMA_PEDIDOS", "MANUAL_EXTERNO"] = Field(
        "MANUAL_EXTERNO",
        description="Origem do registro: 'SISTEMA_PEDIDOS' (fluxo automático) ou 'MANUAL_EXTERNO' (lançamento excepcional)",
    )

    @field_validator("duracao_dias")
    @classmethod
    def validar_duracao_missao(cls, v: int) -> int:
        if v < 7 or v > 20:
            raise ValueError(
                f"A duração da missão internacional deve ser estritamente entre 7 e 20 dias (Portaria 132/2016 e Anexo V da CAPES). Informado: {v} dias."
            )
        return v

    @model_validator(mode="after")
    def derivar_continente_brics(self):
        self.continente = derivar_continente_por_pais(self.pais_destino)
        self.is_brics = is_pais_brics(self.pais_destino)
        return self

    @model_validator(mode="after")
    def validar_regras_auxpe_missao(self):
        # Regra Manual AUXPE: meia diária na ida e meia diária na volta => (duracao_dias - 1) diárias equivalentes
        if self.duracao_dias is not None and self.duracao_dias >= 2:
            self.diarias_equivalentes_auxpe = float(self.duracao_dias - 1)
        if self.valor_seguro is not None and self.valor_seguro > 0 and not self.seguro_viagem:
            self.seguro_viagem = True
        soma_componentes = sum(
            v
            for v in (self.valor_passagens, self.valor_diarias, self.valor_seguro)
            if v is not None
        )
        if (
            soma_componentes > 0
            and self.valor_total is not None
            and self.valor_total < soma_componentes - 0.01
        ):
            raise ValueError(
                f"valor_total ({self.valor_total}) não pode ser inferior à soma de passagens, diárias e seguro ({soma_componentes:.2f})."
            )
        return self

    @model_validator(mode="after")
    def validar_nivel_alocacao_exclusivo(self):
        niveis = [
            ("instituicao_id", self.instituicao_id),
            ("tema_id", self.tema_id),
            ("projeto_id", self.projeto_id),
        ]
        preenchidos = [nome for nome, val in niveis if val is not None and str(val).strip()]
        if len(preenchidos) != 1:
            raise ValueError(
                "A missão deve ser vinculada a EXATAMENTE UM nível: 'instituicao_id' (Comitê Gestor) OU 'tema_id' OU 'projeto_id'."
            )
        return self


class MissaoTrabalhoCreate(MissaoTrabalhoBase):
    """Payload para cadastro manual de missão de trabalho internacional na execução (exige nome do participante)."""

    membro_nome: str = Field(
        ...,
        min_length=2,
        description="Nome do docente/pesquisador participante (obrigatório para cadastro nominal na execução)",
    )


class MissaoTrabalhoUpdate(BaseModel):
    """Campos permitidos para atualização de missão de trabalho."""

    titulo: str | None = None
    descricao: str | None = None
    membro_nome: str | None = None
    pais_destino: str | None = None
    duracao_dias: int | None = None
    auxilio_deslocamento: bool | None = None
    seguro_viagem: bool | None = None
    instituicao_id: str | None = None
    tema_id: str | None = None
    projeto_id: str | None = None
    data_inicio: date | None = None
    data_fim: date | None = None
    valor_total: float | None = None
    categoria_membro: str | None = None
    tipo_missao: str | None = None
    com_acordo: bool | None = None
    acordo_id: UUID | None = None
    valor_passagens: float | None = None
    valor_diarias: float | None = None
    valor_seguro: float | None = None
    diarias_equivalentes_auxpe: float | None = None
    ano: int | None = Field(None, ge=2020, le=2040)
    arquivo_id: UUID | None = None
    origem_registro: Literal["SISTEMA_PEDIDOS", "MANUAL_EXTERNO"] | None = None

    @field_validator("duracao_dias")
    @classmethod
    def validar_duracao_missao_upd(cls, v: int | None) -> int | None:
        if v is not None and (v < 7 or v > 20):
            raise ValueError(
                f"A duração da missão internacional deve ser estritamente entre 7 e 20 dias. Informado: {v} dias."
            )
        return v

    @model_validator(mode="after")
    def validar_regras_auxpe_missao(self):
        if self.duracao_dias is not None and self.duracao_dias >= 2:
            self.diarias_equivalentes_auxpe = float(self.duracao_dias - 1)
        if self.valor_seguro is not None and self.valor_seguro > 0 and not self.seguro_viagem:
            self.seguro_viagem = True
        soma_componentes = sum(
            v
            for v in (self.valor_passagens, self.valor_diarias, self.valor_seguro)
            if v is not None
        )
        if (
            soma_componentes > 0
            and self.valor_total is not None
            and self.valor_total < soma_componentes - 0.01
        ):
            raise ValueError(
                f"valor_total ({self.valor_total}) não pode ser inferior à soma de passagens, diárias e seguro ({soma_componentes:.2f})."
            )
        return self

    @model_validator(mode="after")
    def validar_nivel_alocacao_exclusivo(self):
        campos_nivel = ("instituicao_id", "tema_id", "projeto_id")
        if any(c in self.model_fields_set for c in campos_nivel) or any(
            getattr(self, c) is not None for c in campos_nivel
        ):
            preenchidos = [
                c
                for c in campos_nivel
                if getattr(self, c) is not None and str(getattr(self, c)).strip()
            ]
            if len(preenchidos) > 1:
                raise ValueError(
                    "A missão deve ser vinculada a EXATAMENTE UM nível: 'instituicao_id' (Comitê Gestor) OU 'tema_id' OU 'projeto_id'."
                )
            if all(c in self.model_fields_set for c in campos_nivel) and len(preenchidos) == 0:
                raise ValueError(
                    "A missão deve ser vinculada a EXATAMENTE UM nível: 'instituicao_id' (Comitê Gestor) OU 'tema_id' OU 'projeto_id'."
                )
        return self


class MissaoTrabalhoResponse(MissaoTrabalhoBase):
    """Retorno completo da missão de trabalho cadastrada."""

    id: UUID
    rede_id: str
    nivel_alocacao: str
    criado_em: datetime | None = None
    atualizado_em: datetime | None = None

    model_config = ConfigDict(from_attributes=True)


class EstatisticasMissoesResponse(BaseModel):
    """Métricas consolidadas de missões de trabalho internacionais da rede."""

    rede_id: str
    total_missoes: int
    total_dias_em_missao: int
    com_auxilio_deslocamento: int
    com_seguro_viagem: int
    por_nivel: dict[str, int]
    por_pais_destino: dict[str, int]


# ── 4. Painel de Acompanhamento da Execução de Mobilidade (Módulo de Pedidos) ─


class ItemExecucaoMobilidadeResponse(BaseModel):
    """Representação de uma mobilidade/bolsa em execução (Módulo de Pedidos ou Lançamento Manual Externo)."""

    id: str = Field(..., description="Identificador do registro (ex: P00000001 ou UUID)")
    tipo: str = Field("bolsa", description="Tipo de mobilidade: 'bolsa' ou 'missao'")
    modalidade: str = Field(
        ..., description="Modalidade identificada (ex: Doutorado Sanduíche, Professor Visitante)"
    )
    item: str | None = Field(
        None, description="Descrição do item no catálogo de pedidos ou da concessão"
    )
    beneficiario_nome: str = Field(..., description="Nome do bolsista / viajante")
    instituicao_id: str | None = Field(None, description="Sigla da IES do pedido/bolsa")
    tipo_fluxo: str | None = Field(None, description="Sentido do fluxo: 'IN' ou 'OUT'")
    duracao_meses: float | None = Field(None, description="Duração da bolsa em meses")
    duracao_dias: int | None = Field(None, description="Duração em dias")
    status: str = Field(
        ...,
        description="Status da bolsa: enviada, aprovada, concedida, em_execucao, concluida, etc.",
    )
    valor: float | None = Field(None, description="Valor solicitado / aprovado em R$")
    tema: str | None = Field(None, description="Tema estratégico")
    projeto_id: str | None = Field(None, description="Projeto orçamentário")
    origem_registro: str = Field(
        "MANUAL_EXTERNO",
        description="'SISTEMA_PEDIDOS' (fluxo automático) ou 'MANUAL_EXTERNO' (lançamento manual excepcional)",
    )
    data_inicio: str | None = None
    data_fim: str | None = None
    pais_destino: str | None = None


class PainelExecucaoMobilidadeResponse(BaseModel):
    """Painel de Acompanhamento da Execução de Mobilidade (Modelo Híbrido: Pedidos + Lançamentos Manuais Externos)."""

    rede_id: str
    total_pedidos_mobilidade: int
    total_bolsas: int
    total_missoes: int
    valor_total_aprovado: float
    por_origem: dict[str, int]
    por_status: dict[str, int]
    por_modalidade: dict[str, int]
    por_tipo_fluxo: dict[str, int]
    por_instituicao: dict[str, int]
    itens_em_execucao: list[ItemExecucaoMobilidadeResponse]


# ── Editais Internos de Mobilidade (editais_internos) ──────────────────────────


class EditalInternoBase(BaseModel):
    """Atributos de chamada interna de mobilidade."""

    ies_emissora: str | None = None
    numero: str | None = None
    titulo: str = Field(..., min_length=2)
    tipo_fluxo: str | None = None
    publico_alvo: str | None = None
    vagas: int | None = None
    data_publicacao: date | None = None
    data_resultado: date | None = None
    link: str | None = None

    model_config = ConfigDict(extra="ignore")

    @field_validator("vagas", "data_publicacao", "data_resultado", mode="before")
    @classmethod
    def _vazio_para_none(cls, v):
        if isinstance(v, str) and not v.strip():
            return None
        return v


class EditalInternoCreate(EditalInternoBase):
    pass


class EditalInternoUpdate(BaseModel):
    ies_emissora: str | None = None
    numero: str | None = None
    titulo: str | None = None
    tipo_fluxo: str | None = None
    publico_alvo: str | None = None
    vagas: int | None = None
    data_publicacao: date | None = None
    data_resultado: date | None = None
    link: str | None = None

    model_config = ConfigDict(extra="ignore")

    @field_validator("vagas", "data_publicacao", "data_resultado", mode="before")
    @classmethod
    def _vazio_para_none_upd(cls, v):
        if isinstance(v, str) and not v.strip():
            return None
        return v


class EditalInternoResponse(EditalInternoBase):
    id: UUID
    rede_id: str
    criado_em: datetime | None = None
    atualizado_em: datetime | None = None

    model_config = ConfigDict(from_attributes=True)
