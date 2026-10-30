# -*- coding: utf-8 -*-
"""
relatorios.py — Schemas Pydantic para cronograma e prestação de contas de relatórios CAPES.
"""

from typing import Optional, List
from pydantic import BaseModel, Field


class GerarCronogramaPayload(BaseModel):
    """Payload para geração do calendário obrigatório de relatórios."""
    rede: str = Field(..., description="Slug da rede")


class GerarCronogramaResponse(BaseModel):
    ok: bool = True
    relatorios: List[str] = Field(..., description="IDs dos relatórios gerados")


class EnvioRelatorioPayload(BaseModel):
    rede: str
    relatorio_id: str
    protocolo_sei: str
    arquivo: str
    data_envio: Optional[str] = None
    percentual_metas_cumpridas: Optional[float] = None
    justificativa_nao_execucao: Optional[str] = None
    observacoes: Optional[str] = None


class ParecerRelatorioPayload(BaseModel):
    rede: str
    relatorio_id: str
    resultado: str = Field(..., description="aprovado | com_pendencia | reprovado")
    parecer_capes: str
    pendencias: Optional[List[str]] = None
    prazo_resposta: Optional[str] = None
    data_parecer: Optional[str] = None


class DevolucaoRelatorioPayload(BaseModel):
    rede: str
    relatorio_id: str
    valor: float
    motivo: str
    data: Optional[str] = None
    comprovante: Optional[str] = None
    numero_gru: Optional[str] = None
