# -*- coding: utf-8 -*-
"""
monitoramento_prazos.py — Agendador e motor de verificação proativa de prazos da CAPES.
Varre marcos e relatórios pendentes a 30, 15 e 7 dias do vencimento e dispara alertas por e-mail com pendências.
"""

import asyncio
import logging
from datetime import date, timedelta
from typing import Any

from sqlalchemy.orm import Session

from app.core.config import settings
from app.core.database import SessionLocal
from app.models import (
    BolsaMobilidade,
    DocumentoRede,
    Fap,
    MarcoGovernanca,
    PainelConfig,
    Projeto,
    RelatorioPrestacaoContas,
)
from app.services.email_service import (
    gerar_template_alerta_prazo,
    send_email_async,
)
from app.services.governanca_service import (
    GovernancaRepository,
    adicionar_meses,
)
from app.services.relatorios_service import (
    TITULOS_RELATORIOS,
    calcular_completude_relatorio,
    obter_ou_inicializar_relatorio,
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
    "PRESTACAO_CONTAS_ANUAL": "PRESTACAO_CONTAS_ANUAL",
    "PRESTACAO_CONTAS_FINAL": "PRESTACAO_CONTAS_FINAL",
    "RELATORIO_FINAL_PROJETO_30_DIAS": "RELATORIO_FINAL_PROJETO_30_DIAS",
    "RELATORIO_PARCIAL_PROJETO": "RELATORIO_PARCIAL_PROJETO",
    "DESISTENCIA_30_DIAS": "DESISTENCIA_30_DIAS",
}

_TITULOS_MARCOS_EXTRAS = {
    "RELATORIO_FINAL_PROJETO_30_DIAS": "Relatório Final de Projeto (30 dias)",
    "RELATORIO_PARCIAL_PROJETO": "Relatório Parcial de Projeto",
    "DESISTENCIA_30_DIAS": "Prazo de Desistência / Aceite (30 dias)",
}


