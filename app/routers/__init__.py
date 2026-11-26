# -*- coding: utf-8 -*-
"""
Pacote routers — Controladores HTTP e declaração de rotas modulares da API.
"""

from app.routers import (
    auth,
    casa,
    colecoes_relacionais,
    coletores,
    configuracoes,
    cooperacao,
    curriculo,
    diagnostico,
    functions,
    governanca,
    impacto,
    indicadores,
    ingestao,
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
    "ingestao",
    "redes",
    "membros",
    "relatorios",
    "coletores",
    "functions",
    "metadados",
    "lgpd",
    "colecoes_relacionais",
]
