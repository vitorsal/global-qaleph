# -*- coding: utf-8 -*-
"""
auth.py — Schemas Pydantic para validação de autenticação, JWT e controle de acesso.
"""

from typing import Optional, List, Dict, Any
from pydantic import BaseModel, EmailStr, Field


class GoogleAuthPayload(BaseModel):
    """Payload recebido do Google Identity Services contendo o ID Token."""
    credential: str = Field(..., description="ID Token JWT assinado pelo Google")
    rede: Optional[str] = Field(None, description="Slug da rede selecionada pelo usuário (ex: 'demo')")


class LoginAdminPayload(BaseModel):
    """Payload para autenticação administrativa temporária por usuário e senha."""
    usuario: str = Field(..., description="Usuário ou e-mail administrativo")
    senha: str = Field(..., description="Senha de acesso administrativo")
    rede: Optional[str] = Field(None, description="Slug da rede selecionada pelo usuário (ex: 'demo')")


class UsuarioResponse(BaseModel):
    """Dados cadastrais e identificação do usuário autenticado."""
    id: str
    email: str
    nome: Optional[str] = None
    foto: Optional[str] = None
    plataforma: bool = False


class SessaoMembroResponse(BaseModel):
    """Contexto de permissão e vínculo do usuário em uma rede específica."""
    uid: str
    email: str
    nome: str
    foto: Optional[str] = None
    plataforma: bool = False
    papel: Optional[str] = None
    tema_id: Optional[str] = None
    projeto_id: Optional[str] = None
    ies_origem: Optional[str] = None
    ies_coordenadora: Optional[str] = None
    contrato_fim: Optional[str] = None
    coordenadora: bool = False
    ativo: bool = True
    rede: Optional[str] = None


class AuthLoginResponse(BaseModel):
    """Resposta do endpoint de login com JWT e sessão resolvida."""
    ok: bool = True
    token: str = Field(..., description="Token JWT próprio emitido pelo backend")
    usuario: UsuarioResponse
    sessao: SessaoMembroResponse


class AuthMeResponse(BaseModel):
    """Resposta do endpoint /me com validação de sessão."""
    ok: bool = True
    usuario: Dict[str, Any]
    sessao: SessaoMembroResponse


class RedeItem(BaseModel):
    """Item da lista de redes às quais o usuário tem acesso."""
    id: str
    slug: Optional[str] = None
    nome: str
    papel: Optional[str] = None


class MinhasRedesResponse(BaseModel):
    """Lista de redes disponíveis para o usuário logado."""
    plataforma: bool = False
    redes: List[RedeItem] = []


class AuthConfigResponse(BaseModel):
    """Configurações públicas para inicialização do Google Identity Services no frontend."""
    google_client_id: Optional[str] = ""

