# -*- coding: utf-8 -*-
"""
functions.py — Router de compatibilidade com as Cloud Functions Callables.

Substitui o despacho livre por nome por um registro explícito (`CALLABLE_REGISTRY`)
com validação de autenticação e verificação de pertencimento à rede por callable.
"""

from collections.abc import Callable
from dataclasses import dataclass
from typing import Any

from fastapi import APIRouter, Depends, HTTPException, Response, status
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.security import (
    obter_usuario_opcional,
    usuario_eh_plataforma,
    verificar_papeis,
    verificar_pertencimento_rede,
)
from app.schemas.diagnostico import DiagnosticoIesCreate, SemearGovernancaPayload
from app.schemas.membros import (
    AlterarMembroPayload,
    CadastrarMembroPayload,
    DesativarMembroPayload,
    SolicitarComiteGestorPayload,
)
from app.schemas.orcamento import OrcamentoCreate
from app.schemas.redes import CriarRedePayload, DefinirVigenciaPayload
from app.services import (
    auth_service,
    diagnostico_service,
    indicadores_service,
    membros_service,
    orcamento_service,
    redes_service,
    relatorios_service,
)


router = APIRouter(prefix="/api/functions", tags=["Cloud Functions (Compatibilidade Callables)"])


@dataclass(frozen=True)
class CallableSpec:
    """Especificação explícita de permissão e handler para um callable registrado."""

    handler: Callable[[Session, dict[str, Any], dict | None], Any]
    requer_auth: bool = True
    requer_rede: bool = False
    requer_plataforma: bool = False
    papeis_permitidos: tuple[str, ...] = ()


_PAPEIS_GESTAO_REDE = ("comite_gestor", "comite_administrativo")
_PAPEIS_OPERACAO_IES = (
    "comite_gestor",
    "comite_administrativo",
    "coord_tema",
    "representante_programa",
)


def _extrair_rede(payload: dict[str, Any]) -> str:
    rede = (payload.get("rede") or payload.get("rede_id") or "").strip()
    if not rede:
        raise HTTPException(status_code=400, detail="rede é obrigatória.")
    return rede


def _fn_solicitar_comite_gestor(db: Session, payload: dict[str, Any], _user: dict | None) -> Any:
    return membros_service.solicitar_comite_gestor(
        db=db, dados=SolicitarComiteGestorPayload(**payload)
    )


def _fn_criar_rede(db: Session, payload: dict[str, Any], user: dict | None) -> Any:
    return redes_service.criar_rede(db=db, dados=CriarRedePayload(**payload), user=user)


def _fn_minhas_redes(db: Session, _payload: dict[str, Any], user: dict | None) -> Any:
    resultado = auth_service.listar_minhas_redes(user=user, db=db)
    return resultado.get("redes", [])


def _fn_definir_vigencia(db: Session, payload: dict[str, Any], user: dict | None) -> Any:
    rede = _extrair_rede(payload)
    vig_dados = payload.get("vigencia") or {}
    return redes_service.definir_vigencia(
        db=db,
        rede_id=rede,
        dados=DefinirVigenciaPayload(vigencia=vig_dados),
        user=user,
    )


def _fn_cadastrar_membro(db: Session, payload: dict[str, Any], user: dict | None) -> Any:
    return membros_service.cadastrar_membro(
        db=db, dados=CadastrarMembroPayload(**payload), user=user
    )


def _fn_alterar_membro(db: Session, payload: dict[str, Any], user: dict | None) -> Any:
    return membros_service.alterar_membro(db=db, dados=AlterarMembroPayload(**payload), user=user)


def _fn_desativar_membro(db: Session, payload: dict[str, Any], user: dict | None) -> Any:
    return membros_service.desativar_membro(
        db=db, dados=DesativarMembroPayload(**payload), user=user
    )


