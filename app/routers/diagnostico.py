# -*- coding: utf-8 -*-
"""
diagnostico.py — Router para Diagnóstico por IES e Governança institucional.
"""

from fastapi import APIRouter, Depends, Query, Response, status
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.security import exigir_membro_da_rede, exigir_papeis
from app.schemas.diagnostico import (
    ComposicaoRedePayload,
    DiagnosticoIesCreate,
    DiagnosticoIesResponse,
    DiagnosticoIesUpdate,
    GovernancaIesCreate,
    GovernancaIesResponse,
    GovernancaIesUpdate,
    ProgressoDiagnosticoResponse,
    SemearGovernancaPayload,
    SwotPayload,
    ValidacaoComposicaoRedeResponse,
    ValidacaoNotasPpgResponse,
)
from app.services import diagnostico_service


router = APIRouter(prefix="/api/diagnostico", tags=["Diagnóstico e Governança"])

PAPEIS_GESTAO_DIAGNOSTICO = ("comite_administrativo", "comite_gestor")


# ── Conformidade e Progresso do Diagnóstico (Passo 2.8) ────────────────────


@router.get(
    "/{rede_id}/validar-composicao",
    response_model=ValidacaoComposicaoRedeResponse,
    summary="Valida composição regional e quantidade de IES da rede (GC-001)",
)
def validar_composicao_rede_endpoint(
    rede_id: str,
    db: Session = Depends(get_db),
    user: dict = Depends(exigir_membro_da_rede),
):
    return diagnostico_service.validar_composicao_diagnostico(db=db, rede_id=rede_id)


@router.post(
    "/{rede_id}/validar-composicao",
    summary="Valida payload de composição integral da rede (O-01 / GC-001)",
)
def validar_composicao_payload_endpoint(
    rede_id: str,
    dados: ComposicaoRedePayload,
    user: dict = Depends(exigir_membro_da_rede),
) -> dict[str, object]:
    """Expõe `ComposicaoRedePayload` para validação prévia de composição antes da gravação."""
    return {
        "rede_id": rede_id,
        "atende_regra": True,
        "qtd_ies": len(dados.instituicoes),
    }


@router.get(
    "/{rede_id}/validar-notas-ppg",
    response_model=ValidacaoNotasPpgResponse,
    summary="Valida regras de notas dos PPGs na rede (GC-002)",
)
def validar_notas_ppg_endpoint(
    rede_id: str,
    db: Session = Depends(get_db),
    user: dict = Depends(exigir_membro_da_rede),
):
    return diagnostico_service.validar_notas_ppg_rede(db=db, rede_id=rede_id)


@router.get(
    "/{rede_id}/resumo-idhm",
    summary="Retorna contagem de PPGs em municípios com IDH-M <= 0,699 (DIM-01 / Critério 3.1.2)",
)
def obter_resumo_idhm_endpoint(
    rede_id: str,
    db: Session = Depends(get_db),
    user: dict = Depends(exigir_membro_da_rede),
):
    from sqlalchemy import text

    row = db.execute(
        text("SELECT COUNT(*) FROM tema_ppg WHERE rede_id = :r AND idhm_ate_0699 = true"),
        {"r": rede_id},
    ).fetchone()
    return {
        "rede_id": rede_id,
        "total_ppgs_idhm_ate_0699": int(row[0] or 0) if row else 0,
    }


@router.get(
    "/{rede_id}/progresso",
    response_model=ProgressoDiagnosticoResponse,
    summary="Retorna progresso dos 10 blocos do diagnóstico por IES (DIM-021)",
)
def obter_progresso_diagnostico_endpoint(
    rede_id: str,
    db: Session = Depends(get_db),
    user: dict = Depends(exigir_membro_da_rede),
):
    return diagnostico_service.obter_progresso_diagnostico(db=db, rede_id=rede_id)


# ── Diagnóstico IES ────────────────────────────────────────────────────────


