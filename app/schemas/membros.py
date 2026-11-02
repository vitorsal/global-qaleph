# -*- coding: utf-8 -*-
"""
membros.py — Schemas Pydantic para gestão de membros e solicitações ao Comitê Gestor.
"""

from typing import Optional, Union, Dict, Any
from pydantic import BaseModel, Field


PAPEIS_VALIDOS = [
    "comite_administrativo", "comite_gestor", "coord_tema", "coord_projeto", "tecnico", "leitor"
]


class CadastrarMembroPayload(BaseModel):
    """Payload para cadastro de um novo membro na rede."""
    rede: str = Field(..., description="Slug da rede")
    email: str = Field(..., description="E-mail institucional do membro")
    papel: str = Field(..., description="Papel na rede")
    nome: Optional[str] = None
    cpf: Optional[str] = None
    ies_origem: Optional[str] = None
    tema_id: Optional[str] = None
    projeto_id: Optional[str] = None
    documento: Optional[Union[Dict[str, Any], str]] = None


class AlterarMembroPayload(BaseModel):
    """Payload para alteração de dados de um membro existente."""
    rede: str
    email: str
    uid: Optional[str] = None
    nome: Optional[str] = None
    papel: Optional[str] = None
    cpf: Optional[str] = None
    ies_origem: Optional[str] = None
    tema_id: Optional[str] = None
    projeto_id: Optional[str] = None
    documento: Optional[Union[Dict[str, Any], str]] = None


class DesativarMembroPayload(BaseModel):
    """Payload para desativação de um membro."""
    rede: str
    email: Optional[str] = None
    uid: Optional[str] = None
    motivo_saida: str = Field(..., description="Motivo obrigatório para auditoria")


class ReenviarConvitePayload(BaseModel):
    rede: str
    email: str


class SolicitarComiteGestorPayload(BaseModel):
    """Formulário público (sem login) para indicação ao Comitê Gestor."""
    rede: str
    email: str
    nome: str
    ies: Optional[str] = None
    cargo: Optional[str] = None
    papel: Optional[str] = "comite_gestor"
    documento: Optional[Union[Dict[str, Any], str]] = None


class DescartarSolicitacaoPayload(BaseModel):
    rede: str
    id: str


class HashCpfPayload(BaseModel):
    cpf: str = Field(..., description="CPF com ou sem pontuação")


class HashCpfResponse(BaseModel):
    hash: str
    ultimos2: str


class MembroResponse(BaseModel):
    ok: bool = True
    uid: Optional[str] = None
    id: Optional[str] = None
    mensagem: str
