# -*- coding: utf-8 -*-
"""
notificacao_service.py — Caminho único de aviso do CAPES-Global multi-rede.

Replica notificar.ts: resolve destinatários por papel, grava notificação in-app
na tabela notificacoes e dispara e-mail via email_service.
"""

import logging
from dataclasses import dataclass, field
from datetime import UTC, datetime
from typing import Any

from sqlalchemy import func, text
from sqlalchemy.orm import Session

from app.models.acesso import Notificacao
from app.services.email_service import send_email
from app.services.email_templates import (
    build_html,
    construir_bloco_en_notificacao,
    esc,
    paragrafo_html,
)


logger = logging.getLogger(__name__)


@dataclass
class Destinatario:
    uid: str | None
    nome: str
    email: str
    papel: str | None = None


@dataclass
class MembroAtivo(Destinatario):
    tema_id: str | None = None
    projeto_id: str | None = None


@dataclass
class AlvoNotificacao:
    rede: str
    papeis: list[str] = field(default_factory=list)
    uids: list[str] = field(default_factory=list)
    extras: list[dict[str, Any]] = field(default_factory=list)
    excluir: list[str] = field(default_factory=list)
    tema_id: str | None = None
    projeto_id: str | None = None
    membros: list[MembroAtivo] | None = None


@dataclass
class Mensagem:
    tipo: str
    titulo: str
    resumo: str
    corpo_html: str
    link: str
    assunto: str = ""
    meta: dict[str, Any] = field(default_factory=dict)
    titulo_en: str = ""
    assunto_en: str = ""
    corpo_html_en: str = ""
    bilingue: bool | None = None


_MODALIDADES_INBOUND = frozenset(
    {
        "PROFESSOR_VISITANTE_BRASIL",
        "PROFESSOR_VISITANTE_IN",
        "JOVEM_TALENTO_BRASIL",
        "JOVEM_TALENTO",
        "POS_DOUTORADO_BRASIL",
        "POS_DOC_IN",
        "DOUTORADO_SANDUICHE_BRASIL",
    }
)


def _eh_modalidade_inbound(modalidade: Any) -> bool:
    return str(modalidade or "").strip().upper() in _MODALIDADES_INBOUND


def beneficiario_eh_inbound(
    db: Session | None,
    rede: str,
    *,
    email: str | None = None,
    beneficiario_id: Any = None,
    bolsa_id: Any = None,
    ocorrencia_id: Any = None,
    pedido_id: Any = None,
    meta: dict[str, Any] | None = None,
) -> bool:
    """Identifica se o beneficiário ou vínculo pertence a modalidade inbound (IN)."""
    meta_dict = meta or {}
    fluxo_meta = str(meta_dict.get("tipo_fluxo") or "").strip().upper()
    if fluxo_meta == "IN":
        return True
    if fluxo_meta == "OUT":
        return False
    if _eh_modalidade_inbound(meta_dict.get("modalidade")):
        return True
    if db is None:
        return False

    try:
        from app.models.mobilidade import BolsaMobilidade
        from app.models.onda0_entidades import BeneficiarioRede

        b_id = bolsa_id or meta_dict.get("bolsa_id")
        if b_id:
            row = db.query(BolsaMobilidade.tipo_fluxo).filter(BolsaMobilidade.id == b_id).first()
            if row:
                return str(row[0] or "").strip().upper() == "IN"

        oc_id = ocorrencia_id or meta_dict.get("ocorrencia_id")
        if oc_id:
            from app.models.ocorrencia import OcorrenciaBolsa

            oc = db.query(OcorrenciaBolsa).filter(OcorrenciaBolsa.id == oc_id).first()
            if oc and oc.vinculo_tipo == "bolsa" and oc.vinculo_id:
                row = (
                    db.query(BolsaMobilidade.tipo_fluxo)
                    .filter(BolsaMobilidade.id == oc.vinculo_id)
                    .first()
                )
                if row:
                    return str(row[0] or "").strip().upper() == "IN"

        ped_id = pedido_id or meta_dict.get("pedido_id")
        if ped_id:
            from app.models.onda0_entidades import Pedido

            ped = db.query(Pedido).filter(Pedido.rede_id == rede, Pedido.id == str(ped_id)).first()
            if ped:
                dados_ped = getattr(ped, "dados_extras", None) or {}
                if isinstance(dados_ped, dict):
                    if str(dados_ped.get("tipo_fluxo") or "").strip().upper() == "IN":
                        return True
                    if _eh_modalidade_inbound(dados_ped.get("modalidade") or dados_ped.get("item")):
                        return True
                    if dados_ped.get("beneficiario_id") and not beneficiario_id:
                        beneficiario_id = dados_ped.get("beneficiario_id")

        if beneficiario_id:
            row = (
                db.query(BolsaMobilidade.id)
                .filter(
                    BolsaMobilidade.rede_id == rede,
                    BolsaMobilidade.beneficiario_id == beneficiario_id,
                    BolsaMobilidade.tipo_fluxo == "IN",
                )
                .first()
            )
            if row:
                return True

        email_limpo = str(email or "").strip().lower()
        if email_limpo:
            row = (
                db.query(BolsaMobilidade.id)
                .join(BeneficiarioRede, BeneficiarioRede.id == BolsaMobilidade.beneficiario_id)
                .filter(
                    BolsaMobilidade.rede_id == rede,
                    BolsaMobilidade.tipo_fluxo == "IN",
                    func.lower(BeneficiarioRede.email) == email_limpo,
                )
                .first()
            )
            if row:
                return True
    except Exception:
        return False

    return False