@router.get(
    "/{rede_id}", response_model=list[DiagnosticoIesResponse], summary="Lista diagnósticos da rede"
)
def listar_diagnosticos(
    rede_id: str,
    ies: str | None = Query(None, description="Filtrar por sigla da IES"),
    tema_id: str | None = Query(None, description="Filtrar por Tema Estratégico"),
    ano: int | None = Query(None, description="Filtrar por ano de envio"),
    user: dict = Depends(exigir_membro_da_rede),
    db: Session = Depends(get_db),
) -> list[DiagnosticoIesResponse]:
    """Retorna todos os diagnósticos de IES da rede."""
    from sqlalchemy import extract, func

    from app.models.rede import DiagnosticoIes
    from app.services import planejamento_service

    q = db.query(DiagnosticoIes).filter(DiagnosticoIes.rede_id == rede_id)
    if ies and ies.strip() and ies.strip().lower() not in ("todos", "todas"):
        q = q.filter(func.lower(DiagnosticoIes.ies) == ies.strip().lower())
    if tema_id and tema_id.strip() and tema_id.strip().lower() not in ("todos", "todas"):
        ies_tema = planejamento_service.obter_ies_do_tema(db=db, rede_id=rede_id, tema_id=tema_id)
        if not ies_tema:
            return []
        q = q.filter(func.lower(DiagnosticoIes.ies).in_(list(ies_tema)))
    if ano is not None:
        q = q.filter(extract("year", DiagnosticoIes.data_envio) == ano)
    diagnosticos = q.all()
    return [DiagnosticoIesResponse.model_validate(d) for d in diagnosticos]


@router.get(
    "/{rede_id}/ies/{ies}",
    response_model=DiagnosticoIesResponse,
    summary="Obtém diagnóstico de uma IES",
)
def obter_diagnostico(
    rede_id: str,
    ies: str,
    user: dict = Depends(exigir_membro_da_rede),
    db: Session = Depends(get_db),
) -> DiagnosticoIesResponse:
    """Recupera o diagnóstico específico de uma IES."""
    diag = diagnostico_service.obter_diagnostico(db=db, rede_id=rede_id, ies=ies)
    return DiagnosticoIesResponse.model_validate(diag)


@router.post(
    "/{rede_id}",
    response_model=DiagnosticoIesResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Salva diagnóstico de uma IES",
)
def salvar_diagnostico(
    rede_id: str,
    payload: DiagnosticoIesCreate,
    response: Response,
    user: dict = Depends(exigir_papeis(*PAPEIS_GESTAO_DIAGNOSTICO)),
    db: Session = Depends(get_db),
) -> DiagnosticoIesResponse:
    """Cria ou atualiza o diagnóstico inicial de uma IES."""
    diag = diagnostico_service.salvar_diagnostico(db=db, rede_id=rede_id, dados=payload)
    try:
        comp = diagnostico_service.validar_composicao_diagnostico(db=db, rede_id=rede_id)
        if not getattr(comp, "valido", True):
            response.headers["X-Composicao-Alerta"] = "; ".join(getattr(comp, "erros", []) or [])[
                :500
            ]
    except Exception:
        pass
    return DiagnosticoIesResponse.model_validate(diag)


@router.put(
    "/{rede_id}/ies/{ies}", response_model=DiagnosticoIesResponse, summary="Atualiza diagnóstico"
)
@router.patch(
    "/{rede_id}/ies/{ies}",
    response_model=DiagnosticoIesResponse,
    summary="Atualização parcial do diagnóstico",
)
def atualizar_diagnostico(
    rede_id: str,
    ies: str,
    payload: DiagnosticoIesUpdate,
    response: Response,
    user: dict = Depends(exigir_papeis(*PAPEIS_GESTAO_DIAGNOSTICO)),
    db: Session = Depends(get_db),
) -> DiagnosticoIesResponse:
    """Aplica alterações parciais no diagnóstico de uma IES."""
    diag = diagnostico_service.atualizar_diagnostico(db=db, rede_id=rede_id, ies=ies, dados=payload)
    try:
        comp = diagnostico_service.validar_composicao_diagnostico(db=db, rede_id=rede_id)
        if not getattr(comp, "valido", True):
            response.headers["X-Composicao-Alerta"] = "; ".join(getattr(comp, "erros", []) or [])[
                :500
            ]
    except Exception:
        pass
    return DiagnosticoIesResponse.model_validate(diag)


@router.post(
    "/{rede_id}/ies/{ies}/submeter",
    response_model=DiagnosticoIesResponse,
    summary="Submete diagnóstico",
)
def submeter_diagnostico(
    rede_id: str,
    ies: str,
    user: dict = Depends(exigir_papeis(*PAPEIS_GESTAO_DIAGNOSTICO)),
    db: Session = Depends(get_db),
) -> DiagnosticoIesResponse:
    """Marca o diagnóstico como enviado, registrando a data de submissão."""
    diag = diagnostico_service.submeter_diagnostico(db=db, rede_id=rede_id, ies=ies)
    return DiagnosticoIesResponse.model_validate(diag)


