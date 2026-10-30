# -*- coding: utf-8 -*-
"""
security.py — Criptografia, tokens JWT, validação Google OAuth e anonimização LGPD.
"""

import re
import hmac
import hashlib
from datetime import datetime, timezone, timedelta
from typing import Optional, Dict, Any
from fastapi import HTTPException, Header, Depends
import jwt
from google.oauth2 import id_token
from google.auth.transport import requests as google_requests

from automacao.core.config import settings


def criar_jwt(dados: Dict[str, Any], exp_horas: Optional[int] = None) -> str:
    """Gera um token JWT assinado para manter a sessão do usuário."""
    horas = exp_horas if exp_horas is not None else settings.JWT_EXPIRATION_HOURS
    exp = datetime.now(timezone.utc) + timedelta(hours=horas)
    
    payload = {
        "sub": str(dados.get("id") or dados.get("sub") or dados.get("email")),
        "email": dados.get("email"),
        "nome": dados.get("nome"),
        "foto": dados.get("foto"),
        "plataforma": bool(dados.get("plataforma", False)),
        "exp": exp,
        "iat": datetime.now(timezone.utc),
    }
    return jwt.encode(payload, settings.JWT_SECRET, algorithm=settings.JWT_ALGORITHM)


def decodificar_jwt(token: str) -> Dict[str, Any]:
    """Decodifica e valida a assinatura e expiração do token JWT."""
    try:
        return jwt.decode(token, settings.JWT_SECRET, algorithms=[settings.JWT_ALGORITHM])
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Sessão expirada. Faça login novamente.")
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail="Token de sessão inválido.")


def obter_usuario_logado(authorization: Optional[str] = Header(None)) -> Dict[str, Any]:
    """Dependência FastAPI que extrai e valida o token Bearer do cabeçalho Authorization."""
    if not authorization or not authorization.startswith("Bearer "):
        raise HTTPException(status_code=401, detail="Credenciais de autenticação ausentes ou formato inválido.")
    token = authorization.split(" ")[1]
    return decodificar_jwt(token)


def obter_usuario_opcional(authorization: Optional[str] = Header(None)) -> Optional[Dict[str, Any]]:
    """Dependência FastAPI que retorna o usuário se houver token válido, ou None."""
    if not authorization or not authorization.startswith("Bearer "):
        return None
    try:
        token = authorization.split(" ")[1]
        return jwt.decode(token, settings.JWT_SECRET, algorithms=[settings.JWT_ALGORITHM])
    except Exception:
        return None


def verificar_token_google(credential: str) -> Dict[str, Any]:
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

