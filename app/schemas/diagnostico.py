# -*- coding: utf-8 -*-
"""
diagnostico.py — Schemas Pydantic para Diagnóstico por IES e Governança institucional.
"""

from datetime import date
from typing import Any
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field, model_validator


# ── Diagnóstico IES ────────────────────────────────────────────────────────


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
    status: str | None = Field(None, description="'rascunho', 'enviado', 'validado'")
    base: list[int] | None = Field(None, description="Notas CAPES base dos PPGs")
    atual: list[int] | None = Field(None, description="Notas CAPES atuais dos PPGs")
    ppgs: dict[str, Any] | None = None
    infraestrutura: dict[str, Any] | None = None
    anuencia_proposta: dict[str, Any] | None = None
    apoio_fap: dict[str, Any] | None = None
    cnpj: str | None = Field(None, max_length=14)
    contrapartidas: dict[str, Any] | None = None
    cotutela_dupla_titulacao: dict[str, Any] | None = None
    curriculo_lingua_estrangeira: dict[str, Any] | None = None
    dirigente_maximo: dict[str, Any] | None = None
    endereco_sede: str | None = None
    governanca_institucional: dict[str, Any] | None = None
    instrumento_repasse: dict[str, Any] | None = None
    integracao_sociedade_civil: dict[str, Any] | None = None
    nao_possui: dict[str, Any] | None = None
    natureza_juridica: str | None = None
    nome_completo: str | None = None
    outras_iniciativas: str | None = None
    outras_redes: dict[str, Any] | None = None
    pdi: dict[str, Any] | None = None
    periodos_apurados: list[str] | None = None


class DiagnosticoIesCreate(DiagnosticoIesBase):
    """Payload para criação/submissão do diagnóstico de uma IES."""

    ies: str = Field(..., description="Sigla da IES (ex: 'UFG')")


class DiagnosticoIesUpdate(BaseModel):
    """Campos permitidos para atualização parcial do diagnóstico."""

    papel: str | None = None
    is_coordenadora: bool | None = None
    possui_centro_idiomas: bool | None = None
    possui_unidade_relacoes_internacionais: bool | None = None
    status: str | None = None
    base: list[int] | None = None
    atual: list[int] | None = None
    ppgs: dict[str, Any] | None = None
    infraestrutura: dict[str, Any] | None = None
    anuencia_proposta: dict[str, Any] | None = None
    apoio_fap: dict[str, Any] | None = None
    contrapartidas: dict[str, Any] | None = None
    cotutela_dupla_titulacao: dict[str, Any] | None = None
    curriculo_lingua_estrangeira: dict[str, Any] | None = None
    dirigente_maximo: dict[str, Any] | None = None
    governanca_institucional: dict[str, Any] | None = None
    instrumento_repasse: dict[str, Any] | None = None
    integracao_sociedade_civil: dict[str, Any] | None = None
    outras_redes: dict[str, Any] | None = None
    pdi: dict[str, Any] | None = None
    periodos_apurados: list[str] | None = None


class DiagnosticoIesResponse(DiagnosticoIesBase):
    """Retorno completo do diagnóstico da IES."""

    ies: str
    rede_id: str
    data_envio: date | None = None

    model_config = ConfigDict(from_attributes=True)


# ── Governança IES ─────────────────────────────────────────────────────────


class GovernancaIesBase(BaseModel):
    """Atributos de governança e infraestrutura de uma IES por ano."""

    ano: int = Field(..., ge=2000, description="Ano de referência")
    pei_publicado: str | None = None
    pei_arquivo_id: str | UUID | list[str] | None = None
    pei_arquivo: str | UUID | list[str] | None = None
    unidade_ri: str | None = None
    centro_linguistico: str | None = None
    recursos: list[str] | None = None
    recursos_descricao: str | None = None
    sem_recursos: bool | None = Field(False)
    ppgs_nota_5: int | None = Field(0, ge=0)
    ppgs_nota_6: int | None = Field(0, ge=0)
    ppgs_nota_7: int | None = Field(0, ge=0)
    observacoes: str | None = None

    model_config = ConfigDict(extra="allow")

    @model_validator(mode="before")
    @classmethod
    def sincronizar_pei_arquivo(cls, data: Any):
        if isinstance(data, dict):
            arq = data.get("pei_arquivo_id") or data.get("pei_arquivo")
            if arq is not None:
                norm = (
                    ",".join(str(x).strip() for x in arq if x)
                    if isinstance(arq, list)
                    else str(arq).strip()
                )
                data["pei_arquivo"] = norm or None
                data["pei_arquivo_id"] = norm or None
            for k in ("ppgs_nota_5", "ppgs_nota_6", "ppgs_nota_7"):
                if data.get(k) == "":
                    data[k] = None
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

    pei_publicado: str | None = None
    pei_arquivo_id: str | UUID | list[str] | None = None
    pei_arquivo: str | UUID | list[str] | None = None
    unidade_ri: str | None = None
    centro_linguistico: str | None = None
    recursos: list[str] | None = None
    recursos_descricao: str | None = None
    sem_recursos: bool | None = None
    ppgs_nota_5: int | None = Field(None, ge=0)
    ppgs_nota_6: int | None = Field(None, ge=0)
    ppgs_nota_7: int | None = Field(None, ge=0)
    observacoes: str | None = None

    model_config = ConfigDict(extra="allow")

    @model_validator(mode="before")
    @classmethod
    def sincronizar_pei_arquivo_upd(cls, data: Any):
        if isinstance(data, dict):
            arq = data.get("pei_arquivo_id") or data.get("pei_arquivo")
            if arq is not None:
                norm = (
                    ",".join(str(x).strip() for x in arq if x)
                    if isinstance(arq, list)
                    else str(arq).strip()
                )
                data["pei_arquivo"] = norm or None
                data["pei_arquivo_id"] = norm or None
            for k in ("ppgs_nota_5", "ppgs_nota_6", "ppgs_nota_7"):
                if data.get(k) == "":
                    data[k] = None
        return data


class GovernancaIesResponse(GovernancaIesBase):
    """Retorno completo da governança da IES."""

    id: UUID
    rede_id: str
    ies: str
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
