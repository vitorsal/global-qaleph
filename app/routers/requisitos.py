# -*- coding: utf-8 -*-
"""
requisitos.py — Router do módulo de fórum de revisão inline de Requisitos do Sistema.

Rota base: /api/requisitos
Acesso permitido: Admin da Plataforma, Comitê Gestor, Comitê Administrativo (qualquer rede).
"""

import asyncio
import logging
from datetime import UTC, datetime
from typing import Any
from uuid import UUID

from fastapi import APIRouter, BackgroundTasks, Depends, HTTPException, Query, Request
from pydantic import BaseModel
from sqlalchemy import text
from sqlalchemy.orm import Session

from app.core.config import settings
from app.core.database import get_db
from app.core.security import obter_usuario_logado, obter_usuario_opcional, usuario_eh_plataforma
from app.models.requisitos import ReqMensagem, ReqThread, STATUS_THREAD
from app.services.email_service import send_email_async


logger = logging.getLogger(__name__)

router = APIRouter(prefix="/api/requisitos", tags=["Requisitos"])

_PAPEIS_PERMITIDOS = {"comite_gestor", "comite_administrativo"}


# ── Helpers ──────────────────────────────────────────────────────────────────


def _tem_acesso_requisitos(user: dict[str, Any] | None, db: Session) -> bool:
    """True se o usuário for Admin da Plataforma ou tiver papel CG/CA em qualquer rede ativa."""
    if not user:
        return False
    if usuario_eh_plataforma(user):
        return True
    email = (user.get("email") or "").strip().lower()
    if not email:
        return False
    row = db.execute(
        text(
            "SELECT 1 FROM membros_rede "
            "WHERE email = :email AND papel IN ('comite_gestor','comite_administrativo') "
            "AND ativo IS NOT FALSE LIMIT 1"
        ),
        {"email": email},
    ).fetchone()
    return row is not None


def _perfil_label(user: dict[str, Any], db: Session) -> str:
    if usuario_eh_plataforma(user):
        return "Admin"
    email = (user.get("email") or "").strip().lower()
    if not email:
        return "Membro"
    row = db.execute(
        text(
            "SELECT papel FROM membros_rede "
            "WHERE email = :email AND ativo IS NOT FALSE "
            "ORDER BY CASE papel "
            "  WHEN 'comite_gestor' THEN 1 "
            "  WHEN 'comite_administrativo' THEN 2 "
            "  ELSE 3 END LIMIT 1"
        ),
        {"email": email},
    ).fetchone()
    if not row:
        return "Membro"
    papel = row[0]
    if papel == "comite_gestor":
        return "Comitê Gestor"
    if papel == "comite_administrativo":
        return "Comitê Administrativo"
    return "Membro"


def _ies_do_usuario(user: dict[str, Any], db: Session) -> str | None:
    email = (user.get("email") or "").strip().lower()
    if not email:
        return None
    row = db.execute(
        text(
            "SELECT ies_origem FROM membros_rede "
            "WHERE email = :email AND ativo IS NOT FALSE LIMIT 1"
        ),
        {"email": email},
    ).fetchone()
    return row[0] if row else None


def _pode_alterar_status(user: dict[str, Any], db: Session) -> bool:
    if usuario_eh_plataforma(user):
        return True
    email = (user.get("email") or "").strip().lower()
    if not email:
        return False
    row = db.execute(
        text(
            "SELECT 1 FROM membros_rede "
            "WHERE email = :email AND papel IN ('comite_gestor','comite_administrativo') "
            "AND ativo IS NOT FALSE LIMIT 1"
        ),
        {"email": email},
    ).fetchone()
    return row is not None


