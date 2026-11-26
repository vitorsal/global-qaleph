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

    payload: dict[str, Any] = {
        "sub": str(dados.get("id") or dados.get("sub") or dados.get("email")),
        "email": dados.get("email"),
        "nome": dados.get("nome"),
        "foto": dados.get("foto"),
        "plataforma": bool(dados.get("plataforma", False)),
        "exp": exp,
        "iat": datetime.now(UTC),
    }
    if dados.get("plataforma_real"):
        payload["plataforma_real"] = True
    if dados.get("dev_papel_simulado"):
        payload["dev_papel_simulado"] = str(dados["dev_papel_simulado"])
    if dados.get("dev_ies_simulada"):
        payload["dev_ies_simulada"] = str(dados["dev_ies_simulada"])
    if dados.get("dev_tema_simulado"):
        payload["dev_tema_simulado"] = str(dados["dev_tema_simulado"])
    return jwt.encode(payload, settings.JWT_SECRET, algorithm=settings.JWT_ALGORITHM)


def decodificar_jwt(token: str) -> dict[str, Any]:
    """Decodifica e valida a assinatura e expiração do token JWT."""
    try:
        return jwt.decode(token, settings.JWT_SECRET, algorithms=[settings.JWT_ALGORITHM])
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Sessão expirada. Faça login novamente.")
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail="Token de sessão inválido.")


COOKIE_SESSAO = "cgt_session"
_PLACEHOLDERS_TOKEN = {"null", "undefined", "cookie", "httponly"}


def _extrair_token_requisicao(request: Request | None, authorization: str | None) -> str | None:
    """Extrai o JWT do header Bearer (prioritário para clientes API) ou do cookie HttpOnly."""
    if authorization and authorization.startswith("Bearer "):
        token = authorization.split(" ", 1)[1].strip()
        if token and token.lower() not in _PLACEHOLDERS_TOKEN:
            return token
    if request is not None:
        cookie_tok = (request.cookies.get(COOKIE_SESSAO) or "").strip()
        if cookie_tok:
            return cookie_tok
    return None


def obter_usuario_logado(
    request: Request,
    authorization: str | None = Header(None),
) -> dict[str, Any]:
    """Dependência FastAPI que extrai e valida o JWT via Bearer header ou cookie HttpOnly."""
    token = _extrair_token_requisicao(request, authorization)
    if not token:
        raise HTTPException(
            status_code=401, detail="Credenciais de autenticação ausentes ou formato inválido."
        )
    return decodificar_jwt(token)


get_current_user = obter_usuario_logado


def simulacao_dev_ativa(user: dict[str, Any] | None) -> bool:
    """Retorna True quando o admin da plataforma está simulando um papel de rede em dev."""
    if not user or not settings.simulacao_dev_ativa:
        return False
    papel_sim = (user.get("dev_papel_simulado") or "").strip()
    return bool(user.get("plataforma_real")) and bool(papel_sim) and papel_sim != "plataforma"


def usuario_eh_plataforma(user: dict[str, Any] | None) -> bool:
    """Retorna True se o usuário autenticado possui privilégio global de plataforma ativo."""
    if not user or simulacao_dev_ativa(user):
        return False
    return bool(user.get("plataforma") or user.get("is_admin") or user.get("admin"))


def usuario_pode_simular_dev(user: dict[str, Any] | None) -> bool:
    """Retorna True se o usuário real é plataforma e a troca de perfil em dev está ativa."""
    if not user or not settings.simulacao_dev_ativa:
        return False
    return bool(
        user.get("plataforma")
        or user.get("is_admin")
        or user.get("admin")
        or user.get("plataforma_real")
    )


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

    if usuario_eh_plataforma(user) or simulacao_dev_ativa(user):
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


