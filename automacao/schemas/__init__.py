# -*- coding: utf-8 -*-
"""
Pacote schemas — Contratos de dados Pydantic (validação de entrada e saída da API).
"""

from automacao.schemas.auth import (
    GoogleAuthPayload,
    UsuarioResponse,
    SessaoMembroResponse,
    AuthLoginResponse,
    AuthMeResponse,
    RedeItem,
    MinhasRedesResponse,
    AuthConfigResponse,
)
from automacao.schemas.uploads import UploadArquivoResponse
from automacao.schemas.orcamento import (
    OrcamentoCreate,
    OrcamentoUpdate,
    OrcamentoResponse,
    OrcamentoResumo,
)
from automacao.schemas.planejamento import (
    TemaCreate,
    TemaUpdate,
    TemaResponse,
    TemaComPlanosResponse,
    PlanoAcaoCreate,
    PlanoAcaoUpdate,
    PlanoAcaoResponse,
    PlanoAcaoPeiCreate,
    PlanoAcaoPeiUpdate,
    PlanoAcaoPeiResponse,
)
from automacao.schemas.pedidos import (
    SolicitacaoBolsaPayload,
    PedidoGenericoPayload,
    validar_payload_pedido_bolsa,
    validar_regras_duracao_capes,
    identificar_modalidade_bolsa,
)
from automacao.schemas.cooperacao import (
    RegiaoGeograficaEnum,
    TipoParceriaEnum,
    TipoTitulacaoEnum,
    AcordoCooperacaoCreate,
    AcordoCooperacaoUpdate,
    AcordoCooperacaoResponse,
    EstatisticasAcordosResponse,
    CotutelaDuplaTitulacaoCreate,
    CotutelaDuplaTitulacaoUpdate,
    CotutelaDuplaTitulacaoResponse,
    ResumoCotutelasResponse,
    ProducaoDestaqueCreate,
    ProducaoDestaqueUpdate,
    ProducaoDestaqueResponse,
    EstatisticasProducoesDestaqueResponse,
)
from automacao.schemas.impacto import (
    TipoEntidadeNaoAcademicaEnum,
    ParceiroNaoAcademicoCreate,
    ParceiroNaoAcademicoUpdate,
    ParceiroNaoAcademicoResponse,
    ProducaoImpactoSociedadeCreate,
    ProducaoImpactoSociedadeUpdate,
    ProducaoImpactoSociedadeResponse,
    ConsolidadoImpactoResponse,
    IesImpactoItem,
)
from automacao.schemas.producoes import (
    FaseProjetoEnum,
    CategoriaProducaoEnum,
    ProducaoIntelectualCreate,
    ProducaoIntelectualUpdate,
    ProducaoIntelectualResponse,
    EstatisticasProducoesResponse,
)

__all__ = [
    "GoogleAuthPayload",
    "UsuarioResponse",
    "SessaoMembroResponse",
    "AuthLoginResponse",
    "AuthMeResponse",
    "RedeItem",
    "MinhasRedesResponse",
    "AuthConfigResponse",
    "UploadArquivoResponse",
    "OrcamentoCreate",
    "OrcamentoUpdate",
    "OrcamentoResponse",
    "OrcamentoResumo",
    "TemaCreate",
    "TemaUpdate",
    "TemaResponse",
    "TemaComPlanosResponse",
    "PlanoAcaoCreate",
    "PlanoAcaoUpdate",
    "PlanoAcaoResponse",
    "PlanoAcaoPeiCreate",
    "PlanoAcaoPeiUpdate",
    "PlanoAcaoPeiResponse",
    "SolicitacaoBolsaPayload",
    "PedidoGenericoPayload",
    "validar_payload_pedido_bolsa",
    "validar_regras_duracao_capes",
    "identificar_modalidade_bolsa",
    "FaseProjetoEnum",
    "CategoriaProducaoEnum",
    "ProducaoIntelectualCreate",
    "ProducaoIntelectualUpdate",
    "ProducaoIntelectualResponse",
    "EstatisticasProducoesResponse",
]
