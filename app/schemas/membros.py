# -*- coding: utf-8 -*-
"""
membros.py — Schemas Pydantic para gestão de membros e solicitações ao Comitê Gestor.
"""

from typing import Any
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field


class MembroRedeItem(BaseModel):
    """Membro vinculado à rede (Passo 2.9 — tipagem de GET /api/membros/{rede}).

    A origem é a coleção JSONB `membros`; `extra="allow"` preserva campos históricos.
    """

    id: str
    email: str | None = None
    nome: str | None = None
    papel: str | None = None
    funcao_rede: str | None = None
    ies: str | None = None
    ies_origem: str | None = None
    tema_id: str | None = None
    projeto_id: str | None = None
    status: str | None = None
    atualizado_em: str | None = None

    model_config = ConfigDict(extra="allow")


PAPEIS_VALIDOS = [
    "comite_administrativo",
    "comite_gestor",
    "coord_tema",
    "coord_projeto",
    "representante_ppg",
    "tecnico",
    "leitor",
]


class CadastrarMembroPayload(BaseModel):
    """Payload para cadastro de um novo membro na rede."""

    rede: str = Field(..., description="Slug da rede")
    email: str = Field(..., description="E-mail institucional do membro")
    papel: str = Field(..., description="Papel na rede")
    funcao_rede: str | None = None
    nome: str | None = None
    cpf: str | None = None
    cargo: str | None = None
    lattes: str | None = None
    orcid: str | None = None
    ies_origem: str | None = None
    tema_id: str | None = None
    projeto_id: str | None = None
    ppg: str | None = None
    data_inicio: str | None = None
    documento: dict[str, Any] | str | UUID | list[str | UUID] | None = None
    documento_id: str | UUID | list[str | UUID] | None = None


class AlterarMembroPayload(BaseModel):
    """Payload para alteração de dados de um membro existente."""

    rede: str
    email: str
    uid: str | None = None
    nome: str | None = None
    papel: str | None = None
    funcao_rede: str | None = None
    cpf: str | None = None
    cargo: str | None = None
    lattes: str | None = None
    orcid: str | None = None
    ies_origem: str | None = None
    tema_id: str | None = None
    projeto_id: str | None = None
    ppg: str | None = None
    data_inicio: str | None = None
    documento: dict[str, Any] | str | UUID | list[str | UUID] | None = None
    documento_id: str | UUID | list[str | UUID] | None = None


class DesativarMembroPayload(BaseModel):
    """Payload para desativação / encerramento de mandato de um membro."""

    rede: str
    email: str | None = None
    uid: str | None = None
    motivo_saida: str = Field("Encerramento de mandato", description="Motivo para auditoria")
    data_fim: str | None = None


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


class MeusDadosPayload(BaseModel):
    """Payload para o próprio membro completar seus dados pessoais/acadêmicos."""

    nome: str = Field(..., min_length=2, description="Nome completo")
    cargo: str = Field(..., min_length=2, description="Cargo na IES de origem")
    ppg: str | None = None
    lattes: str | None = None
    orcid: str | None = None


class MembroResponse(BaseModel):
    ok: bool = True
    uid: str | None = None
    id: str | None = None
    mensagem: str
