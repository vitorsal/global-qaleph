# -*- coding: utf-8 -*-
"""
ingestao.py — Schemas Pydantic para triagem e promoção de dados coletados (`ingestao_institucional`).
"""

from datetime import datetime
from typing import Any, Literal
from uuid import UUID

from pydantic import BaseModel, Field


DimensaoIngestao = Literal["producao", "cooperacao", "mobilidade", "setor-nao-academico"]


class IngestaoResumoDimensao(BaseModel):
    dimensao: DimensaoIngestao
    titulo: str
    pendentes: int = 0
    auto_rede: int = 0
    geral_ies: int = 0
    promovidos: int = 0
    descartados: int = 0
    total: int = 0


class TemaSimplesOption(BaseModel):
    id: UUID
    nome: str


class IngestaoResumoResponse(BaseModel):
    rede_id: str
    total_pendentes: int = 0
    total_auto_rede: int = 0
    total_geral_ies: int = 0
    total_promovidos: int = 0
    dimensoes: list[IngestaoResumoDimensao] = Field(default_factory=list)
    temas: list[TemaSimplesOption] = Field(default_factory=list)


class IngestaoItemResponse(BaseModel):
    id: UUID
    ies: str
    fonte: str
    categoria: str
    codigo_ppg: str | None = None
    tema_id: UUID | None = None
    ano_referencia: int | None = None
    status_triagem: str
    titulo: str
    subtitulo: str = ""
    doi: str | None = None
    pais: str | None = None
    coautoria_internacional: bool = False
    is_veiculo_internacional: bool = False
    atualizado_em: datetime | None = None
    metadados: dict[str, Any] = Field(default_factory=dict)


class IngestaoListaResponse(BaseModel):
    rede_id: str
    dimensao: DimensaoIngestao
    total: int
    pagina: int
    limite: int
    total_paginas: int
    contagens: dict[str, int] = Field(default_factory=dict)
    categorias: list[str] = Field(default_factory=list)
    ies_disponiveis: list[str] = Field(default_factory=list)
    itens: list[IngestaoItemResponse] = Field(default_factory=list)


class AprovarItensRequest(BaseModel):
    ids: list[UUID] = Field(..., min_length=1, max_length=200)
    dimensao: DimensaoIngestao
    tema_id: UUID | None = None
    possui_credito_capes: bool = False


class AprovarLoteRequest(BaseModel):
    dimensao: DimensaoIngestao
    apenas_auto_rede: bool = True
    categoria: str | None = None
    ies: str | None = None
    ano: int | None = None
    tema_id: UUID | None = None
    possui_credito_capes: bool = False
    limite: int = Field(500, ge=1, le=2000)


class DescartarItensRequest(BaseModel):
    ids: list[UUID] = Field(..., min_length=1, max_length=200)


class ResultadoTriagemResponse(BaseModel):
    ok: bool = True
    promovidos: int = 0
    duplicados: int = 0
    ja_promovidos: int = 0
    descartados: int = 0
    erros: int = 0
    detalhes_erro: list[str] = Field(default_factory=list)
