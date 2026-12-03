"""Travas de elegibilidade complementares (4.1 A.1, A.2/A.3 e A.5).

- Professor Visitante Júnior/Sênior: enquadramento pela data de doutoramento (corte de 10 anos).
- PPG em desativação/desativado ou conceito "A" sem comprovação (nota ≥ 3 na Quadrienal 2021–2024)
  não pode receber fomento.
- Pró-Reitor ativo do Comitê Gestor não pode ser bolsista (item 17.7) — também identificado por e-mail.
"""

from __future__ import annotations

from datetime import date
from typing import Any

from fastapi import HTTPException, status
from sqlalchemy import func
from sqlalchemy.orm import Session


CORTE_ANOS_PV = 10
MODALIDADES_PV = {
    "PROFESSOR_VISITANTE_JUNIOR": "junior",
    "PROFESSOR_VISITANTE_SENIOR": "senior",
}


def _anos_entre(inicio: date, fim: date) -> int:
    anos = fim.year - inicio.year
    if (fim.month, fim.day) < (inicio.month, inicio.day):
        anos -= 1
    return anos


def validar_enquadramento_professor_visitante(
    ben: Any | None, modalidade: str | None, data_referencia: date | None
) -> None:
    nivel = MODALIDADES_PV.get(modalidade or "")
    if nivel is None or ben is None:
        return
    titulacao = getattr(ben, "data_titulacao_doutorado", None)
    if titulacao is None:
        raise HTTPException(
            status.HTTP_422_UNPROCESSABLE_CONTENT,
            "Professor Visitante exige a data de doutoramento no cadastro do beneficiário "
            "(enquadramento Júnior/Sênior).",
        )
    ref = data_referencia or date.today()
    anos = _anos_entre(titulacao, ref)
    try:
        corte = titulacao.replace(year=titulacao.year + CORTE_ANOS_PV)
    except ValueError:  # 29/02
        corte = titulacao.replace(year=titulacao.year + CORTE_ANOS_PV, day=28)
    junior = ref <= corte
    if nivel == "junior" and not junior:
        raise HTTPException(
            status.HTTP_422_UNPROCESSABLE_CONTENT,
            f"Professor Visitante Júnior exige doutoramento há até {CORTE_ANOS_PV} anos "
            f"(titulado há {anos} anos); enquadre como Sênior.",
        )
    if nivel == "senior" and junior:
        raise HTTPException(
            status.HTTP_422_UNPROCESSABLE_CONTENT,
            f"Professor Visitante Sênior exige doutoramento há mais de {CORTE_ANOS_PV} anos "
            f"(titulado há {anos} anos); enquadre como Júnior.",
        )


def validar_ppg_elegivel(db: Session, rede_id: str, ppg_id: str | None) -> None:
    if not ppg_id:
        return
    from app.models.rede import TemaPpg

    linhas = (
        db.query(TemaPpg)
        .filter(TemaPpg.rede_id == rede_id, TemaPpg.codigo_ppg == str(ppg_id))
        .all()
    )
    for p in linhas:
        sit = (p.situacao_ppg or "em_funcionamento").strip().lower()
        if sit in ("em_desativacao", "desativado"):
            raise HTTPException(
                status.HTTP_422_UNPROCESSABLE_CONTENT,
                f"PPG '{ppg_id}' em situação '{sit}' não pode receber bolsas (FAQ III 16–17).",
            )
        if str(p.nota or "").strip().upper() == "A" and p.elegivel_fomento is not True:
            raise HTTPException(
                status.HTTP_422_UNPROCESSABLE_CONTENT,
                f"PPG '{ppg_id}' com conceito 'A' só recebe fomento após comprovar nota ≥ 3 na "
                "Avaliação Quadrienal 2021–2024.",
            )


def validar_pro_reitor_sem_bolsa(db: Session, rede_id: str, ben: Any | None) -> None:
    """Item 17.7 — identifica o Pró-Reitor por e-mail (além do nome, já checado em DOC-18)."""
    email = (getattr(ben, "email", None) or "").strip().lower()
    if not email:
        return
    from app.models.governanca import Comite, MembroComite

    achou = (
        db.query(MembroComite.id)
        .join(Comite, Comite.id == MembroComite.comite_id)
        .filter(
            Comite.rede_id == rede_id,
            MembroComite.status == "ativo",
            MembroComite.papel_comite.in_(("PRESIDENTE", "MEMBRO_PRO_REITORIA")),
            func.lower(MembroComite.email) == email,
        )
        .first()
    )
    if achou:
        raise HTTPException(
            status.HTTP_422_UNPROCESSABLE_CONTENT,
            "Pró-Reitor ativo no Comitê Gestor não pode ser bolsista (Edital 17.7).",
        )


def validar_elegibilidade_complementar(
    db: Session,
    rede_id: str,
    *,
    ben: Any | None,
    modalidade: str | None,
    ppg_id: str | None,
    data_inicio: date | None,
) -> None:
    validar_enquadramento_professor_visitante(ben, modalidade, data_inicio)
    validar_ppg_elegivel(db, rede_id, ppg_id)
    validar_pro_reitor_sem_bolsa(db, rede_id, ben)