def get_rede_info(db: Session, rede: str) -> dict[str, str]:
    row = db.execute(
        text("SELECT nome, sigla FROM redes WHERE id = :r"),
        {"r": rede},
    ).fetchone()
    if row:
        return {"id": rede, "nome": row[0] or rede, "sigla": row[1] or rede.upper()}
    return {"id": rede, "nome": rede, "sigla": rede.upper()}


def listar_membros_ativos(db: Session, rede: str) -> list[MembroAtivo]:
    from app.services import membros_repo

    membros = []
    for dados in membros_repo.listar_dicts(db, rede, somente_ativos=True):
        doc_id = dados["email"]
        membros.append(
            MembroAtivo(
                uid=dados.get("uid") or doc_id,
                nome=dados.get("nome") or dados.get("email") or doc_id,
                email=str(dados.get("email", "")).strip(),
                papel=dados.get("papel"),
                tema_id=dados.get("tema_id"),
                projeto_id=dados.get("projeto_id"),
            )
        )
    return membros


def _respeita_escopo(m: MembroAtivo, alvo: AlvoNotificacao) -> bool:
    return not (
        m.papel == "coord_tema" and alvo.tema_id and m.tema_id and m.tema_id != alvo.tema_id
    )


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
        saida.append(
            Destinatario(
                uid=uid,
                nome=str(e.get("nome") or email or uid or "").strip(),
                email=email,
            )
        )

    return saida


def enviar_notificacao(
    db: Session,
    rede: str,
    destinatarios: list[Destinatario],
    msg: Mensagem,
) -> int:
    ok = 0
    agora = datetime.now(UTC)

    for d in destinatarios:
        try:
            if d.uid and rede and rede != "__global__":
                db.add(
                    Notificacao(
                        rede_id=rede,
                        destinatario=str(d.uid).strip().lower(),
                        tipo=msg.tipo,
                        titulo=msg.titulo,
                        mensagem=msg.resumo,
                        link=msg.link,
                        meta=msg.meta or None,
                        lida=False,
                        criado_em=agora,
                    )
                )

            if d.email:
                usar_bilingue = (
                    bool(msg.bilingue)
                    if msg.bilingue is not None
                    else (
                        d.papel in (None, "beneficiario")
                        and beneficiario_eh_inbound(db, rede, email=d.email, meta=msg.meta)
                    )
                )
                saudacao = paragrafo_html(f"Prezado(a) <strong>{esc(d.nome or d.email)}</strong>,")
                if usar_bilingue:
                    t_en, a_en, c_en = construir_bloco_en_notificacao(
                        msg.tipo, msg.titulo, msg.resumo, msg.meta
                    )
                    t_en = msg.titulo_en or t_en
                    a_en = msg.assunto_en or a_en
                    c_en = msg.corpo_html_en or c_en
                    titulo_email = (
                        msg.titulo
                        if t_en.lower() in msg.titulo.lower()
                        else f"{msg.titulo} / {t_en}"
                    )
                    assunto_base = msg.assunto or msg.titulo
                    assunto_email = (
                        assunto_base
                        if a_en.lower() in assunto_base.lower()
                        else f"{assunto_base} / {a_en}"
                    )
                    saudacao_en = paragrafo_html(f"Dear <strong>{esc(d.nome or d.email)}</strong>,")
                    corpo_email = (
                        saudacao
                        + msg.corpo_html
                        + '<hr style="border:none;border-top:1px solid #d9d9d9;margin:28px 0;">'
                        + saudacao_en
                        + c_en
                    )
                    html_final = build_html(titulo_email, corpo_email, msg.link, bilingue=True)
                else:
                    assunto_email = msg.assunto or msg.titulo
                    html_final = build_html(msg.titulo, saudacao + msg.corpo_html, msg.link)
                send_email(d.email, assunto_email, html_final)

            ok += 1
        except Exception:
            logger.error(
                "[notificar] falha ao notificar %s (%s)",
                d.uid or d.email,
                msg.tipo,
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
            msg.tipo,
            alvo.rede,
            ",".join(alvo.papeis),
        )
        return 0
    ok = enviar_notificacao(db, alvo.rede, destinatarios, msg)
    logger.info(
        "[notificar] tipo=%s rede=%s destinatarios=%d ok=%d",
        msg.tipo,
        alvo.rede,
        len(destinatarios),
        ok,
    )
    return ok
