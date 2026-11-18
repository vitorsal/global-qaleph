# -*- coding: utf-8 -*-
"""
Pacote routers — Controladores HTTP e declaração de rotas modulares da API.
"""

from app.routers import (
    auth,
    casa,
    coletores,
    configuracoes,
    cooperacao,
    curriculo,
    diagnostico,
    governanca,
    impacto,
    indicadores,
    legacy_genericos,
    lgpd,
    membros,
    metadados,
    mobilidade,
    orcamento,
    planejamento,
    producoes,
    redes,
    relatorios,
    uploads,
)


__all__ = [
    "auth",
    "uploads",
    "orcamento",
    "planejamento",
    "configuracoes",
    "diagnostico",
    "cooperacao",
    "curriculo",
    "casa",
    "mobilidade",
    "impacto",
    "producoes",
    "governanca",
    "indicadores",
    "redes",
    "membros",
    "relatorios",
    "coletores",
    "legacy_genericos",
    "metadados",
    "lgpd",
]
