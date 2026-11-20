# -*- coding: utf-8 -*-
"""
relatorios.py — Router para cronograma, ciclo de vida e prestação de contas dos 5 relatórios à CAPES.
"""

import uuid
from datetime import date
from typing import Any

from fastapi import APIRouter, Depends, HTTPException, Query, Response, status
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.security import exigir_membro_da_rede
from app.models.relatorios import RelatorioPrestacaoContas
from app.schemas.relatorios import (
    ExclusaoRelatorioResponse,
    RelatorioDetalheResponse,
    RelatorioItemResponse,
    RelatorioPrestacaoContasCreate,
    SalvarRelatorioPayload,
    StatusRelatoriosResponse,
)
from app.services import relatorios_service


router = APIRouter(prefix="/api/relatorios", tags=["Relatórios e Prestação de Contas"])


_MAPA_TIPO_REL = {
    "FINANCEIRO": "PRESTACAO_CONTAS_FINANCEIRA",
    "PRESTACAO_CONTAS": "PRESTACAO_CONTAS_FINANCEIRA",
    "PRESTACAO_CONTAS_FINANCEIRA": "PRESTACAO_CONTAS_FINANCEIRA",
    "ANUAL": "RELATORIO_ANUAL_MONITORAMENTO",
    "RELATORIO_ANUAL": "RELATORIO_ANUAL_MONITORAMENTO",
    "RELATORIO_ANUAL_MONITORAMENTO": "RELATORIO_ANUAL_MONITORAMENTO",
    "INTERMEDIARIO": "AVALIACAO_INTERMEDIARIA",
    "AVALIACAO_INTERMEDIARIA": "AVALIACAO_INTERMEDIARIA",
    "FINAL": "AVALIACAO_FINAL",
    "AVALIACAO_FINAL": "AVALIACAO_FINAL",
    "INDICADORES": "INDICADORES_EVOLUCAO",
    "INDICADORES_EVOLUCAO": "INDICADORES_EVOLUCAO",
}

_MAPA_STATUS_REL = {
    "PENDENTE": "PENDENTE",
    "RASCUNHO": "EM_PREENCHIMENTO",
    "EM_PREENCHIMENTO": "EM_PREENCHIMENTO",
    "EM_ELABORACAO": "EM_PREENCHIMENTO",
    "CONCLUIDO": "CONCLUIDO",
    "ENVIADO": "ENVIADO",
    "APROVADO": "APROVADO",
}


def _serializar_relatorio_item(r: RelatorioPrestacaoContas) -> dict[str, Any]:
    conteudo = dict(r.conteudo or {})
    return {
        "id": str(r.id),
        "rede_id": r.rede_id,
        "ies": r.ies,
        "tema_id": r.tema_id,
        "tipo": r.tipo_relatorio,
        "tipo_relatorio": r.tipo_relatorio,
        "ano_referencia": r.ano_referencia,
        "titulo": r.titulo,
        "prazo": r.prazo_limite.isoformat() if r.prazo_limite else None,
        "prazo_limite": r.prazo_limite.isoformat() if r.prazo_limite else None,
        "status": r.status,
        "arquivo_id": str(r.arquivo_id) if r.arquivo_id else None,
        "percentual_completude": r.percentual_completude,
        **conteudo,
    }


