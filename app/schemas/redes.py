# -*- coding: utf-8 -*-
"""
redes.py — Schemas Pydantic para governança de redes e vigência.
"""

from typing import Any

from pydantic import BaseModel, ConfigDict, Field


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


# ──────────────────────────────────────────────────────────────────────────────
# Respostas de leitura de rede (Onda 1.1 — ID T-01)
#
# O endpoint `GET /api/redes/{rede_id}` devolvia `**config` (JSONB livre da
# tabela `redes`) a usuário anônimo. Como `config` não tem schema, não havia
# garantia de que não carregasse dados financeiros ou pessoais — risco LGPD
# (Lei 13.709/2018) e violação do art. 30.3 do Edital. As respostas abaixo
# fixam uma allowlist tipada: nenhuma chave nova de `config` vaza sem ser
# declarada aqui.
# ──────────────────────────────────────────────────────────────────────────────


class RedePublicaResponse(BaseModel):
    """
    Allowlist pública de uma rede: apenas existência, nome e situação.

    É o que o portão de entrada (`gate.js`) precisa antes do login para
    distinguir "rede inexistente" de "sessão ausente". Nenhum dado de
    execução, financeiro ou pessoal transita por aqui.
    """

    model_config = ConfigDict(extra="forbid")

    id: str = Field(..., description="Slug identificador da rede")
    nome: str = Field(..., description="Nome por extenso da rede")
    ativa: bool = Field(..., description="Indica se a rede está ativa na plataforma")


class RedeConfigResponse(RedePublicaResponse):
    """
    Dados cadastrais e de configuração da rede, restritos a membros da rede.

    Expõe exclusivamente as chaves de `redes.config` gravadas por
    `redes_service.criar_rede`/`definir_vigencia` e consumidas pelo frontend.
    Qualquer outra chave presente no JSONB é descartada na serialização.
    """

    model_config = ConfigDict(extra="forbid")

    sigla: str | None = Field(None, description="Sigla da rede")
    descricao: str | None = Field(None, description="Descrição livre da rede")
    ies_coordenadora: str | None = Field(None, description="Sigla da IES coordenadora")
    vigencia: dict[str, str] = Field(
        default_factory=dict, description="Vigência do edital ({inicio, fim})"
    )
    contrato: dict[str, str] = Field(
        default_factory=dict, description="Datas do contrato da rede com a plataforma"
    )
    contrato_fim: str | None = Field(None, description="Data de término do contrato")
    plano: str | None = Field(None, description="Plano contratado da plataforma")
    modulos: list[str] = Field(default_factory=list, description="Módulos habilitados para a rede")
