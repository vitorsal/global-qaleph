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

from fastapi import Request
from sqlalchemy import text
from starlette.middleware.base import BaseHTTPMiddleware

from app.core import contexto_auditoria
from app.core.database import SessionLocal
from app.core.security import _extrair_token_requisicao, decodificar_jwt
from app.models.auditoria import AuditoriaAcessoDados


logger = logging.getLogger(__name__)

# Padrões de rotas que retornam dados pessoais: (regex, tabela, grupo_rede, grupo_registro)
_ROTAS_DADOS_PESSOAIS: tuple[tuple[re.Pattern[str], str, int, int | None], ...] = (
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
    # 2.3: passaporte, matrícula e SIAPE de estrangeiros (Form. 4.2).
    (
        re.compile(r"^/api/casa/(?P<rede>[^/]+)/estrangeiros(?:/(?P<reg>[0-9a-fA-F-]{36}))?$"),
        "presencas_estrangeiros",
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
    # Onda 1.3: os termos de outorga/adesão (Anexos VIII a XII) carregam nome de
    # dirigentes e pró-reitores e o vínculo com o beneficiário outorgado, logo a
    # leitura é acesso a dado pessoal para o Edital 30.3 / Anexo VIII 2.1-d/e.
    (
        re.compile(r"^/api/(?P<rede>[^/]+)/termos(?:/(?P<reg>[^/]+))?$"),
        "termos",
        1,
        2,
    ),
    # 4.3: pedidos (contêm beneficiário/solicitante), exportações de relatórios e downloads de anexos.
    (
        re.compile(r"^/api/(?P<rede>[^/]+)/pedidos(?:/(?P<reg>[^/]+))?$"),
        "pedidos",
        1,
        2,
    ),
    (
        re.compile(r"^/api/relatorios/(?P<rede>[^/]+)/(?:(?P<reg>[^/]+)/)?exportar$"),
        "relatorios",
        1,
        2,
    ),
    (
        re.compile(r"^/api/files/(?P<reg>[^/]+)$"),
        "arquivos",
        0,
        1,
    ),
    (
        re.compile(r"^/api/uploads-protegido/(?P<rede>[^/]+)/(?P<reg>.+)$"),
        "arquivos",
        1,
        2,
    ),
)


def _extrair_ip(request: Request) -> str | None:
    from app.middleware.contexto_auditoria import extrair_ip

    return extrair_ip(request)


def _extrair_usuario_uuid(request: Request) -> uuid.UUID | None:
    """
    Identifica o autor da leitura a partir da sessão da requisição.

    Onda 1.3: antes só lia o header `Authorization: Bearer`, mas a sessão da
    plataforma trafega em cookie HttpOnly — a trilha de acesso a dados pessoais
    gravava `usuario_id = NULL` em praticamente toda leitura real, esvaziando a
    prestação de contas exigida pelo Edital 30.3 e pelo Anexo VIII 2.1-d/e.
    Passa a usar o mesmo extrator das dependências de segurança.
    """
    token = _extrair_token_requisicao(request, request.headers.get("authorization"))
    if not token:
        return None
    try:
        payload = decodificar_jwt(token)
        sub = payload.get("sub")
        if not sub:
            return None
        return uuid.UUID(str(sub))
    except Exception:
        return None


def _match_rota_pessoal(path: str) -> tuple[str, str | None, str | None] | None:
    for pattern, tabela, _, _ in _ROTAS_DADOS_PESSOAIS:
        m = pattern.match(path)
        if m:
            rede_id = m.groupdict().get("rede")
            registro_id = m.groupdict().get("reg")
            return tabela, rede_id, registro_id
    return None


def _operacao_por_rota(path: str) -> str:
    if "portabilidade" in path or path.endswith("/exportar"):
        return "EXPORT"
    if path.startswith("/api/files/") or path.startswith("/api/uploads-protegido/"):
        return "DOWNLOAD"
    return "READ"


class AuditoriaAcessoDadosMiddleware(BaseHTTPMiddleware):
    """Registra leituras, exportações e downloads bem-sucedidos (`GET`, status < 400)."""

    async def dispatch(self, request: Request, call_next):
        response = await call_next(request)

        if request.method != "GET" or response.status_code >= 400:
            return response

        match = _match_rota_pessoal(request.url.path)
        if not match:
            return response

        tabela, rede_id, registro_id = match
        operacao = _operacao_por_rota(request.url.path)
        ip = _extrair_ip(request)
        candidato_uid = _extrair_usuario_uuid(request)
        papel = contexto_auditoria.obter().get("papel")

        try:
            with SessionLocal() as db:
                usuario_id: uuid.UUID | None = None
                if candidato_uid is not None:
                    existe = db.execute(
                        text("SELECT 1 FROM usuarios WHERE id = :uid"),
                        {"uid": candidato_uid},
                    ).scalar()
                    if existe:
                        usuario_id = candidato_uid

                if tabela == "arquivos" and rede_id is None and registro_id:
                    try:
                        arq_uuid = uuid.UUID(str(registro_id))
                        rede_id = db.execute(
                            text("SELECT rede_id FROM arquivos WHERE id = :aid"),
                            {"aid": arq_uuid},
                        ).scalar()
                    except (ValueError, TypeError):
                        pass

                db.add(
                    AuditoriaAcessoDados(
                        usuario_id=usuario_id,
                        tabela=tabela,
                        registro_id=registro_id,
                        operacao=operacao,
                        rede_id=rede_id,
                        papel=str(papel)[:64] if papel else None,
                        ip=ip,
                    )
                )
                db.commit()
        except Exception as exc:
            logger.warning("Falha ao registrar auditoria_acesso_dados: %s", exc)

        return response
