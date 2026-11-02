# -*- coding: utf-8 -*-
"""
models — Declaração dos modelos relacionais do PostgreSQL via SQLAlchemy 2.0.
Estrutura modularizada por domínio (rede, governanca, cooperacao, curriculo, casa, mobilidade, producao, impacto, indicadores, orcamento, relatorios).
"""

from app.models.base import Base
from app.models.usuario import Usuario
from app.models.rede import (
    PainelConfig,
    DiagnosticoIes,
    InstituicaoRede,
    Projeto,
    Tema,
    PlanoAcao,
    TemaPpg,
)
from app.models.governanca import (
    PlanoAcaoPei,
    GovernancaIes,
    ComiteRede,
    Comite,
    MembroComite,
    PlanoGovernanca,
    MarcoGovernanca,
    Marco,
    AcaoComunicacao,
    Comunicacao,
)
from app.models.cooperacao import (
    ProjetoCooperacaoAcademica,
    ProjetoCooperacao,
    AcordoCooperacao,
    Parceria,
    CotutelaDuplaTitulacao,
    Cotutela,
    ProducaoDestaque,
)
from app.models.curriculo import (
    DisciplinaIoc,
    IniciativaIoc,
)
from app.models.casa import (
    EventoIaH,
    PresencaEstrangeiro,
)
from app.models.mobilidade import (
    DiagnosticoMobilidade,
    BolsaMobilidade,
    Bolsa,
    MissaoTrabalho,
    Missao,
)
from app.models.producao import (
    ProducaoIntelectual,
    ProducaoCientifica,
)
from app.models.impacto import (
    ParceiroNaoAcademico,
    ParceriaNaoAcademica,
    ProducaoImpactoSociedade,
    ProducaoImpacto,
)
from app.models.indicadores import (
    DimensaoIndicador,
    DimensaoBaseline,
)
from app.models.orcamento import Orcamento
from app.models.relatorios import (
    RelatorioPrestacaoContas,
    Relatorio,
)

__all__ = [
    "Base",
    "Usuario",
    "PainelConfig",
    "DiagnosticoIes",
    "InstituicaoRede",
    "Projeto",
    "Orcamento",
    "Tema",
    "PlanoAcao",
    "TemaPpg",
    "PlanoAcaoPei",
    "GovernancaIes",
    "DimensaoIndicador",
    "DimensaoBaseline",
    "DisciplinaIoc",
    "IniciativaIoc",
    "EventoIaH",
    "PresencaEstrangeiro",
    "ProjetoCooperacaoAcademica",
    "ProjetoCooperacao",
    "DiagnosticoMobilidade",
    "BolsaMobilidade",
    "Bolsa",
    "MissaoTrabalho",
    "Missao",
    "AcordoCooperacao",
    "Parceria",
    "CotutelaDuplaTitulacao",
    "Cotutela",
    "ProducaoDestaque",
    "ParceiroNaoAcademico",
    "ParceriaNaoAcademica",
    "ProducaoImpactoSociedade",
    "ProducaoImpacto",
    "ProducaoIntelectual",
    "ProducaoCientifica",
    "ComiteRede",
    "Comite",
    "MembroComite",
    "PlanoGovernanca",
    "MarcoGovernanca",
    "Marco",
    "AcaoComunicacao",
    "Comunicacao",
    "RelatorioPrestacaoContas",
    "Relatorio",
]