@router.delete(
    "/{rede_id}/ies/{ies}",
    summary="Remove diagnóstico / IES da rede",
)
def remover_diagnostico(
    rede_id: str,
    ies: str,
    user: dict = Depends(exigir_papeis(*PAPEIS_GESTAO_DIAGNOSTICO)),
    db: Session = Depends(get_db),
):
    """Remove o registro da IES na rede caso não existam vínculos restritivos."""
    diagnostico_service.remover_diagnostico(db=db, rede_id=rede_id, ies=ies)
    return {"ok": True, "ies": ies, "mensagem": f"Instituição '{ies}' removida da rede."}


# ── Governança IES ─────────────────────────────────────────────────────────


@router.get(
    "/{rede_id}/governanca",
    response_model=list[GovernancaIesResponse],
    summary="Lista registros de governança",
)
def listar_governanca(
    rede_id: str,
    ies: str | None = Query(None, description="Filtrar por sigla da IES"),
    ano: int | None = Query(None, description="Filtrar por ano"),
    tema_id: str | None = Query(None, description="Filtrar por Tema Estratégico"),
    user: dict = Depends(exigir_membro_da_rede),
    db: Session = Depends(get_db),
) -> list[GovernancaIesResponse]:
    """Retorna registros de governança da rede com filtros opcionais."""
    registros = diagnostico_service.listar_governanca(
        db=db, rede_id=rede_id, ies=ies, ano=ano, tema_id=tema_id
    )
    return [GovernancaIesResponse.model_validate(r) for r in registros]


@router.get(
    "/{rede_id}/governanca/{governanca_id}",
    response_model=GovernancaIesResponse,
    summary="Obtém registro de governança",
)
def obter_governanca(
    rede_id: str,
    governanca_id: str,
    user: dict = Depends(exigir_membro_da_rede),
    db: Session = Depends(get_db),
) -> GovernancaIesResponse:
    """Recupera detalhes de um registro de governança específico."""
    gov = diagnostico_service.obter_governanca(db=db, rede_id=rede_id, governanca_id=governanca_id)
    return GovernancaIesResponse.model_validate(gov)


@router.post(
    "/{rede_id}/governanca",
    response_model=GovernancaIesResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Salva governança de uma IES/ano",
)
def salvar_governanca(
    rede_id: str,
    payload: GovernancaIesCreate,
    user: dict = Depends(exigir_papeis(*PAPEIS_GESTAO_DIAGNOSTICO)),
    db: Session = Depends(get_db),
) -> GovernancaIesResponse:
    """Cria ou atualiza o registro de governança para uma IES em um dado ano."""
    gov = diagnostico_service.salvar_governanca(db=db, rede_id=rede_id, dados=payload)
    return GovernancaIesResponse.model_validate(gov)


@router.put(
    "/{rede_id}/governanca/{governanca_id}",
    response_model=GovernancaIesResponse,
    summary="Atualiza registro de governança",
)
def atualizar_governanca(
    rede_id: str,
    governanca_id: str,
    payload: GovernancaIesUpdate,
    user: dict = Depends(exigir_papeis(*PAPEIS_GESTAO_DIAGNOSTICO)),
    db: Session = Depends(get_db),
) -> GovernancaIesResponse:
    """Aplica alterações parciais em um registro de governança existente."""
    gov = diagnostico_service.atualizar_governanca(
        db=db, rede_id=rede_id, governanca_id=governanca_id, dados=payload
    )
    return GovernancaIesResponse.model_validate(gov)


@router.post(
    "/{rede_id}/governanca/semear",
    response_model=list[GovernancaIesResponse],
    summary="Semeia governança de ano anterior",
)
def semear_governanca(
    rede_id: str,
    payload: SemearGovernancaPayload,
    user: dict = Depends(exigir_papeis(*PAPEIS_GESTAO_DIAGNOSTICO)),
    db: Session = Depends(get_db),
) -> list[GovernancaIesResponse]:
    """Copia registros de governança de um ano para outro, preservando rastreabilidade."""
    criados = diagnostico_service.semear_governanca(db=db, rede_id=rede_id, payload=payload)
    return [GovernancaIesResponse.model_validate(c) for c in criados]


# ── SWOT consolidado da rede ──────────────────────────────────────────────


@router.post("/{rede_id}/swot", summary="Salva SWOT consolidado da rede")
def salvar_swot(
    rede_id: str,
    payload: SwotPayload,
    user: dict = Depends(exigir_papeis(*PAPEIS_GESTAO_DIAGNOSTICO)),
    db: Session = Depends(get_db),
):
    """SWOT consolidado (documento único): forças, fraquezas, oportunidades, ameaças."""
    return diagnostico_service.salvar_diagnostico_swot(
        db=db, rede_id=rede_id, dados=payload.dados, user=user
    )
