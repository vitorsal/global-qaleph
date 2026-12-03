"""Apuração de saldo de cotas de bolsas (4.1 B.1 e C.3).

O consumo é debitado sempre na base canônica (`duracao_mensalidades`), nunca no rótulo
exibido: capacidade da cota = Quantidade × Duração (em mensalidades); a indicação que
exceder o saldo é bloqueada.
"""

from __future__ import annotations

from typing import Any

from fastapi import HTTPException, status
from sqlalchemy import func, or_
from sqlalchemy.orm import Session

from app.models.mobilidade import BolsaMobilidade
from app.models.onda0_entidades import BolsaCota
from app.services.duracao_canonica import normalizar_duracao


STATUS_SEM_CONSUMO = ("cancelada", "desistencia", "rascunho", "rejeitado")


def _nome_tema(db: Session, tema_id: Any) -> str | None:
    if not tema_id:
        return None
    from app.models.rede import Tema

    t = db.query(Tema).filter(Tema.id == tema_id).first()
    return getattr(t, "nome", None)


_GRUPOS_MODALIDADE: tuple[tuple[str, ...], ...] = (
    ("DOUTORADO_SANDUICHE", "DOUTORADO_SANDUICHE_EXTERIOR"),
    ("CAPACITACAO_CURTA", "CAPACITACAO_CURTA_DURACAO"),
    ("PROFESSOR_VISITANTE_IN", "PROFESSOR_VISITANTE_BRASIL"),
    ("JOVEM_TALENTO", "JOVEM_TALENTO_BRASIL"),
    ("POS_DOC_IN", "POS_DOUTORADO_BRASIL"),
)


def _modalidades_equivalentes(modalidade: str | None) -> tuple[str, ...]:
    mod = str(modalidade or "").strip().upper()
    for grupo in _GRUPOS_MODALIDADE:
        if mod in grupo:
            return grupo
    return (mod,)


def _cota_sem_ies(cota: BolsaCota) -> bool:
    ies = str(getattr(cota, "ies", None) or "").strip().lower()
    return not ies or ies == "comite_gestor"


def _escopo_cota(db: Session, rede_id: str, ref: Any):
    """Cotas aplicáveis a uma indicação (modalidade, IES, ano e alocação Tema/Projeto/Comitê)."""
    mods = _modalidades_equivalentes(getattr(ref, "modalidade", None))
    q = db.query(BolsaCota).filter(
        BolsaCota.rede_id == rede_id,
        BolsaCota.modalidade.in_(mods),
    )
    if ref.instituicao_id:
        ies_low = str(ref.instituicao_id).strip().lower()
        q = q.filter(
            or_(
                BolsaCota.ies.is_(None),
                BolsaCota.ies == "",
                func.lower(BolsaCota.ies) == "comite_gestor",
                func.lower(BolsaCota.ies) == ies_low,
            )
        )
    if ref.ano:
        q = q.filter(or_(BolsaCota.ano.is_(None), BolsaCota.ano == ref.ano))
    if ref.projeto_id:
        q = q.filter(
            or_(
                BolsaCota.projeto_id == ref.projeto_id,
                BolsaCota.alocacao_projeto_id == ref.projeto_id,
            )
        )
    elif ref.tema_id:
        nome = _nome_tema(db, ref.tema_id)
        conds = [
            BolsaCota.tema == str(ref.tema_id),
            BolsaCota.alocacao_tema == str(ref.tema_id),
        ]
        if nome:
            conds.extend([BolsaCota.tema == nome, BolsaCota.alocacao_tema == nome])
        q = q.filter(or_(*conds))
    else:
        q = q.filter(
            or_(
                BolsaCota.alocacao_instancia.is_(None),
                BolsaCota.alocacao_instancia == "comite_gestor",
            )
        )
    return q


def saldo_cota(
    db: Session, rede_id: str, ref: Any, *, excluir_bolsa_id: Any = None
) -> dict[str, Any] | None:
    """Capacidade, consumo e saldo (em mensalidades) das cotas que cobrem a indicação.

    Retorna None quando não há cota cadastrada para o escopo (nada a apurar).
    """
    cotas = _escopo_cota(db, rede_id, ref).all()
    if not cotas:
        return None
    capacidade = 0.0
    for c in cotas:
        mens = c.duracao_mensalidades
        if mens is None:
            _, mens = normalizar_duracao(c.duracao_meses, c.duracao_dias)
        capacidade += float(c.quantidade or 0) * float(mens or 0)

    mods = _modalidades_equivalentes(getattr(ref, "modalidade", None))
    qb = db.query(BolsaMobilidade).filter(
        BolsaMobilidade.rede_id == rede_id,
        BolsaMobilidade.modalidade.in_(mods),
        func.coalesce(BolsaMobilidade.status, "planejada").notin_(STATUS_SEM_CONSUMO),
    )
    # Cotas de Comitê Gestor / Tema sem IES são compartilhadas entre as IES do escopo.
    tem_cota_sem_ies = any(_cota_sem_ies(c) for c in cotas)
    if ref.instituicao_id and not tem_cota_sem_ies:
        qb = qb.filter(
            func.lower(BolsaMobilidade.instituicao_id) == str(ref.instituicao_id).lower()
        )
    if ref.ano:
        qb = qb.filter(or_(BolsaMobilidade.ano.is_(None), BolsaMobilidade.ano == ref.ano))
    if ref.projeto_id:
        qb = qb.filter(BolsaMobilidade.projeto_id == ref.projeto_id)
    elif ref.tema_id:
        qb = qb.filter(BolsaMobilidade.tema_id == ref.tema_id)
    else:
        qb = qb.filter(BolsaMobilidade.projeto_id.is_(None), BolsaMobilidade.tema_id.is_(None))
    if excluir_bolsa_id:
        qb = qb.filter(BolsaMobilidade.id != excluir_bolsa_id)
    consumido = 0.0
    for b in qb.all():
        mens = b.duracao_mensalidades
        if mens is None:
            _, mens = normalizar_duracao(b.duracao_meses, b.duracao_dias)
        consumido += float(mens or 0)
    return {
        "capacidade": round(capacidade, 1),
        "consumido": round(consumido, 1),
        "saldo": round(capacidade - consumido, 1),
    }


def validar_saldo_cota(
    db: Session, rede_id: str, bolsa: Any, *, excluir_bolsa_id: Any = None
) -> None:
    """Bloqueia a indicação cujo consumo (mensalidades) excede o saldo da cota."""
    if (bolsa.status or "planejada") in STATUS_SEM_CONSUMO:
        return
    _, necessario = normalizar_duracao(bolsa.duracao_meses, bolsa.duracao_dias)
    if not necessario:
        return
    info = saldo_cota(db, rede_id, bolsa, excluir_bolsa_id=excluir_bolsa_id)
    if info is None:
        return
    if necessario > info["saldo"] + 1e-9:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=(
                f"Saldo de cota insuficiente: a indicação consome {necessario} mensalidade(s), "
                f"mas a cota (Quantidade × Duração = {info['capacidade']}) tem saldo de "
                f"{info['saldo']} (consumido: {info['consumido']})."
            ),
        )
