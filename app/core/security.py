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

from app.core import contexto_auditoria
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
    x_contexto_ativo: str | None = Header(None),
) -> dict[str, Any]:
    """Dependência FastAPI que extrai e valida o JWT via Bearer header ou cookie HttpOnly."""
    token = _extrair_token_requisicao(request, authorization)
    if not token:
        raise HTTPException(
            status_code=401, detail="Credenciais de autenticação ausentes ou formato inválido."
        )
    user = decodificar_jwt(token)
    # 2.3: contexto ativo (vínculo escolhido no seletor do cabeçalho), validado depois
    # contra os vínculos reais do usuário em `resolver_contexto_acesso`.
    if x_contexto_ativo and x_contexto_ativo.strip():
        user["contexto_ativo"] = x_contexto_ativo.strip()
    return user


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

    if usuario_eh_plataforma(user):
        contexto_auditoria.registrar_papel("plataforma")
        return

    if simulacao_dev_ativa(user):
        contexto_auditoria.registrar_papel((user or {}).get("dev_papel_simulado"))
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
        contexto_auditoria.registrar_papel(user.get("papel"))
        return
    if isinstance(redes_token, list | tuple | set) and rede_norm in redes_token:
        contexto_auditoria.registrar_papel(user.get("papel"))
        return

    rows = db.execute(
        sa_text(
            "SELECT ativo, papel, id FROM membros_rede "
            "WHERE rede_id = LOWER(:r) AND email = :email "
            "ORDER BY criado_em ASC, id ASC"
        ),
        {"r": rede_norm, "email": email},
    ).fetchall()
    # Perfis acumulados (2.3): basta um vínculo ativo; se só houver inativos, mantém o 403.
    ativas = [r for r in rows if r[0] is not False]
    row = ativas[0] if ativas else (rows[0] if rows else None)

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

    contexto_ativo = str(user.get("contexto_ativo") or "").strip()
    if contexto_ativo:
        row = next((r for r in ativas if str(r[2]) == contexto_ativo), row)
    contexto_auditoria.registrar_papel(row[1])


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
    ctx = _resolver_contexto_acesso(db, user, rede_id)
    # 4.3: o perfil ativo entra na trilha de auditoria das mutações desta requisição.
    contexto_auditoria.registrar_papel(ctx.get("papel"))
    return ctx


