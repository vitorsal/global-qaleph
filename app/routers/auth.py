# -*- coding: utf-8 -*-
"""
auth.py — Router de autenticação OAuth (Google e Microsoft Entra ID), emissão de JWT e resolução de sessão.
"""

import secrets
import time
from collections import defaultdict

from fastapi import APIRouter, Depends, HTTPException, Query, Request, Response
from pydantic import BaseModel
from sqlalchemy.orm import Session

from app.core.config import settings
from app.core.database import get_db
from app.core.security import COOKIE_SESSAO, gerar_hash_cpf, obter_usuario_logado
from app.schemas.auth import (
    AuthConfigResponse,
    AuthLoginResponse,
    AuthMeResponse,
    DevSimularPapelPayload,
    GoogleAuthPayload,
    LoginAdminPayload,
    MicrosoftAuthPayload,
    MinhasRedesResponse,
)
from app.services import auth_service


router = APIRouter(prefix="/api/auth", tags=["Autenticação"])

CSRF_COOKIE = "cgt_csrf"

# ── Rate limiter in-memory: 20 req/min por uid ──
_RATE_LIMIT = 20
_RATE_WINDOW = 60
_buckets: dict[str, list[float]] = defaultdict(list)


def _check_rate(uid: str, limite: int = _RATE_LIMIT) -> None:
    agora = time.monotonic()
    janela = _buckets[uid]
    _buckets[uid] = [t for t in janela if agora - t < _RATE_WINDOW]
    if len(_buckets[uid]) >= limite:
        raise HTTPException(
            status_code=429,
            detail=f"Limite de requisições excedido ({limite}/min). Tente novamente em instantes.",
        )
    _buckets[uid].append(agora)


def _definir_cookie_sessao(response: Response, token: str) -> None:
    """Grava o JWT em cookie HttpOnly para evitar exposição no localStorage."""
    response.set_cookie(
        key=COOKIE_SESSAO,
        value=token,
        httponly=True,
        samesite="lax",
        secure=settings.eh_producao,
        path="/",
        max_age=settings.JWT_EXPIRATION_HOURS * 3600,
    )


@router.get("/csrf-token", summary="Emite token Anti-CSRF (Double-Submit Cookie)")
def obter_csrf_token(response: Response) -> dict[str, str]:
    """Emite token Anti-CSRF em cookie SameSite=Lax e no corpo JSON."""
    token = secrets.token_urlsafe(32)
    response.set_cookie(
        key=CSRF_COOKIE,
        value=token,
        httponly=False,
        samesite="lax",
        secure=settings.eh_producao,
        path="/",
        max_age=3600,
    )
    return {"csrf_token": token}


@router.get(
    "/config", response_model=AuthConfigResponse, summary="Configurações públicas de autenticação"
)
def auth_config() -> AuthConfigResponse:
    """Retorna as credenciais públicas para inicialização dos provedores OAuth (Google e Microsoft)."""
    return AuthConfigResponse(
        google_client_id=settings.GOOGLE_CLIENT_ID,
        microsoft_client_id=settings.MICROSOFT_CLIENT_ID,
        microsoft_tenant_id=settings.MICROSOFT_TENANT_ID,
        admin_login_habilitado=not settings.eh_producao,
    )


@router.post(
    "/google", response_model=AuthLoginResponse, summary="Login com Google OAuth e emissão de JWT"
)
def login_google(
    payload: GoogleAuthPayload,
    response: Response,
    db: Session = Depends(get_db),
) -> AuthLoginResponse:
    """
    Recebe o ID Token do Google Identity Services, valida sua assinatura,
    registra/atualiza o usuário no banco de dados e emite um JWT de sessão.
    """
    resultado = auth_service.autenticar_google(payload=payload, db=db)
    _definir_cookie_sessao(response, resultado["token"])
    return AuthLoginResponse(**resultado)


@router.post(
    "/microsoft",
    response_model=AuthLoginResponse,
    summary="Login com Microsoft (Entra ID) e emissão de JWT",
)
def login_microsoft(
    payload: MicrosoftAuthPayload,
    response: Response,
    db: Session = Depends(get_db),
) -> AuthLoginResponse:
    """Valida o ID Token da Microsoft, registra/atualiza o usuário e emite o JWT de sessão."""
    resultado = auth_service.autenticar_microsoft(payload=payload, db=db)
    _definir_cookie_sessao(response, resultado["token"])
    return AuthLoginResponse(**resultado)


@router.post(
    "/login-admin",
    response_model=AuthLoginResponse,
    summary="Login administrativo temporário com usuário e senha",
)
def login_admin(
    payload: LoginAdminPayload,
    request: Request,
    response: Response,
    db: Session = Depends(get_db),
) -> AuthLoginResponse:
    """
    Autentica o administrador com usuário e senha definidos nas variáveis de ambiente.
    Desativado em ENVIRONMENT=production e protegido por rate limit por IP.
    """
    if settings.eh_producao:
        raise HTTPException(
            status_code=403,
            detail="Login administrativo temporário desativado em produção. Utilize o login com Google ou Microsoft OAuth.",
        )
    csrf_cookie = request.cookies.get(CSRF_COOKIE)
    if csrf_cookie:
        csrf_header = request.headers.get("x-csrf-token", "")
        if not csrf_header or not secrets.compare_digest(csrf_cookie, csrf_header):
            raise HTTPException(status_code=403, detail="Token Anti-CSRF inválido ou ausente.")
    ip = request.client.host if request.client else "desconhecido"
    _check_rate(f"login-admin:{ip}", limite=10)
    resultado = auth_service.autenticar_admin(payload=payload, db=db)
    _definir_cookie_sessao(response, resultado["token"])
    return AuthLoginResponse(**resultado)


@router.post(
    "/dev-simular-papel",
    response_model=AuthLoginResponse,
    summary="Alterna o perfil simulado em ambiente de desenvolvimento (somente Admin da Plataforma)",
)
def dev_simular_papel(
    payload: DevSimularPapelPayload,
    response: Response,
    user: dict = Depends(obter_usuario_logado),
    db: Session = Depends(get_db),
) -> AuthLoginResponse:
    """Permite testar a visão de cada um dos 6 papéis da rede ou retornar para Administrador do Sistema."""
    resultado = auth_service.simular_papel_dev(user=user, payload=payload, db=db)
    _definir_cookie_sessao(response, resultado["token"])
    return AuthLoginResponse(**resultado)


@router.post("/logout", summary="Encerra a sessão removendo o cookie HttpOnly")
def logout(response: Response) -> dict[str, bool]:
    """Remove o cookie HttpOnly de sessão no navegador."""
    response.delete_cookie(key=COOKIE_SESSAO, path="/", samesite="lax")
    return {"ok": True}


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
