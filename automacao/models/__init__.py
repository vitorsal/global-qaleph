# -*- coding: utf-8 -*-
"""
models — Declaração dos modelos relacionais do PostgreSQL via SQLAlchemy 2.0.
Estrutura modularizada por domínio (rede, governanca, cooperacao, curriculo, casa, mobilidade, producao, impacto, indicadores, orcamento, relatorios).
"""

from automacao.models.base import Base
from automacao.models.usuario import Usuario
from automacao.models.rede import (
    PainelConfig,
    DiagnosticoIes,
    InstituicaoRede,
    Projeto,
    Tema,
    PlanoAcao,
    TemaPpg,
)
from automacao.models.governanca import (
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
from automacao.models.cooperacao import (
    ProjetoCooperacaoAcademica,
    ProjetoCooperacao,
    AcordoCooperacao,
    Parceria,
    CotutelaDuplaTitulacao,
    Cotutela,
    ProducaoDestaque,
)
from automacao.models.curriculo import (
    DisciplinaIoc,
    IniciativaIoc,
)
from automacao.models.casa import (
    EventoIaH,
    PresencaEstrangeiro,
)
from automacao.models.mobilidade import (
    DiagnosticoMobilidade,
    BolsaMobilidade,
    Bolsa,
    MissaoTrabalho,
    Missao,
)
from automacao.models.producao import (
    ProducaoIntelectual,
    ProducaoCientifica,
)
from automacao.models.impacto import (
    ParceiroNaoAcademico,
    ParceriaNaoAcademica,
    ProducaoImpactoSociedade,
    ProducaoImpacto,
)
from automacao.models.indicadores import (
    DimensaoIndicador,
    DimensaoBaseline,
)
from automacao.models.orcamento import Orcamento
from automacao.models.relatorios import (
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