def _thread_to_dict(thread: ReqThread, mensagens: list[ReqMensagem]) -> dict:
    return {
        "id": str(thread.id),
        "page_slug": thread.page_slug,
        "section_anchor": thread.section_anchor,
        "quote_exact": thread.quote_exact,
        "quote_prefix": thread.quote_prefix,
        "quote_suffix": thread.quote_suffix,
        "doc_version": thread.doc_version,
        "status": thread.status,
        "autor_email": thread.autor_email,
        "criado_em": thread.criado_em.isoformat() if thread.criado_em else None,
        "atualizado_em": thread.atualizado_em.isoformat() if thread.atualizado_em else None,
        "resolvido_por": thread.resolvido_por,
        "resolvido_em": thread.resolvido_em.isoformat() if thread.resolvido_em else None,
        "mensagens": [
            {
                "id": str(m.id),
                "autor_email": m.autor_email,
                "autor_nome": m.autor_nome,
                "autor_perfil": m.autor_perfil,
                "autor_ies": m.autor_ies,
                "corpo": m.corpo,
                "criado_em": m.criado_em.isoformat() if m.criado_em else None,
                "editado_em": m.editado_em.isoformat() if m.editado_em else None,
            }
            for m in sorted(mensagens, key=lambda x: x.criado_em or datetime.min)
        ],
    }


def _notificar_participantes(
    thread: ReqThread,
    nova_mensagem: ReqMensagem,
    todos_mensagens: list[ReqMensagem],
) -> None:
    """Envia e-mail async a todos os participantes da thread, exceto o autor da nova mensagem."""
    participantes = {
        m.autor_email
        for m in todos_mensagens
        if m.autor_email and m.id != nova_mensagem.id
    }
    participantes.discard(nova_mensagem.autor_email)
    if not participantes:
        return

    link = f"{settings.SITE_URL}/requisitos/{thread.page_slug}/#thread-{thread.id}"
    autor_label = nova_mensagem.autor_nome or nova_mensagem.autor_email
    subject = f"[Requisitos] Nova resposta na discussão — {thread.page_slug}"
    html_body = (
        f"<p><strong>{autor_label}</strong> respondeu na thread de requisitos.</p>"
        f"<blockquote>{_escape_html(nova_mensagem.corpo[:300])}</blockquote>"
        f'<p><a href="{link}">Ver discussão</a></p>'
    )

    for dest in participantes:
        try:
            asyncio.get_event_loop().run_until_complete(
                send_email_async(dest, subject, html_body)
            )
        except Exception:
            logger.info("[requisitos] E-mail notificação (simulado/dev) para %s", dest)


def _notificar_status(thread: ReqThread, novo_status: str, alterado_por: str) -> None:
    """Notifica o autor da thread sobre alteração de status."""
    link = f"{settings.SITE_URL}/requisitos/{thread.page_slug}/#thread-{thread.id}"
    subject = f"[Requisitos] Status atualizado: {novo_status} — {thread.page_slug}"
    html_body = (
        f"<p>O status da sua discussão foi alterado para <strong>{novo_status}</strong>"
        f" por <strong>{alterado_por}</strong>.</p>"
        f'<p><a href="{link}">Ver discussão</a></p>'
    )
    try:
        asyncio.get_event_loop().run_until_complete(
            send_email_async(thread.autor_email, subject, html_body)
        )
    except Exception:
        logger.info(
            "[requisitos] E-mail status (simulado/dev) para %s", thread.autor_email
        )


def _escape_html(s: str) -> str:
    return (
        s.replace("&", "&amp;")
        .replace("<", "&lt;")
        .replace(">", "&gt;")
        .replace('"', "&quot;")
    )


# ── Schemas Pydantic ──────────────────────────────────────────────────────────


class CriarThreadBody(BaseModel):
    page_slug: str
    section_anchor: str | None = None
    quote_exact: str | None = None
    quote_prefix: str | None = None
    quote_suffix: str | None = None
    doc_version: str = "v1.0"
    corpo: str


class AdicionarMensagemBody(BaseModel):
    corpo: str


class EditarMensagemBody(BaseModel):
    corpo: str


class AlterarStatusBody(BaseModel):
    status: str
    nota: str | None = None


# ── Endpoints ─────────────────────────────────────────────────────────────────


@router.get("/auth-check", summary="Verificação de acesso para Nginx auth_request")
def auth_check(
    request: Request,
    db: Session = Depends(get_db),
):
    """
    Retorna 200 se o usuário tiver sessão válida e perfil autorizado.
    Retorna 401 se não autenticado. Retorna 403 se autenticado sem permissão.
    Usado exclusivamente pelo Nginx como auth_request para /requisitos/.
    """
    user = obter_usuario_opcional(request)
    if not user:
        raise HTTPException(status_code=401, detail="Não autenticado.")
    if not _tem_acesso_requisitos(user, db):
        raise HTTPException(status_code=403, detail="Acesso negado ao módulo de Requisitos.")
    return {"ok": True}