@router.get("/{rede_id}", summary="Lista registros de relatórios da rede")
def listar_relatorios_rede(
    rede_id: str,
    ies: str | None = Query(None, description="Filtrar por IES"),
    tema_id: str | None = Query(None, description="Filtrar por Tema Estratégico"),
    ano: int | None = Query(None, description="Filtrar por ano de referência"),
    ano_referencia: int | None = Query(None, description="Filtrar por ano de referência (alias)"),
    user: dict = Depends(exigir_membro_da_rede),
    db: Session = Depends(get_db),
):
    q = db.query(RelatorioPrestacaoContas).filter(RelatorioPrestacaoContas.rede_id == rede_id)
    ano_efetivo = ano if ano is not None else ano_referencia
    if ano_efetivo is not None:
        q = q.filter(RelatorioPrestacaoContas.ano_referencia == ano_efetivo)
    itens = q.order_by(RelatorioPrestacaoContas.criado_em.desc()).all()
    serializados = [_serializar_relatorio_item(r) for r in itens]
    if ies and ies.strip() and ies.strip().lower() not in ("todos", "todas"):
        ies_low = ies.strip().lower()
        serializados = [
            item
            for item in serializados
            if str(item.get("ies") or item.get("instituicao_id") or "").strip().lower() == ies_low
        ]
    if tema_id and tema_id.strip() and tema_id.strip().lower() not in ("todos", "todas"):
        tema_low = tema_id.strip().lower()
        serializados = [
            item
            for item in serializados
            if str(item.get("tema_id") or item.get("tema") or "").strip().lower() == tema_low
        ]
    return serializados


@router.post(
    "/{rede_id}",
    status_code=status.HTTP_201_CREATED,
    response_model=RelatorioItemResponse,
    summary="Cria registro de relatório",
)
def criar_relatorio_rede(
    rede_id: str,
    dados: RelatorioPrestacaoContasCreate,
    user: dict = Depends(exigir_membro_da_rede),
    db: Session = Depends(get_db),
):
    tipo_norm = dados.tipo_relatorio.value
    status_norm = dados.status.value
    conteudo = dict(dados.conteudo or {})
    for campo_extra in (
        "protocolo_sei",
        "data_envio",
        "justificativa_nao_execucao",
        "parecer_capes",
        "pendencias",
    ):
        val = getattr(dados, campo_extra, None)
        if val is not None:
            conteudo[campo_extra] = val.isoformat() if isinstance(val, date) else val

    rel = RelatorioPrestacaoContas(
        id=uuid.uuid4(),
        rede_id=rede_id,
        ies=dados.ies,
        tema_id=dados.tema_id,
        tipo_relatorio=tipo_norm,
        ano_referencia=dados.ano_referencia,
        titulo=dados.titulo or tipo_norm,
        prazo_limite=dados.prazo_limite,
        status=status_norm,
        arquivo_id=dados.arquivo_id,
        conteudo=conteudo,
    )
    db.add(rel)
    db.commit()
    db.refresh(rel)
    if status_norm in ("ENVIADO", "APROVADO"):
        mapa_marco = {
            "AVALIACAO_INTERMEDIARIA": "AVALIACAO_INTERMEDIARIA_ANO_2",
            "AVALIACAO_FINAL": "AVALIACAO_FINAL_ANO_5",
        }
        tipo_marco = mapa_marco.get(tipo_norm)
        if not tipo_marco and tipo_norm == "RELATORIO_ANUAL_MONITORAMENTO":
            tipo_marco = (
                "RELATORIO_ANO_3"
                if (dados.ano_referencia and dados.ano_referencia >= 2028)
                else "RELATORIO_ANO_1"
            )
        if tipo_marco:
            try:
                from app.services import governanca_service

                governanca_service.sincronizar_marco_automatico(
                    db=db,
                    rede_id=rede_id,
                    tipo_marco=tipo_marco,
                    status_entrega="APROVADA_CAPES" if status_norm == "APROVADO" else "ENTREGUE",
                )
            except Exception:
                pass
    return _serializar_relatorio_item(rel)


@router.delete(
    "/{rede_id}/{rel_id}",
    response_model=ExclusaoRelatorioResponse,
    summary="Remove registro de relatório",
)
def excluir_relatorio_rede(
    rede_id: str,
    rel_id: uuid.UUID,
    user: dict = Depends(exigir_membro_da_rede),
    db: Session = Depends(get_db),
):
    rel = (
        db.query(RelatorioPrestacaoContas)
        .filter(RelatorioPrestacaoContas.rede_id == rede_id, RelatorioPrestacaoContas.id == rel_id)
        .first()
    )
    if not rel:
        raise HTTPException(status_code=404, detail="Relatório não encontrado.")
    db.delete(rel)
    db.commit()
    return {"ok": True, "id": str(rel_id)}


