# -*- coding: utf-8 -*-
"""
diagnostico.py — Schemas Pydantic para Diagnóstico por IES e Governança institucional.
"""

import re
from datetime import date
from enum import Enum, StrEnum
from typing import Any
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field, field_validator, model_validator


class RegiaoBrasilEnum(StrEnum):
    """Regiões geográficas oficiais do Brasil (IBGE)."""

    NORTE = "NORTE"
    NORDESTE = "NORDESTE"
    CENTRO_OESTE = "CENTRO_OESTE"
    SUDESTE = "SUDESTE"
    SUL = "SUL"


_UF_PARA_REGIAO: dict[str, RegiaoBrasilEnum] = {
    "AC": RegiaoBrasilEnum.NORTE,
    "AL": RegiaoBrasilEnum.NORDESTE,
    "AM": RegiaoBrasilEnum.NORTE,
    "AP": RegiaoBrasilEnum.NORTE,
    "BA": RegiaoBrasilEnum.NORDESTE,
    "CE": RegiaoBrasilEnum.NORDESTE,
    "DF": RegiaoBrasilEnum.CENTRO_OESTE,
    "ES": RegiaoBrasilEnum.SUDESTE,
    "GO": RegiaoBrasilEnum.CENTRO_OESTE,
    "MA": RegiaoBrasilEnum.NORDESTE,
    "MG": RegiaoBrasilEnum.SUDESTE,
    "MS": RegiaoBrasilEnum.CENTRO_OESTE,
    "MT": RegiaoBrasilEnum.CENTRO_OESTE,
    "PA": RegiaoBrasilEnum.NORTE,
    "PB": RegiaoBrasilEnum.NORDESTE,
    "PE": RegiaoBrasilEnum.NORDESTE,
    "PI": RegiaoBrasilEnum.NORDESTE,
    "PR": RegiaoBrasilEnum.SUL,
    "RJ": RegiaoBrasilEnum.SUDESTE,
    "RN": RegiaoBrasilEnum.NORDESTE,
    "RO": RegiaoBrasilEnum.NORTE,
    "RR": RegiaoBrasilEnum.NORTE,
    "RS": RegiaoBrasilEnum.SUL,
    "SC": RegiaoBrasilEnum.SUL,
    "SE": RegiaoBrasilEnum.NORDESTE,
    "SP": RegiaoBrasilEnum.SUDESTE,
    "TO": RegiaoBrasilEnum.NORTE,
}

_REGIOES_PRIORITARIAS = frozenset(
    {
        RegiaoBrasilEnum.NORTE.value,
        RegiaoBrasilEnum.NORDESTE.value,
        RegiaoBrasilEnum.CENTRO_OESTE.value,
    }
)


def _resolver_regiao_por_uf(uf: str | None) -> RegiaoBrasilEnum | None:
    if not uf:
        return None
    uf_norm = uf.strip().upper()
    if uf_norm not in _UF_PARA_REGIAO:
        raise ValueError(f"UF '{uf}' inválida para derivação de macrorregião IBGE.")
    return _UF_PARA_REGIAO[uf_norm]


def validar_composicao_rede(instituicoes: list[Any]) -> dict[str, Any]:
    """Valida composição da rede conforme itens 4.1, 4.2, 4.3 e 4.5 do Edital nº 13/2025."""
    qtd = len(instituicoes)
    if qtd < 4 or qtd > 6:
        raise ValueError(
            f"A rede deve possuir entre 4 e 6 IES/IP (1 coordenadora e 3 a 5 associadas). Informadas: {qtd}."
        )

    coordenadoras = 0
    regioes: set[str] = set()
    for item in instituicoes:
        if isinstance(item, dict):
            is_coord = (
                bool(item.get("is_coordenadora"))
                or str(item.get("papel") or "").strip().lower() == "coordenadora"
            )
            reg = item.get("regiao")
            uf_ref = item.get("uf_sede") or item.get("uf")
        else:
            is_coord = (
                bool(getattr(item, "is_coordenadora", None))
                or str(getattr(item, "papel", None) or "").strip().lower() == "coordenadora"
            )
            reg = getattr(item, "regiao", None)
            uf_ref = getattr(item, "uf_sede", None) or getattr(item, "uf", None)

        if is_coord:
            coordenadoras += 1

        if reg is None:
            reg_enum = _resolver_regiao_por_uf(uf_ref)
            reg = reg_enum.value if reg_enum else None
        elif isinstance(reg, Enum):
            reg = reg.value
        else:
            reg = str(reg).strip().upper()

        if reg:
            regioes.add(reg)

    if coordenadoras != 1:
        raise ValueError(
            f"A rede deve possuir exatamente 1 IES/IP coordenadora. Encontradas: {coordenadoras}."
        )

    regioes_minimas = 3 if qtd == 4 else 4
    if len(regioes) < regioes_minimas:
        raise ValueError(
            f"Rede com {qtd} IES exige pelo menos {regioes_minimas} regiões distintas (item 4.2). "
            f"Regiões informadas: {len(regioes)} ({', '.join(sorted(regioes))})."
        )

    if not (regioes & _REGIOES_PRIORITARIAS):
        raise ValueError(
            "É obrigatória a inclusão de pelo menos uma instituição das regiões Norte, Nordeste ou Centro-Oeste (item 4.5)."
        )

    return {
        "qtd_ies": qtd,
        "qtd_coordenadoras": coordenadoras,
        "regioes_distintas": sorted(regioes),
        "regioes_minimas_exigidas": regioes_minimas,
        "possui_n_ne_co": True,
        "atende_regra": True,
    }


