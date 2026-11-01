# -*- coding: utf-8 -*-
"""
monitoramento_prazos.py — Agendador e motor de verificação proativa de prazos da CAPES.
Varre marcos e relatórios pendentes a 30, 15 e 7 dias do vencimento e dispara alertas por e-mail com pendências.
"""

import asyncio
import logging
from typing import List, Dict, Any, Optional
from datetime import date, datetime, timezone
from sqlalchemy.orm import Session

from automacao.core.config import settings
from automacao.core.database import SessionLocal
from automacao.models import (
    MarcoGovernanca,
    RelatorioPrestacaoContas,
    PainelConfig,
)
from automacao.services.governanca_service import (
    obter_destinatarios_comites,
    extrair_emails_membros_comites,
    GovernancaRepository,
)
from automacao.services.relatorios_service import (
    CAMPOS_OBRIGATORIOS_POR_TIPO,
    TITULOS_RELATORIOS,
    calcular_completude_relatorio,
    obter_ou_inicializar_relatorio,
)
from automacao.services.email_service import (
    send_email_async,
    gerar_template_alerta_prazo,
)

logger = logging.getLogger(__name__)

# Janelas regulamentares de aviso proativo
JANELAS_DIAS_ALERTA = {30, 15, 7}

MAPA_MARCO_PARA_RELATORIO = {
    "RELATORIO_ANO_1": "RELATORIO_ANUAL_MONITORAMENTO",
    "AVALIACAO_INTERMEDIARIA_ANO_2": "AVALIACAO_INTERMEDIARIA",
    "RELATORIO_ANO_3": "RELATORIO_ANUAL_MONITORAMENTO",
    "AVALIACAO_FINAL_ANO_5": "AVALIACAO_FINAL",
    "INDICADORES_EVOLUCAO": "INDICADORES_EVOLUCAO",
    "ATA_INICIAL_60_DIAS": "PRESTACAO_CONTAS_FINANCEIRA",
}


