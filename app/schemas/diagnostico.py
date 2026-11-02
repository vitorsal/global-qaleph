# -*- coding: utf-8 -*-
"""
diagnostico.py — Schemas Pydantic para Diagnóstico por IES e Governança institucional.
"""

from typing import Optional, List, Dict, Any
from datetime import date
from uuid import UUID
from pydantic import BaseModel, ConfigDict, Field


# ── Diagnóstico IES ────────────────────────────────────────────────────────

class DiagnosticoIesBase(BaseModel):
    """Atributos do diagnóstico inicial por IES."""
    papel: Optional[str] = Field(None, description="'coordenadora' ou 'associada'")
    is_coordenadora: Optional[bool] = Field(False, description="Diferencia a Instituição Coordenadora (True) das Associadas (False)")
    possui_centro_idiomas: Optional[bool] = Field(False, description="Indica se a instituição possui Centro de Idiomas ativo")
    possui_unidade_relacoes_internacionais: Optional[bool] = Field(False, description="Indica se a instituição possui Unidade/Secretaria de Relações Internacionais")
    municipio: Optional[str] = None
    uf: Optional[str] = Field(None, max_length=2)
    status: Optional[str] = Field(None, description="'rascunho', 'enviado', 'validado'")
    base: Optional[List[int]] = Field(None, description="Notas CAPES base dos PPGs")
    atual: Optional[List[int]] = Field(None, description="Notas CAPES atuais dos PPGs")
    ppgs: Optional[Dict[str, Any]] = None
    infraestrutura: Optional[Dict[str, Any]] = None
    anuencia_proposta: Optional[Dict[str, Any]] = None
    apoio_fap: Optional[Dict[str, Any]] = None
    cnpj: Optional[str] = Field(None, max_length=14)
    contrapartidas: Optional[Dict[str, Any]] = None
    cotutela_dupla_titulacao: Optional[Dict[str, Any]] = None
    curriculo_lingua_estrangeira: Optional[Dict[str, Any]] = None
    dirigente_maximo: Optional[Dict[str, Any]] = None
    endereco_sede: Optional[str] = None
    governanca_institucional: Optional[Dict[str, Any]] = None
    instrumento_repasse: Optional[Dict[str, Any]] = None
    integracao_sociedade_civil: Optional[Dict[str, Any]] = None
    nao_possui: Optional[Dict[str, Any]] = None
    natureza_juridica: Optional[str] = None
    nome_completo: Optional[str] = None
    outras_iniciativas: Optional[str] = None
    outras_redes: Optional[Dict[str, Any]] = None
    pdi: Optional[Dict[str, Any]] = None
    periodos_apurados: Optional[List[str]] = None


class DiagnosticoIesCreate(DiagnosticoIesBase):
    """Payload para criação/submissão do diagnóstico de uma IES."""
    ies: str = Field(..., description="Sigla da IES (ex: 'UFG')")


class DiagnosticoIesUpdate(BaseModel):
    """Campos permitidos para atualização parcial do diagnóstico."""
    papel: Optional[str] = None
    is_coordenadora: Optional[bool] = None
    possui_centro_idiomas: Optional[bool] = None
    possui_unidade_relacoes_internacionais: Optional[bool] = None
    status: Optional[str] = None
    base: Optional[List[int]] = None
    atual: Optional[List[int]] = None
    ppgs: Optional[Dict[str, Any]] = None
    infraestrutura: Optional[Dict[str, Any]] = None
    anuencia_proposta: Optional[Dict[str, Any]] = None
    apoio_fap: Optional[Dict[str, Any]] = None
    contrapartidas: Optional[Dict[str, Any]] = None
    cotutela_dupla_titulacao: Optional[Dict[str, Any]] = None
    curriculo_lingua_estrangeira: Optional[Dict[str, Any]] = None
    dirigente_maximo: Optional[Dict[str, Any]] = None
    governanca_institucional: Optional[Dict[str, Any]] = None
    instrumento_repasse: Optional[Dict[str, Any]] = None
    integracao_sociedade_civil: Optional[Dict[str, Any]] = None
    outras_redes: Optional[Dict[str, Any]] = None
    pdi: Optional[Dict[str, Any]] = None
    periodos_apurados: Optional[List[str]] = None


class DiagnosticoIesResponse(DiagnosticoIesBase):
    """Retorno completo do diagnóstico da IES."""
    ies: str
    rede_id: str
    data_envio: Optional[date] = None

    model_config = ConfigDict(from_attributes=True)


# ── Governança IES ─────────────────────────────────────────────────────────

class GovernancaIesBase(BaseModel):
    """Atributos de governança e infraestrutura de uma IES por ano."""
    ano: int = Field(..., description="Ano de referência")
    pei_publicado: Optional[str] = None
    pei_arquivo: Optional[str] = None
    unidade_ri: Optional[str] = None
    centro_linguistico: Optional[str] = None
    recursos: Optional[List[str]] = None
    recursos_descricao: Optional[str] = None
    sem_recursos: Optional[bool] = Field(False)
    ppgs_nota_5: Optional[int] = Field(0)
    ppgs_nota_6: Optional[int] = Field(0)
    ppgs_nota_7: Optional[int] = Field(0)
    observacoes: Optional[str] = None


class GovernancaIesCreate(GovernancaIesBase):
    """Payload para registro da governança de uma IES em um ano."""
    ies: str = Field(..., description="Sigla da IES")
    semeado_de: Optional[str] = Field(None, description="IES de origem quando os dados são semeados")


class GovernancaIesUpdate(BaseModel):
    """Campos permitidos para atualização parcial da governança."""
    pei_publicado: Optional[str] = None
    pei_arquivo: Optional[str] = None
    unidade_ri: Optional[str] = None
    centro_linguistico: Optional[str] = None
    recursos: Optional[List[str]] = None
    recursos_descricao: Optional[str] = None
    sem_recursos: Optional[bool] = None
    ppgs_nota_5: Optional[int] = None
    ppgs_nota_6: Optional[int] = None
    ppgs_nota_7: Optional[int] = None
    observacoes: Optional[str] = None


class GovernancaIesResponse(GovernancaIesBase):
    """Retorno completo da governança da IES."""
    id: UUID
    rede_id: str
    ies: str
    semeado_de: Optional[str] = None

    model_config = ConfigDict(from_attributes=True)


class SemearGovernancaPayload(BaseModel):
    """Payload para semear a governança de um ano anterior em novas IES."""
    ano_origem: int = Field(..., description="Ano cujos dados serão copiados")
    ano_destino: int = Field(..., description="Ano para o qual os dados serão semeados")
    ies_lista: Optional[List[str]] = Field(None, description="Lista de siglas; se omitida, semeia para todas as IES da rede")


class SwotPayload(BaseModel):
    """SWOT consolidado da rede (documento único, id 'rede')."""
    rede: str
    dados: Dict[str, Any] = Field(..., description="forcas, fraquezas, oportunidades, ameacas")


# Aliases semânticos para a modelagem institucional da rede
InstituicaoRedeBase = DiagnosticoIesBase
InstituicaoRedeCreate = DiagnosticoIesCreate
InstituicaoRedeUpdate = DiagnosticoIesUpdate
InstituicaoRedeResponse = DiagnosticoIesResponse

