# -*- coding: utf-8 -*-
"""
auditoria_acesso.py — Middleware de auditoria de leitura de dados pessoais (LGPD / SEG-001).

Intercepta requisições `GET` bem-sucedidas em rotas que retornam dados pessoais
(beneficiários, bolsas, missões, membros, comitês, portabilidade LGPD) e registra
o acesso na tabela `auditoria_acesso_dados`.
"""

import logging
import re
import uuid
from typing import Optional

from fastapi import Request
from sqlalchemy import text
from starlette.middleware.base import BaseHTTPMiddleware

from app.core.database import SessionLocal
from app.core.security import decodificar_jwt
from app.models.auditoria import AuditoriaAcessoDados

logger = logging.getLogger(__name__)

# Padrões de rotas que retornam dados pessoais: (regex, tabela, grupo_rede, grupo_registro)
_ROTAS_DADOS_PESSOAIS: tuple[tuple[re.Pattern[str], str, int, Optional[int]], ...] = (
    (
        re.compile(r"^/api/lgpd/(?P<rede>[^/]+)/beneficiarios(?:/(?P<reg>[^/]+))?"),
        "beneficiarios",
        1,
        2,
    ),
    (
        re.compile(r"^/api/membros/(?P<rede>[^/]+)(?:/(?P<reg>[^/]+))?$"),
        "usuarios",
        1,
        2,
    ),
    (
        re.compile(r"^/api/mobilidade/(?P<rede>[^/]+)/bolsas(?:/(?P<reg>[^/]+))?$"),
        "bolsas_mobilidade",
        1,
        2,
    ),
    (
        re.compile(r"^/api/mobilidade/(?P<rede>[^/]+)/missoes(?:/(?P<reg>[^/]+))?$"),
        "missoes_trabalho",
        1,
        2,
    ),
    (
        re.compile(r"^/api/governanca/(?P<rede>[^/]+)/comites(?:/(?P<reg>[^/]+))?"),
        "membros_comite",
        1,
        2,
    ),
    (
        re.compile(r"^/api/(?P<rede>[^/]+)/beneficiarios(?:/(?P<reg>[^/]+))?$"),
        "beneficiarios",
        1,
        2,
    ),
    (
        re.compile(r"^/api/(?P<rede>[^/]+)/bolsas(?:/(?P<reg>[^/]+))?$"),
        "bolsas_mobilidade",
        1,
        2,
    ),
    (
        re.compile(r"^/api/(?P<rede>[^/]+)/missoes(?:/(?P<reg>[^/]+))?$"),
        "missoes_trabalho",
        1,
        2,
    ),
    (
        re.compile(r"^/api/(?P<rede>[^/]+)/membros(?:/(?P<reg>[^/]+))?$"),
        "membros_comite",
        1,
        2,
    ),
)


def _extrair_ip(request: Request) -> Optional[str]:
    forwarded = request.headers.get("x-forwarded-for")
    if forwarded:
        return forwarded.split(",")[0].strip()[:45]
    if request.client and request.client.host:
        return request.client.host[:45]
    return None


def _extrair_usuario_uuid(request: Request) -> Optional[uuid.UUID]:
    auth = request.headers.get("authorization")
    if not auth or not auth.startswith("Bearer "):
        return None
    try:
        payload = decodificar_jwt(auth.split(" ", 1)[1])
        sub = payload.get("sub")
        if not sub:
            return None
        return uuid.UUID(str(sub))
    except Exception:
        return None


def _match_rota_pessoal(path: str) -> Optional[tuple[str, Optional[str], Optional[str]]]:
    for pattern, tabela, _, _ in _ROTAS_DADOS_PESSOAIS:
        m = pattern.match(path)
        if m:
            rede_id = m.groupdict().get("rede")
            registro_id = m.groupdict().get("reg")
            return tabela, rede_id, registro_id
    return None


class AuditoriaAcessoDadosMiddleware(BaseHTTPMiddleware):
    """Registra leituras bem-sucedidas (`GET`, status < 400) em rotas com dados pessoais."""

    async def dispatch(self, request: Request, call_next):
        response = await call_next(request)

        if request.method != "GET" or response.status_code >= 400:
            return response

        match = _match_rota_pessoal(request.url.path)
        if not match:
            return response

        tabela, rede_id, registro_id = match
        operacao = "EXPORT" if "portabilidade" in request.url.path else "READ"
        ip = _extrair_ip(request)
        candidato_uid = _extrair_usuario_uuid(request)

        try:
            with SessionLocal() as db:
                usuario_id: Optional[uuid.UUID] = None
                if candidato_uid is not None:
                    existe = db.execute(
                        text("SELECT 1 FROM usuarios WHERE id = :uid"),
                        {"uid": candidato_uid},
                    ).scalar()
                    if existe:
                        usuario_id = candidato_uid

                db.add(
                    AuditoriaAcessoDados(
                        usuario_id=usuario_id,
                        tabela=tabela,
                        registro_id=registro_id,
                        operacao=operacao,
                        rede_id=rede_id,
                        ip=ip,
                    )
                )
                db.commit()
        except Exception as exc:
            logger.warning("Falha ao registrar auditoria_acesso_dados: %s", exc)

        return response