async def verificar_prazos_relatorios_async(
    db: Session,
    hoje: date | None = None,
    dry_run: bool = False,
    rede_id_filtro: str | None = None,
    forcar_disparo: bool = False,
) -> list[dict[str, Any]]:
    """
    Executa a verificação diária de marcos e relatórios de prestação de contas.
    Identifica itens não entregues a exatos 30, 15 ou 7 dias do vencimento,
    cruza com a completude de preenchimento e dispara e-mails de alerta.
    """
    hoje_ref = hoje or date.today()
    alertas_gerados: list[dict[str, Any]] = []

    # 1. Consulta redes ativas no painel
    query_redes = db.query(PainelConfig.rede_id, PainelConfig.rede_nome)
    if rede_id_filtro:
        query_redes = query_redes.filter(PainelConfig.rede_id == rede_id_filtro)
    redes_ativas = query_redes.all()

    for rede_id, rede_nome in redes_ativas:
        nome_rede = rede_nome or rede_id

        # 2. Varredura de marcos de governança vinculados
        marcos_pendentes = (
            db.query(MarcoGovernanca)
            .filter(
                MarcoGovernanca.rede_id == rede_id,
                ~MarcoGovernanca.status_entrega.in_(["ENTREGUE", "APROVADA_CAPES"]),
            )
            .all()
        )

        itens_a_verificar: list[dict[str, Any]] = []

        for marco in marcos_pendentes:
            dias_restantes = (marco.data_limite_capes - hoje_ref).days
            if dias_restantes in JANELAS_DIAS_ALERTA or forcar_disparo:
                tipo_rel = MAPA_MARCO_PARA_RELATORIO.get(
                    marco.tipo_marco, "PRESTACAO_CONTAS_FINANCEIRA"
                )
                nome_peca = (
                    marco.observacoes
                    or TITULOS_RELATORIOS.get(tipo_rel)
                    or _TITULOS_MARCOS_EXTRAS.get(tipo_rel)
                    or marco.tipo_marco
                )
                itens_a_verificar.append(
                    {
                        "origem": "marco",
                        "id": str(marco.id),
                        "tipo_relatorio": tipo_rel,
                        "nome_peca": nome_peca,
                        "data_limite": marco.data_limite_capes,
                        "dias_restantes": dias_restantes,
                        "ano_referencia": getattr(marco, "ano_referencia", None),
                    }
                )

        # 3. Varredura de relatórios de prestação de contas com prazo cadastrado
        relatorios_pendentes = (
            db.query(RelatorioPrestacaoContas)
            .filter(
                RelatorioPrestacaoContas.rede_id == rede_id,
                ~RelatorioPrestacaoContas.status.in_(["CONCLUIDO", "ENVIADO", "APROVADO"]),
                RelatorioPrestacaoContas.prazo_limite.isnot(None),
            )
            .all()
        )

        for rel in relatorios_pendentes:
            dias_restantes = (rel.prazo_limite - hoje_ref).days
            if (dias_restantes in JANELAS_DIAS_ALERTA or forcar_disparo) and not any(
                it["tipo_relatorio"] == rel.tipo_relatorio for it in itens_a_verificar
            ):
                itens_a_verificar.append(
                    {
                        "origem": "relatorio",
                        "id": str(rel.id),
                        "tipo_relatorio": rel.tipo_relatorio,
                        "nome_peca": rel.titulo
                        or TITULOS_RELATORIOS.get(rel.tipo_relatorio, rel.tipo_relatorio),
                        "data_limite": rel.prazo_limite,
                        "dias_restantes": dias_restantes,
                    }
                )

        # 4. Cruzamento com completude de preenchimento e envio de alertas
        for item in itens_a_verificar:
            tipo_rel = item["tipo_relatorio"]
            if tipo_rel in TITULOS_RELATORIOS:
                rel_obj = obter_ou_inicializar_relatorio(db, rede_id, tipo_rel)
                preenchidos, total, pct, pendentes = calcular_completude_relatorio(
                    tipo_rel, rel_obj.conteudo
                )
            else:
                preenchidos, total, pct = 0, 1, 0.0
                pendentes = [item["nome_peca"]]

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
                    "data_limite": item["data_limite"].isoformat()
                    if hasattr(item["data_limite"], "isoformat")
                    else str(item["data_limite"]),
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

        # 5. Janelas 30/15/7 para retorno de bolsa (60d), interstício, ACT de FAP e resposta a parecer
        alertas_normativos = await _verificar_janelas_complementares_async(
            db=db,
            rede_id=rede_id,
            nome_rede=nome_rede,
            hoje_ref=hoje_ref,
            dry_run=dry_run,
            forcar_disparo=forcar_disparo,
        )
        alertas_gerados.extend(alertas_normativos)

    return alertas_gerados


