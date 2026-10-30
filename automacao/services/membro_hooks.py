# -*- coding: utf-8 -*-
"""
membro_hooks.py — Deriva campos de autorização e notifica o CG quando um
coordenador de tema é vinculado.

Equivalente a onUsuarioVinculosChange.ts + notificarCG.ts.
Registrado via core/events.on("usuarios", ...).
"""

import json
import logging
from typing import Any, Optional

from sqlalchemy import text
from sqlalchemy.orm import Session

from automacao.services.notificacao_service import (
    AlvoNotificacao, Mensagem, get_rede_info, notificar,
)
from automacao.services.email_templates import (
    esc, paragrafo, paragrafo_html, tabela, url_modulo,
)

logger = logging.getLogger(__name__)


# ═══════════════════════════════════════════════════════════════
# Hook na coleção "membros": avisa o CG quando um coord_tema é vinculado.
# Complementa notificar_cg (que escuta "usuarios" — modelo antigo).
# ═══════════════════════════════════════════════════════════════

def avisar_cg_coord_tema_membro(db: Session, rede: str, uid: str,
                                antes: Optional[dict], depois: Optional[dict]) -> None:
    if not depois or depois.get("ativo") is False:
        return

    virou_coord_tema = (
        depois.get("papel") == "coord_tema"
        and (not antes or antes.get("papel") != "coord_tema" or antes.get("ativo") is False)
    )
    if not virou_coord_tema:
        return

    try:
        info = get_rede_info(db, rede)
        sigla = info["sigla"]
        tema = str(depois.get("tema_id") or "(tema não informado)")
        quem = str(depois.get("nome") or depois.get("email") or uid).strip()

        from automacao.services.email_templates import grade
        corpo = (
            paragrafo(
                "Uma nova Coordenação de Tema foi cadastrada na Rede. O Comitê "
                "Gestor é avisado porque a designação é dele: se esta indicação "
                "não corresponde ao que foi deliberado, fale com quem administra "
                "a rede antes que o vínculo comece a produzir registro."
            )
            + grade(
                ["Pessoa", "Tema", "IES"],
                [[quem, tema, str(depois.get("ies_origem") or "—")]],
            )
        )

        notificar(
            db,
            AlvoNotificacao(rede=rede, papeis=["comite_gestor"], excluir=[uid]),
            Mensagem(
                tipo="novo_coord_tema",
                titulo="Nova indicação de Coordenação de Tema",
                assunto=f"Nova Coordenação de Tema — {tema} — Rede {sigla}",
                resumo=f"{quem} passou a coordenar o tema {tema}.",
                corpo_html=corpo,
                link=url_modulo(rede, "configuracoes"),
                meta={"uid": uid, "rede": rede, "tema": tema},
            ),
        )
    except Exception:
        logger.error("[coord-tema-membro] falha em %s para %s", rede, uid, exc_info=True)


PAPEIS_AUTHZ = {
    "comite_administrativo": "authz_ies_ca",
    "comite_gestor": "authz_redes_ca_cg",
    "coord_tema": "authz_temas_ct",
    "coord_projeto": "authz_projetos_cp",
}


def _extrair_vinculos(dados: dict) -> list[dict]:
    vinculos = dados.get("capes_global_vinculos") or dados.get("vinculos") or []
    if isinstance(vinculos, list):
        return vinculos
    return []


