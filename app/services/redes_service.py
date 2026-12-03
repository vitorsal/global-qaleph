# -*- coding: utf-8 -*-
"""
redes_service.py — Regras de negócio para criação e governança de redes.
"""

import contextlib
import logging
import re
from datetime import UTC, date, datetime
from typing import Any

from fastapi import HTTPException
from sqlalchemy import text
from sqlalchemy.orm import Session

from app.schemas.redes import CriarRedePayload, DefinirVigenciaPayload


logger = logging.getLogger(__name__)


def _parse_data_vigencia(valor: Any) -> date | None:
    """Converte strings `AAAA-MM` ou `AAAA-MM-DD` em `date` (ou `None` se vazio)."""
    if valor is None or isinstance(valor, date):
        return valor
    texto = str(valor).strip()
    if not texto:
        return None
    if re.fullmatch(r"\d{4}-\d{2}", texto):
        texto = f"{texto}-01"
    try:
        return date.fromisoformat(texto)
    except ValueError:
        return None


SLUGS_RESERVADOS = {
    "plataforma",
    "painel",
    "meus-dados",
    "dimensoes",
    "dimensao",
    "diagnostico",
    "plano-acao",
    "convenios",
    "mobilidade",
    "curriculo-internacional",
    "producao-cientifica",
    "beneficiarios",
    "comunicacao",
    "riscos",
    "capes-pedidos",
    "relatorios",
    "orcamento",
    "instrumentos",
    "estrutura",
    "configuracoes",
    "comite-gestor",
    "api",
    "uploads",
}


def exigir_plataforma(user: dict):
    from app.core.security import usuario_eh_plataforma

    if not usuario_eh_plataforma(user):
        raise HTTPException(
            status_code=403,
            detail="Apenas administradores da plataforma podem realizar esta operação.",
        )


def exigir_pode_gerir_rede(db: Session, user: dict, rede: str):
    """Exige que o usuário seja Admin do Sistema, Comitê Administrativo ou Comitê Gestor da rede."""
    from app.core.security import (
        papeis_do_contexto,
        resolver_contexto_acesso,
        usuario_eh_plataforma,
    )

    if usuario_eh_plataforma(user):
        return
    ctx = resolver_contexto_acesso(db, user, rede)
    if papeis_do_contexto(ctx) & {"comite_administrativo", "comite_gestor"}:
        return
    raise HTTPException(
        status_code=403,
        detail=f"Apenas o Comitê Administrativo ou Comitê Gestor da rede '{rede}' pode realizar esta operação.",
    )


