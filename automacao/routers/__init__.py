# -*- coding: utf-8 -*-
"""
Pacote routers — Controladores HTTP e declaração de rotas modulares da API.
"""

from automacao.routers import (
    auth,
    uploads,
    orcamento,
    planejamento,
    configuracoes,
    diagnostico,
    cooperacao,
    curriculo,
    casa,
    mobilidade,
    impacto,
    producoes,
    governanca,
    indicadores,
    redes,
    membros,
    relatorios,
    coletores,
    legacy_genericos,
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
]