# ── Diagnóstico IES ────────────────────────────────────────────────────────


def _limpar_cnpj(v: str | None) -> str | None:
    if v is None:
        return None
    digitos = re.sub(r"\D", "", str(v))
    return digitos[:14] if digitos else None


def _mapear_aliases_diagnostico(data: Any) -> Any:
    if not isinstance(data, dict):
        return data
    out = dict(data)
    if not out.get("dirigente_nome") and out.get("dirigente_maximo"):
        out["dirigente_nome"] = out.get("dirigente_maximo")
    if out.get("uf_sede"):
        out["uf_sede"] = str(out["uf_sede"]).strip().upper()[:2] or None
        if not out.get("uf"):
            out["uf"] = out["uf_sede"]
    if out.get("uf"):
        out["uf"] = str(out["uf"]).strip().upper()[:2] or None
    if out.get("municipio_sede") and not out.get("municipio"):
        out["municipio"] = out["municipio_sede"]
    return out


class DiagnosticoIesBase(BaseModel):
    """Atributos do diagnóstico inicial por IES."""

    papel: str | None = Field(None, description="'coordenadora' ou 'associada'")
    is_coordenadora: bool | None = Field(
        False, description="Diferencia a Instituição Coordenadora (True) das Associadas (False)"
    )
    possui_centro_idiomas: bool | None = Field(
        False, description="Indica se a instituição possui Centro de Idiomas ativo"
    )
    possui_unidade_relacoes_internacionais: bool | None = Field(
        False,
        description="Indica se a instituição possui Unidade/Secretaria de Relações Internacionais",
    )
    municipio: str | None = None
    uf: str | None = Field(None, max_length=2)
    uf_sede: str | None = Field(None, max_length=2)
    municipio_sede: str | None = None
    regiao: RegiaoBrasilEnum | str | None = None
    status: str | None = Field(None, description="'rascunho', 'enviado', 'validado'")
    base: list[int] | None = Field(None, description="Notas CAPES base dos PPGs")
    atual: list[int] | None = Field(None, description="Notas CAPES atuais dos PPGs")
    cnpj: str | None = Field(None, max_length=14)
    endereco_sede: str | None = None
    natureza_juridica: str | None = None
    nome_completo: str | None = None
    dirigente_nome: str | None = None
    dirigente_cargo: str | None = None
    dirigente_inicio_mandato: date | None = None
    instrumento_repasse: dict[str, Any] | None = None
    outras_iniciativas: str | None = None
    periodos_apurados: list[str] | None = None
    ppgs: list[dict[str, Any]] | None = None
    ppgs_temas: list[dict[str, Any]] | None = None

    @model_validator(mode="before")
    @classmethod
    def preparar_aliases(cls, data: Any) -> Any:
        return _mapear_aliases_diagnostico(data)

    @field_validator("cnpj", mode="before")
    @classmethod
    def normalizar_cnpj(cls, v: Any) -> str | None:
        return _limpar_cnpj(v)

    @model_validator(mode="after")
    def derivar_regiao_de_uf(self):
        uf_ref = self.uf_sede or self.uf
        if uf_ref:
            reg_derivada = _resolver_regiao_por_uf(uf_ref)
            if reg_derivada:
                self.regiao = reg_derivada.value
        return self


class DiagnosticoIesCreate(DiagnosticoIesBase):
    """Payload para criação/submissão do diagnóstico de uma IES."""

    ies: str = Field(..., description="Sigla da IES (ex: 'UFG')")


