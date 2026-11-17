# -*- coding: utf-8 -*-
"""
redes_service.py — Regras de negócio para criação e governança de redes.
"""

import contextlib
import json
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
    if not user.get("plataforma"):
        raise HTTPException(
            status_code=403,
            detail="Apenas administradores da plataforma podem realizar esta operação.",
        )


def exigir_pode_gerir_rede(db: Session, user: dict, rede: str):
    """Exige que o usuário seja admin da plataforma ou Comitê Administrativo da rede."""
    if user.get("plataforma"):
        return
    email = user.get("email")
    membro = db.execute(
        text("""
            SELECT dados->>'papel', dados->>'ativo'
            FROM colecoes_documentos
            WHERE rede_id = :r AND colecao = 'membros' AND LOWER(dados->>'email') = LOWER(:email)
        """),
        {"r": rede, "email": email},
    ).fetchone()
    if membro and membro[0] == "comite_administrativo" and str(membro[1]).lower() != "false":
        return
    raise HTTPException(
        status_code=403,
        detail=f"Apenas o Comitê Administrativo da rede '{rede}' pode realizar esta operação.",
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

    contrato_fim = dados.contrato.get("fim") if dados.contrato else None

    config = {
        "sigla": dados.sigla or rede_id.upper(),
        "descricao": dados.descricao or "",
        "ies_coordenadora": ies_coord,
        "vigencia": dados.vigencia or {},
        "plano": dados.plano or "completo",
        "modulos": dados.modulos or list(SLUGS_RESERVADOS - {"api", "uploads"}),
        "contrato_fim": contrato_fim,
    }

    db.execute(
        text("""
            INSERT INTO redes (id, nome, ativa, config, criado_em, atualizado_em)
            VALUES (:id, :nome, TRUE, CAST(:config AS jsonb), NOW(), NOW())
            ON CONFLICT (id) DO UPDATE SET config = CAST(:config AS jsonb), atualizado_em = NOW();
        """),
        {"id": rede_id, "nome": nome, "config": json.dumps(config)},
    )

    vig = dados.vigencia or {}
    painel_doc = {
        "id": "config",
        "rede_nome": nome,
        "periodo_inicio": vig.get("inicio") or "",
        "periodo_fim": vig.get("fim") or "",
        "atualizado_em": datetime.now(UTC).date().isoformat(),
    }
    db.execute(
        text("""
            INSERT INTO painel_config (rede_id, rede_nome, periodo_inicio, periodo_fim, atualizado_em)
            VALUES (:id, :nome, :ini, :fim, CURRENT_DATE)
            ON CONFLICT (rede_id) DO NOTHING;
        """),
        {
            "id": rede_id,
            "nome": nome,
            "ini": _parse_data_vigencia(vig.get("inicio")),
            "fim": _parse_data_vigencia(vig.get("fim")),
        },
    )
    db.execute(
        text("""
            INSERT INTO colecoes_documentos (rede_id, colecao, doc_id, dados, criado_em, atualizado_em)
            VALUES (:r, 'painel', 'config', CAST(:dados AS jsonb), NOW(), NOW())
            ON CONFLICT (rede_id, colecao, doc_id) DO NOTHING;
        """),
        {"r": rede_id, "dados": json.dumps(painel_doc)},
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
    db.execute(
        text("""
            INSERT INTO colecoes_documentos (rede_id, colecao, doc_id, dados, criado_em, atualizado_em)
            VALUES (:r, 'membros', :doc_id, CAST(:dados AS jsonb), NOW(), NOW())
            ON CONFLICT (rede_id, colecao, doc_id) DO UPDATE SET dados = CAST(:dados AS jsonb);
        """),
        {"r": rede_id, "doc_id": admin_email, "dados": json.dumps(membro_dados)},
    )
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
            SET config = jsonb_set(config, '{vigencia}', CAST(:vig AS jsonb), true),
                atualizado_em = NOW()
            WHERE id = :r;
        """),
        {"r": rede_id, "vig": json.dumps({"inicio": inicio, "fim": fim})},
    )
    hoje_iso = datetime.now(UTC).date().isoformat()
    db.execute(
        text("""
            UPDATE painel_config
            SET periodo_inicio = :ini,
                periodo_fim = :fim,
                atualizado_em = CURRENT_DATE
            WHERE rede_id = :r;
        """),
        {"r": rede_id, "ini": _parse_data_vigencia(inicio), "fim": _parse_data_vigencia(fim)},
    )
    patch_painel = json.dumps(
        {
            "id": "config",
            "periodo_inicio": inicio,
            "periodo_fim": fim,
            "atualizado_em": hoje_iso,
        }
    )
    db.execute(
        text("""
            INSERT INTO colecoes_documentos (rede_id, colecao, doc_id, dados, criado_em, atualizado_em)
            VALUES (:r, 'painel', 'config', CAST(:patch AS jsonb), NOW(), NOW())
            ON CONFLICT (rede_id, colecao, doc_id)
            DO UPDATE SET dados = colecoes_documentos.dados || CAST(:patch AS jsonb),
                          atualizado_em = NOW();
        """),
        {"r": rede_id, "patch": patch_painel},
    )
    db.commit()

    return {"ok": True, "vigencia": {"inicio": inicio, "fim": fim}}


def listar_redes(db: Session, user: dict) -> list[dict[str, Any]]:
    """Lista todas as redes provisionadas com configurações e administradores (exclusivo para plataforma)."""
    exigir_plataforma(user)

    rows = db.execute(text("SELECT id, nome, ativa, config FROM redes ORDER BY id ASC")).fetchall()
    resultado = []
    for r in rows:
        rid, rnome, rativa, rconfig = (
            r[0],
            r[1],
            bool(r[2]),
            (r[3] if isinstance(r[3], dict) else {}),
        )
        cas_rows = db.execute(
            text("""
                SELECT doc_id, dados FROM colecoes_documentos
                WHERE rede_id = :r AND colecao = 'membros'
                  AND dados->>'papel' = 'comite_administrativo'
                  AND COALESCE((dados->>'ativo')::boolean, TRUE) = TRUE
            """),
            {"r": rid},
        ).fetchall()
        cas = [
            c[1].get("email") or c[1].get("nome") or c[0]
            for c in cas_rows
            if isinstance(c[1], dict)
        ]

        item = {
            "id": rid,
            "nome": rnome,
            "ativa": rativa,
            "sigla": rconfig.get("sigla") or rid.upper(),
            "descricao": rconfig.get("descricao") or "",
            "ies_coordenadora": rconfig.get("ies_coordenadora") or "",
            "contrato": rconfig.get("contrato") or {},
            "vigencia": rconfig.get("vigencia") or {},
            "cas": cas,
        }
        item.update(rconfig)
        resultado.append(item)

    return resultado
