# -*- coding: utf-8 -*-
"""
mobilidade.py — Schemas Pydantic para a Dimensão 5: Mobilidade (IN/OUT).
Inclui Diagnóstico de Mobilidade Agregado (sem dados nominais),
Execução de Bolsas Futuras (com validações estritas de duração por modalidade)
e Missões de Trabalho Internacionais (duração entre 7 e 20 dias e nível de alocação exclusivo).
"""

from datetime import date, datetime
from enum import StrEnum
from typing import Any, Literal
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field, field_validator, model_validator

from app.core.duracao_canonica import (  # noqa: F401 — reexportado (testes, services)
    _adicionar_meses_calendario,
    calcular_fim_intersticio_exato,
)
from app.core.geografia import derivar_continente_por_pais, is_pais_brics


# ── Enums do Edital CAPES ───────────────────────────────────────────────────


class ModalidadeBolsaEnum(StrEnum):
    DOUTORADO_SANDUICHE_EXTERIOR = "DOUTORADO_SANDUICHE_EXTERIOR"
    PROFESSOR_VISITANTE_SENIOR = "PROFESSOR_VISITANTE_SENIOR"
    PROFESSOR_VISITANTE_JUNIOR = "PROFESSOR_VISITANTE_JUNIOR"
    CAPACITACAO_CURTA_DURACAO = "CAPACITACAO_CURTA_DURACAO"
    PROFESSOR_VISITANTE_BRASIL = "PROFESSOR_VISITANTE_BRASIL"
    JOVEM_TALENTO_BRASIL = "JOVEM_TALENTO_BRASIL"
    POS_DOUTORADO_BRASIL = "POS_DOUTORADO_BRASIL"
    DOUTORADO_SANDUICHE_BRASIL = "DOUTORADO_SANDUICHE_BRASIL"


class GrupoPaisPortaria132Enum(StrEnum):
    A = "A"
    B = "B"
    C = "C"
    D = "D"


class CategoriaBeneficiarioEnum(StrEnum):
    POS_GRADUANDO = "pos_graduando"
    DOCENTE = "docente"
    PESQUISADOR = "pesquisador"
    GESTOR = "gestor"
    TECNICO = "tecnico"


NIVEIS_CURSO = ("mestrado", "doutorado")
MODALIDADES_SANDUICHE = (
    "DOUTORADO_SANDUICHE",
    "DOUTORADO_SANDUICHE_EXTERIOR",
    "DOUTORADO_SANDUICHE_BRASIL",
)


def validar_categoria_e_nivel_curso(
    modalidade: str | None,
    categoria: str | None,
    nivel_curso: str | None,
    rascunho: bool = False,
) -> str | None:
    """4.1 A.3: sanduíche (OUT e IN) só para doutorando; pós-graduando informa o nível do curso.

    No rascunho a ficha pode estar incompleta, mas a combinação informada já é conferida.
    Devolve o nível normalizado (minúsculo) ou None.
    """
    nivel = (nivel_curso or "").strip().lower() or None
    cat = (categoria or "").strip().lower() or None
    if nivel is not None and nivel not in NIVEIS_CURSO:
        raise ValueError("Nível do curso deve ser 'mestrado' ou 'doutorado'.")
    if cat == "pos_graduando" and nivel is None and not rascunho:
        raise ValueError("Informe o nível do curso (Mestrado ou Doutorado) do pós-graduando.")
    if (modalidade or "").strip().upper() in MODALIDADES_SANDUICHE:
        incompleto = cat is None or (cat == "pos_graduando" and nivel is None)
        if rascunho and incompleto:
            return nivel
        if cat != "pos_graduando" or nivel != "doutorado":
            raise ValueError(
                "Doutorado Sanduíche (no exterior ou no Brasil) é exclusivo de doutorando: "
                "categoria 'pos_graduando' e nível 'doutorado' (4.1 A.3)."
            )
    return nivel


class FormatoMobilidadeEnum(StrEnum):
    PRESENCIAL = "presencial"
    VIRTUAL = "virtual"
    HIBRIDO = "hibrido"


class StatusBolsaEnum(StrEnum):
    RASCUNHO = "rascunho"
    AGUARDANDO_BENEFICIARIO = "aguardando_beneficiario"
    PLANEJADA = "planejada"
    EM_ANALISE = "em_analise"
    DEVOLVIDO = "devolvido"
    REJEITADO = "rejeitado"
    CONCEDIDA = "concedida"
    IMPLEMENTADA = "implementada"
    EM_ANDAMENTO = "em_andamento"
    SUSPENSA_LICENCA_PARENTAL = "suspensa_licenca_parental"
    CONCLUIDA = "concluida"
    CANCELADA = "cancelada"
    DESISTENCIA = "desistencia"
    EM_INTERSTICIO = "em_intersticio"
    FINALIZADA = "finalizada"


class FonteRecursoEnum(StrEnum):
    CAPES = "capes"
    FAP = "fap"
    CONTRAPARTIDA_IES = "contrapartida_ies"
    INTERNACIONAL = "internacional"
    OUTRA = "outra"


