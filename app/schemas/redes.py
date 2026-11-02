# -*- coding: utf-8 -*-
"""
redes.py — Schemas Pydantic para governança de redes e vigência.
"""

from typing import Optional, List, Dict, Any, Union
from pydantic import BaseModel, Field


class AdminPayload(BaseModel):
    """Dados do primeiro administrador da rede."""
    email: str = Field(..., description="E-mail do administrador inicial")
    nome: Optional[str] = None
    cpf: Optional[str] = None
    ies_origem: Optional[str] = None
    documento: Optional[Union[Dict[str, Any], str]] = None


class VigenciaPayload(BaseModel):
    """Par de datas de vigência do edital."""
    inicio: str = Field(..., description="Início da vigência (AAAA-MM ou AAAA-MM-DD)")
    fim: str = Field(..., description="Fim da vigência (AAAA-MM ou AAAA-MM-DD)")


class CriarRedePayload(BaseModel):
    """Payload completo para criação de uma rede."""
    rede_id: str = Field(..., description="Slug identificador da rede (letras minúsculas, números e hífens)")
    nome: str = Field(..., description="Nome por extenso da rede")
    admin: AdminPayload
    sigla: Optional[str] = None
    descricao: Optional[str] = ""
    ies_coordenadora: Optional[str] = None
    vigencia: Optional[Dict[str, str]] = None
    contrato: Optional[Dict[str, str]] = None
    plano: Optional[str] = "completo"
    modulos: Optional[List[str]] = None


class DefinirVigenciaPayload(BaseModel):
    """Payload para atualizar a vigência de uma rede."""
    vigencia: VigenciaPayload


class CriarRedeResponse(BaseModel):
    ok: bool = True
    rede_id: str
    mensagem: str


class DefinirVigenciaResponse(BaseModel):
    ok: bool = True
    vigencia: VigenciaPayload
