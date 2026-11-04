# -*- coding: utf-8 -*-
"""
membros.py — Schemas Pydantic para gestão de membros e solicitações ao Comitê Gestor.
"""

from typing import Any
from uuid import UUID

from pydantic import BaseModel, Field


PAPEIS_VALIDOS = [
    "comite_administrativo",
    "comite_gestor",
    "coord_tema",
    "coord_projeto",
    "tecnico",
    "leitor",
]


class CadastrarMembroPayload(BaseModel):
    """Payload para cadastro de um novo membro na rede."""

    rede: str = Field(..., description="Slug da rede")
    email: str = Field(..., description="E-mail institucional do membro")
    papel: str = Field(..., description="Papel na rede")
    nome: str | None = None
    cpf: str | None = None
    ies_origem: str | None = None
    tema_id: str | None = None
    projeto_id: str | None = None
    documento: dict[str, Any] | str | UUID | list[str | UUID] | None = None
    documento_id: str | UUID | list[str | UUID] | None = None


class AlterarMembroPayload(BaseModel):
    """Payload para alteração de dados de um membro existente."""

    rede: str
    email: str
    uid: str | None = None
    nome: str | None = None
    papel: str | None = None
    cpf: str | None = None
    ies_origem: str | None = None
    tema_id: str | None = None
    projeto_id: str | None = None
    documento: dict[str, Any] | str | UUID | list[str | UUID] | None = None
    documento_id: str | UUID | list[str | UUID] | None = None


class DesativarMembroPayload(BaseModel):
    """Payload para desativação de um membro."""

    rede: str
    email: str | None = None
    uid: str | None = None
    motivo_saida: str = Field(..., description="Motivo obrigatório para auditoria")


class ReenviarConvitePayload(BaseModel):
    rede: str
    email: str


class SolicitarComiteGestorPayload(BaseModel):
    """Formulário público (sem login) para indicação ao Comitê Gestor."""

    rede: str
    email: str
    nome: str
    ies: str | None = None
    cargo: str | None = None
    papel: str | None = "comite_gestor"
    documento: dict[str, Any] | str | UUID | list[str | UUID] | None = None
    documento_id: str | UUID | list[str | UUID] | None = None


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
    uid: str | None = None
    id: str | None = None
    mensagem: str
