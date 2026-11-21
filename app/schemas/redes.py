# -*- coding: utf-8 -*-
"""
redes.py — Schemas Pydantic para governança de redes e vigência.
"""

from typing import Any

from pydantic import BaseModel, Field


class AdminPayload(BaseModel):
    """Dados do primeiro administrador da rede."""

    email: str = Field(..., description="E-mail do administrador inicial")
    nome: str | None = None
    cpf: str | None = None
    ies_origem: str | None = None
    documento: dict[str, Any] | str | None = None


class VigenciaPayload(BaseModel):
    """Par de datas de vigência do edital."""

    inicio: str = Field(..., description="Início da vigência (AAAA-MM ou AAAA-MM-DD)")
    fim: str = Field(..., description="Fim da vigência (AAAA-MM ou AAAA-MM-DD)")


class CriarRedePayload(BaseModel):
    """Payload completo para criação de uma rede."""

    rede_id: str = Field(
        ..., description="Slug identificador da rede (letras minúsculas, números e hífens)"
    )
    nome: str = Field(..., description="Nome por extenso da rede")
    admin: AdminPayload
    sigla: str | None = None
    descricao: str | None = ""
    ies_coordenadora: str | None = None
    vigencia: dict[str, str] | None = None
    contrato: dict[str, str] | None = None
    plano: str | None = "completo"
    modulos: list[str] | None = None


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