@router.get("/me", summary="Dados do usuário logado no contexto de Requisitos")
def me(
    request: Request,
    db: Session = Depends(get_db),
    user: dict = Depends(obter_usuario_logado),
):
    if not _tem_acesso_requisitos(user, db):
        raise HTTPException(status_code=403, detail="Acesso negado ao módulo de Requisitos.")
    perfil = _perfil_label(user, db)
    ies = _ies_do_usuario(user, db)
    return {
        "email": user.get("email"),
        "nome": user.get("nome"),
        "perfil": perfil,
        "ies": ies,
        "pode_alterar_status": _pode_alterar_status(user, db),
    }


@router.get("/threads", summary="Lista threads com mensagens")
def listar_threads(
    request: Request,
    page_slug: str | None = Query(None),
    status: str | None = Query(None),
    autor_email: str | None = Query(None),
    db: Session = Depends(get_db),
    user: dict = Depends(obter_usuario_logado),
):
    if not _tem_acesso_requisitos(user, db):
        raise HTTPException(status_code=403, detail="Acesso negado ao módulo de Requisitos.")

    q = db.query(ReqThread)
    if page_slug:
        q = q.filter(ReqThread.page_slug == page_slug)
    if status:
        q = q.filter(ReqThread.status == status)
    if autor_email:
        q = q.filter(ReqThread.autor_email == autor_email.strip().lower())

    threads = q.order_by(ReqThread.criado_em.desc()).all()
    thread_ids = [t.id for t in threads]

    mensagens_map: dict[Any, list[ReqMensagem]] = {t.id: [] for t in threads}
    if thread_ids:
        msgs = (
            db.query(ReqMensagem)
            .filter(ReqMensagem.thread_id.in_(thread_ids))
            .order_by(ReqMensagem.criado_em)
            .all()
        )
        for m in msgs:
            mensagens_map[m.thread_id].append(m)

    return [_thread_to_dict(t, mensagens_map[t.id]) for t in threads]


@router.post("/threads", status_code=201, summary="Cria thread + primeira mensagem")
def criar_thread(
    body: CriarThreadBody,
    background_tasks: BackgroundTasks,
    request: Request,
    db: Session = Depends(get_db),
    user: dict = Depends(obter_usuario_logado),
):
    if not _tem_acesso_requisitos(user, db):
        raise HTTPException(status_code=403, detail="Acesso negado ao módulo de Requisitos.")
    if not body.corpo or not body.corpo.strip():
        raise HTTPException(status_code=422, detail="O campo 'corpo' não pode ser vazio.")
    if not body.page_slug or not body.page_slug.strip():
        raise HTTPException(status_code=422, detail="O campo 'page_slug' é obrigatório.")

    email = (user.get("email") or "").strip().lower()
    perfil = _perfil_label(user, db)
    ies = _ies_do_usuario(user, db)

    thread = ReqThread(
        page_slug=body.page_slug.strip(),
        section_anchor=body.section_anchor,
        quote_exact=body.quote_exact,
        quote_prefix=body.quote_prefix,
        quote_suffix=body.quote_suffix,
        doc_version=body.doc_version,
        status="aberta",
        autor_email=email,
    )
    db.add(thread)
    db.flush()

    msg = ReqMensagem(
        thread_id=thread.id,
        autor_email=email,
        autor_nome=user.get("nome"),
        autor_perfil=perfil,
        autor_ies=ies,
        corpo=body.corpo.strip(),
    )
    db.add(msg)
    db.commit()
    db.refresh(thread)
    db.refresh(msg)

    return _thread_to_dict(thread, [msg])