async def verificar_prazos_relatorios_async(
    db: Session,
    hoje: Optional[date] = None,
    dry_run: bool = False,
    rede_id_filtro: Optional[str] = None,
    forcar_disparo: bool = False,
) -> List[Dict[str, Any]]:
    """
    Executa a verificação diária de marcos e relatórios de prestação de contas.
    Identifica itens não entregues a exatos 30, 15 ou 7 dias do vencimento,
    cruza com a completude de preenchimento e dispara e-mails de alerta.
    """
    hoje_ref = hoje or date.today()
    alertas_gerados: List[Dict[str, Any]] = []

    # 1. Consulta redes ativas no painel
    query_redes = db.query(PainelConfig.rede_id, PainelConfig.rede_nome)
    if rede_id_filtro:
        query_redes = query_redes.filter(PainelConfig.rede_id == rede_id_filtro)
    redes_ativas = query_redes.all()

    for rede_id, rede_nome in redes_ativas:
        nome_rede = rede_nome or rede_id

        # 2. Varredura de marcos de governança vinculados
        marcos_pendentes = db.query(MarcoGovernanca).filter(
            MarcoGovernanca.rede_id == rede_id,
            ~MarcoGovernanca.status_entrega.in_(["ENTREGUE", "APROVADA_CAPES"]),
        ).all()

        itens_a_verificar: List[Dict[str, Any]] = []

        for marco in marcos_pendentes:
            dias_restantes = (marco.data_limite_capes - hoje_ref).days
            if dias_restantes in JANELAS_DIAS_ALERTA or forcar_disparo:
                tipo_rel = MAPA_MARCO_PARA_RELATORIO.get(marco.tipo_marco, "PRESTACAO_CONTAS_FINANCEIRA")
                itens_a_verificar.append({
                    "origem": "marco",
                    "id": str(marco.id),
                    "tipo_relatorio": tipo_rel,
                    "nome_peca": TITULOS_RELATORIOS.get(tipo_rel, marco.tipo_marco),
                    "data_limite": marco.data_limite_capes,
                    "dias_restantes": dias_restantes,
                })

        # 3. Varredura de relatórios de prestação de contas com prazo cadastrado
        relatorios_pendentes = db.query(RelatorioPrestacaoContas).filter(
            RelatorioPrestacaoContas.rede_id == rede_id,
            ~RelatorioPrestacaoContas.status.in_(["CONCLUIDO", "ENVIADO", "APROVADO"]),
            RelatorioPrestacaoContas.prazo_limite.isnot(None),
        ).all()

        for rel in relatorios_pendentes:
            dias_restantes = (rel.prazo_limite - hoje_ref).days
            if dias_restantes in JANELAS_DIAS_ALERTA or forcar_disparo:
                # Evita duplicar se já foi capturado pelo marco
                if not any(it["tipo_relatorio"] == rel.tipo_relatorio for it in itens_a_verificar):
                    itens_a_verificar.append({
                        "origem": "relatorio",
                        "id": str(rel.id),
                        "tipo_relatorio": rel.tipo_relatorio,
                        "nome_peca": rel.titulo or TITULOS_RELATORIOS.get(rel.tipo_relatorio, rel.tipo_relatorio),
                        "data_limite": rel.prazo_limite,
                        "dias_restantes": dias_restantes,
                    })

        # 4. Cruzamento com completude de preenchimento e envio de alertas
        for item in itens_a_verificar:
            tipo_rel = item["tipo_relatorio"]
            rel_obj = obter_ou_inicializar_relatorio(db, rede_id, tipo_rel)
            preenchidos, total, pct, pendentes = calcular_completude_relatorio(tipo_rel, rel_obj.conteudo)

            # Regra de negócio: Alerta enfático quando completude < 100% (ou se forçado para teste)
            if pct < 100.0 or forcar_disparo:
                # Extrai destinatários dos comitês gestor e administrativo via Repositório de Governança
                emails_destino = GovernancaRepository.extrair_emails_membros_comites(db, rede_id)

                if not emails_destino:
                    emails_destino = [settings.CGT_CONTATO_EMAIL]

                link_acesso = f"{settings.SITE_URL}/relatorios?rede={rede_id}&tipo={tipo_rel}"
                assunto, corpo_html = gerar_template_alerta_prazo(
                    rede_nome=nome_rede,
                    nome_peca=item["nome_peca"],
                    dias_restantes=item["dias_restantes"],
                    data_limite=item["data_limite"],
                    completude_pct=pct,
                    itens_pendentes=pendentes,
                    link_acesso=link_acesso,
                )

                enviado = False
                if not dry_run and emails_destino:
                    enviado = await send_email_async(
                        to=emails_destino,
                        subject=assunto,
                        html_body=corpo_html,
                    )

                registro_alerta = {
                    "rede_id": rede_id,
                    "rede_nome": nome_rede,
                    "tipo_relatorio": tipo_rel,
                    "nome_peca": item["nome_peca"],
                    "data_limite": item["data_limite"].isoformat() if hasattr(item["data_limite"], "isoformat") else str(item["data_limite"]),
                    "dias_restantes": item["dias_restantes"],
                    "campos_preenchidos": preenchidos,
                    "campos_totais": total,
                    "percentual_completude": pct,
                    "itens_pendentes": pendentes,
                    "destinatarios": emails_destino,
                    "assunto": assunto,
                    "email_enviado": enviado,
                    "preview_html": corpo_html,
                }
                alertas_gerados.append(registro_alerta)
                logger.info(
                    "[monitoramento_prazos] Alerta gerado para Rede '%s', Peça '%s': %d dias restantes, %.1f%% preenchido, %d destinatário(s).",
                    rede_id,
                    item["nome_peca"],
                    item["dias_restantes"],
                    pct,
                    len(emails_destino),
                )

    return alertas_gerados


def verificar_prazos_relatorios(
    db: Session,
    hoje: Optional[date] = None,
    dry_run: bool = False,
    rede_id_filtro: Optional[str] = None,
    forcar_disparo: bool = False,
) -> List[Dict[str, Any]]:
    """Wrapper síncrono para chamada por rotinas síncronas e testes."""
    return asyncio.run(
        verificar_prazos_relatorios_async(
            db=db,
            hoje=hoje,
            dry_run=dry_run,
            rede_id_filtro=rede_id_filtro,
            forcar_disparo=forcar_disparo,
        )
    )


def executar_monitoramento_diario():
    """Ponto de entrada para o cron job diário do agendador."""
    logger.info("[Scheduler] Iniciando verificação diária de prazos de prestação de contas CAPES...")
    db = SessionLocal()
    try:
        resultado = verificar_prazos_relatorios(db=db, dry_run=False)
        logger.info(
            "[Scheduler] Verificação concluída com sucesso: %d alerta(s) de prestação de contas processados.",
            len(resultado),
        )
    except Exception as e:
        logger.error("[Scheduler] Falha na execução do monitoramento de prazos: %s", e)
    finally:
        db.close()


def executar():
    """Ponto de entrada chamado pelo runner genérico do APScheduler."""
    executar_monitoramento_diario()
