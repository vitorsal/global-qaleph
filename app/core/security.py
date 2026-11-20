# -*- coding: utf-8 -*-
"""
security.py — Criptografia, tokens JWT, validação Google OAuth e anonimização LGPD.
"""

import hashlib
import hmac
import re
from datetime import UTC, datetime, timedelta
from typing import Any

import jwt
from fastapi import Depends, Header, HTTPException, Request
from google.auth.transport import requests as google_requests
from google.oauth2 import id_token
from sqlalchemy import text as sa_text
from sqlalchemy.orm import Session

from app.core.config import settings
from app.core.database import get_db


def criar_jwt(dados: dict[str, Any], exp_horas: int | None = None) -> str:
    """Gera um token JWT assinado para manter a sessão do usuário."""
    horas = exp_horas if exp_horas is not None else settings.JWT_EXPIRATION_HOURS
    exp = datetime.now(UTC) + timedelta(hours=horas)

    payload = {
        "sub": str(dados.get("id") or dados.get("sub") or dados.get("email")),
        "email": dados.get("email"),
        "nome": dados.get("nome"),
        "foto": dados.get("foto"),
        "plataforma": bool(dados.get("plataforma", False)),
        "exp": exp,
        "iat": datetime.now(UTC),
    }
    return jwt.encode(payload, settings.JWT_SECRET, algorithm=settings.JWT_ALGORITHM)


def decodificar_jwt(token: str) -> dict[str, Any]:
    """Decodifica e valida a assinatura e expiração do token JWT."""
    try:
        return jwt.decode(token, settings.JWT_SECRET, algorithms=[settings.JWT_ALGORITHM])
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Sessão expirada. Faça login novamente.")
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail="Token de sessão inválido.")


def obter_usuario_logado(authorization: str | None = Header(None)) -> dict[str, Any]:
    """Dependência FastAPI que extrai e valida o token Bearer do cabeçalho Authorization."""
    if not authorization or not authorization.startswith("Bearer "):
        raise HTTPException(
            status_code=401, detail="Credenciais de autenticação ausentes ou formato inválido."
        )
    token = authorization.split(" ")[1]
    return decodificar_jwt(token)


get_current_user = obter_usuario_logado


def usuario_eh_plataforma(user: dict[str, Any] | None) -> bool:
    """Retorna True se o usuário autenticado possui privilégio global de plataforma."""
    if not user:
        return False
    return bool(user.get("plataforma") or user.get("is_admin") or user.get("admin"))


def verificar_pertencimento_rede(
    db: Session,
    user: dict[str, Any] | None,
    rede_id: str,
) -> None:
    """
    Valida que o usuário autenticado pertence à rede `rede_id` (ou é admin de plataforma).
    Lança 401 se não autenticado e 403 se não for membro ativo da rede.
    """
    if not user:
        raise HTTPException(status_code=401, detail="Usuário não autenticado.")

    if usuario_eh_plataforma(user):
        return

    email = (user.get("email") or "").strip().lower()
    if not email:
        raise HTTPException(
            status_code=401, detail="Identificação de e-mail não encontrada na sessão."
        )

    rede_norm = (rede_id or "").strip()
    if not rede_norm:
        raise HTTPException(status_code=400, detail="Identificador da rede é obrigatório.")

    # Suporte a claims explícitas de rede no token ou overrides de teste
    rede_token = (user.get("rede") or "").strip()
    redes_token = user.get("redes")
    if rede_token and rede_token == rede_norm:
        return
    if isinstance(redes_token, list | tuple | set) and rede_norm in redes_token:
        return

    row = db.execute(
        sa_text(
            "SELECT ativo FROM membros_rede WHERE rede_id = LOWER(:r) AND email = :email LIMIT 1"
        ),
        {"r": rede_norm, "email": email},
    ).fetchone()

    if not row:
        raise HTTPException(
            status_code=403,
            detail=f"Acesso negado: usuário '{email}' não pertence à rede '{rede_norm}'.",
        )

    ativo = row[0] is not False
    if not ativo:
        raise HTTPException(
            status_code=403,
            detail=f"Acesso negado: usuário '{email}' está desativado na rede '{rede_norm}'.",
        )


def exigir_membro_da_rede(
    request: Request,
    user: dict[str, Any] = Depends(obter_usuario_logado),
    db: Session = Depends(get_db),
) -> dict[str, Any]:
    """
    Dependência FastAPI que exige usuário autenticado e pertencimento ativo à rede
    informada no path (`rede_id` ou `rede`), ou privilégio global de plataforma.
    """
    rede_id = request.path_params.get("rede_id") or request.path_params.get("rede") or ""
    verificar_pertencimento_rede(db=db, user=user, rede_id=rede_id)
    return user


def obter_usuario_opcional(authorization: str | None = Header(None)) -> dict[str, Any] | None:
    """Dependência FastAPI que retorna o usuário se houver token válido, ou None."""
    if not authorization or not authorization.startswith("Bearer "):
        return None
    try:
        token = authorization.split(" ")[1]
        return jwt.decode(token, settings.JWT_SECRET, algorithms=[settings.JWT_ALGORITHM])
    except Exception:
        return None


def verificar_token_google(credential: str) -> dict[str, Any]:
    """
    Valida a autenticidade do ID Token fornecido pelo Google Identity Services.
    Retorna o payload validado com os dados do usuário.
    """
    try:
        req = google_requests.Request()
        audience = settings.GOOGLE_CLIENT_ID if settings.GOOGLE_CLIENT_ID else None
        id_info = id_token.verify_oauth2_token(credential, req, audience=audience)
    except ValueError as e:
        raise HTTPException(status_code=401, detail=f"ID Token do Google inválido: {e}")

    email = id_info.get("email")
    if not email:
        raise HTTPException(status_code=400, detail="Token do Google não contém e-mail.")
    if not id_info.get("email_verified", False):
        raise HTTPException(status_code=400, detail="E-mail do Google não verificado.")

    return id_info


def gerar_hash_cpf(cpf: str) -> str:
    """
    Anonimização LGPD: Gera hash HMAC-SHA256 do CPF higienizado (apenas números).
    Garante chave criptográfica única do projeto para evitar que o CPF seja exposto.
    """
    if not cpf:
        return ""
    limpo = re.sub(r"\D", "", cpf)
    chave = settings.hmac_secret.encode("utf-8")
    return hmac.new(chave, limpo.encode("utf-8"), hashlib.sha256).hexdigest()
