# -*- coding: utf-8 -*-
"""
configuracao_service.py — Regras de negócio para configuração da rede (`redes`).
"""

from datetime import UTC, datetime

from sqlalchemy.orm import Session

from app.models import Rede
from app.schemas.configuracao import PainelConfigUpdate


def obter_ou_criar(db: Session, rede_id: str) -> Rede:
    """Retorna a rede e sua configuração executiva; cria um registro com defaults se não existir."""
    rede = db.query(Rede).filter(Rede.id == rede_id).first()

    if not rede:
        rede = Rede(
            id=rede_id,
            nome=rede_id.upper(),
            ativa=True,
            atualizado_em=datetime.now(UTC),
        )
        db.add(rede)
        db.commit()
        db.refresh(rede)

    return rede


def atualizar(db: Session, rede_id: str, dados: PainelConfigUpdate) -> Rede:
    """Aplica atualizações parciais na configuração da rede."""
    rede = obter_ou_criar(db, rede_id)

    update_dict = dados.model_dump(exclude_unset=True)
    for campo, valor in update_dict.items():
        if hasattr(rede, campo):
            setattr(rede, campo, valor)

    rede.atualizado_em = datetime.now(UTC)
    db.commit()
    db.refresh(rede)

    if any(
        k in update_dict for k in ("data_assinatura_termo_outorga", "periodo_inicio", "periodo_fim")
    ):
        from app.services import governanca_service

        governanca_service.recalcular_marcos_pendentes(db, rede_id)

    return rede
