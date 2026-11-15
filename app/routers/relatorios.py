# -*- coding: utf-8 -*-
"""
relatorios.py — Router para cronograma, ciclo de vida e prestação de contas dos 5 relatórios à CAPES.
"""

from fastapi import APIRouter, Depends, Query, Response
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.security import obter_usuario_logado
from app.schemas.relatorios import (
    DevolucaoRelatorioPayload,
    EnvioRelatorioPayload,
    GerarCronogramaPayload,
    GerarCronogramaResponse,
    ParecerRelatorioPayload,
    RelatorioDetalheResponse,
    SalvarRelatorioPayload,
    StatusRelatoriosResponse,
)
from app.services import relatorios_service


router = APIRouter(prefix="/api/relatorios", tags=["Relatórios e Prestação de Contas"])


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
    user: dict = Depends(obter_usuario_logado),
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
    user: dict = Depends(obter_usuario_logado),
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
    user: dict = Depends(obter_usuario_logado),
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
    user: dict = Depends(obter_usuario_logado),
    db: Session = Depends(get_db),
) -> RelatorioDetalheResponse:
    """Atualiza o conteúdo do relatório e atualiza os indicadores de preenchimento."""
    return relatorios_service.salvar_relatorio_conteudo(
        db=db,
        rede_id=rede_id,
        tipo_relatorio=tipo_relatorio,
        dados=dados,
    )


@router.post(
    "/{rede_id}/{tipo_relatorio}/disparar-alerta-teste",
    summary="Dispara manualmente alerta de teste por e-mail para homologação de layout e pendências",
)
async def disparar_alerta_teste(
    rede_id: str,
    tipo_relatorio: str,
    email_destino: str | None = Query(
        None, description="E-mail específico para receber o teste (opcional)"
    ),
    dias_simulados: int = Query(
        15, description="Dias restantes simulados para o teste (ex: 30, 15, 7)"
    ),
    user: dict = Depends(obter_usuario_logado),
    db: Session = Depends(get_db),
):
    """
    Aciona manualmente a rotina de cruzamento de prazos e pendências para a peça informada,
    gerando o template HTML com o assunto 'ALERTA CAPES: Prazo próximo para [Nome da Peça]'
    e disparando o e-mail assíncrono para homologação da equipe.
    """
    from datetime import date, timedelta

    from app.core.config import settings
    from app.models import PainelConfig
    from app.services.email_service import (
        gerar_template_alerta_prazo,
        send_email_async,
    )
    from app.services.governanca_service import (
        GovernancaRepository,
    )
    from app.services.relatorios_service import (
        TITULOS_RELATORIOS,
        calcular_completude_relatorio,
        obter_ou_inicializar_relatorio,
    )

    tipo_norm = tipo_relatorio.upper().strip()
    rel = obter_ou_inicializar_relatorio(db, rede_id, tipo_norm)
    preenchidos, total, pct, pendentes = calcular_completude_relatorio(tipo_norm, rel.conteudo)

    cfg = db.query(PainelConfig).filter(PainelConfig.rede_id == rede_id).first()
    nome_rede = cfg.rede_nome if (cfg and cfg.rede_nome) else rede_id
    nome_peca = rel.titulo or TITULOS_RELATORIOS.get(tipo_norm, tipo_norm)
    data_limite = rel.prazo_limite or (date.today() + timedelta(days=dias_simulados))

    if email_destino:
        destinatarios = [email_destino.strip()]
    else:
        destinatarios = GovernancaRepository.extrair_emails_membros_comites(db, rede_id) or [
            settings.CGT_CONTATO_EMAIL
        ]

    link_acesso = f"{settings.SITE_URL}/relatorios?rede={rede_id}&tipo={tipo_norm}"
    assunto, corpo_html = gerar_template_alerta_prazo(
        rede_nome=nome_rede,
        nome_peca=nome_peca,
        dias_restantes=dias_simulados,
        data_limite=data_limite,
        completude_pct=pct,
        itens_pendentes=pendentes,
        link_acesso=link_acesso,
    )

    enviado = await send_email_async(
        to=destinatarios,
        subject=assunto,
        html_body=corpo_html,
    )

    return {
        "sucesso": True,
        "mensagem": f"Alerta de teste disparado com sucesso ({'enviado' if enviado else 'simulado'})",
        "rede_id": rede_id,
        "tipo_relatorio": tipo_norm,
        "nome_peca": nome_peca,
        "assunto": assunto,
        "dias_restantes": dias_simulados,
        "data_limite": data_limite.isoformat()
        if hasattr(data_limite, "isoformat")
        else str(data_limite),
        "percentual_completude": pct,
        "campos_preenchidos": preenchidos,
        "campos_totais": total,
        "itens_pendentes": pendentes,
        "destinatarios": destinatarios,
        "email_enviado": enviado,
    }


# ── 4. Endpoints Legados de Cronograma e Tramitação ──────────────────────────


@router.post(
    "/cronograma", response_model=GerarCronogramaResponse, summary="Gera cronograma de relatórios"
)
def gerar_cronograma(
    payload: GerarCronogramaPayload,
    user: dict = Depends(obter_usuario_logado),
    db: Session = Depends(get_db),
) -> GerarCronogramaResponse:
    """Monta o calendário obrigatório de 5 relatórios anuais à CAPES."""
    rede = payload.rede.strip().lower()
    resultado = relatorios_service.gerar_cronograma_relatorios(db=db, rede=rede, user=user)
    return GerarCronogramaResponse(**resultado)


@router.post("/envio", summary="Registra envio de relatório à CAPES")
def registrar_envio(
    payload: EnvioRelatorioPayload,
    user: dict = Depends(obter_usuario_logado),
    db: Session = Depends(get_db),
):
    """Transição: pendente|com_pendência → enviado. Regra dos 80%."""
    rede = payload.rede.strip().lower()
    return relatorios_service.registrar_envio_relatorio(
        db=db,
        rede=rede,
        rel_id=payload.relatorio_id.strip(),
        payload=payload.model_dump(),
        user=user,
    )


@router.post("/parecer", summary="Registra parecer da CAPES sobre relatório")
def registrar_parecer(
    payload: ParecerRelatorioPayload,
    user: dict = Depends(obter_usuario_logado),
    db: Session = Depends(get_db),
):
    """Transição: enviado|em_análise → aprovado|com_pendência|reprovado."""
    rede = payload.rede.strip().lower()
    return relatorios_service.registrar_parecer_relatorio(
        db=db,
        rede=rede,
        rel_id=payload.relatorio_id.strip(),
        payload=payload.model_dump(),
        user=user,
    )


@router.post("/devolucao", summary="Registra devolução de recurso ao erário")
def registrar_devolucao(
    payload: DevolucaoRelatorioPayload,
    user: dict = Depends(obter_usuario_logado),
    db: Session = Depends(get_db),
):
    """Devolução de recurso (saldo não aplicado, glosa). Append-only em devolucoes[]."""
    rede = payload.rede.strip().lower()
    return relatorios_service.registrar_devolucao_relatorio(
        db=db,
        rede=rede,
        rel_id=payload.relatorio_id.strip(),
        payload=payload.model_dump(),
        user=user,
    )
