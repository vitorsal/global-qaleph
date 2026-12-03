# -*- coding: utf-8 -*-
"""
conflito_interesse_service.py — Travas de conflito de interesses na seleção e na concessão
de bolsas (4.1 A.1, A.4 e item 2.3).

  - Comissão de avaliação da Chamada Interna (Form. 5.2): o Pró-Reitor ativo não avalia
    seleção em que concorre como coordenador de projeto (Edital 17.6), e ninguém avalia
    chamada em que um projeto que coordena tem candidato (2.3).
  - Indicação de bolsa: vedado parentesco até o 3º grau com o coordenador do projeto, a
    comissão de avaliação da chamada ou o portador do AUXPE (Pró-Reitor da IES); vedada a
    autoindicação de quem coordena ou já coordenou o projeto.
  - Concessão (`concedida`/`implementada`): exige as declarações de ausência de parentesco
    e de não acumulação com outra bolsa pública federal do mesmo nível (4.1 A.4).
"""

import uuid
from collections.abc import Iterable
from typing import Any

from fastapi import HTTPException
from sqlalchemy import func, or_
from sqlalchemy.orm import Session

from app.models.acesso import VinculoParentesco
from app.models.governanca import ComiteRede, MembroComite
from app.models.onda0_entidades import BeneficiarioRede, EditalInterno
from app.models.rede import Projeto


PAPEIS_PRO_REITOR = ("PRESIDENTE", "MEMBRO_PRO_REITORIA")
STATUS_CONCESSAO = ("concedida", "implementada", "em_andamento", "em_curso")
STATUS_PROJETO_ENCERRADO = ("concluido", "cancelado")


def _norm_email(v: Any) -> str:
    return str(v or "").strip().lower()


def _uuid(v: Any) -> uuid.UUID | None:
    try:
        return v if isinstance(v, uuid.UUID) else (uuid.UUID(str(v)) if v else None)
    except (TypeError, ValueError):
        return None


def emails_pro_reitores_ativos(db: Session, rede_id: str, ies: str | None = None) -> set[str]:
    """E-mails dos Pró-Reitores ativos no Comitê Gestor (da IES, quando informada)."""
    q = (
        db.query(MembroComite.email)
        .join(ComiteRede, ComiteRede.id == MembroComite.comite_id)
        .filter(
            ComiteRede.rede_id == rede_id,
            MembroComite.status == "ativo",
            MembroComite.papel_comite.in_(PAPEIS_PRO_REITOR),
            MembroComite.email.isnot(None),
        )
    )
    if ies:
        q = q.filter(func.lower(MembroComite.instituicao_id) == str(ies).strip().lower())
    return {_norm_email(e) for (e,) in q.all() if _norm_email(e)}


def _emails_de_beneficiarios(db: Session, ids: Iterable[Any]) -> set[str]:
    uids = [u for u in (_uuid(i) for i in ids) if u]
    if not uids:
        return set()
    rows = db.query(BeneficiarioRede.email).filter(BeneficiarioRede.id.in_(uids)).all()
    return {_norm_email(e) for (e,) in rows if _norm_email(e)}


def coordenadores_do_projeto(projeto: Projeto | None) -> set[uuid.UUID]:
    """Beneficiário que coordena o projeto e os que já o coordenaram."""
    if projeto is None:
        return set()
    ids = {projeto.coordenador_beneficiario_id} | set(projeto.coordenadores_anteriores_ids or [])
    return {i for i in ids if i}


def registrar_troca_de_coordenador(projeto: Projeto, novo_coordenador_id: Any) -> None:
    """Guarda o coordenador que sai em `coordenadores_anteriores_ids` (histórico da 4.1 A.1)."""
    antigo = projeto.coordenador_beneficiario_id
    if antigo and _uuid(novo_coordenador_id) != antigo:
        anteriores = list(projeto.coordenadores_anteriores_ids or [])
        if antigo not in anteriores:
            projeto.coordenadores_anteriores_ids = [*anteriores, antigo]


def _emails_comissao(edital: EditalInterno | None) -> set[str]:
    if edital is None:
        return set()
    return {
        _norm_email(m.get("email"))
        for m in (edital.comissao_avaliacao or [])
        if isinstance(m, dict) and _norm_email(m.get("email"))
    }


def _parente(db: Session, rede_id: str, email: str, outros: set[str]) -> str | None:
    outros = {o for o in outros if o and o != email}
    if not email or not outros:
        return None
    row = (
        db.query(VinculoParentesco)
        .filter(VinculoParentesco.rede_id == rede_id, VinculoParentesco.grau <= 3)
        .filter(
            or_(
                (func.lower(VinculoParentesco.email_a) == email)
                & func.lower(VinculoParentesco.email_b).in_(outros),
                (func.lower(VinculoParentesco.email_b) == email)
                & func.lower(VinculoParentesco.email_a).in_(outros),
            )
        )
        .first()
    )
    if row is None:
        return None
    return _norm_email(row.email_b if _norm_email(row.email_a) == email else row.email_a)


# ── Comissão de avaliação (Form. 5.2) ─────────────────────────────────────────


def normalizar_comissao(comissao: Any) -> list[dict[str, str]] | None:
    if comissao is None:
        return None
    if not isinstance(comissao, list):
        raise HTTPException(422, "comissao_avaliacao deve ser uma lista de {nome, email}.")
    saida: list[dict[str, str]] = []
    vistos: set[str] = set()
    for i, item in enumerate(comissao):
        if isinstance(item, str):
            item = {"email": item}
        if not isinstance(item, dict):
            raise HTTPException(422, f"comissao_avaliacao[{i}] inválido.")
        email = _norm_email(item.get("email"))
        if "@" not in email:
            raise HTTPException(422, f"comissao_avaliacao[{i}]: informe o e-mail do avaliador.")
        if email in vistos:
            continue
        vistos.add(email)
        saida.append({"nome": str(item.get("nome") or "").strip() or email, "email": email})
    return saida