def _fn_reenviar_convite(db: Session, payload: dict[str, Any], user: dict | None) -> Any:
    rede = _extrair_rede(payload)
    email = (payload.get("email") or payload.get("uid") or "").strip().lower()
    if not email:
        raise HTTPException(status_code=400, detail="rede e email são obrigatórios.")
    return membros_service.reenviar_convite(db=db, rede=rede, email=email, user=user)


def _fn_descartar_solicitacao(db: Session, payload: dict[str, Any], user: dict | None) -> Any:
    rede = _extrair_rede(payload)
    solic_id = payload.get("id")
    if not solic_id:
        raise HTTPException(status_code=400, detail="rede e id são obrigatórios.")
    return membros_service.descartar_solicitacao_comite_gestor(
        db=db, rede=rede, solic_id=solic_id, user=user
    )


def _fn_hash_cpf(_db: Session, payload: dict[str, Any], user: dict | None) -> Any:
    return membros_service.hash_cpf(cpf=str(payload.get("cpf", "")), user=user)


def _fn_registrar_orcamento(db: Session, payload: dict[str, Any], user: dict | None) -> Any:
    rede = _extrair_rede(payload)
    resultado = orcamento_service.criar_orcamento(
        db=db,
        rede_id=rede,
        dados=OrcamentoCreate(**payload),
        user=user,
    )
    return {
        "orcamento_id": resultado.id,
        "id": resultado.id,
        "rede_id": resultado.rede_id,
        "exercicio": resultado.exercicio,
        "rubrica": resultado.rubrica,
        "fonte": resultado.fonte,
        "fonte_nome": resultado.fonte_nome,
        "aprovado": float(resultado.aprovado or 0),
        "executado": float(resultado.executado or 0),
        "solicitado": float(resultado.solicitado or 0),
        "valor_empenhado": float(resultado.valor_empenhado or 0),
        "nivel": resultado.nivel,
        "tema": resultado.tema,
        "ies": resultado.ies,
    }


def _fn_registrar_repasse(db: Session, payload: dict[str, Any], user: dict | None) -> Any:
    return orcamento_service.registrar_repasse(
        db=db, rede=_extrair_rede(payload), payload=payload, user=user
    )


def _fn_registrar_despesa(db: Session, payload: dict[str, Any], user: dict | None) -> Any:
    return orcamento_service.registrar_despesa(
        db=db, rede=_extrair_rede(payload), payload=payload, user=user
    )


def _fn_corrigir_lancamento(db: Session, payload: dict[str, Any], user: dict | None) -> Any:
    return orcamento_service.corrigir_lancamento(
        db=db, rede=_extrair_rede(payload), payload=payload, user=user
    )


def _fn_gerar_cronograma(db: Session, payload: dict[str, Any], user: dict | None) -> Any:
    return relatorios_service.gerar_cronograma_relatorios(
        db=db, rede=_extrair_rede(payload), user=user
    )


def _fn_registrar_envio_relatorio(db: Session, payload: dict[str, Any], user: dict | None) -> Any:
    rede = _extrair_rede(payload)
    rel_id = payload.get("relatorio_id") or payload.get("id")
    if not rel_id:
        raise HTTPException(status_code=400, detail="rede e relatorio_id são obrigatórios.")
    return relatorios_service.registrar_envio_relatorio(
        db=db, rede=rede, rel_id=rel_id, payload=payload, user=user
    )


def _fn_registrar_parecer_relatorio(db: Session, payload: dict[str, Any], user: dict | None) -> Any:
    rede = _extrair_rede(payload)
    rel_id = payload.get("relatorio_id") or payload.get("id")
    if not rel_id:
        raise HTTPException(status_code=400, detail="rede e relatorio_id são obrigatórios.")
    return relatorios_service.registrar_parecer_relatorio(
        db=db, rede=rede, rel_id=rel_id, payload=payload, user=user
    )


