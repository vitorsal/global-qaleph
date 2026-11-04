# -*- coding: utf-8 -*-
"""
cadastro_incompleto.py — Lembra o membro de completar o cadastro.

Equivalente a lembrarCadastroIncompleto (onSchedule) em notificarCadastros.ts.
Horário: segunda-feira 09:00 BRT (12:00 UTC).

Cada um recebe o SEU aviso, e só o seu — expor quem não entregou documento
para os colegas não é aceitável.
"""

import logging

from sqlalchemy import text

from app.core.database import SessionLocal
from app.services.email_templates import (
    destaque,
    lista,
    paragrafo,
    url_modulo,
)
from app.services.notificacao_service import (
    AlvoNotificacao,
    Mensagem,
    get_rede_info,
    listar_membros_ativos,
    notificar,
)
from app.tasks.lib.contexto_db import redes_ativas


logger = logging.getLogger(__name__)

PAPEIS_EXIGEM_DOCUMENTO = {"comite_administrativo", "comite_gestor", "coord_tema"}


def falta_no_vinculo(m: dict) -> list[str]:
    falta: list[str] = []
    nome = m.get("nome")
    if not nome or len(str(nome).strip()) < 3:
        falta.append("nome completo")
    if not m.get("ies_origem"):
        falta.append("IES de origem")
    if str(m.get("papel", "")) in PAPEIS_EXIGEM_DOCUMENTO:
        doc = m.get("documento") or {}
        if not (isinstance(doc, dict) and doc.get("arquivo")):
            falta.append("documento que comprova o papel")
    return falta


def executar():
    """Entry point chamado pelo scheduler."""
    db = SessionLocal()
    try:
        for rede in redes_ativas():
            try:
                info = get_rede_info(db, rede)
                sigla = info.get("sigla", rede.upper())
                membros = listar_membros_ativos(db, rede)

                pendentes = [
                    (
                        m,
                        falta_no_vinculo(
                            {
                                "nome": m.nome,
                                "ies_origem": getattr(m, "ies_origem", None),
                                "papel": m.papel,
                                "documento": getattr(m, "documento", None),
                                **_dados_membro(db, rede, m.uid),
                            }
                        ),
                    )
                    for m in membros
                ]
                pendentes = [(m, falta) for m, falta in pendentes if falta]
                if not pendentes:
                    continue

                for m, falta in pendentes:
                    notificar(
                        db,
                        AlvoNotificacao(rede=rede, uids=[m.uid]),
                        Mensagem(
                            tipo="cadastro_incompleto",
                            titulo="Complete o seu cadastro",
                            assunto=f"Falta completar o seu cadastro — Rede {sigla}",
                            resumo=f"Faltam {len(falta)} item(ns) no seu cadastro.",
                            corpo_html=(
                                paragrafo(
                                    "O seu acesso à rede já está ativo, mas o seu cadastro está "
                                    "incompleto. O que falta é usado nos relatórios que a Rede "
                                    "presta à CAPES — sem isso, o seu nome aparece em branco neles."
                                )
                                + destaque(
                                    "O que falta",
                                    lista([{"rotulo": f} for f in falta]),
                                    "aviso",
                                )
                                + paragrafo(
                                    "Abra Configurações e complete. Leva menos de um minuto."
                                )
                            ),
                            link=url_modulo(rede, "estrutura"),
                        ),
                    )
                logger.info("[cadastros] %s: %d vinculo(s) incompleto(s)", rede, len(pendentes))
            except Exception:
                logger.error("[cadastros] falha em %s", rede, exc_info=True)
    finally:
        db.close()


def _dados_membro(db, rede: str, uid: str) -> dict:
    row = db.execute(
        text(
            "SELECT dados FROM colecoes_documentos "
            "WHERE rede_id = :r AND colecao = 'membros' AND doc_id = :id"
        ),
        {"r": rede, "id": uid},
    ).fetchone()
    if row and isinstance(row[0], dict):
        return row[0]
    return {}
