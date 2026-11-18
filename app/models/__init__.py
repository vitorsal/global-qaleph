# -*- coding: utf-8 -*-
"""
models — Declaração dos modelos relacionais do PostgreSQL via SQLAlchemy 2.0.
Estrutura modularizada por domínio (rede, governanca, cooperacao, curriculo, casa, mobilidade, producao, impacto, indicadores, orcamento, relatorios).
"""

from app.models.arquivo import Arquivo
from app.models.auditoria import AuditoriaAcessoDados, AuditoriaMutacao
from app.models.base import Base
from app.models.casa import (
    EventoIaH,
    PresencaEstrangeiro,
)
from app.models.cooperacao import (
    AcordoCooperacao,
    BancaInternacional,
    Cotutela,
    CotutelaDuplaTitulacao,
    Parceria,
    ProducaoDestaque,
    ProjetoCooperacao,
    ProjetoCooperacaoAcademica,
    RedeInternacional,
    VisibilidadeInternacional,
)
from app.models.curriculo import (
    DisciplinaIoc,
    IniciativaIoc,
)
from app.models.governanca import (
    AcaoComunicacao,
    Comite,
    ComiteRede,
    CompartilhamentoInfraestrutura,
    Comunicacao,
    GovernancaIes,
    Marco,
    MarcoGovernanca,
    MembroComite,
    PlanoAcaoPei,
    PlanoGovernanca,
)
from app.models.impacto import (
    ParceiroNaoAcademico,
    ParceriaNaoAcademica,
    ProducaoImpacto,
    ProducaoImpactoSociedade,
)
from app.models.indicadores import (
    DimensaoBaseline,
    DimensaoBaselineItem,
    DimensaoIndicador,
)
from app.models.mobilidade import (
    Bolsa,
    BolsaMobilidade,
    DiagnosticoMobilidade,
    Missao,
    MissaoTrabalho,
)
from app.models.onda0_entidades import (
    AcolhimentoIah,
    BeneficiarioRede,
    BolsaCota,
    CatalogoSubrubricaAuxpe,
    CatalogoVedacao,
    ComunicacaoPpg,
    DespesaRede,
    DespesaVedacaoChecklist,
    DiagnosticoSwot,
    DocumentoRede,
    EditalInterno,
    PropriedadeIntelectual,
    RepasseRecurso,
    ReuniaoRede,
    RiscoInstitucional,
    TermoOutorga,
)
from app.models.orcamento import (
    CatalogoItemFomentoFap,
    Contrapartida,
    Devolucao,
    Fap,
    Orcamento,
    RedeParametrosOrcamentarios,
)
from app.models.producao import (
    ProducaoCientifica,
    ProducaoIntelectual,
)
from app.models.rede import (
    CatalogoGrandeAreaCapes,
    CatalogoIdhmMunicipio,
    CatalogoPoliticaPublica,
    DiagnosticoBlocoStatus,
    DiagnosticoIes,
    InstituicaoRede,
    PainelConfig,
    PlanoAcao,
    Projeto,
    Tema,
    TemaPpg,
)
from app.models.relatorios import (
    Relatorio,
    RelatorioPrestacaoContas,
)
from app.models.usuario import Usuario


__all__ = [
    "Base",
    "Arquivo",
    "AuditoriaMutacao",
    "AuditoriaAcessoDados",
    "Usuario",
    "PainelConfig",
    "DiagnosticoIes",
    "InstituicaoRede",
    "Projeto",
    "Orcamento",
    "Contrapartida",
    "Fap",
    "RedeParametrosOrcamentarios",
    "Devolucao",
    "CatalogoItemFomentoFap",
    "Tema",
    "PlanoAcao",
    "TemaPpg",
    "CatalogoIdhmMunicipio",
    "DiagnosticoBlocoStatus",
    "CatalogoPoliticaPublica",
    "CatalogoGrandeAreaCapes",
    "PlanoAcaoPei",
    "GovernancaIes",
    "DimensaoIndicador",
    "DimensaoBaselineItem",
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
    "BancaInternacional",
    "RedeInternacional",
    "VisibilidadeInternacional",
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
    "CompartilhamentoInfraestrutura",
    "PlanoGovernanca",
    "MarcoGovernanca",
    "Marco",
    "AcaoComunicacao",
    "Comunicacao",
    "RelatorioPrestacaoContas",
    "Relatorio",
    "RiscoInstitucional",
    "ReuniaoRede",
    "TermoOutorga",
    "DespesaRede",
    "RepasseRecurso",
    "CatalogoSubrubricaAuxpe",
    "CatalogoVedacao",
    "DespesaVedacaoChecklist",
    "ComunicacaoPpg",
    "AcolhimentoIah",
    "PropriedadeIntelectual",
    "DocumentoRede",
    "EditalInterno",
    "BolsaCota",
    "BeneficiarioRede",
    "DiagnosticoSwot",
]