def _fn_registrar_devolucao_relatorio(
    db: Session, payload: dict[str, Any], user: dict | None
) -> Any:
    rede = _extrair_rede(payload)
    rel_id = payload.get("relatorio_id") or payload.get("id")
    if not rel_id:
        raise HTTPException(status_code=400, detail="rede e relatorio_id são obrigatórios.")
    return relatorios_service.registrar_devolucao_relatorio(
        db=db, rede=rede, rel_id=rel_id, payload=payload, user=user
    )


def _fn_salvar_diagnostico(db: Session, payload: dict[str, Any], _user: dict | None) -> Any:
    return diagnostico_service.salvar_diagnostico(
        db=db, rede_id=_extrair_rede(payload), dados=DiagnosticoIesCreate(**payload)
    )


def _fn_salvar_diagnostico_swot(db: Session, payload: dict[str, Any], user: dict | None) -> Any:
    dados_swot = payload.get("dados") or payload.get("swot") or {}
    return diagnostico_service.salvar_diagnostico_swot(
        db=db, rede_id=_extrair_rede(payload), dados=dados_swot, user=user
    )


def _fn_definir_meta_dimensao(db: Session, payload: dict[str, Any], user: dict | None) -> Any:
    rede = _extrair_rede(payload)
    indicador_id = payload.get("indicador_id")
    if not indicador_id:
        raise HTTPException(status_code=400, detail="rede e indicador_id são obrigatórios.")
    return indicadores_service.definir_meta(
        db=db,
        rede_id=rede,
        indicador_id=indicador_id,
        meta=float(payload.get("meta", 0)),
        justificativa=str(payload.get("justificativa", "")),
        user=user,
    )


def _fn_semear_governanca(db: Session, payload: dict[str, Any], _user: dict | None) -> Any:
    return diagnostico_service.semear_governanca(
        db=db, rede_id=_extrair_rede(payload), payload=SemearGovernancaPayload(**payload)
    )


