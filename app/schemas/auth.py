# -*- coding: utf-8 -*-
"""
auth.py — Schemas Pydantic para validação de autenticação, JWT e controle de acesso.
"""

from typing import Any
from uuid import UUID

from pydantic import BaseModel, Field


class GoogleAuthPayload(BaseModel):
    """Payload recebido do Google Identity Services contendo o ID Token."""

    credential: str = Field(..., description="ID Token JWT assinado pelo Google")
    rede: str | None = Field(None, description="Slug da rede selecionada pelo usuário (ex: 'demo')")


class MicrosoftAuthPayload(BaseModel):
    """Payload com o ID Token emitido pelo Microsoft Entra ID (MSAL)."""

    credential: str = Field(..., description="ID Token JWT assinado pela Microsoft")
    rede: str | None = Field(None, description="Slug da rede selecionada pelo usuário")


class LoginAdminPayload(BaseModel):
    """Payload para autenticação administrativa temporária por usuário e senha."""

    usuario: str = Field(..., description="Usuário ou e-mail administrativo")
    senha: str = Field(..., description="Senha de acesso administrativo")
    rede: str | None = Field(None, description="Slug da rede selecionada pelo usuário (ex: 'demo')")


class UsuarioResponse(BaseModel):
    """Dados cadastrais e identificação do usuário autenticado."""

    id: str
    email: str
    nome: str | None = None
    foto: str | None = None
    plataforma: bool = False


class SessaoMembroResponse(BaseModel):
    """Contexto de permissão e vínculo do usuário em uma rede específica."""

    uid: str
    email: str
    nome: str
    foto: str | None = None
    plataforma: bool = False
    papel: str | None = None
    funcao_rede: str | None = None
    tema_id: UUID | str | None = None
    projeto_id: str | None = None
    ies_origem: str | None = None
    ies_coordenadora: str | None = None
    contrato_fim: str | None = None
    coordenadora: bool = False
    ativo: bool = True
    rede: str | None = None
    simulacao_disponivel: bool = False
    simulacao_ativa: bool = False
    papel_real: str | None = None
    contexto_id: str | None = None
    papeis: list[str] = Field(default_factory=list)
    contextos: list[dict[str, Any]] = Field(default_factory=list)


class DevSimularPapelPayload(BaseModel):
    """Payload para alternar perfil de acesso em ambiente de desenvolvimento."""

    papel: str = Field(..., description="'plataforma' ou um dos 6 papéis da rede")
    rede: str | None = Field(None, description="Slug da rede alvo")
    ies_origem: str | None = Field(None, description="Sigla da IES para simular escopo")
    tema_id: UUID | str | None = Field(None, description="Tema estratégico para simular escopo")


class AuthLoginResponse(BaseModel):
    """Resposta do endpoint de login com JWT e sessão resolvida."""

    ok: bool = True
    token: str = Field(..., description="Token JWT próprio emitido pelo backend")
    usuario: UsuarioResponse
    sessao: SessaoMembroResponse


class AuthMeResponse(BaseModel):
    """Resposta do endpoint /me com validação de sessão."""

    ok: bool = True
    usuario: dict[str, Any]
    sessao: SessaoMembroResponse


class RedeItem(BaseModel):
    """Item da lista de redes às quais o usuário tem acesso."""

    id: str
    slug: str | None = None
    nome: str
    papel: str | None = None


class MinhasRedesResponse(BaseModel):
    """Lista de redes disponíveis para o usuário logado."""

    plataforma: bool = False
    redes: list[RedeItem] = []


class AuthConfigResponse(BaseModel):
    """Configurações públicas para inicialização do Google Identity Services no frontend."""

    google_client_id: str | None = ""
    microsoft_client_id: str | None = ""
    microsoft_tenant_id: str | None = "common"
    admin_login_habilitado: bool = True
