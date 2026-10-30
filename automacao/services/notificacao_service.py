# -*- coding: utf-8 -*-
"""
notificacao_service.py — Caminho único de aviso do CAPES-Global multi-rede.

Replica notificar.ts: resolve destinatários por papel, grava notificação in-app
em colecoes_documentos e dispara e-mail via email_service.
"""

import json
import logging
import uuid
from dataclasses import dataclass, field
from datetime import datetime, timezone
from typing import Any, Optional

from sqlalchemy import text
from sqlalchemy.orm import Session

from automacao.services.email_service import send_email
from automacao.services.email_templates import (
    build_html, esc, paragrafo_html,
)

logger = logging.getLogger(__name__)


@dataclass
class Destinatario:
    uid: Optional[str]
    nome: str
    email: str
    papel: Optional[str] = None


@dataclass
class MembroAtivo(Destinatario):
    tema_id: Optional[str] = None
    projeto_id: Optional[str] = None


@dataclass
class AlvoNotificacao:
    rede: str
    papeis: list[str] = field(default_factory=list)
    uids: list[str] = field(default_factory=list)
    extras: list[dict[str, Any]] = field(default_factory=list)
    excluir: list[str] = field(default_factory=list)
    tema_id: Optional[str] = None
    projeto_id: Optional[str] = None
    membros: Optional[list[MembroAtivo]] = None


@dataclass
class Mensagem:
    tipo: str
    titulo: str
    resumo: str
    corpo_html: str
    link: str
    assunto: str = ""
    meta: dict[str, Any] = field(default_factory=dict)


def get_rede_info(db: Session, rede: str) -> dict[str, str]:
    row = db.execute(
        text("SELECT dados FROM colecoes_documentos WHERE rede_id = :r AND colecao = 'config' AND doc_id = 'rede'"),
        {"r": rede},
    ).fetchone()
    if row and isinstance(row[0], dict):
        d = row[0]
        return {"id": rede, "nome": d.get("nome", rede), "sigla": d.get("sigla", rede.upper())}
    return {"id": rede, "nome": rede, "sigla": rede.upper()}


def listar_membros_ativos(db: Session, rede: str) -> list[MembroAtivo]:
    rows = db.execute(
        text(
            "SELECT doc_id, dados FROM colecoes_documentos "
            "WHERE rede_id = :r AND colecao = 'membros' AND (dados->>'ativo')::boolean = true"
        ),
        {"r": rede},
    ).fetchall()
    membros = []
    for doc_id, dados in rows:
        if not isinstance(dados, dict):
            continue
        membros.append(MembroAtivo(
            uid=dados.get("uid") or doc_id,
            nome=dados.get("nome") or dados.get("email") or doc_id,
            email=str(dados.get("email", "")).strip(),
            papel=dados.get("papel"),
            tema_id=dados.get("tema_id"),
            projeto_id=dados.get("projeto_id"),
        ))
    return membros


def _respeita_escopo(m: MembroAtivo, alvo: AlvoNotificacao) -> bool:
    if m.papel == "coord_tema" and alvo.tema_id and m.tema_id and m.tema_id != alvo.tema_id:
        return False
    if m.papel == "coord_projeto" and alvo.projeto_id and m.projeto_id and m.projeto_id != alvo.projeto_id:
        return False
    return True


def resolver_destinatarios(db: Session, alvo: AlvoNotificacao) -> list[Destinatario]:
    excluir = set(filter(None, alvo.excluir))
    uids_pedidos = set(filter(None, alvo.uids))
    papeis = alvo.papeis or []

    saida: list[Destinatario] = []
    uids_vistos: set[str] = set()
    emails_vistos: set[str] = set()

    if papeis or uids_pedidos:
        membros = alvo.membros if alvo.membros is not None else listar_membros_ativos(db, alvo.rede)
        for m in membros:
            if m.uid in excluir:
                continue
            por_uid = m.uid in uids_pedidos
            por_papel = m.papel in papeis and _respeita_escopo(m, alvo)
            if not por_uid and not por_papel:
                continue
            if m.uid in uids_vistos:
                continue
            uids_vistos.add(m.uid)
            if m.email:
                emails_vistos.add(m.email.lower())
            saida.append(Destinatario(uid=m.uid, nome=m.nome, email=m.email, papel=m.papel))

    for e in alvo.extras:
        uid = str(e.get("uid", "")).strip() or None
        email = str(e.get("email", "")).strip()
        chave_email = email.lower()

        if uid and uid in excluir:
            continue
        if uid and uid in uids_vistos:
            continue
        if chave_email and chave_email in emails_vistos:
            continue
        if not uid and not email:
            continue

        if uid:
            uids_vistos.add(uid)
        if chave_email:
            emails_vistos.add(chave_email)
        saida.append(Destinatario(
            uid=uid,
            nome=str(e.get("nome") or email or uid or "").strip(),
            email=email,
        ))

    return saida


def enviar_notificacao(
    db: Session,
    rede: str,
    destinatarios: list[Destinatario],
    msg: Mensagem,
) -> int:
    ok = 0
    agora = datetime.now(timezone.utc).isoformat()

    for d in destinatarios:
        try:
            if d.uid:
                notif_id = str(uuid.uuid4())
                notif_dados = {
                    "tipo": msg.tipo,
                    "titulo": msg.titulo,
                    "mensagem": msg.resumo,
                    "link": msg.link,
                    "rede": rede,
                    "lida": False,
                    "created_at": agora,
                }
                if msg.meta:
                    notif_dados["meta"] = msg.meta
                db.execute(
                    text("""
                        INSERT INTO colecoes_documentos (rede_id, colecao, doc_id, dados, criado_em, atualizado_em)
                        VALUES (:r, :col, :id, CAST(:dados AS jsonb), NOW(), NOW())
                    """),
                    {
                        "r": rede,
                        "col": f"membros/{d.uid}/notificacoes",
                        "id": notif_id,
                        "dados": json.dumps(notif_dados),
                    },
                )

            if d.email:
                saudacao = paragrafo_html(
                    f'Prezado(a) <strong>{esc(d.nome or d.email)}</strong>,'
                )
                send_email(
                    d.email,
                    msg.assunto or msg.titulo,
                    build_html(msg.titulo, saudacao + msg.corpo_html, msg.link),
                )

            ok += 1
        except Exception:
            logger.error(
                "[notificar] falha ao notificar %s (%s)", d.uid or d.email, msg.tipo,
                exc_info=True,
            )

    if ok:
        db.commit()
    return ok


def notificar(db: Session, alvo: AlvoNotificacao, msg: Mensagem) -> int:
    destinatarios = resolver_destinatarios(db, alvo)
    if not destinatarios:
        logger.warning(
            "[notificar] nenhum destinatario para tipo=%s rede=%s papeis=%s",
            msg.tipo, alvo.rede, ",".join(alvo.papeis),
        )
        return 0
    ok = enviar_notificacao(db, alvo.rede, destinatarios, msg)
    logger.info(
        "[notificar] tipo=%s rede=%s destinatarios=%d ok=%d",
        msg.tipo, alvo.rede, len(destinatarios), ok,
    )
    return ok