class DiagnosticoIesUpdate(BaseModel):
    """Campos permitidos para atualização parcial do diagnóstico."""

    papel: str | None = None
    is_coordenadora: bool | None = None
    possui_centro_idiomas: bool | None = None
    possui_unidade_relacoes_internacionais: bool | None = None
    municipio: str | None = None
    uf: str | None = Field(None, max_length=2)
    uf_sede: str | None = Field(None, max_length=2)
    municipio_sede: str | None = None
    regiao: RegiaoBrasilEnum | str | None = None
    status: str | None = None
    base: list[int] | None = None
    atual: list[int] | None = None
    cnpj: str | None = Field(None, max_length=14)
    endereco_sede: str | None = None
    natureza_juridica: str | None = None
    nome_completo: str | None = None
    dirigente_nome: str | None = None
    dirigente_cargo: str | None = None
    dirigente_inicio_mandato: date | None = None
    instrumento_repasse: dict[str, Any] | None = None
    outras_iniciativas: str | None = None
    periodos_apurados: list[str] | None = None
    ppgs: list[dict[str, Any]] | None = None
    ppgs_temas: list[dict[str, Any]] | None = None

    @model_validator(mode="before")
    @classmethod
    def preparar_aliases(cls, data: Any) -> Any:
        return _mapear_aliases_diagnostico(data)

    @field_validator("cnpj", mode="before")
    @classmethod
    def normalizar_cnpj(cls, v: Any) -> str | None:
        return _limpar_cnpj(v)

    @model_validator(mode="after")
    def derivar_regiao_de_uf(self):
        uf_ref = self.uf_sede or self.uf
        if uf_ref:
            reg_derivada = _resolver_regiao_por_uf(uf_ref)
            if reg_derivada:
                self.regiao = reg_derivada.value
        return self


class ComposicaoRedePayload(BaseModel):
    """Payload para validação da composição integral da rede (itens 4.1, 4.2, 4.3, 4.5)."""

    instituicoes: list[DiagnosticoIesBase | dict[str, Any]]

    @model_validator(mode="after")
    def validar_composicao_rede(self):
        validar_composicao_rede(self.instituicoes)
        return self


class DiagnosticoIesResponse(DiagnosticoIesBase):
    """Retorno completo do diagnóstico da IES."""

    ies: str
    rede_id: str
    data_envio: date | None = None

    model_config = ConfigDict(from_attributes=True)


# ── Governança IES ─────────────────────────────────────────────────────────


def _arquivos_governanca_com_id(data: dict) -> dict:
    """Aceita os nomes antigos do formulário (`unidade_ri_arquivo`...) como `..._arquivo_id`.

    Sem isso o PDF enviado era descartado em silêncio (os modelos ignoram campos extras).
    """
    for base in ("unidade_ri_arquivo", "centro_linguistico_arquivo", "recursos_arquivo"):
        if data.get(base) and not data.get(base + "_id"):
            data = dict(data)
            data[base + "_id"] = data[base]
    return data


class GovernancaIesBase(BaseModel):
    """Atributos de governança e infraestrutura de uma IES por ano."""

    ano: int = Field(..., ge=2000, description="Ano de referência")
    unidade_ri: str | None = None
    centro_linguistico: str | None = None
    recursos: list[str] | None = None
    recursos_descricao: str | None = None
    sem_recursos: bool | None = Field(False)
    ppgs_nota_3: int | None = Field(0, ge=0)
    ppgs_nota_4: int | None = Field(0, ge=0)
    ppgs_nota_5: int | None = Field(0, ge=0)
    ppgs_nota_6: int | None = Field(0, ge=0)
    ppgs_nota_7: int | None = Field(0, ge=0)
    observacoes: str | None = None
    unidade_ri_arquivo_id: UUID | None = None
    centro_linguistico_arquivo_id: UUID | None = None
    recursos_arquivo_id: UUID | None = None

    @model_validator(mode="before")
    @classmethod
    def normalizar_ppgs_vazios(cls, data: Any):
        if isinstance(data, dict):
            for k in ("ppgs_nota_3", "ppgs_nota_4", "ppgs_nota_5", "ppgs_nota_6", "ppgs_nota_7"):
                if data.get(k) == "":
                    data[k] = None
            data = _arquivos_governanca_com_id(data)
        return data


class GovernancaIesCreate(GovernancaIesBase):
    """Payload para registro da governança de uma IES em um ano."""

    ies: str = Field(..., description="Sigla da IES")
    semeado_de: str | None = Field(None, description="IES de origem quando os dados são semeados")

    @model_validator(mode="after")
    def validar_regras_governanca_ies(self):
        if not self.ies or not str(self.ies).strip():
            raise ValueError("O campo 'IES da rede' é obrigatório.")
        if self.ano is None:
            raise ValueError("O campo 'Ano de referência' é obrigatório.")
        if not self.unidade_ri or not str(self.unidade_ri).strip():
            raise ValueError("O campo 'Unidade de RI no organograma da IES' é obrigatório.")
        if not self.centro_linguistico or not str(self.centro_linguistico).strip():
            raise ValueError("O campo 'Centro de capacitação linguística' é obrigatório.")
        if not self.sem_recursos:
            tem_recurso = bool(self.recursos and [r for r in self.recursos if str(r).strip()])
            tem_desc = bool(self.recursos_descricao and str(self.recursos_descricao).strip())
            if not tem_recurso and not tem_desc:
                raise ValueError(
                    "Selecione ao menos um recurso disponível ou preencha a descrição dos recursos "
                    "(ou marque que a instituição não possui recursos)."
                )
        return self