# ── 1. Status de Preenchimento e Completude dos 5 Relatórios ─────────────────


@router.get(
    "/{rede_id}/status",
    response_model=StatusRelatoriosResponse,
    summary="Lista status, prazos e percentual de completude das 5 peças de prestação de contas",
)
def obter_status_relatorios(
    rede_id: str,
    ies: str | None = Query(None, description="Filtrar por IES"),
    tema_id: str | None = Query(None, description="Filtrar por Tema Estratégico"),
    ano: int | None = Query(None, description="Filtrar por ano de referência"),
    user: dict = Depends(exigir_membro_da_rede),
    db: Session = Depends(get_db),
) -> StatusRelatoriosResponse:
    """
    Retorna a lista dos 5 tipos de relatórios de prestação de contas do Edital CAPES,
    seus respectivos prazos e o cálculo de completude (% de preenchimento)
    para alimentar a barra de progresso da interface.
    """
    return relatorios_service.obter_status_relatorios(
        db=db, rede_id=rede_id, ies=ies, tema_id=tema_id, ano=ano
    )


# ── 2. Exportação Consolidada de Relatórios (PDF, XLSX, CSV, JSON) ───────────


@router.get(
    "/{rede_id}/{tipo_relatorio}/exportar",
    summary="Exporta dados consolidados do relatório nos formatos PDF, XLSX, CSV ou JSON",
)
def exportar_relatorio(
    rede_id: str,
    tipo_relatorio: str,
    formato: str = Query(
        "json", description="Formato de exportação: 'json', 'csv', 'xlsx' ou 'pdf'"
    ),
    user: dict = Depends(exigir_membro_da_rede),
    db: Session = Depends(get_db),
):
    """
    Gera a extração dos dados consolidados da peça de prestação de contas
    em formato compatível para os botões de download e exportação.
    """
    conteudo, media_type, filename = relatorios_service.exportar_relatorio(
        db=db,
        rede_id=rede_id,
        tipo_relatorio=tipo_relatorio,
        formato=formato,
    )

    if formato.lower() == "json":
        return conteudo

    return Response(
        content=conteudo,
        media_type=media_type,
        headers={"Content-Disposition": f'attachment; filename="{filename}"'},
    )


# ── 3. Detalhamento e Gravação das Peças de Prestação de Contas ─────────────


@router.get(
    "/{rede_id}/{tipo_relatorio}",
    response_model=RelatorioDetalheResponse,
    summary="Recupera conteúdo e percentual de preenchimento de um relatório específico",
)
def obter_relatorio_detalhe(
    rede_id: str,
    tipo_relatorio: str,
    user: dict = Depends(exigir_membro_da_rede),
    db: Session = Depends(get_db),
) -> RelatorioDetalheResponse:
    """Retorna campos preenchidos e lista de pendências do relatório."""
    return relatorios_service.obter_relatorio_detalhe(
        db=db, rede_id=rede_id, tipo_relatorio=tipo_relatorio
    )


@router.put(
    "/{rede_id}/{tipo_relatorio}",
    response_model=RelatorioDetalheResponse,
    summary="Salva dados do relatório e recalcula automaticamente a completude",
)
def salvar_relatorio_conteudo(
    rede_id: str,
    tipo_relatorio: str,
    dados: SalvarRelatorioPayload,
    user: dict = Depends(exigir_membro_da_rede),
    db: Session = Depends(get_db),
) -> RelatorioDetalheResponse:
    """Atualiza o conteúdo do relatório e atualiza os indicadores de preenchimento."""
    return relatorios_service.salvar_relatorio_conteudo(
        db=db,
        rede_id=rede_id,
        tipo_relatorio=tipo_relatorio,
        dados=dados,
    )
