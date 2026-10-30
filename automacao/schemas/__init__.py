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
]