class GovernancaIesUpdate(BaseModel):
    """Campos permitidos para atualização parcial da governança."""

    unidade_ri: str | None = None
    centro_linguistico: str | None = None
    recursos: list[str] | None = None
    recursos_descricao: str | None = None
    sem_recursos: bool | None = None
    ppgs_nota_3: int | None = Field(None, ge=0)
    ppgs_nota_4: int | None = Field(None, ge=0)
    ppgs_nota_5: int | None = Field(None, ge=0)
    ppgs_nota_6: int | None = Field(None, ge=0)
    ppgs_nota_7: int | None = Field(None, ge=0)
    observacoes: str | None = None
    # Sem estes campos a edição descartava o PDF anexado.
    unidade_ri_arquivo_id: UUID | None = None
    centro_linguistico_arquivo_id: UUID | None = None
    recursos_arquivo_id: UUID | None = None

    @model_validator(mode="before")
    @classmethod
    def normalizar_ppgs_vazios_upd(cls, data: Any):
        if isinstance(data, dict):
            for k in ("ppgs_nota_3", "ppgs_nota_4", "ppgs_nota_5", "ppgs_nota_6", "ppgs_nota_7"):
                if data.get(k) == "":
                    data[k] = None
            data = _arquivos_governanca_com_id(data)
        return data


class GovernancaIesResponse(GovernancaIesBase):
    """Retorno completo da governança da IES."""

    id: UUID
    rede_id: str
    ies: str
    ppgs_total_porte: int | None = None
    semeado_de: str | None = None

    model_config = ConfigDict(from_attributes=True)


class SemearGovernancaPayload(BaseModel):
    """Payload para semear a governança de um ano anterior em novas IES."""

    ano_origem: int = Field(..., description="Ano cujos dados serão copiados")
    ano_destino: int = Field(..., description="Ano para o qual os dados serão semeados")
    ies_lista: list[str] | None = Field(
        None, description="Lista de siglas; se omitida, semeia para todas as IES da rede"
    )


class SwotPayload(BaseModel):
    """SWOT consolidado da rede (documento único, id 'rede')."""

    rede: str
    dados: dict[str, Any] = Field(..., description="forcas, fraquezas, oportunidades, ameacas")


# Aliases semânticos para a modelagem institucional da rede
InstituicaoRedeBase = DiagnosticoIesBase
InstituicaoRedeCreate = DiagnosticoIesCreate
InstituicaoRedeUpdate = DiagnosticoIesUpdate
InstituicaoRedeResponse = DiagnosticoIesResponse


class ValidacaoComposicaoRedeResponse(BaseModel):
    """Resultado da validação normativa de composição da rede (GC-001)."""

    rede_id: str
    qtd_ies: int
    qtd_coordenadoras: int
    regioes_distintas: list[str]
    regioes_minimas_exigidas: int
    possui_n_ne_co: bool
    atende_regra: bool
    pendencias: list[str] = Field(default_factory=list)


class ValidacaoNotasPpgResponse(BaseModel):
    """Resultado da validação das regras de notas de PPGs (GC-002 / itens 4.7–4.7.3)."""

    rede_id: str
    associadas_com_6_ou_7: int
    limite_permitido: int
    excecoes_item_4_7_1: list[str] = Field(default_factory=list)
    associadas_em_regiao_igual_coordenadora: list[str] = Field(default_factory=list)
    coordenadora_possui_ppg_3_4_5: bool
    atende_regra: bool
    pendencias: list[str] = Field(default_factory=list)


class BlocoDiagnosticoStatusItem(BaseModel):
    ies: str
    bloco: str
    nao_possui: bool = False
    concluido: bool = False


class ProgressoDiagnosticoResponse(BaseModel):
    """Progresso dos 10 blocos do diagnóstico por IES (DIM-021 / Manual 6.2)."""

    rede_id: str
    total_blocos_esperados: int
    total_concluidos: int
    percentual_conclusao: float
    por_ies: dict[str, list[BlocoDiagnosticoStatusItem]] = Field(default_factory=dict)