def validar_comissao_avaliacao(
    db: Session,
    rede_id: str,
    comissao: Any,
    *,
    edital_id: Any = None,
    tema_id: Any = None,
) -> list[dict[str, str]] | None:
    """Normaliza a comissão e recusa avaliador em conflito (Edital 17.6 e item 2.3)."""
    membros = normalizar_comissao(comissao)
    if not membros:
        return membros
    pro_reitores = emails_pro_reitores_ativos(db, rede_id)
    edital_uuid = _uuid(edital_id)
    tema_uuid = _uuid(tema_id)
    for m in membros:
        email = m["email"]
        bens = [
            b
            for (b,) in db.query(BeneficiarioRede.id)
            .filter(
                BeneficiarioRede.rede_id == rede_id, func.lower(BeneficiarioRede.email) == email
            )
            .all()
        ]
        if not bens:
            continue
        q = db.query(Projeto).filter(
            Projeto.rede_id == rede_id,
            Projeto.coordenador_beneficiario_id.in_(bens),
            or_(
                Projeto.status.is_(None),
                ~func.lower(Projeto.status).in_(STATUS_PROJETO_ENCERRADO),
            ),
        )
        projetos = q.all()
        if not projetos:
            continue
        if email in pro_reitores:
            no_escopo = [p for p in projetos if tema_uuid is None or p.tema_id == tema_uuid]
            if no_escopo:
                raise HTTPException(
                    422,
                    f"{m['nome']} é Pró-Reitor ativo no Comitê Gestor e coordena o projeto "
                    f'"{no_escopo[0].titulo}", que concorre nesta seleção: não pode atuar como '
                    "avaliador (Edital, item 17.6).",
                )
        if edital_uuid is not None:
            from app.models.mobilidade import BolsaMobilidade

            concorre = (
                db.query(BolsaMobilidade.id)
                .filter(
                    BolsaMobilidade.edital_interno_id == edital_uuid,
                    BolsaMobilidade.projeto_id.in_([p.id for p in projetos]),
                )
                .first()
            )
            if concorre:
                raise HTTPException(
                    422,
                    f"{m['nome']} coordena projeto com candidato nesta chamada e não pode "
                    "avaliá-la (conflito de interesses — item 2.3).",
                )
    return membros


# ── Indicação e concessão de bolsa ────────────────────────────────────────────


def validar_conflitos_indicacao_bolsa(db: Session, rede_id: str, bolsa: Any, ben: Any) -> None:
    """Autoindicação e parentesco na indicação de bolsa (4.1 A.1)."""
    if ben is None:
        return
    projeto = None
    if getattr(bolsa, "projeto_id", None):
        projeto = db.query(Projeto).filter(Projeto.id == bolsa.projeto_id).first()
    coordenadores = coordenadores_do_projeto(projeto)
    if ben.id in coordenadores:
        raise HTTPException(
            422,
            "Quem coordena ou já coordenou o projeto não pode ser indicado como bolsista dele "
            "(autoindicação vedada, mesmo após deixar a coordenação — 4.1 A.1 / DOC-18).",
        )

    edital = None
    if getattr(bolsa, "edital_interno_id", None):
        edital = (
            db.query(EditalInterno)
            .filter(EditalInterno.id == _uuid(bolsa.edital_interno_id))
            .first()
        )
    comissao = _emails_comissao(edital)
    email_ben = _norm_email(getattr(ben, "email", None))
    if email_ben and email_ben in comissao:
        raise HTTPException(
            422, "Integrante da comissão de avaliação da chamada não pode ser indicado nela (2.3)."
        )
    if edital is not None and coordenadores:
        emails_coord = _emails_de_beneficiarios(db, coordenadores)
        if emails_coord & comissao:
            raise HTTPException(
                422,
                "O coordenador do projeto integra a comissão de avaliação desta chamada e não "
                "pode ter candidato nela (Edital 17.6 / item 2.3).",
            )

    grupos = {
        "coordenador do projeto": _emails_de_beneficiarios(db, coordenadores),
        "comissão de avaliação da chamada": comissao,
        "portador do AUXPE (Pró-Reitor da IES)": emails_pro_reitores_ativos(
            db, rede_id, getattr(bolsa, "instituicao_id", None)
        ),
    }
    for papel, emails in grupos.items():
        parente = _parente(db, rede_id, email_ben, emails)
        if parente:
            raise HTTPException(
                422,
                f"Indicação vedada: o bolsista tem parentesco até o 3º grau com {parente} "
                f"({papel}) — vedação ao nepotismo (4.1 A.1, Anexo X).",
            )


def exigir_declaracoes_concessao(bolsa: Any, ben: Any) -> None:
    """Concedida/implementada só com as declarações de parentesco e de não acumulação."""
    faltam = []
    if not getattr(bolsa, "declaracao_ausencia_parentesco", False):
        faltam.append("declaração de ausência de parentesco (4.1 A.1)")
    if not (
        getattr(bolsa, "declaracao_nao_acumulacao", False)
        or getattr(ben, "declaracao_nao_acumulacao", False)
    ):
        faltam.append(
            "declaração de não acumulação com outra bolsa pública federal do mesmo nível, "
            "feita pelo bolsista em Meus dados (Form. 9.9 — 4.1 A.4)"
        )
    if faltam:
        raise HTTPException(
            422, "A bolsa só pode ser concedida ou implementada com: " + "; ".join(faltam) + "."
        )
