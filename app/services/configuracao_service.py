# -*- coding: utf-8 -*-
"""
configuracao_service.py — Regras de negócio para configuração do painel da rede (PainelConfig).
"""

from datetime import date

from sqlalchemy.orm import Session

from app.models import PainelConfig
from app.schemas.configuracao import PainelConfigUpdate


def obter_ou_criar(db: Session, rede_id: str) -> PainelConfig:
    """Retorna a configuração da rede; cria um registro com defaults se não existir."""
    config = db.query(PainelConfig).filter(PainelConfig.rede_id == rede_id).first()

    if not config:
        config = PainelConfig(
            rede_id=rede_id,
            rede_nome=rede_id.upper(),
            atualizado_em=date.today(),
        )
        db.add(config)
        db.commit()
        db.refresh(config)

    return config


def atualizar(db: Session, rede_id: str, dados: PainelConfigUpdate) -> PainelConfig:
    """Aplica atualizações parciais na configuração do painel."""
    config = obter_ou_criar(db, rede_id)

    update_dict = dados.model_dump(exclude_unset=True)
    for campo, valor in update_dict.items():
        if hasattr(config, campo):
            setattr(config, campo, valor)

    config.atualizado_em = date.today()
    db.commit()
    db.refresh(config)

    if any(
        k in update_dict for k in ("data_assinatura_termo_outorga", "periodo_inicio", "periodo_fim")
    ):
        from app.services import governanca_service

        governanca_service.recalcular_marcos_pendentes(db, rede_id)

    return config