CALLABLE_REGISTRY: dict[str, CallableSpec] = {
    "solicitarComiteGestor": CallableSpec(_fn_solicitar_comite_gestor, requer_auth=False),
    "criarRede": CallableSpec(
        _fn_criar_rede, requer_auth=True, requer_rede=False, requer_plataforma=True
    ),
    "minhasRedes": CallableSpec(_fn_minhas_redes, requer_auth=True, requer_rede=False),
    "definirVigencia": CallableSpec(
        _fn_definir_vigencia,
        requer_auth=True,
        requer_rede=True,
        papeis_permitidos=_PAPEIS_GESTAO_REDE,
    ),
    "cadastrarMembro": CallableSpec(
        _fn_cadastrar_membro,
        requer_auth=True,
        requer_rede=True,
        papeis_permitidos=_PAPEIS_GESTAO_REDE,
    ),
    "alterarMembro": CallableSpec(
        _fn_alterar_membro,
        requer_auth=True,
        requer_rede=True,
        papeis_permitidos=_PAPEIS_GESTAO_REDE,
    ),
    "desativarMembro": CallableSpec(
        _fn_desativar_membro,
        requer_auth=True,
        requer_rede=True,
        papeis_permitidos=_PAPEIS_GESTAO_REDE,
    ),
    "reenviarConvite": CallableSpec(
        _fn_reenviar_convite,
        requer_auth=True,
        requer_rede=True,
        papeis_permitidos=_PAPEIS_GESTAO_REDE,
    ),
    "descartarSolicitacaoComiteGestor": CallableSpec(
        _fn_descartar_solicitacao,
        requer_auth=True,
        requer_rede=True,
        papeis_permitidos=_PAPEIS_GESTAO_REDE,
    ),
    "hashCpf": CallableSpec(_fn_hash_cpf, requer_auth=True, requer_rede=False),
    "registrarOrcamento": CallableSpec(
        _fn_registrar_orcamento,
        requer_auth=True,
        requer_rede=True,
        papeis_permitidos=_PAPEIS_GESTAO_REDE,
    ),
    "registrarRepasse": CallableSpec(
        _fn_registrar_repasse,
        requer_auth=True,
        requer_rede=True,
        papeis_permitidos=_PAPEIS_GESTAO_REDE,
    ),
    "registrarDespesa": CallableSpec(
        _fn_registrar_despesa,
        requer_auth=True,
        requer_rede=True,
        papeis_permitidos=_PAPEIS_GESTAO_REDE,
    ),
    "corrigirLancamento": CallableSpec(
        _fn_corrigir_lancamento,
        requer_auth=True,
        requer_rede=True,
        papeis_permitidos=_PAPEIS_GESTAO_REDE,
    ),
    "gerarCronogramaRelatorios": CallableSpec(
        _fn_gerar_cronograma,
        requer_auth=True,
        requer_rede=True,
        papeis_permitidos=_PAPEIS_GESTAO_REDE,
    ),
    "registrarEnvioRelatorio": CallableSpec(
        _fn_registrar_envio_relatorio,
        requer_auth=True,
        requer_rede=True,
        papeis_permitidos=_PAPEIS_OPERACAO_IES,
    ),
    "registrarParecerRelatorio": CallableSpec(
        _fn_registrar_parecer_relatorio,
        requer_auth=True,
        requer_rede=True,
        papeis_permitidos=_PAPEIS_GESTAO_REDE,
    ),
    "registrarDevolucaoRelatorio": CallableSpec(
        _fn_registrar_devolucao_relatorio,
        requer_auth=True,
        requer_rede=True,
        papeis_permitidos=_PAPEIS_GESTAO_REDE,
    ),
    "salvarDiagnostico": CallableSpec(
        _fn_salvar_diagnostico,
        requer_auth=True,
        requer_rede=True,
        papeis_permitidos=_PAPEIS_OPERACAO_IES,
    ),
    "salvarDiagnosticoSwot": CallableSpec(
        _fn_salvar_diagnostico_swot,
        requer_auth=True,
        requer_rede=True,
        papeis_permitidos=_PAPEIS_GESTAO_REDE,
    ),
    "definirMetaDimensao": CallableSpec(
        _fn_definir_meta_dimensao,
        requer_auth=True,
        requer_rede=True,
        papeis_permitidos=_PAPEIS_GESTAO_REDE,
    ),
    "semearGovernanca": CallableSpec(
        _fn_semear_governanca,
        requer_auth=True,
        requer_rede=True,
        papeis_permitidos=_PAPEIS_GESTAO_REDE,
    ),
}


@router.post(
    "/{nome}",
    summary="Executa uma Cloud Function registrada por nome (DEPRECATED: prefira endpoints tipados)",
    deprecated=True,
)
def executar_function(
    nome: str,
    response: Response,
    payload: dict[str, Any] = None,
    user: dict = Depends(obter_usuario_opcional),
    db: Session = Depends(get_db),
):
    """
    Despacha a requisição POST /api/functions/{nome} via `CALLABLE_REGISTRY`,
    validando autenticação, privilégio e pertencimento à rede por callable.
    """
    response.headers["Deprecation"] = "true"
    spec = CALLABLE_REGISTRY.get(nome)
    if not spec:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Cloud Function '{nome}' não encontrada.",
        )

    payload = payload or {}

    if spec.requer_auth and not user:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Autenticação necessária para executar esta função.",
        )

    if spec.requer_plataforma and not usuario_eh_plataforma(user):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Privilégio de administrador da plataforma necessário.",
        )

    if spec.requer_rede:
        rede = _extrair_rede(payload)
        if spec.papeis_permitidos:
            verificar_papeis(
                db=db,
                user=user,
                rede_id=rede,
                papeis_permitidos=spec.papeis_permitidos,
            )
        else:
            verificar_pertencimento_rede(db=db, user=user, rede_id=rede)

    resultado = spec.handler(db, payload, user)
    return {"ok": True, "dados": resultado}
