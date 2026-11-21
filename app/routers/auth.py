# -*- coding: utf-8 -*-
"""
auth.py — Router de autenticação Google OAuth nativa, emissão de JWT e resolução de sessão.
"""

import time
from collections import defaultdict

from fastapi import APIRouter, Depends, HTTPException, Query
from pydantic import BaseModel
from sqlalchemy.orm import Session

from app.core.config import settings
from app.core.database import get_db
from app.core.security import gerar_hash_cpf, obter_usuario_logado
from app.schemas.auth import (
    AuthConfigResponse,
    AuthLoginResponse,
    AuthMeResponse,
    GoogleAuthPayload,
    LoginAdminPayload,
    MinhasRedesResponse,
)
from app.services import auth_service


router = APIRouter(prefix="/api/auth", tags=["Autenticação"])

# ── Rate limiter in-memory: 20 req/min por uid ──
_RATE_LIMIT = 20
_RATE_WINDOW = 60
_buckets: dict[str, list[float]] = defaultdict(list)


def _check_rate(uid: str) -> None:
    agora = time.monotonic()
    janela = _buckets[uid]
    _buckets[uid] = [t for t in janela if agora - t < _RATE_WINDOW]
    if len(_buckets[uid]) >= _RATE_LIMIT:
        raise HTTPException(status_code=429, detail="Limite de requisições excedido (20/min).")
    _buckets[uid].append(agora)


@router.get(
    "/config", response_model=AuthConfigResponse, summary="Configurações públicas de autenticação"
)
def auth_config() -> AuthConfigResponse:
    """Retorna as credenciais públicas para inicialização do Google Identity Services no frontend."""
    return AuthConfigResponse(google_client_id=settings.GOOGLE_CLIENT_ID)


@router.post(
    "/google", response_model=AuthLoginResponse, summary="Login com Google OAuth e emissão de JWT"
)
def login_google(
    payload: GoogleAuthPayload,
    db: Session = Depends(get_db),
) -> AuthLoginResponse:
    """
    Recebe o ID Token do Google Identity Services, valida sua assinatura,
    registra/atualiza o usuário no banco de dados e emite um JWT de sessão.
    """
    resultado = auth_service.autenticar_google(payload=payload, db=db)
    return AuthLoginResponse(**resultado)


@router.post(
    "/login-admin",
    response_model=AuthLoginResponse,
    summary="Login administrativo temporário com usuário e senha",
)
def login_admin(
    payload: LoginAdminPayload,
    db: Session = Depends(get_db),
) -> AuthLoginResponse:
    """
    Autentica o administrador com usuário e senha definidos nas variáveis de ambiente.
    Retorna JWT com perfil de plataforma e sessão ativa.
    """
    resultado = auth_service.autenticar_admin(payload=payload, db=db)
    return AuthLoginResponse(**resultado)


@router.get(
    "/me", response_model=AuthMeResponse, summary="Perfil do usuário e resolução da sessão corrente"
)
def obter_me(
    rede: str | None = Query(
        None, description="Sigla da rede para resolução do papel (ex: 'demo')"
    ),
    user: dict = Depends(obter_usuario_logado),
    db: Session = Depends(get_db),
) -> AuthMeResponse:
    """
    Valida o token JWT Bearer e retorna os dados do usuário com seu perfil resolvido na rede.
    """
    resultado = auth_service.obter_perfil_atual(user=user, rede=rede, db=db)
    return AuthMeResponse(**resultado)


@router.get(
    "/minhas-redes",
    response_model=MinhasRedesResponse,
    summary="Lista as redes acessíveis pelo usuário",
)
def minhas_redes(
    user: dict = Depends(obter_usuario_logado),
    db: Session = Depends(get_db),
) -> MinhasRedesResponse:
    """
    Retorna todas as redes em que o usuário possui vínculo ativo ou todas as redes se for usuário da plataforma.
    """
    resultado = auth_service.listar_minhas_redes(user=user, db=db)
    return MinhasRedesResponse(**resultado)


class HashCpfPayload(BaseModel):
    cpf: str


class HashCpfResponse(BaseModel):
    hash: str


@router.post("/hash-cpf", response_model=HashCpfResponse, summary="HMAC-SHA-256 do CPF (LGPD)")
def hash_cpf(
    payload: HashCpfPayload,
    user: dict = Depends(obter_usuario_logado),
) -> HashCpfResponse:
    """CPF nunca é persistido em texto claro — apenas o hash HMAC-SHA-256."""
    _check_rate(user.get("uid", user.get("sub", "")))
    return HashCpfResponse(hash=gerar_hash_cpf(payload.cpf))