class CategoriaMembroMissaoEnum(StrEnum):
    """Categorias oficiais admitidas para participantes de missão (ck_missoes_categoria_membro)."""

    DOCENTE = "docente"
    PESQUISADOR = "pesquisador"
    TECNICO = "tecnico"
    GESTOR = "gestor"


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
    continente: str | None = Field(
        None,
        description="Continente de destino/origem (derivado de `pais` quando informado): "
        "AFRICA, AMERICA_NORTE, AMERICA_LATINA_CARIBE, ASIA, EUROPA, OCEANIA",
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
    is_brics: bool | None = Field(None, description="Indica se o país pertence ao BRICS")
    formato: str | None = Field(
        None, description="presencial, virtual ou hibrido (None = não informado)"
    )
    mantenedora: str | None = Field(None, description="Mantenedora da instituição")
    pais: str | None = Field(
        None, description="País de destino/origem para derivação de BRICS/continente"
    )
    arquivo_id: UUID | None = None

    @field_validator("formato")
    @classmethod
    def validar_formato(cls, v: str | None) -> str | None:
        if v is None or not str(v).strip():
            return None
        f = str(v).strip().lower().replace("í", "i")
        if f not in ("presencial", "virtual", "hibrido"):
            raise ValueError("Formato inválido. Use presencial, virtual ou hibrido.")
        return f

    @field_validator("continente")
    @classmethod
    def normalizar_continente(cls, v: str | None) -> str | None:
        if v is None or not str(v).strip():
            return None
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

    @model_validator(mode="after")
    def derivar_brics_de_continente_e_pais(self):
        if self.pais:
            pais_norm = self.pais.strip().lower()
            if pais_norm in ("mexico", "méxico"):
                self.continente = "AMERICA_LATINA_CARIBE"
            else:
                cont = derivar_continente_por_pais(self.pais)
                if cont:
                    self.continente = cont
            self.is_brics = is_pais_brics(self.pais)
        elif self.is_brics is None:
            self.is_brics = False
        if not self.continente:
            raise ValueError("Informe o país (o continente é derivado dele) ou o continente.")
        return self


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
    tema_id: UUID | str | None = None
    categoria_beneficiario: str | None = None
    agencia_fomento: str | None = None
    com_acordo: bool | None = None
    pais: str | None = None
    formato: str | None = None
    arquivo_id: UUID | None = None

    @field_validator("formato")
    @classmethod
    def validar_formato_upd(cls, v: str | None) -> str | None:
        return DiagnosticoMobilidadeBase.validar_formato(v)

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


_MODALIDADES_BOLSA_EXATAS = {m.value for m in ModalidadeBolsaEnum}


def _sem_acentos_basico(texto: str) -> str:
    return (
        texto.strip()
        .lower()
        .replace("ó", "o")
        .replace("í", "i")
        .replace("ê", "e")
        .replace("é", "e")
        .replace("ã", "a")
        .replace("á", "a")
        .replace("ú", "u")
        .replace("ç", "c")
    )


def _limpar_campos_vazios_bolsa(data: Any) -> Any:
    if not isinstance(data, dict):
        return data
    out = dict(data)
    campos_limpar = (
        "beneficiario_id",
        "beneficiario_nome",
        "beneficiario_email",
        "beneficiario_documento",
        "beneficiario_lattes",
        "beneficiario_orcid",
        "justificativa_indicacao",
        "pais_destino",
        "pais_origem",
        "acordo_id",
        "categoria_beneficiario",
        "ppg_id",
        "fonte_recurso",
        "data_inicio",
        "data_fim",
        "status",
        "tema_id",
        "projeto_id",
        "ano",
        "arquivo_id",
        "edital_interno_id",
        "duracao_meses",
        "duracao_dias",
        "valor_mensal",
        "data_retorno_brasil",
        "data_embarque",
        "autorizacao_embarque_arquivo_id",
        "formato",
        "bolsa_origem_id",
        "data_suspensao",
        "data_retomada",
        "motivo_suspensao",
    )
    for campo in campos_limpar:
        if campo in out and isinstance(out[campo], str) and not out[campo].strip():
            out[campo] = None
    return out


def normalizar_modalidade_bolsa(v: str) -> str:
    """Padroniza a modalidade de bolsa para formato canônico."""
    bruto_upper = _sem_acentos_basico(v).upper().replace(" ", "_")
    if bruto_upper in _MODALIDADES_BOLSA_EXATAS:
        return bruto_upper

    s = _sem_acentos_basico(v)
    if "doutorado" in s and "sandu" in s:
        if "brasil" in s:
            return ModalidadeBolsaEnum.DOUTORADO_SANDUICHE_BRASIL.value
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
    * DOUTORADO_SANDUÍCHE / EXTERIOR: 4 a 9 meses.
    * DOUTORADO_SANDUÍCHE_BRASIL: 6 a 10 meses.
    * PROFESSOR_VISITANTE_OUT (Sênior/Júnior): 2 a 10 meses.
    * CAPACITACAO_CURTA / DURACAO: 15 dias a 3 meses (0.5 a 3 meses / 15 a 90 dias).
    * PROFESSOR_VISITANTE_IN / BRASIL: até 12 meses.
    * JOVEM_TALENTO / POS_DOC_IN / BRASIL: 6 a 12 meses.
    """
    if modalidade_norm in (
        MODALIDADE_DOUTORADO_SANDUICHE,
        ModalidadeBolsaEnum.DOUTORADO_SANDUICHE_EXTERIOR.value,
    ):
        if duracao_meses is not None and (duracao_meses < 4.0 or duracao_meses > 9.0):
            raise ValueError(
                f"A duração para DOUTORADO_SANDUÍCHE deve ser entre 4 e 9 meses. Informado: {duracao_meses} meses."
            )

    elif modalidade_norm == ModalidadeBolsaEnum.DOUTORADO_SANDUICHE_BRASIL.value:
        if duracao_meses is not None and (duracao_meses < 6.0 or duracao_meses > 10.0):
            raise ValueError(
                f"A duração para DOUTORADO_SANDUICHE_BRASIL deve ser entre 6 e 10 meses. Informado: {duracao_meses} meses."
            )

    elif modalidade_norm in (
        MODALIDADE_PROF_VISITANTE_OUT,
        ModalidadeBolsaEnum.PROFESSOR_VISITANTE_SENIOR.value,
        ModalidadeBolsaEnum.PROFESSOR_VISITANTE_JUNIOR.value,
    ):
        if duracao_meses is not None and (duracao_meses < 2.0 or duracao_meses > 10.0):
            raise ValueError(
                f"A duração para {modalidade_norm} deve ser entre 2 e 10 meses. Informado: {duracao_meses} meses."
            )

    elif modalidade_norm in (
        MODALIDADE_CAPACITACAO_CURTA,
        ModalidadeBolsaEnum.CAPACITACAO_CURTA_DURACAO.value,
    ):
        if duracao_meses is not None and (duracao_meses < 0.5 or duracao_meses > 3.0):
            raise ValueError(
                f"A duração para {modalidade_norm} deve ser entre 15 dias (0.5 mês) e 3 meses. Informado: {duracao_meses} meses."
            )
        if duracao_dias is not None and (duracao_dias < 15 or duracao_dias > 90):
            raise ValueError(
                f"A duração em dias para {modalidade_norm} deve ser entre 15 e 90 dias. Informado: {duracao_dias} dias."
            )

    elif modalidade_norm in (
        MODALIDADE_PROF_VISITANTE_IN,
        ModalidadeBolsaEnum.PROFESSOR_VISITANTE_BRASIL.value,
    ):
        if duracao_meses is not None and (duracao_meses > 12.0 or duracao_meses <= 0):
            raise ValueError(
                f"A duração para {modalidade_norm} deve ser de até 12 meses. Informado: {duracao_meses} meses."
            )

    elif (
        modalidade_norm
        in (
            MODALIDADE_JOVEM_TALENTO,
            MODALIDADE_POS_DOC_IN,
            ModalidadeBolsaEnum.JOVEM_TALENTO_BRASIL.value,
            ModalidadeBolsaEnum.POS_DOUTORADO_BRASIL.value,
        )
        and duracao_meses is not None
        and (duracao_meses < 6.0 or duracao_meses > 12.0)
    ):
        raise ValueError(
            f"A duração para {modalidade_norm} exige entre 6 e 12 meses. Informado: {duracao_meses} meses."
        )


def converter_dias_pvb_mensalidades(dias: int) -> float:
    """Converte dias de permanência de PV Brasil em mensalidades (Anexo VII, nota 3 / F-22):
    até 15 dias = 0,5 mensalidade; 16+ dias dentro de um mês = 1 mensalidade."""
    if dias <= 0:
        return 0.0
    meses_cheios, resto = divmod(int(dias), 30)
    if resto == 0:
        return float(meses_cheios)
    return float(meses_cheios) + (0.5 if resto <= 15 else 1.0)


def calcular_meses_periodos_pvb(periodos: list[Any]) -> float:
    """Soma as mensalidades proporcionais dos períodos de permanência de PVB (F-21 / F-22)."""
    total = 0.0
    for p in periodos or []:
        ini = p.inicio if hasattr(p, "inicio") else p.get("inicio")
        fim = p.fim if hasattr(p, "fim") else p.get("fim")
        if ini is not None and fim is not None:
            dias = (fim - ini).days + 1
            total += converter_dias_pvb_mensalidades(dias)
    return round(total, 1)


def _eh_modalidade_pvb(modalidade: str | None) -> bool:
    return (modalidade or "").strip().upper() in (
        ModalidadeBolsaEnum.PROFESSOR_VISITANTE_BRASIL.value,
        MODALIDADE_PROF_VISITANTE_IN,
    )


class BolsaPeriodoInput(BaseModel):
    """Período de permanência efetiva de Professor Visitante no Brasil (Edital 13.4-I / F-21)."""

    ordem: int | None = Field(None, ge=1, le=3)
    inicio: date
    fim: date

    @model_validator(mode="after")
    def validar_datas_periodo(self):
        if self.fim < self.inicio:
            raise ValueError("Data de fim do período não pode ser anterior ao início.")
        return self


class BolsaPeriodoResponse(BaseModel):
    id: UUID | None = None
    ordem: int = 1
    inicio: date
    fim: date
    dias: int = 0
    mensalidades_equivalentes: float = 0.0

    @model_validator(mode="after")
    def preencher_derivados(self):
        self.dias = max(0, (self.fim - self.inicio).days + 1)
        self.mensalidades_equivalentes = converter_dias_pvb_mensalidades(self.dias)
        return self

    model_config = ConfigDict(from_attributes=True)


# 4.1 B.3: embarque mais de 30 dias antes do início (OUT, Anexo XI Cl. 4ª IV) ou mais de
# 60 dias antes (IN, Anexo XII Second Clause IV), sem autorização da CAPES, perde os
# auxílios deslocamento e instalação.
DIAS_TOLERANCIA_EMBARQUE = {"OUT": 30, "IN": 60}
CAMPOS_AUXILIO_EMBARQUE = (
    "valor_auxilio_deslocamento",
    "valor_auxilio_instalacao",
    "valor_adicional_dependente_deslocamento",
    "valor_adicional_dependente_instalacao",
)


def embarque_antecipado_sem_autorizacao(
    tipo_fluxo: str | None,
    data_inicio: date | None,
    data_embarque: date | None,
    autorizado: bool | None,
) -> int | None:
    """Dias de antecedência quando o embarque passa do limite sem autorização; senão None."""
    if not data_inicio or not data_embarque or autorizado:
        return None
    limite = DIAS_TOLERANCIA_EMBARQUE.get((tipo_fluxo or "").strip().upper())
    antecedencia = (data_inicio - data_embarque).days
    return antecedencia if limite is not None and antecedencia > limite else None


def aplicar_perda_auxilios_embarque(instancia: Any) -> float:
    """Zera os auxílios deslocamento/instalação quando há perda (4.1 B.3).

    Devolve a soma zerada (na moeda da concessão) para quem precisar abater do total.
    """
    dias = embarque_antecipado_sem_autorizacao(
        getattr(instancia, "tipo_fluxo", None),
        getattr(instancia, "data_inicio", None),
        getattr(instancia, "data_embarque", None),
        getattr(instancia, "autorizacao_embarque_antecipado", None),
    )
    instancia.perda_auxilios_embarque = dias is not None
    if dias is None:
        return 0.0
    zerado = 0.0
    for campo in CAMPOS_AUXILIO_EMBARQUE:
        valor = getattr(instancia, campo, None)
        zerado += float(valor or 0.0)
        # 0 e não None: com None o catálogo de benefícios preencheria o valor de volta.
        setattr(instancia, campo, 0.0)
    return zerado


def calcular_total_concessao_anexos_vi_vii(
    *,
    modalidade: str | None = None,
    periodos: list[Any] | None = None,
    duracao_meses: float | None = None,
    duracao_dias: int | None = None,
    valor_mensalidade: float | None = None,
    valor_auxilio_deslocamento: float | None = None,
    valor_auxilio_instalacao: float | None = None,
    valor_seguro_saude: float | None = None,
    valor_adicional_localidade: float | None = None,
    valor_adicional_dependente_mensal: float | None = None,
    valor_adicional_dependente_deslocamento: float | None = None,
    valor_adicional_dependente_instalacao: float | None = None,
    valor_adicional_dependente_seguro: float | None = None,
    taxa_conversao: float | None = None,
) -> float:
    """Calcula o total da concessão conforme Anexos VI e VII e Portarias 1/2020 e 315/2024.

    Fórmula normativa:
      total = ((mensalidade + seguro_saude + adicional_localidade
                + dep_mensal + dep_seguro) * meses
               + deslocamento + instalacao + dep_deslocamento + dep_instalacao) * taxa
    No fracionamento de PVB (F-21/F-22), mensalidades incidem apenas sobre os períodos
    de permanência (`periodos`), com conversão de dias (<=15 -> 0,5; >=16 -> 1) e
    apenas 1 auxílio deslocamento e 1 auxílio instalação.
    """
    taxa = float(taxa_conversao if taxa_conversao is not None else 1.0)
    if taxa <= 0:
        raise ValueError("Taxa de conversão cambial deve ser maior que zero.")

    if periodos and _eh_modalidade_pvb(modalidade):
        fator_meses = calcular_meses_periodos_pvb(periodos)
    elif duracao_meses is not None:
        fator_meses = float(duracao_meses)
    elif duracao_dias is not None:
        if _eh_modalidade_pvb(modalidade):
            fator_meses = converter_dias_pvb_mensalidades(int(duracao_dias))
        else:
            fator_meses = float(duracao_dias) / 30.0
    else:
        fator_meses = 1.0

    mensais = sum(
        float(v or 0.0)
        for v in (
            valor_mensalidade,
            valor_seguro_saude,
            valor_adicional_localidade,
            valor_adicional_dependente_mensal,
            valor_adicional_dependente_seguro,
        )
    )
    parcelas_unicas = sum(
        float(v or 0.0)
        for v in (
            valor_auxilio_deslocamento,
            valor_auxilio_instalacao,
            valor_adicional_dependente_deslocamento,
            valor_adicional_dependente_instalacao,
        )
    )
    return round((mensais * fator_meses + parcelas_unicas) * taxa, 2)


def _aplicar_regras_anexos_vi_vii_bolsa(instancia: Any) -> None:
    """Aplica cálculos e travas dos Anexos VI e VII (F-13, F-14, F-21, F-22) em criação e atualização."""
    mod = getattr(instancia, "modalidade", None)
    periodos = getattr(instancia, "periodos", None) or []
    if periodos:
        if len(periodos) > 3:
            raise ValueError("Fracionamento de bolsa admite no máximo 3 períodos (Edital 13.4-I).")
        if len(periodos) > 1 and mod and not _eh_modalidade_pvb(mod):
            raise ValueError(
                "Fracionamento em múltiplos períodos é permitido apenas para PROFESSOR_VISITANTE_BRASIL."
            )
        ordenados = sorted(
            periodos,
            key=lambda p: (p.inicio if hasattr(p, "inicio") else p["inicio"]),
        )
        for idx in range(1, len(ordenados)):
            prev_fim = (
                ordenados[idx - 1].fim
                if hasattr(ordenados[idx - 1], "fim")
                else ordenados[idx - 1]["fim"]
            )
            cur_ini = (
                ordenados[idx].inicio
                if hasattr(ordenados[idx], "inicio")
                else ordenados[idx]["inicio"]
            )
            if cur_ini <= prev_fim:
                raise ValueError("Períodos fracionados de PVB não podem se sobrepor.")
        if getattr(instancia, "qtd_periodos_fracionamento", None) in (None, 1):
            instancia.qtd_periodos_fracionamento = len(periodos)
        if _eh_modalidade_pvb(mod):
            meses_pvb = calcular_meses_periodos_pvb(periodos)
            if meses_pvb > 12.0:
                raise ValueError(
                    f"Soma dos períodos fracionados de PVB ({meses_pvb} meses) excede o máximo de 12 meses."
                )
            if getattr(instancia, "duracao_meses", None) is None:
                instancia.duracao_meses = meses_pvb

    aplicar_perda_auxilios_embarque(instancia)

    beneficios = (
        getattr(instancia, "valor_mensalidade", None),
        getattr(instancia, "valor_auxilio_deslocamento", None),
        getattr(instancia, "valor_auxilio_instalacao", None),
        getattr(instancia, "valor_seguro_saude", None),
        getattr(instancia, "valor_adicional_localidade", None),
        getattr(instancia, "valor_adicional_dependente_mensal", None),
        getattr(instancia, "valor_adicional_dependente_deslocamento", None),
        getattr(instancia, "valor_adicional_dependente_instalacao", None),
        getattr(instancia, "valor_adicional_dependente_seguro", None),
    )
    if any(b is not None for b in beneficios):
        instancia.valor_total_concessao = calcular_total_concessao_anexos_vi_vii(
            modalidade=mod,
            periodos=periodos,
            duracao_meses=getattr(instancia, "duracao_meses", None),
            duracao_dias=getattr(instancia, "duracao_dias", None),
            valor_mensalidade=getattr(instancia, "valor_mensalidade", None),
            valor_auxilio_deslocamento=getattr(instancia, "valor_auxilio_deslocamento", None),
            valor_auxilio_instalacao=getattr(instancia, "valor_auxilio_instalacao", None),
            valor_seguro_saude=getattr(instancia, "valor_seguro_saude", None),
            valor_adicional_localidade=getattr(instancia, "valor_adicional_localidade", None),
            valor_adicional_dependente_mensal=getattr(
                instancia, "valor_adicional_dependente_mensal", None
            ),
            valor_adicional_dependente_deslocamento=getattr(
                instancia, "valor_adicional_dependente_deslocamento", None
            ),
            valor_adicional_dependente_instalacao=getattr(
                instancia, "valor_adicional_dependente_instalacao", None
            ),
            valor_adicional_dependente_seguro=getattr(
                instancia, "valor_adicional_dependente_seguro", None
            ),
            taxa_conversao=getattr(instancia, "taxa_conversao", None),
        )

    qtd_frac = getattr(instancia, "qtd_periodos_fracionamento", None)
    if qtd_frac is not None:
        if qtd_frac < 1 or qtd_frac > 3:
            raise ValueError("Fracionamento de bolsa deve estar entre 1 e 3 períodos.")
        if qtd_frac > 1 and mod and not _eh_modalidade_pvb(mod):
            raise ValueError(
                "Fracionamento em múltiplos períodos é permitido apenas para PROFESSOR_VISITANTE_BRASIL."
            )

    dur_acum = getattr(instancia, "duracao_acumulada_meses", None)
    if dur_acum is not None and dur_acum > 36:
        raise ValueError(
            f"Duração acumulada em renovações ({dur_acum} meses) excede o limite de 36 meses."
        )

    data_ret = getattr(instancia, "data_retorno_brasil", None)
    data_fim = getattr(instancia, "data_fim", None)
    if data_ret is not None and data_fim is not None and (data_ret - data_fim).days > 60:
        raise ValueError(
            "Retorno ao Brasil excede o prazo máximo de 60 dias após o término da bolsa (Anexo XI)."
        )
    if data_ret is not None:
        from app.core.duracao_canonica import fim_intersticio

        fim_i = fim_intersticio(
            data_ret,
            getattr(instancia, "duracao_meses", None),
            getattr(instancia, "duracao_dias", None),
        )
        if fim_i is not None:
            instancia.intersticio_inicio = data_ret
            instancia.intersticio_fim = fim_i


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
    cidade_destino: str | None = Field(
        None, description="Cidade de destino (para verificação na Portaria 315/2024)"
    )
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
    nivel_curso: str | None = Field(
        None, description="mestrado | doutorado (obrigatório para pos_graduando — 4.1 A.3)"
    )
    justificativa_preterir_reserva: str | None = Field(
        None,
        description="Justificativa para indicar na 2ª janela com cadastro reserva da 1ª não chamado",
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
    janela: str | None = Field(None, description="Janela da indicação: '1_janela' ou '2_janela'")
    situacao_selecao: str | None = Field(
        None, description="Situação na seleção: 'aprovado' ou 'cadastro_reserva'"
    )
    valor_mensal: float | None = Field(None, ge=0)
    valor_mensalidade: float | None = Field(None, ge=0)
    valor_auxilio_deslocamento: float | None = Field(None, ge=0)
    valor_auxilio_instalacao: float | None = Field(None, ge=0)
    valor_seguro_saude: float | None = Field(None, ge=0)
    valor_adicional_localidade: float | None = Field(None, ge=0)
    qtd_dependentes: int = Field(0, ge=0, le=2)
    valor_adicional_dependente_mensal: float | None = Field(None, ge=0)
    valor_adicional_dependente_deslocamento: float | None = Field(None, ge=0)
    valor_adicional_dependente_instalacao: float | None = Field(None, ge=0)
    valor_adicional_dependente_seguro: float | None = Field(None, ge=0)
    is_cidade_alto_custo: bool | None = False
    moeda: str | None = Field("BRL", max_length=8)
    taxa_conversao: float | None = Field(None, gt=0)
    valor_total_concessao: float | None = Field(None, ge=0)
    qtd_periodos_fracionamento: int | None = Field(1, ge=1, le=3)
    periodos: list[BolsaPeriodoInput] | None = Field(
        None,
        description="Períodos fracionados de permanência (PVB até 3 períodos — Edital 13.4-I / F-21)",
    )
    duracao_acumulada_meses: float | None = Field(None, ge=0)
    bolsa_origem_id: UUID | None = None
    data_retorno_brasil: date | None = None
    # 4.1 B.3: embarque/chegada e autorização da CAPES para embarcar antes.
    data_embarque: date | None = None
    autorizacao_embarque_antecipado: bool | None = None
    autorizacao_embarque_arquivo_id: UUID | None = None
    perda_auxilios_embarque: bool | None = None
    data_retorno_previsto: date | None = None
    situacao_retorno: str | None = None
    intersticio_inicio: date | None = None
    intersticio_fim: date | None = None
    intersticio_adiado_ate: date | None = None
    finalidade_capacitacao: str | None = None
    declaracao_nao_acumulacao: bool | None = None
    declaracao_ausencia_parentesco: bool | None = False
    data_suspensao: date | None = None
    data_retomada: date | None = None
    motivo_suspensao: str | None = None
    edital_interno_id: UUID | None = None
    formato: str | None = Field("presencial", description="presencial, virtual ou hibrido")
    tema_id: UUID | str | None = None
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
        out = _limpar_campos_vazios_bolsa(data)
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
        if out.get("formato") is None:
            out["formato"] = "presencial"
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

    @field_validator("janela")
    @classmethod
    def normalizar_janela_bolsa(cls, v: str | None) -> str | None:
        if v is None or not str(v).strip():
            return None
        s = _sem_acentos_basico(v).replace("ª", "").replace("º", "").replace(" ", "_")
        if s in ("1_janela", "1a_janela", "1o_janela", "1", "primeira", "primeira_janela"):
            return "1_janela"
        if s in ("2_janela", "2a_janela", "2o_janela", "2", "segunda", "segunda_janela"):
            return "2_janela"
        raise ValueError("Janela inválida. Use '1_janela' ou '2_janela'.")

    @field_validator("situacao_selecao")
    @classmethod
    def normalizar_situacao_selecao_bolsa(cls, v: str | None) -> str | None:
        if v is None or not str(v).strip():
            return None
        s = _sem_acentos_basico(v).replace(" ", "_")
        if s in ("aprovado", "aprovada"):
            return "aprovado"
        if s in ("cadastro_reserva", "cadastro_de_reserva", "reserva"):
            return "cadastro_reserva"
        raise ValueError("Situação inválida. Use 'aprovado' ou 'cadastro_reserva'.")

    @field_validator("formato")
    @classmethod
    def normalizar_formato_bolsa(cls, v: str | None) -> str:
        if v is None or not str(v).strip():
            return "presencial"
        f = _sem_acentos_basico(v)
        if f not in ("presencial", "virtual", "hibrido"):
            raise ValueError("Formato inválido. Use presencial, virtual ou hibrido.")
        return f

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
    def validar_datas_e_ano(self):
        if (
            self.data_inicio is not None
            and self.data_fim is not None
            and self.data_fim < self.data_inicio
        ):
            raise ValueError("A data de fim não pode ser anterior à data de início.")
        if self.ano is None and self.data_inicio is not None:
            if 2026 <= self.data_inicio.year <= 2031:
                self.ano = self.data_inicio.year
        elif self.ano is not None and not (2026 <= self.ano <= 2031):
            raise ValueError("Ano de referência da bolsa deve estar entre 2026 e 2031.")
        return self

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
    def validar_nivel_curso_sanduiche(self):
        if isinstance(self, BolsaMobilidadeResponse):
            return self
        self.nivel_curso = validar_categoria_e_nivel_curso(
            self.modalidade,
            self.categoria_beneficiario,
            self.nivel_curso,
            rascunho=(self.status or "") == "rascunho",
        )
        return self

    @model_validator(mode="after")
    def validar_duracao_modalidade(self):
        validar_regras_duracao_bolsa(
            modalidade_norm=self.modalidade,
            duracao_meses=self.duracao_meses,
            duracao_dias=self.duracao_dias,
        )
        return self

    @model_validator(mode="after")
    def calcular_valor_total_anexos_vi_vii(self):
        _aplicar_regras_anexos_vi_vii_bolsa(self)
        return self

    @model_validator(mode="after")
    def validar_fracionamento_pvb(self):
        if (
            self.qtd_periodos_fracionamento is not None
            and self.qtd_periodos_fracionamento > 1
            and self.modalidade
            not in (
                ModalidadeBolsaEnum.PROFESSOR_VISITANTE_BRASIL.value,
                MODALIDADE_PROF_VISITANTE_IN,
            )
        ):
            raise ValueError(
                "Fracionamento em múltiplos períodos é permitido apenas para PROFESSOR_VISITANTE_BRASIL."
            )
        return self

    @model_validator(mode="after")
    def validar_renovacao_36_meses(self):
        if self.duracao_acumulada_meses is not None and self.duracao_acumulada_meses > 36:
            raise ValueError(
                f"Duração acumulada ({self.duracao_acumulada_meses} meses) excede o máximo de 36 meses."
            )
        return self

    @model_validator(mode="after")
    def calcular_intersticio(self):
        from app.core.duracao_canonica import fim_intersticio

        fim_i = fim_intersticio(self.data_retorno_brasil, self.duracao_meses, self.duracao_dias)
        if fim_i is not None:
            self.intersticio_inicio = self.data_retorno_brasil
            self.intersticio_fim = fim_i
        return self

    @model_validator(mode="after")
    def validar_retorno_60_dias(self):
        if (
            self.data_retorno_brasil is not None
            and self.data_fim is not None
            and (self.data_retorno_brasil - self.data_fim).days > 60
        ):
            raise ValueError(
                "Retorno ao Brasil excede o prazo máximo de 60 dias após o término da bolsa (Anexo XI)."
            )
        return self


class BolsaMobilidadeCreate(BolsaMobilidadeBase):
    """Payload para criação/lançamento manual de bolsa de mobilidade na execução (exige dados nominais mínimos)."""

    beneficiario_nome: str = Field(
        ...,
        min_length=2,
        description="Nome do beneficiário (obrigatório para cadastro nominal na execução)",
    )
    beneficiario_email: str | None = Field(
        None, description="E-mail do bolsista para envio do link de preenchimento em Meus dados"
    )
    beneficiario_documento: str | None = Field(
        None, description="CPF ou passaporte do bolsista indicado"
    )
    beneficiario_lattes: str | None = Field(
        None, description="URL/ID do Currículo Lattes do bolsista (opcional)"
    )
    beneficiario_orcid: str | None = Field(None, description="ORCID do bolsista (opcional)")
    justificativa_indicacao: str | None = Field(
        None, description="Justificativa acadêmica da indicação (opcional)"
    )
    anexos: list[UUID | dict[str, Any]] | None = Field(
        None, description="Anexos comprobatórios opcionais da indicação"
    )

    @model_validator(mode="before")
    @classmethod
    def normalizar_dados_indicacao(cls, data: Any):
        if not isinstance(data, dict):
            return data
        out = dict(data)
        if not out.get("justificativa_indicacao") and out.get("justificativa"):
            out["justificativa_indicacao"] = out["justificativa"]
        # Evita falha se cliente legado enviar CPF/passaporte no campo UUID beneficiario_id
        ben_id = out.get("beneficiario_id")
        if isinstance(ben_id, str) and ben_id.strip():
            try:
                UUID(ben_id.strip())
            except ValueError:
                if not out.get("beneficiario_documento"):
                    out["beneficiario_documento"] = ben_id.strip()
                out["beneficiario_id"] = None
        return out

    @model_validator(mode="after")
    def exigir_categoria_beneficiario(self):
        # Form. 9.4 / 4.1 A.3: sem categoria não há como aplicar a trava de nível do curso.
        if (self.status or "") != "rascunho" and not (self.categoria_beneficiario or "").strip():
            raise ValueError(
                "Categoria do beneficiário é obrigatória (pos_graduando, docente, pesquisador, "
                "gestor ou tecnico)."
            )
        return self

    @field_validator("beneficiario_email")
    @classmethod
    def validar_email_indicacao(cls, v: str | None) -> str | None:
        if v is None:
            return None
        limpo = v.strip().lower()
        if not limpo:
            return None
        if "@" not in limpo or "." not in limpo.split("@", 1)[-1]:
            raise ValueError("E-mail do beneficiário inválido.")
        return limpo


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
    cidade_destino: str | None = None
    com_acordo: bool | None = None
    acordo_id: UUID | None = None
    categoria_beneficiario: str | None = None
    nivel_curso: str | None = None
    justificativa_preterir_reserva: str | None = None
    ppg_id: str | None = None
    fonte_recurso: str | None = None
    data_inicio: date | None = None
    data_fim: date | None = None
    status: str | None = None
    janela: str | None = None
    situacao_selecao: str | None = None
    anexos: list[UUID | dict[str, Any]] | None = None
    valor_mensal: float | None = None
    valor_mensalidade: float | None = Field(None, ge=0)
    valor_auxilio_deslocamento: float | None = Field(None, ge=0)
    valor_auxilio_instalacao: float | None = Field(None, ge=0)
    valor_seguro_saude: float | None = Field(None, ge=0)
    valor_adicional_localidade: float | None = Field(None, ge=0)
    qtd_dependentes: int | None = Field(None, ge=0, le=2)
    valor_adicional_dependente_mensal: float | None = Field(None, ge=0)
    valor_adicional_dependente_deslocamento: float | None = Field(None, ge=0)
    valor_adicional_dependente_instalacao: float | None = Field(None, ge=0)
    valor_adicional_dependente_seguro: float | None = Field(None, ge=0)
    is_cidade_alto_custo: bool | None = None
    moeda: str | None = None
    taxa_conversao: float | None = Field(None, gt=0)
    valor_total_concessao: float | None = Field(None, ge=0)
    qtd_periodos_fracionamento: int | None = Field(None, ge=1, le=3)
    periodos: list[BolsaPeriodoInput] | None = None
    duracao_acumulada_meses: float | None = Field(None, ge=0)
    bolsa_origem_id: UUID | None = None
    data_retorno_brasil: date | None = None
    # 4.1 B.3: embarque/chegada e autorização da CAPES para embarcar antes.
    data_embarque: date | None = None
    autorizacao_embarque_antecipado: bool | None = None
    autorizacao_embarque_arquivo_id: UUID | None = None
    perda_auxilios_embarque: bool | None = None  # calculado (4.1 B.3); o service recalcula
    data_retorno_previsto: date | None = None
    situacao_retorno: str | None = None
    intersticio_inicio: date | None = None
    intersticio_fim: date | None = None
    intersticio_adiado_ate: date | None = None
    finalidade_capacitacao: str | None = None
    declaracao_nao_acumulacao: bool | None = None
    declaracao_ausencia_parentesco: bool | None = False
    data_suspensao: date | None = None
    data_retomada: date | None = None
    motivo_suspensao: str | None = None
    edital_interno_id: UUID | None = None
    formato: str | None = None
    tema_id: UUID | str | None = None
    projeto_id: str | None = None
    ano: int | None = Field(None, ge=2020, le=2040)
    arquivo_id: UUID | None = None
    origem_registro: Literal["SISTEMA_PEDIDOS", "MANUAL_EXTERNO"] | None = None

    @model_validator(mode="before")
    @classmethod
    def mapear_aliases_frontend(cls, data: Any):
        if not isinstance(data, dict):
            return data
        out = _limpar_campos_vazios_bolsa(data)
        if not out.get("instituicao_id"):
            if out.get("ies"):
                out["instituicao_id"] = out["ies"]
            elif out.get("nivel_alocacao"):
                out["instituicao_id"] = out["nivel_alocacao"]
        if not out.get("beneficiario_nome") and out.get("beneficiario"):
            out["beneficiario_nome"] = out["beneficiario"]
        if not out.get("modalidade") and out.get("tipo"):
            out["modalidade"] = out["tipo"]
        if not out.get("tipo_fluxo"):
            bruto_fluxo_raw = out.get("sentido") or out.get("ambito")
            if bruto_fluxo_raw:
                bruto_fluxo = str(bruto_fluxo_raw).strip().upper()
                if bruto_fluxo in ("IN", "VINDO", "ENTRADA", "NO_BRASIL", "BRASIL"):
                    out["tipo_fluxo"] = "IN"
                else:
                    out["tipo_fluxo"] = "OUT"
        if not out.get("pais_destino") and (out.get("pais") or out.get("destino")):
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

    @field_validator("janela")
    @classmethod
    def normalizar_janela_upd(cls, v: str | None) -> str | None:
        return BolsaMobilidadeBase.normalizar_janela_bolsa(v)

    @field_validator("situacao_selecao")
    @classmethod
    def normalizar_situacao_selecao_upd(cls, v: str | None) -> str | None:
        return BolsaMobilidadeBase.normalizar_situacao_selecao_bolsa(v)

    @field_validator("formato")
    @classmethod
    def normalizar_formato_upd(cls, v: str | None) -> str | None:
        if v is None:
            return None
        f = _sem_acentos_basico(v)
        if f not in ("presencial", "virtual", "hibrido"):
            raise ValueError("Formato inválido. Use presencial, virtual ou hibrido.")
        return f

    @field_validator("modalidade")
    @classmethod
    def normalizar_mod_upd(cls, v: str | None) -> str | None:
        if v is None:
            return None
        return normalizar_modalidade_bolsa(v)

    @model_validator(mode="after")
    def validar_datas_e_duracao_update(self):
        if (
            self.data_inicio is not None
            and self.data_fim is not None
            and self.data_fim < self.data_inicio
        ):
            raise ValueError("A data de fim não pode ser anterior à data de início.")
        if self.ano is not None and not (2026 <= self.ano <= 2031):
            raise ValueError("Ano de referência da bolsa deve estar entre 2026 e 2031.")
        if self.modalidade is not None and (
            self.duracao_meses is not None or self.duracao_dias is not None
        ):
            validar_regras_duracao_bolsa(
                modalidade_norm=self.modalidade,
                duracao_meses=self.duracao_meses,
                duracao_dias=self.duracao_dias,
            )
        _aplicar_regras_anexos_vi_vii_bolsa(self)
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
    periodos: list[BolsaPeriodoResponse] = Field(default_factory=list)
    divergencias_catalogo: list[dict[str, Any]] = Field(default_factory=list)
    alerta_renovacao: str | None = None
    intersticio_prazo_limite: date | None = None
    duracao_dias_corridos: int | None = None
    duracao_mensalidades: float | None = None
    prazo_pc_chegada: date | None = None
    prazo_pc_retorno: date | None = None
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
    por_instituicao: dict[str, int] = Field(default_factory=dict)


# ── 3. Missões de Trabalho Internacionais ─────────────────────────────────────


_TETO_DIARIA_PORTARIA_132: dict[str, float] = {
    "A": 180.0,
    "B": 260.0,
    "C": 310.0,
    "D": 370.0,
}


# 4.1 C.2: passagens só em classe econômica com tarifa promocional.
CLASSES_TARIFARIAS = ("economica_promocional", "economica_cheia", "executiva", "primeira")
CLASSES_TARIFARIAS_PERMITIDAS = ("economica_promocional",)


def _validar_regras_bol_004_missao(instancia: Any) -> None:
    """Validações da Portaria 132/2016 e Manual AUXPE 3.1 (BOL-004) em MissaoTrabalho."""
    nacional = getattr(instancia, "ambito", "internacional") == "nacional"
    fluxo = (
        "" if nacional else (getattr(instancia, "tipo_fluxo", None) or "OUT").strip().upper()
    )
    pais_dest = getattr(instancia, "pais_destino", None)
    pais_orig = getattr(instancia, "pais_origem", None)
    fonte = (getattr(instancia, "fonte_recurso", None) or "").strip().lower()

    if (
        fluxo == "OUT"
        and pais_dest is not None
        and pais_dest.strip().lower() in ("brasil", "brazil")
        and fonte in ("", "capes")
    ):
        raise ValueError("Missão nacional com recurso CAPES é vedada (Manual AUXPE Seção 3.1).")
    if fluxo == "IN" and (not pais_orig or not pais_orig.strip()):
        raise ValueError("Missão de entrada (tipo_fluxo='IN') exige 'pais_origem'.")

    grupo = getattr(instancia, "grupo_pais_portaria_132", None)
    valor_diaria = getattr(instancia, "valor_diaria_unitario", None)
    if fluxo == "IN":
        # 4.1 C.2: estrangeiro no Brasil recebe diária pelo Grupo B da Portaria 132/2016.
        if grupo is not None and grupo.strip().upper() != "B":
            raise ValueError(
                "Missão de entrada (tipo_fluxo='IN', estrangeiro no Brasil) usa a diária do "
                "Grupo B da Portaria 132/2016 (4.1 C.2)."
            )
        grupo = "B"
        instancia.grupo_pais_portaria_132 = "B"
    if grupo is not None:
        g_norm = grupo.strip().upper()
        if g_norm not in _TETO_DIARIA_PORTARIA_132:
            raise ValueError(
                f"Grupo de país '{grupo}' inválido pela Portaria 132/2016. Use A, B, C ou D."
            )
        instancia.grupo_pais_portaria_132 = g_norm
        if valor_diaria is not None and valor_diaria > _TETO_DIARIA_PORTARIA_132[g_norm]:
            raise ValueError(
                f"Valor unitário de diária ({valor_diaria}) excede o teto do Grupo {g_norm} "
                f"({_TETO_DIARIA_PORTARIA_132[g_norm]} USD, Portaria 132/2016 Anexo I)."
            )

    classe = getattr(instancia, "classe_tarifaria", None)
    if classe is not None and str(classe).strip().lower() not in CLASSES_TARIFARIAS_PERMITIDAS:
        raise ValueError(
            "Passagens restritas à classe econômica com tarifa promocional (4.1 C.2 / Manual "
            f"AUXPE); recebido '{classe}'."
        )

    if getattr(instancia, "recebe_diaria_outra_fonte", False):
        raise ValueError(
            "É vedado o pagamento de diárias quando o beneficiário já recebe diária por outra fonte "
            "(Portaria 132/2016 Art. 1º §1º e §2º)."
        )

    if (
        not isinstance(instancia, MissaoTrabalhoResponse)
        and getattr(instancia, "declaracao_ausencia_parentesco", None) is False
    ):
        raise ValueError(
            "Declaração de ausência de parentesco é obrigatória em missões de trabalho (Decreto 7.203/2010)."
        )


class MissaoTrabalhoBase(BaseModel):
    """Missão de trabalho internacional com trava estrita de duração e nível de alocação."""

    titulo: str = Field(
        ..., min_length=3, max_length=255, description="Título da missão internacional"
    )
    descricao: str | None = Field(None, description="Objetivos e atividades da missão")
    membro_nome: str | None = Field(None, description="Nome do docente/pesquisador participante")
    ambito: Literal["internacional", "nacional"] = Field(
        "internacional", description="Âmbito da missão (Formulário 5.5)"
    )
    uf: str | None = Field(None, max_length=2, description="UF (obrigatória em missão nacional)")
    municipio: str | None = Field(
        None, max_length=120, description="Município (obrigatório em missão nacional)"
    )
    pais_destino: str | None = Field(
        None, min_length=2, max_length=128, description="País estrangeiro de destino (internacional)"
    )
    continente: str | None = Field(None, description="Derivado automaticamente de pais_destino")
    is_brics: bool | None = Field(None, description="Derivado automaticamente de pais_destino")
    duracao_dias: int = Field(
        ...,
        description="Duração da missão em dias (estritamente de 7 a 20 dias conforme Edital 13.2 e Manual AUXPE 3.1)",
    )
    auxilio_deslocamento: bool = Field(False, description="Concessão de auxílio deslocamento")
    seguro_viagem: bool = Field(False, description="Contratação de seguro de viagem internacional")
    instituicao_id: str | None = Field(None, description="Vínculo com Comitê Gestor / Instituição")
    tema_id: UUID | str | None = Field(None, description="Vínculo com Tema Estratégico")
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
    classe_tarifaria: str | None = Field(
        None, description="Classe/tarifa da passagem: só 'economica_promocional' (4.1 C.2)"
    )
    valor_diarias: float | None = Field(None, ge=0, description="Valor total de diárias (R$)")
    valor_seguro: float | None = Field(None, ge=0, description="Valor do seguro viagem (R$)")
    diarias_equivalentes_auxpe: float | None = Field(
        None, description="Diárias equivalentes pela regra AUXPE (meia diária na ida e na volta)"
    )
    ano: int | None = Field(None, ge=2020, le=2040, description="Ano de referência da missão")
    arquivo_id: UUID | None = Field(None, description="ID do documento comprobatório (PDF)")
    tipo_fluxo: str | None = Field(
        None, description="Sentido da missão: 'OUT' (padrão no internacional) ou 'IN'; vazio no nacional"
    )
    pais_origem: str | None = Field(None, description="País de origem (para missões IN)")
    grupo_pais_portaria_132: str | None = Field(
        None, description="Grupo do país na Portaria 132/2016: A, B, C ou D"
    )
    valor_diaria_unitario: float | None = Field(None, ge=0)
    moeda_diaria: str | None = Field(None, max_length=8)
    qtd_diarias: float | None = Field(None, ge=0)
    fonte_recurso: str | None = Field(
        None, description="capes, fap, contrapartida_ies, internacional, outra"
    )
    recebe_diaria_outra_fonte: bool = Field(
        False, description="Vedado pela Portaria 132/2016 Art. 1º §1º e §2º"
    )
    membro_comite_id: UUID | None = None
    afastamento_arquivo_id: UUID | None = Field(
        None, description="Portaria/ato formal de afastamento (obrigatório para capes)"
    )
    seguro_cortesia: bool = Field(False, description="Seguro-cortesia é vedado; deve ser False")
    taxa_conversao_bc: float | None = Field(
        None, gt=0, description="Taxa de conversão Banco Central / BB"
    )
    data_pagamento_diaria: date | None = None
    formato: Literal["presencial", "virtual", "hibrido"] = Field(
        "presencial", description="Formato da missão: presencial, virtual ou hibrido"
    )
    beneficiario_id: UUID | None = None
    declaracao_ausencia_parentesco: bool | None = None
    origem_registro: Literal["SISTEMA_PEDIDOS", "MANUAL_EXTERNO"] = Field(
        "MANUAL_EXTERNO",
        description="Origem do registro: 'SISTEMA_PEDIDOS' (fluxo automático) ou 'MANUAL_EXTERNO' (lançamento excepcional)",
    )

    @model_validator(mode="after")
    def validar_seguro_cortesia_f06(self):
        if self.seguro_cortesia:
            raise ValueError(
                "Seguro-viagem cortesia é vedado pela CAPES (seguro_cortesia deve ser false)."
            )
        return self

    @model_validator(mode="after")
    def validar_ambito_e_duracao(self):
        """Âmbito define quais campos/travas valem (Formulário 5.5; 4.1 C.2)."""
        if self.ambito == "internacional":
            if not (self.pais_destino or "").strip():
                raise ValueError("Missão internacional exige 'pais_destino'.")
            if not (self.tipo_fluxo or "").strip():
                self.tipo_fluxo = "OUT"
            if self.duracao_dias < 7 or self.duracao_dias > 20:
                raise ValueError(
                    f"A duração da missão internacional deve ser estritamente entre 7 e 20 dias (Edital 13.2 e Manual AUXPE 3.1). Informado: {self.duracao_dias} dias."
                )
        else:
            if not (self.uf or "").strip() or not (self.municipio or "").strip():
                raise ValueError("Missão nacional exige 'uf' e 'municipio'.")
            if self.duracao_dias < 1:
                raise ValueError("A duração da missão deve ser de pelo menos 1 dia.")
            self.uf = self.uf.strip().upper()
            self.tipo_fluxo = None
            self.pais_destino = None
            self.pais_origem = None
        return self

    @model_validator(mode="after")
    def derivar_continente_brics(self):
        if self.ambito == "nacional" or not self.pais_destino:
            self.continente = None
            self.is_brics = False
            return self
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
        _validar_regras_bol_004_missao(self)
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

    @model_validator(mode="after")
    def validar_grupo_pais_e_teto_diaria(self):
        _validar_regras_bol_004_missao(self)
        return self

    @model_validator(mode="after")
    def vedar_missao_nacional_com_recurso_capes(self):
        fonte = (self.fonte_recurso or "").strip().lower()
        pais = (self.pais_destino or "").strip().lower()
        if self.ambito == "nacional" and fonte in ("", "capes"):
            raise ValueError(
                "Missão nacional não pode ser custeada com recurso CAPES; informe a fonte "
                "(FAP, contrapartida da IES ou outra) — Edital 13.1.1/13.1.2."
            )
        if self.ambito == "internacional" and pais in ("brasil", "brazil") and fonte in ("", "capes"):
            raise ValueError("Missão nacional com recurso CAPES é vedada (Manual AUXPE Seção 3.1).")
        return self

    @model_validator(mode="after")
    def validar_beneficiario_e_membro_comite(self):
        if (
            not isinstance(self, MissaoTrabalhoResponse)
            and self.declaracao_ausencia_parentesco is False
        ):
            raise ValueError(
                "Declaração de ausência de parentesco é obrigatória em missões de trabalho (Decreto 7.203/2010)."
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
    ambito: Literal["internacional", "nacional"] | None = None
    uf: str | None = Field(None, max_length=2)
    municipio: str | None = Field(None, max_length=120)
    pais_destino: str | None = None
    pais_origem: str | None = None
    tipo_fluxo: str | None = None
    grupo_pais_portaria_132: str | None = None
    classe_tarifaria: str | None = None
    valor_diaria_unitario: float | None = Field(None, ge=0)
    moeda_diaria: str | None = None
    qtd_diarias: float | None = Field(None, ge=0)
    fonte_recurso: str | None = None
    recebe_diaria_outra_fonte: bool | None = None
    membro_comite_id: UUID | None = None
    beneficiario_id: UUID | None = None
    declaracao_ausencia_parentesco: bool | None = None
    duracao_dias: int | None = None
    auxilio_deslocamento: bool | None = None
    seguro_viagem: bool | None = None
    instituicao_id: str | None = None
    tema_id: UUID | str | None = None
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
    afastamento_arquivo_id: UUID | None = None
    seguro_cortesia: bool | None = None
    taxa_conversao_bc: float | None = Field(None, gt=0)
    data_pagamento_diaria: date | None = None
    continente: str | None = None
    formato: Literal["presencial", "virtual", "hibrido"] | None = None
    origem_registro: Literal["SISTEMA_PEDIDOS", "MANUAL_EXTERNO"] | None = None

    @model_validator(mode="after")
    def validar_duracao_missao_upd(self):
        # Sem o âmbito no payload parcial, a checagem final ocorre no serviço (registro completo).
        if self.duracao_dias is not None and self.ambito == "internacional":
            if self.duracao_dias < 7 or self.duracao_dias > 20:
                raise ValueError(
                    f"A duração da missão internacional deve ser estritamente entre 7 e 20 dias. Informado: {self.duracao_dias} dias."
                )
        return self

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
        _validar_regras_bol_004_missao(self)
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
    por_instituicao: dict[str, int] = Field(default_factory=dict)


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


def _validar_requisitos_edital_item_16(instancia: Any) -> None:
    """Valida requisitos de transparência, mérito e recurso do item 16.1 do Edital nº 13/2025."""
    vagas = getattr(instancia, "vagas", None)
    if vagas is not None and vagas < 0:
        raise ValueError("A quantidade de vagas/cotas não pode ser negativa.")
    dt_pub = getattr(instancia, "data_publicacao", None)
    dt_res = getattr(instancia, "data_resultado", None)
    if dt_pub is not None and dt_res is not None and dt_res < dt_pub:
        raise ValueError("A data de resultado não pode ser anterior à data de publicação.")
    prazo = getattr(instancia, "prazo_recurso_dias", None)
    if prazo is not None and prazo <= 0:
        raise ValueError(
            "Prazo para interposição de recurso administrativo deve ser positivo (item 16.1 IV)."
        )
    dt_lim = getattr(instancia, "data_limite_recurso", None)
    if dt_pub is not None and dt_lim is not None and dt_lim < dt_pub:
        raise ValueError("A data limite para recurso não pode ser anterior à data de publicação.")
    dt_resp = getattr(instancia, "data_resposta_recursos", None)
    if dt_lim is not None and dt_resp is not None and dt_resp < dt_lim:
        raise ValueError(
            "Data de resposta aos recursos não pode ser anterior ao prazo limite de recurso."
        )
    qtd_rec = getattr(instancia, "qtd_recursos_interpostos", None)
    if qtd_rec is not None and qtd_rec < 0:
        raise ValueError("Quantidade de recursos interpostos não pode ser negativa.")


FLUXOS_EDITAL_VALIDOS = {"IN", "OUT", "AMBOS"}


def _normalizar_lista_meios(v: Any) -> list[str] | None:
    if v is None:
        return None
    if isinstance(v, str):
        itens = [s.strip() for s in v.split(",") if s.strip()]
        return itens or None
    if isinstance(v, list):
        itens = [str(s).strip() for s in v if str(s).strip()]
        return itens or None
    return v


def _normalizar_publico_alvo_edital(v: Any) -> str | None:
    if v is None:
        return None
    if isinstance(v, list):
        itens = [str(s).strip() for s in v if str(s).strip()]
        return ", ".join(itens) if itens else None
    if isinstance(v, str):
        s = v.strip()
        return s or None
    return str(v)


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
    tema_id: UUID | str | None = None
    ano: int | None = None
    arquivo_id: UUID | None = None
    criterios_merito: str | None = None
    criterios_inelegibilidade: str | None = None
    prazo_recurso_dias: int | None = None
    data_limite_recurso: date | None = None
    qtd_recursos_interpostos: int | None = None
    data_resposta_recursos: date | None = None
    arquivo_decisao_recursos_id: UUID | None = None
    meios_divulgacao: list[str] | None = None
    declaracao_lei_15124: bool | None = None
    comissao_avaliacao: list[dict[str, Any] | str] | None = Field(
        None, description="Comissão de avaliação: [{nome, email}] (Edital 17.6 / item 2.3)"
    )

    model_config = ConfigDict(extra="ignore")

    @field_validator(
        "ies_emissora",
        "numero",
        "tipo_fluxo",
        "publico_alvo",
        "vagas",
        "data_publicacao",
        "data_resultado",
        "link",
        "tema_id",
        "ano",
        "arquivo_id",
        "criterios_merito",
        "criterios_inelegibilidade",
        "prazo_recurso_dias",
        "data_limite_recurso",
        "qtd_recursos_interpostos",
        "data_resposta_recursos",
        "arquivo_decisao_recursos_id",
        mode="before",
    )
    @classmethod
    def _vazio_para_none(cls, v):
        if isinstance(v, str):
            s = v.strip()
            return s or None
        return v

    @field_validator("publico_alvo", mode="before")
    @classmethod
    def _normalizar_publico_alvo(cls, v):
        return _normalizar_publico_alvo_edital(v)

    @field_validator("tipo_fluxo")
    @classmethod
    def _normalizar_fluxo_edital(cls, v: str | None) -> str | None:
        if v is None:
            return None
        up = v.strip().upper()
        if up in FLUXOS_EDITAL_VALIDOS:
            return up
        raise ValueError("Sentido do fluxo inválido. Permitidos: IN, OUT, AMBOS.")

    @field_validator("meios_divulgacao", mode="before")
    @classmethod
    def _normalizar_meios(cls, v):
        return _normalizar_lista_meios(v)

    @model_validator(mode="after")
    def validar_requisitos_item_16(self):
        _validar_requisitos_edital_item_16(self)
        return self


class EditalInternoCreate(EditalInternoBase):
    @model_validator(mode="after")
    def exigir_declaracao_lei_15124(self):
        if self.declaracao_lei_15124 is False:
            raise ValueError(
                "É obrigatória a conformidade com a vedação de discriminação por gestação, parto, "
                "nascimento, adoção ou guarda judicial (item 16.2; Lei nº 15.124/2025)."
            )
        return self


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
    tema_id: UUID | str | None = None
    ano: int | None = None
    arquivo_id: UUID | None = None
    criterios_merito: str | None = None
    criterios_inelegibilidade: str | None = None
    prazo_recurso_dias: int | None = None
    data_limite_recurso: date | None = None
    qtd_recursos_interpostos: int | None = None
    data_resposta_recursos: date | None = None
    arquivo_decisao_recursos_id: UUID | None = None
    meios_divulgacao: list[str] | None = None
    declaracao_lei_15124: bool | None = None
    comissao_avaliacao: list[dict[str, Any] | str] | None = Field(
        None, description="Comissão de avaliação: [{nome, email}] (Edital 17.6 / item 2.3)"
    )

    model_config = ConfigDict(extra="ignore")

    @field_validator(
        "ies_emissora",
        "numero",
        "titulo",
        "tipo_fluxo",
        "publico_alvo",
        "vagas",
        "data_publicacao",
        "data_resultado",
        "link",
        "tema_id",
        "ano",
        "arquivo_id",
        "criterios_merito",
        "criterios_inelegibilidade",
        "prazo_recurso_dias",
        "data_limite_recurso",
        "qtd_recursos_interpostos",
        "data_resposta_recursos",
        "arquivo_decisao_recursos_id",
        mode="before",
    )
    @classmethod
    def _vazio_para_none_upd(cls, v):
        if isinstance(v, str):
            s = v.strip()
            return s or None
        return v

    @field_validator("publico_alvo", mode="before")
    @classmethod
    def _normalizar_publico_alvo_upd(cls, v):
        return _normalizar_publico_alvo_edital(v)

    @field_validator("tipo_fluxo")
    @classmethod
    def _normalizar_fluxo_edital_upd(cls, v: str | None) -> str | None:
        if v is None:
            return None
        up = v.strip().upper()
        if up in FLUXOS_EDITAL_VALIDOS:
            return up
        raise ValueError("Sentido do fluxo inválido. Permitidos: IN, OUT, AMBOS.")

    @field_validator("meios_divulgacao", mode="before")
    @classmethod
    def _normalizar_meios_upd(cls, v):
        return _normalizar_lista_meios(v)

    @model_validator(mode="after")
    def validar_requisitos_item_16(self):
        _validar_requisitos_edital_item_16(self)
        if self.declaracao_lei_15124 is False:
            raise ValueError("É obrigatória a conformidade com a Lei nº 15.124/2025 (item 16.2).")
        return self


class EditalInternoResponse(EditalInternoBase):
    id: UUID
    rede_id: str
    criado_em: datetime | None = None
    atualizado_em: datetime | None = None

    model_config = ConfigDict(from_attributes=True)