def _resolver_contexto_acesso(
    db: Session,
    user: dict[str, Any] | None,
    rede_id: str,
) -> dict[str, Any]:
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
            "projeto_id": (user or {}).get("dev_projeto_simulado"),
            "email": email,
            "nome": nome,
            "simulacao_ativa": True,
            "contexto_id": None,
            "papeis": [papel_sim] if papel_sim else [],
            "contextos": [],
        }

    if usuario_eh_plataforma(user):
        return {
            "plataforma": True,
            "papel": "plataforma",
            "funcao_rede": "plataforma",
            "ies_origem": None,
            "tema_id": None,
            "projeto_id": None,
            "email": email,
            "nome": nome,
            "simulacao_ativa": False,
            "contexto_id": None,
            "papeis": ["plataforma"],
            "contextos": [],
        }

    if email and rede_norm:
        try:
            rows = db.execute(
                sa_text(
                    "SELECT papel, funcao_rede, ies_origem, tema_id, nome, id, projeto_id "
                    "FROM membros_rede "
                    "WHERE rede_id = LOWER(:r) AND email = :email AND ativo IS NOT FALSE "
                    "ORDER BY criado_em ASC, id ASC"
                ),
                {"r": rede_norm, "email": email},
            ).fetchall()
            if rows:
                escolhido = rows[0]
                pedido = str((user or {}).get("contexto_ativo") or "").strip()
                if pedido:
                    escolhido = next((r for r in rows if str(r[5]) == pedido), rows[0])
                return {
                    "plataforma": False,
                    "papel": escolhido[0],
                    "funcao_rede": escolhido[1],
                    "ies_origem": escolhido[2],
                    "tema_id": str(escolhido[3]) if escolhido[3] else None,
                    "projeto_id": escolhido[6],
                    "email": email,
                    "nome": (escolhido[4] or nome),
                    "simulacao_ativa": False,
                    "contexto_id": str(escolhido[5]),
                    # União aditiva de permissões: todos os papéis acumulados do usuário.
                    "papeis": sorted({r[0] for r in rows}),
                    "contextos": [
                        {
                            "id": str(r[5]),
                            "papel": r[0],
                            "funcao_rede": r[1],
                            "ies_origem": r[2],
                            "tema_id": str(r[3]) if r[3] else None,
                            "projeto_id": r[6],
                        }
                        for r in rows
                    ],
                }
        except Exception:
            pass

    papel_fallback = (user or {}).get("papel")
    return {
        "plataforma": False,
        "papel": papel_fallback,
        "funcao_rede": (user or {}).get("funcao_rede"),
        "ies_origem": (user or {}).get("ies_origem"),
        "tema_id": (user or {}).get("tema_id"),
        "projeto_id": (user or {}).get("projeto_id"),
        "email": email,
        "nome": nome,
        "simulacao_ativa": False,
        "contexto_id": None,
        "papeis": [papel_fallback] if papel_fallback else [],
        "contextos": [],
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
    # Acúmulo de perfis (2.3): permissões são a união aditiva dos papéis do usuário.
    papeis_usuario = set(ctx.get("papeis") or ([papel] if papel else []))
    if not papeis_usuario.intersection(papeis_permitidos):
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


PAPEIS_SEM_RESTRICAO_IES = frozenset(
    {"plataforma", "comite_administrativo", "comite_gestor", "coord_tema"}
)


def papeis_do_contexto(ctx: dict[str, Any]) -> set[str]:
    """Retorna a união aditiva dos papéis do usuário presentes no contexto."""
    papeis = {str(p).strip() for p in (ctx.get("papeis") or []) if str(p or "").strip()}
    papel = str(ctx.get("papel") or "").strip()
    if papel:
        papeis.add(papel)
    return papeis


def valores_escopo_do_papel(ctx: dict[str, Any], papel: str, campo: str) -> list[str]:
    """Coleta valores de escopo (`ies_origem`, `tema_id`, `projeto_id`) para um papel."""
    vistos: list[str] = []
    contextos = ctx.get("contextos") or []
    for item in contextos:
        if isinstance(item, dict) and item.get("papel") == papel:
            val = str(item.get(campo) or "").strip()
            if val and val not in vistos:
                vistos.append(val)
    if ctx.get("papel") == papel or not contextos:
        val_ativo = str(ctx.get(campo) or "").strip()
        if val_ativo and val_ativo not in vistos:
            vistos.append(val_ativo)
    return vistos


def usuario_restrito_ao_escopo_ies(ctx: dict[str, Any]) -> bool:
    """True quando o usuário (considerando união aditiva) está limitado à IES do seu vínculo."""
    papeis = papeis_do_contexto(ctx)
    if ctx.get("plataforma") or (papeis & PAPEIS_SEM_RESTRICAO_IES):
        return False
    return "representante_programa" in papeis and bool(
        valores_escopo_do_papel(ctx, "representante_programa", "ies_origem")
    )


def exigir_escopo_ies(ctx: dict[str, Any], ies_informada: str | None) -> str | None:
    """Para `representante_programa` (sem papel mais amplo na união), garante escopo de IES."""
    papeis = papeis_do_contexto(ctx)
    if ctx.get("plataforma") or (papeis & PAPEIS_SEM_RESTRICAO_IES):
        return ies_informada
    if "representante_programa" not in papeis:
        return ies_informada
    ies_permitidas = valores_escopo_do_papel(ctx, "representante_programa", "ies_origem")
    if not ies_permitidas:
        return ies_informada
    if ies_informada:
        ies_norm = ies_informada.strip().lower()
        ies_match = next((i for i in ies_permitidas if i.lower() == ies_norm), None)
        if not ies_match:
            raise HTTPException(
                status_code=403,
                detail=(
                    "Representante de Programa só pode operar registros da sua IES "
                    f"({', '.join(ies_permitidas)})."
                ),
            )
        return ies_match
    return ies_permitidas[0]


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


def verificar_token_microsoft(credential: str) -> dict[str, Any]:
    """Valida o ID Token do Microsoft Entra ID (assinatura via JWKS, audiência, emissor, validade)."""
    client_id = (settings.MICROSOFT_CLIENT_ID or "").strip()
    if not client_id:
        raise HTTPException(status_code=503, detail="Login Microsoft não configurado.")
    tenant = (settings.MICROSOFT_TENANT_ID or "common").strip()
    try:
        jwks = jwt.PyJWKClient(f"https://login.microsoftonline.com/{tenant}/discovery/v2.0/keys")
        chave = jwks.get_signing_key_from_jwt(credential)
        claims = jwt.decode(
            credential,
            chave.key,
            algorithms=["RS256"],
            audience=client_id,
            options={"verify_iss": False},
        )
    except jwt.PyJWTError as e:
        raise HTTPException(status_code=401, detail=f"ID Token da Microsoft inválido: {e}")

    tid = str(claims.get("tid") or "")
    if tenant.lower() not in ("common", "organizations", "consumers") and tid != tenant:
        raise HTTPException(status_code=401, detail="Tenant Microsoft não autorizado.")
    if claims.get("iss") != f"https://login.microsoftonline.com/{tid}/v2.0":
        raise HTTPException(status_code=401, detail="Emissor do token Microsoft inválido.")

    email = str(claims.get("email") or claims.get("preferred_username") or "").strip().lower()
    if not email or "@" not in email:
        raise HTTPException(status_code=400, detail="Token da Microsoft não contém e-mail.")
    claims["email"] = email
    return claims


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