async def _verificar_janelas_complementares_async(
    db: Session,
    rede_id: str,
    nome_rede: str,
    hoje_ref: date,
    dry_run: bool = False,
    forcar_disparo: bool = False,
) -> list[dict[str, Any]]:
    """
    Verifica janelas de 30, 15 e 7 dias para:
      - Retorno de bolsa ao Brasil (data_fim + 60 dias sem data_retorno_brasil)
      - Término do período de interstício (intersticio_fim)
      - Vigência de ACT de FAP (vigencia_act_fim)
      - Prazo de resposta a parecer/diligência em relatórios
    """
    eventos: list[dict[str, Any]] = []
    status_bolsa_inativos = {"cancelada", "desistencia", "finalizada"}

    # 5a. Bolsas: retorno em 60 dias e interstício
    try:
        bolsas = db.query(BolsaMobilidade).filter(BolsaMobilidade.rede_id == rede_id).all()
        for b in bolsas:
            st = str(getattr(b, "status", "") or "").lower()
            if st in status_bolsa_inativos:
                continue
            beneficiario = getattr(b, "beneficiario_nome", None) or "Bolsista"

            data_fim = getattr(b, "data_fim", None)
            data_retorno = getattr(b, "data_retorno_brasil", None)
            limite_retorno = getattr(b, "data_retorno_previsto", None) or (
                data_fim + timedelta(days=60) if isinstance(data_fim, date) else None
            )
            situacao_ret = str(getattr(b, "situacao_retorno", "") or "").lower()
            if (
                isinstance(limite_retorno, date)
                and data_retorno is None
                and situacao_ret != "regularizado"
            ):
                dias_rest = (limite_retorno - hoje_ref).days
                if dias_rest < 0 and situacao_ret != "vencido" and hasattr(b, "situacao_retorno"):
                    b.situacao_retorno = "vencido"
                    if not dry_run:
                        db.add(b)
                        db.commit()
                if dias_rest in (JANELAS_DIAS_ALERTA | {-1}) or forcar_disparo:
                    eventos.append(
                        {
                            "categoria": "RETORNO_BOLSA_60_DIAS",
                            "nome_peca": f"Retorno ao Brasil (60 dias) — {beneficiario}",
                            "data_limite": limite_retorno,
                            "dias_restantes": dias_rest,
                            "pendencia": (
                                f"Prazo vencido (D+1): retorno previsto em {limite_retorno.isoformat()}"
                                if dias_rest < 0
                                else f"Registrar data_retorno_brasil até {limite_retorno.isoformat()}"
                            ),
                        }
                    )

            intersticio_fim = getattr(b, "intersticio_adiado_ate", None) or getattr(
                b, "intersticio_fim", None
            )
            if isinstance(intersticio_fim, date):
                dias_interst = (intersticio_fim - hoje_ref).days
                if dias_interst in JANELAS_DIAS_ALERTA or forcar_disparo:
                    eventos.append(
                        {
                            "categoria": "INTERSTICIO_BOLSA",
                            "nome_peca": f"Término de Interstício — {beneficiario}",
                            "data_limite": intersticio_fim,
                            "dias_restantes": dias_interst,
                            "pendencia": f"Encerramento do interstício previsto para {intersticio_fim.isoformat()}",
                        }
                    )

            # F-15: Prazo máximo de 60 meses para integralizar o interstício (Portaria 289/2018 arts. 100-101)
            intersticio_ini = getattr(b, "intersticio_inicio", None)
            if isinstance(intersticio_ini, date) and st != "concluida":
                limite_60m = getattr(b, "intersticio_prazo_limite", None) or adicionar_meses(
                    intersticio_ini, 60
                )
                dias_60m = (limite_60m - hoje_ref).days
                if dias_60m in (JANELAS_DIAS_ALERTA | {-1}) or forcar_disparo:
                    eventos.append(
                        {
                            "categoria": "INTERSTICIO_PRAZO_MAXIMO_60_MESES",
                            "nome_peca": f"Integralização de Interstício (60 meses) — {beneficiario}",
                            "data_limite": limite_60m,
                            "dias_restantes": dias_60m,
                            "pendencia": (
                                f"Prazo máximo de 60 meses para integralizar interstício vence em {limite_60m.isoformat()} "
                                "(Portaria 289/2018 arts. 100-101)"
                            ),
                        }
                    )

            # F-17: Prestação de contas de chegada (30 d, arts. 21/67) e de retorno (60 d, art. 22)
            docs_bolsa = (
                db.query(DocumentoRede)
                .filter(DocumentoRede.rede_id == rede_id, DocumentoRede.bolsa_id == b.id)
                .all()
            )
            docs_entregues = {
                str(d.tipo or "").lower()
                for d in docs_bolsa
                if (
                    str(d.status or "").lower() in ("entregue", "aprovado")
                    or getattr(d, "data_envio", None) is not None
                )
            }
            data_inicio = getattr(b, "data_inicio", None)
            limite_chegada = getattr(b, "prazo_pc_chegada", None) or (
                data_inicio + timedelta(days=30) if isinstance(data_inicio, date) else None
            )
            if isinstance(limite_chegada, date) and not (
                {"comprovante_chegada", "apolice_seguro"} & docs_entregues
            ):
                dias_chegada = (limite_chegada - hoje_ref).days
                if dias_chegada in (JANELAS_DIAS_ALERTA | {-1}) or forcar_disparo:
                    eventos.append(
                        {
                            "categoria": "PRESTACAO_CONTAS_CHEGADA_30_DIAS",
                            "nome_peca": f"Prestação de Contas de Chegada (30 dias) — {beneficiario}",
                            "data_limite": limite_chegada,
                            "dias_restantes": dias_chegada,
                            "pendencia": (
                                f"Enviar comprovante de chegada/apólice até {limite_chegada.isoformat()} "
                                "(Portaria 289/2018 arts. 21 e 67)"
                            ),
                        }
                    )

            limite_pc_ret = getattr(b, "prazo_pc_retorno", None) or (
                data_fim + timedelta(days=60) if isinstance(data_fim, date) else None
            )
            if (
                isinstance(limite_pc_ret, date)
                and data_retorno is not None
                and "comprovante_retorno" not in docs_entregues
            ):
                dias_pc_ret = (limite_pc_ret - hoje_ref).days
                if dias_pc_ret in (JANELAS_DIAS_ALERTA | {-1}) or forcar_disparo:
                    eventos.append(
                        {
                            "categoria": "PRESTACAO_CONTAS_RETORNO_60_DIAS",
                            "nome_peca": f"Prestação de Contas de Retorno (60 dias) — {beneficiario}",
                            "data_limite": limite_pc_ret,
                            "dias_restantes": dias_pc_ret,
                            "pendencia": (
                                f"Enviar comprovante de retorno/movimentos migratórios até {limite_pc_ret.isoformat()} "
                                "(Portaria 289/2018 art. 22)"
                            ),
                        }
                    )
    except Exception as exc:
        logger.debug("[monitoramento_prazos] Ignorando consulta de bolsas em %s: %s", rede_id, exc)

    # 5b. ACT de FAP a vencer
    try:
        faps = db.query(Fap).filter(Fap.rede_id == rede_id).all()
        for f in faps:
            if str(getattr(f, "status", "") or "").lower() == "encerrado":
                continue
            vig_fim = getattr(f, "vigencia_act_fim", None)
            if isinstance(vig_fim, date):
                dias_act = (vig_fim - hoje_ref).days
                if dias_act in JANELAS_DIAS_ALERTA or forcar_disparo:
                    nome_fap = getattr(f, "fap", None) or "FAP"
                    eventos.append(
                        {
                            "categoria": "ACT_FAP",
                            "nome_peca": f"Vigência ACT FAP ({nome_fap})",
                            "data_limite": vig_fim,
                            "dias_restantes": dias_act,
                            "pendencia": f"ACT {getattr(f, 'numero_act', '') or ''} vence em {vig_fim.isoformat()}".strip(),
                        }
                    )
    except Exception as exc:
        logger.debug("[monitoramento_prazos] Ignorando consulta de FAPs em %s: %s", rede_id, exc)

    # 5c. Prazo de resposta a parecer/diligência em relatórios
    try:
        rels_parecer = (
            db.query(RelatorioPrestacaoContas)
            .filter(
                RelatorioPrestacaoContas.rede_id == rede_id,
                RelatorioPrestacaoContas.status.in_(
                    ["COM_PENDENCIA", "com_pendencia", "EM_DILIGENCIA"]
                ),
            )
            .all()
        )
        for rel in rels_parecer:
            conteudo = getattr(rel, "conteudo", None) or {}
            data_parecer = None
            if isinstance(conteudo, dict) and conteudo.get("prazo_resposta_parecer"):
                try:
                    data_parecer = date.fromisoformat(str(conteudo["prazo_resposta_parecer"])[:10])
                except ValueError:
                    data_parecer = None
            if data_parecer is None and isinstance(getattr(rel, "prazo_limite", None), date):
                data_parecer = rel.prazo_limite

            if isinstance(data_parecer, date):
                dias_parecer = (data_parecer - hoje_ref).days
                if dias_parecer in JANELAS_DIAS_ALERTA or forcar_disparo:
                    eventos.append(
                        {
                            "categoria": "RESPOSTA_PARECER_CAPES",
                            "nome_peca": f"Resposta a Parecer CAPES — {getattr(rel, 'titulo', None) or rel.tipo_relatorio}",
                            "data_limite": data_parecer,
                            "dias_restantes": dias_parecer,
                            "pendencia": f"Responder diligência/parecer CAPES até {data_parecer.isoformat()}",
                        }
                    )
    except Exception as exc:
        logger.debug(
            "[monitoramento_prazos] Ignorando consulta de pareceres em %s: %s", rede_id, exc
        )

    # 5d. Substituição de Pró-Reitor sem comunicação à CAPES (DOC-16 / Edital 11.2)
    try:
        from app.models.governanca import MembroComite

        prs_sem_comunic = (
            db.query(MembroComite)
            .filter(
                MembroComite.rede_id == rede_id,
                MembroComite.papel.in_(["comite_gestor_prpg", "pro_reitor"]),
                MembroComite.data_inicio.isnot(None),
                MembroComite.data_comunicacao_capes.is_(None),
            )
            .all()
        )
        for m in prs_sem_comunic:
            dt_ini = getattr(m, "data_inicio", None)
            if isinstance(dt_ini, date) and (hoje_ref - dt_ini).days <= 60:
                eventos.append(
                    {
                        "categoria": "SUBSTITUICAO_PR_SEM_COMUNICACAO_CAPES",
                        "nome_peca": f"Comunicação de Substituição de PR — {getattr(m, 'nome', 'Membro')}",
                        "data_limite": dt_ini + timedelta(days=15),
                        "dias_restantes": (dt_ini + timedelta(days=15) - hoje_ref).days,
                        "pendencia": f"Registrar data_comunicacao_capes para {getattr(m, 'nome', 'PR')} ({getattr(m, 'ies', '')})",
                    }
                )
    except Exception as exc:
        logger.debug("[monitoramento_prazos] Ignorando consulta de PRs em %s: %s", rede_id, exc)

    # 5e. Evento impeditivo de coordenador de projeto (D-04 / Anexo X Cláusula 8ª §3º/§4º — 15 dias)
    try:
        projetos_imp = (
            db.query(Projeto)
            .filter(
                Projeto.rede_id == rede_id,
                Projeto.evento_impeditivo_data.isnot(None),
                Projeto.data_comunicacao_capes.is_(None),
            )
            .all()
        )
        for proj in projetos_imp:
            dt_ev = getattr(proj, "evento_impeditivo_data", None)
            if isinstance(dt_ev, date):
                prazo_com = dt_ev + timedelta(days=15)
                dias_com = (prazo_com - hoje_ref).days
                if dias_com <= 15 or forcar_disparo:
                    eventos.append(
                        {
                            "categoria": "EVENTO_IMPEDITIVO_15_DIAS",
                            "nome_peca": f"Comunicação de Evento Impeditivo (15 dias) — {proj.titulo}",
                            "data_limite": prazo_com,
                            "dias_restantes": dias_com,
                            "pendencia": (
                                f"Comunicar à CAPES evento '{proj.evento_impeditivo_tipo or 'impeditivo'}' "
                                f"ocorrido em {dt_ev.isoformat()} até {prazo_com.isoformat()} (Anexo X Cl. 8ª)"
                            ),
                        }
                    )
    except Exception as exc:
        logger.debug(
            "[monitoramento_prazos] Ignorando consulta de eventos impeditivos em %s: %s",
            rede_id,
            exc,
        )

    if not eventos:
        return []

    emails_destino = GovernancaRepository.extrair_emails_membros_comites(db, rede_id)
    if not emails_destino:
        emails_destino = [settings.CGT_CONTATO_EMAIL]

    alertas: list[dict[str, Any]] = []
    for ev in eventos:
        assunto, corpo_html = gerar_template_alerta_prazo(
            rede_nome=nome_rede,
            nome_peca=ev["nome_peca"],
            dias_restantes=ev["dias_restantes"],
            data_limite=ev["data_limite"],
            completude_pct=0.0,
            itens_pendentes=[ev["pendencia"]],
            link_acesso=f"{settings.SITE_URL}/redes/{rede_id}/painel",
        )
        enviado = False
        if not dry_run and emails_destino:
            enviado = await send_email_async(
                to=emails_destino,
                subject=assunto,
                html_body=corpo_html,
            )
        alertas.append(
            {
                "rede_id": rede_id,
                "rede_nome": nome_rede,
                "categoria": ev["categoria"],
                "tipo_relatorio": ev["categoria"],
                "nome_peca": ev["nome_peca"],
                "data_limite": ev["data_limite"].isoformat(),
                "dias_restantes": ev["dias_restantes"],
                "itens_pendentes": [ev["pendencia"]],
                "destinatarios": emails_destino,
                "assunto": assunto,
                "email_enviado": enviado,
                "preview_html": corpo_html,
            }
        )

    return alertas


def verificar_prazos_relatorios(
    db: Session,
    hoje: date | None = None,
    dry_run: bool = False,
    rede_id_filtro: str | None = None,
    forcar_disparo: bool = False,
) -> list[dict[str, Any]]:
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
    logger.info(
        "[Scheduler] Iniciando verificação diária de prazos de prestação de contas CAPES..."
    )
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