def resolver_contexto_acesso(
    db: Session,
    user: dict[str, Any] | None,
    rede_id: str,
) -> dict[str, Any]:
    """Resolve papel, função, IES e tema do usuário na rede (considerando simulação em dev)."""
    email = ((user or {}).get("email") or "").strip().lower()
    nome = ((user or {}).get("nome") or email).strip()
    rede_norm = (rede_id or "").strip().lower()

    if simulacao_dev_ativa(user):
        papel_sim = str((user or {}).get("dev_papel_simulado") or "").strip()
        return {
            "plataforma": False,
            "papel": papel_sim,
            "funcao_rede": papel_sim,
            "ies_origem": (user or {}).get("dev_ies_simulada"),
            "tema_id": (user or {}).get("dev_tema_simulado"),
            "email": email,
            "nome": nome,
            "simulacao_ativa": True,
        }

    if usuario_eh_plataforma(user):
        return {
            "plataforma": True,
            "papel": "plataforma",
            "funcao_rede": "plataforma",
            "ies_origem": None,
            "tema_id": None,
            "email": email,
            "nome": nome,
            "simulacao_ativa": False,
        }

    if email and rede_norm:
        try:
            row = db.execute(
                sa_text(
                    "SELECT papel, funcao_rede, ies_origem, tema_id, nome FROM membros_rede "
                    "WHERE rede_id = LOWER(:r) AND email = :email AND ativo IS NOT FALSE LIMIT 1"
                ),
                {"r": rede_norm, "email": email},
            ).fetchone()
            if row:
                return {
                    "plataforma": False,
                    "papel": row[0],
                    "funcao_rede": row[1],
                    "ies_origem": row[2],
                    "tema_id": str(row[3]) if row[3] else None,
                    "email": email,
                    "nome": (row[4] or nome),
                    "simulacao_ativa": False,
                }
        except Exception:
            pass

    return {
        "plataforma": False,
        "papel": (user or {}).get("papel"),
        "funcao_rede": (user or {}).get("funcao_rede"),
        "ies_origem": (user or {}).get("ies_origem"),
        "tema_id": (user or {}).get("tema_id"),
        "email": email,
        "nome": nome,
        "simulacao_ativa": False,
    }


def verificar_papeis(
    db: Session,
    user: dict[str, Any] | None,
    rede_id: str,
    papeis_permitidos: tuple[str, ...] | list[str] | set[str],
) -> dict[str, Any]:
    """Valida pertencimento à rede e exige um dos papéis permitidos (ou Admin da Plataforma)."""
    verificar_pertencimento_rede(db=db, user=user, rede_id=rede_id)
    if usuario_eh_plataforma(user):
        return resolver_contexto_acesso(db, user, rede_id)

    ctx = resolver_contexto_acesso(db, user, rede_id)
    papel = ctx.get("papel")
    rede_norm = (rede_id or "").strip().lower()
    if papel is None and user and (user.get("rede") or "").strip().lower() == rede_norm:
        return ctx
    if papel not in papeis_permitidos:
        raise HTTPException(
            status_code=403,
            detail="Seu perfil não possui permissão para realizar esta operação.",
        )
    return ctx


def exigir_papeis(*papeis_permitidos: str):
    """Fábrica de dependência FastAPI para controle de acesso por papel (RBAC)."""

    def _dependencia(
        request: Request,
        user: dict[str, Any] = Depends(obter_usuario_logado),
        db: Session = Depends(get_db),
    ) -> dict[str, Any]:
        rede_id = request.path_params.get("rede_id") or request.path_params.get("rede") or ""
        verificar_papeis(db=db, user=user, rede_id=rede_id, papeis_permitidos=papeis_permitidos)
        return user

    return _dependencia


def exigir_escopo_ies(ctx: dict[str, Any], ies_informada: str | None) -> str | None:
    """Para `representante_programa`, garante que leituras/escritas respeitem sua IES."""
    if ctx.get("plataforma") or ctx.get("papel") != "representante_programa":
        return ies_informada
    ies_membro = (ctx.get("ies_origem") or "").strip()
    if not ies_membro:
        return ies_informada
    if ies_informada and ies_informada.strip().lower() != ies_membro.lower():
        raise HTTPException(
            status_code=403,
            detail=f"Representante de Programa só pode operar registros da sua IES ({ies_membro}).",
        )
    return ies_membro


def obter_usuario_opcional(
    request: Request,
    authorization: str | None = Header(None),
) -> dict[str, Any] | None:
    """Dependência FastAPI que retorna o usuário se houver JWT válido (Bearer ou cookie), ou None."""
    token = _extrair_token_requisicao(request, authorization)
    if not token:
        return None
    try:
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