@router.post(
    "/threads/{thread_id}/mensagens",
    status_code=201,
    summary="Adiciona resposta em thread existente",
)
def adicionar_mensagem(
    thread_id: UUID,
    body: AdicionarMensagemBody,
    background_tasks: BackgroundTasks,
    request: Request,
    db: Session = Depends(get_db),
    user: dict = Depends(obter_usuario_logado),
):
    if not _tem_acesso_requisitos(user, db):
        raise HTTPException(status_code=403, detail="Acesso negado ao módulo de Requisitos.")
    if not body.corpo or not body.corpo.strip():
        raise HTTPException(status_code=422, detail="O campo 'corpo' não pode ser vazio.")

    thread = db.query(ReqThread).filter(ReqThread.id == thread_id).first()
    if not thread:
        raise HTTPException(status_code=404, detail="Thread não encontrada.")

    email = (user.get("email") or "").strip().lower()
    perfil = _perfil_label(user, db)
    ies = _ies_do_usuario(user, db)

    msg = ReqMensagem(
        thread_id=thread.id,
        autor_email=email,
        autor_nome=user.get("nome"),
        autor_perfil=perfil,
        autor_ies=ies,
        corpo=body.corpo.strip(),
    )
    db.add(msg)
    thread.atualizado_em = datetime.now(UTC)
    db.commit()
    db.refresh(msg)

    todas = db.query(ReqMensagem).filter(ReqMensagem.thread_id == thread.id).all()
    background_tasks.add_task(_notificar_participantes, thread, msg, todas)

    return {
        "id": str(msg.id),
        "autor_email": msg.autor_email,
        "autor_nome": msg.autor_nome,
        "autor_perfil": msg.autor_perfil,
        "autor_ies": msg.autor_ies,
        "corpo": msg.corpo,
        "criado_em": msg.criado_em.isoformat() if msg.criado_em else None,
        "editado_em": None,
    }


@router.patch("/mensagens/{mensagem_id}", summary="Edita mensagem (somente autor)")
def editar_mensagem(
    mensagem_id: UUID,
    body: EditarMensagemBody,
    request: Request,
    db: Session = Depends(get_db),
    user: dict = Depends(obter_usuario_logado),
):
    if not _tem_acesso_requisitos(user, db):
        raise HTTPException(status_code=403, detail="Acesso negado ao módulo de Requisitos.")
    if not body.corpo or not body.corpo.strip():
        raise HTTPException(status_code=422, detail="O campo 'corpo' não pode ser vazio.")

    msg = db.query(ReqMensagem).filter(ReqMensagem.id == mensagem_id).first()
    if not msg:
        raise HTTPException(status_code=404, detail="Mensagem não encontrada.")

    email = (user.get("email") or "").strip().lower()
    if msg.autor_email.lower() != email:
        raise HTTPException(status_code=403, detail="Apenas o autor pode editar esta mensagem.")

    msg.corpo = body.corpo.strip()
    msg.editado_em = datetime.now(UTC)
    db.commit()

    return {
        "id": str(msg.id),
        "corpo": msg.corpo,
        "editado_em": msg.editado_em.isoformat() if msg.editado_em else None,
    }


@router.patch(
    "/threads/{thread_id}/status",
    summary="Altera status de thread (Admin / Comitê)",
)
def alterar_status(
    thread_id: UUID,
    body: AlterarStatusBody,
    background_tasks: BackgroundTasks,
    request: Request,
    db: Session = Depends(get_db),
    user: dict = Depends(obter_usuario_logado),
):
    if not _pode_alterar_status(user, db):
        raise HTTPException(
            status_code=403,
            detail="Apenas Admin ou membros do Comitê podem alterar o status.",
        )
    if body.status not in STATUS_THREAD:
        raise HTTPException(
            status_code=422,
            detail=f"Status inválido. Valores aceitos: {', '.join(STATUS_THREAD)}",
        )

    thread = db.query(ReqThread).filter(ReqThread.id == thread_id).first()
    if not thread:
        raise HTTPException(status_code=404, detail="Thread não encontrada.")

    email = (user.get("email") or "").strip().lower()
    antigo_status = thread.status
    thread.status = body.status
    thread.atualizado_em = datetime.now(UTC)

    if body.status in ("incorporada", "recusada"):
        thread.resolvido_por = email
        thread.resolvido_em = datetime.now(UTC)

    if body.nota and body.nota.strip():
        nota_msg = ReqMensagem(
            thread_id=thread.id,
            autor_email=email,
            autor_nome=user.get("nome"),
            autor_perfil=_perfil_label(user, db),
            autor_ies=_ies_do_usuario(user, db),
            corpo=f"[Status alterado de **{antigo_status}** para **{body.status}**] {body.nota.strip()}",
        )
        db.add(nota_msg)

    db.commit()
    db.refresh(thread)

    background_tasks.add_task(_notificar_status, thread, body.status, email)

    return {"id": str(thread.id), "status": thread.status}