def _derivar_authz(vinculos: list[dict]) -> dict[str, list[str]]:
    authz: dict[str, set[str]] = {v: set() for v in PAPEIS_AUTHZ.values()}
    for v in vinculos:
        if not isinstance(v, dict):
            continue
        if v.get("ativo") is not True:
            continue
        papel = str(v.get("papel", ""))
        rede = str(v.get("rede", "")).strip()
        if not rede:
            continue

        if papel == "comite_administrativo":
            ies = v.get("ies")
            if ies:
                authz["authz_ies_ca"].add(f"{rede}/{ies}")
            authz["authz_redes_ca_cg"].add(rede)
        elif papel == "comite_gestor":
            authz["authz_redes_ca_cg"].add(rede)
        elif papel == "coord_tema":
            tema = v.get("tema_id") or v.get("tema")
            if tema:
                authz["authz_temas_ct"].add(f"{rede}/{tema}")
        elif papel == "coord_projeto":
            proj = v.get("projeto_id") or v.get("projeto")
            if proj:
                authz["authz_projetos_cp"].add(f"{rede}/{proj}")

    return {k: sorted(s) for k, s in authz.items()}


def on_usuario_vinculos_change(db: Session, _rede: str, uid: str,
                               antes: Optional[dict], depois: Optional[dict]) -> None:
    if not depois:
        return

    authz = _derivar_authz(_extrair_vinculos(depois))

    patch = json.dumps(authz)
    try:
        db.execute(
            text(
                "UPDATE colecoes_documentos SET dados = dados || CAST(:patch AS jsonb), atualizado_em = NOW() "
                "WHERE rede_id = '' AND colecao = 'usuarios' AND doc_id = :uid"
            ),
            {"uid": uid, "patch": patch},
        )
        db.commit()
    except Exception:
        logger.error("[membro] authz não gravado para %s", uid, exc_info=True)
        db.rollback()


def _vinculos_novos_de_papel(antes: Optional[dict], depois: dict, papel: str) -> list[dict]:
    if not depois:
        return []
    vinc_antes = {
        (str(v.get("rede", "")), str(v.get("tema_id") or v.get("tema", "")))
        for v in _extrair_vinculos(antes or {})
        if isinstance(v, dict) and v.get("papel") == papel and v.get("ativo") is True
    }
    novos = []
    for v in _extrair_vinculos(depois):
        if not isinstance(v, dict):
            continue
        if v.get("papel") != papel or v.get("ativo") is not True:
            continue
        chave = (str(v.get("rede", "")), str(v.get("tema_id") or v.get("tema", "")))
        if chave not in vinc_antes:
            novos.append(v)
    return novos


def notificar_cg(db: Session, _rede: str, uid: str,
                 antes: Optional[dict], depois: Optional[dict]) -> None:
    if not depois:
        return

    novos = _vinculos_novos_de_papel(antes, depois, "coord_tema")
    if not novos:
        return

    nome_ct = str(depois.get("nome") or depois.get("email") or uid).strip()

    redes_vistas: set[str] = set()
    for v in novos:
        rede = str(v.get("rede", "")).strip()
        if not rede or rede in redes_vistas:
            continue
        redes_vistas.add(rede)

        tema = v.get("tema_nome") or v.get("tema_id") or v.get("tema") or "—"
        info = get_rede_info(db, rede)
        sigla = info["sigla"]
        link = url_modulo(rede, "capes-membros")

        corpo = (
            paragrafo_html(
                f'<strong>{esc(nome_ct)}</strong> foi vinculado(a) como '
                f'<strong>Coordenador(a) de Tema</strong> na rede <strong>{esc(sigla)}</strong>.'
            )
            + tabela([("Tema", tema), ("Rede", sigla)])
            + paragrafo("Se este vínculo foi feito por engano, remova-o pelo módulo de Membros.")
        )

        notificar(
            db,
            AlvoNotificacao(rede=rede, papeis=["comite_gestor", "comite_administrativo"]),
            Mensagem(
                tipo="coord_tema_vinculado",
                titulo="Novo Coordenador de Tema vinculado",
                assunto=f"Coordenador(a) de Tema vinculado — Rede {sigla}",
                resumo=f"{nome_ct} foi vinculado como Coordenador de Tema ({tema}) na rede {sigla}.",
                corpo_html=corpo,
                link=link,
                meta={"uid": uid, "rede": rede, "tema": str(tema)},
            ),
        )