def criar_rede(db: Session, dados: CriarRedePayload, user: dict) -> dict[str, Any]:
    """Cria uma nova rede cliente e o seu primeiro administrador."""
    exigir_plataforma(user)

    rede_id = dados.rede_id.strip().lower()
    if not re.match(r"^[a-z0-9][a-z0-9-]{1,38}$", rede_id):
        raise HTTPException(
            status_code=400,
            detail="Identificador de rede inválido (use apenas letras minúsculas, números e hífens).",
        )
    if rede_id in SLUGS_RESERVADOS:
        raise HTTPException(
            status_code=400, detail=f"O identificador '{rede_id}' é reservado pelo sistema."
        )

    nome = dados.nome.strip()
    if not nome:
        raise HTTPException(status_code=400, detail="Nome da rede é obrigatório.")

    admin_email = dados.admin.email.strip().lower()
    if not admin_email:
        raise HTTPException(
            status_code=400, detail="E-mail do administrador inicial é obrigatório."
        )

    admin_nome = dados.admin.nome or admin_email
    ies_coord = dados.ies_coordenadora or dados.admin.ies_origem or ""

    contrato = dados.contrato or {}
    vig = dados.vigencia or {}
    sigla = dados.sigla or rede_id.upper()
    descricao = dados.descricao or ""
    plano = dados.plano or "completo"
    modulos = dados.modulos or sorted(SLUGS_RESERVADOS - {"api", "uploads"})

    db.execute(
        text("""
            INSERT INTO redes (
                id, nome, ativa, sigla, descricao, ies_coordenadora,
                plano, modulos, contrato_inicio, contrato_fim,
                periodo_inicio, periodo_fim, criado_em, atualizado_em
            )
            VALUES (
                :id, :nome, TRUE, :sigla, :descricao, :ies_coord,
                :plano, :modulos, :c_ini, :c_fim,
                :p_ini, :p_fim, NOW(), NOW()
            )
            ON CONFLICT (id) DO UPDATE SET
                nome = EXCLUDED.nome,
                sigla = EXCLUDED.sigla,
                descricao = EXCLUDED.descricao,
                ies_coordenadora = EXCLUDED.ies_coordenadora,
                plano = EXCLUDED.plano,
                modulos = EXCLUDED.modulos,
                contrato_inicio = EXCLUDED.contrato_inicio,
                contrato_fim = EXCLUDED.contrato_fim,
                periodo_inicio = COALESCE(EXCLUDED.periodo_inicio, redes.periodo_inicio),
                periodo_fim = COALESCE(EXCLUDED.periodo_fim, redes.periodo_fim),
                atualizado_em = NOW();
        """),
        {
            "id": rede_id,
            "nome": nome,
            "sigla": sigla,
            "descricao": descricao,
            "ies_coord": ies_coord,
            "plano": plano,
            "modulos": modulos,
            "c_ini": _parse_data_vigencia(contrato.get("inicio")),
            "c_fim": _parse_data_vigencia(contrato.get("fim")),
            "p_ini": _parse_data_vigencia(vig.get("inicio")),
            "p_fim": _parse_data_vigencia(vig.get("fim")),
        },
    )

    db.execute(
        text("""
            INSERT INTO usuarios (id, email, nome, criado_em, atualizado_em)
            VALUES (gen_random_uuid(), LOWER(:email), :nome, NOW(), NOW())
            ON CONFLICT (email) DO NOTHING;
        """),
        {"email": admin_email, "nome": admin_nome},
    )

    membro_dados = {
        "email": admin_email,
        "nome": admin_nome,
        "papel": "comite_administrativo",
        "ies_origem": dados.admin.ies_origem or ies_coord,
        "ativo": True,
        "cadastrado_por": user.get("email"),
        "cadastrado_em": datetime.now(UTC).isoformat(),
        "historico": [
            {
                "acao": "criacao_rede",
                "por": user.get("email"),
                "em": datetime.now(UTC).isoformat(),
                "detalhe": "Primeiro administrador na fundação da rede",
            }
        ],
    }
    from app.services import membros_repo

    membros_repo.salvar(db, rede_id, membro_dados, commit=False)
    db.commit()

    # Dispara eventos e e-mail de boas-vindas
    from app.core.events import dispatch

    with contextlib.suppress(Exception):
        dispatch(db, rede_id, "membros", admin_email, None, membro_dados)

    convite_enviado = False
    try:
        from app.services.email_service import send_email
        from app.services.email_templates import build_convite

        assunto, _tit, corpo_html = build_convite(
            email=admin_email,
            nome=admin_nome,
            papel="comite_administrativo",
            rede=rede_id,
            rede_nome=nome,
            tema="",
            projeto="",
            ies_origem=dados.admin.ies_origem or ies_coord,
            ies_coordenadora=ies_coord,
        )
        convite_enviado = bool(send_email(admin_email, assunto, corpo_html))
    except Exception as e:
        logger.warning("[redes] Falha ao enviar convite inicial para %s: %s", admin_email, e)

    return {
        "ok": True,
        "rede_id": rede_id,
        "mensagem": f"Rede '{nome}' criada com sucesso.",
        "convite_enviado": convite_enviado,
    }


def definir_vigencia(
    db: Session, rede_id: str, dados: DefinirVigenciaPayload, user: dict
) -> dict[str, Any]:
    """Define a vigência do edital da rede."""
    exigir_pode_gerir_rede(db, user, rede_id)

    inicio = dados.vigencia.inicio
    fim = dados.vigencia.fim

    db.execute(
        text("""
            UPDATE redes
            SET periodo_inicio = :ini,
                periodo_fim = :fim,
                atualizado_em = NOW()
            WHERE id = :r;
        """),
        {"r": rede_id, "ini": _parse_data_vigencia(inicio), "fim": _parse_data_vigencia(fim)},
    )
    db.commit()

    return {"ok": True, "vigencia": {"inicio": inicio, "fim": fim}}


def listar_redes(db: Session, user: dict) -> list[dict[str, Any]]:
    """Lista todas as redes provisionadas com configurações e administradores (exclusivo para plataforma)."""
    exigir_plataforma(user)

    from app.models.rede import Rede
    from app.services import membros_repo

    redes = db.query(Rede).order_by(Rede.id.asc()).all()
    resultado = []
    for rede in redes:
        cas = [
            m.email
            for m in membros_repo.listar(
                db, rede.id, somente_ativos=True, papel="comite_administrativo"
            )
        ]

        vigencia = {}
        if rede.periodo_inicio:
            vigencia["inicio"] = rede.periodo_inicio.isoformat()
        if rede.periodo_fim:
            vigencia["fim"] = rede.periodo_fim.isoformat()

        contrato = {}
        if rede.contrato_inicio:
            contrato["inicio"] = rede.contrato_inicio.isoformat()
        if rede.contrato_fim:
            contrato["fim"] = rede.contrato_fim.isoformat()

        contrato_fim = rede.contrato_fim.isoformat() if rede.contrato_fim else None

        resultado.append(
            {
                "id": rede.id,
                "nome": rede.nome,
                "ativa": bool(rede.ativa),
                "sigla": rede.sigla or rede.id.upper(),
                "descricao": rede.descricao or "",
                "ies_coordenadora": rede.ies_coordenadora or "",
                "plano": rede.plano or "completo",
                "modulos": list(rede.modulos) if isinstance(rede.modulos, list) else [],
                "contrato": contrato,
                "contrato_fim": contrato_fim,
                "vigencia": vigencia,
                "cas": cas,
            }
        )

    return resultado
