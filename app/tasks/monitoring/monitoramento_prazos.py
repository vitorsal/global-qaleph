# -*- coding: utf-8 -*-
"""
monitoramento_prazos.py — Agendador e motor de verificação proativa de prazos da CAPES.
Varre marcos e relatórios pendentes a 30, 15 e 7 dias do vencimento e dispara alertas por e-mail com pendências.
"""

import asyncio
import logging
from datetime import UTC, date, datetime, timedelta
from typing import Any

from sqlalchemy import func
from sqlalchemy.orm import Session

from app.core.config import settings
from app.core.database import SessionLocal
from app.models import (
    BeneficiarioRede,
    BolsaMobilidade,
    DocumentoRede,
    Fap,
    MarcoGovernanca,
    PlanoAcao,
    Projeto,
    Rede,
    RelatorioPrestacaoContas,
    ReuniaoAnexo,
    ReuniaoRede,
)
from app.models.acesso import Notificacao
from app.services.email_service import (
    gerar_template_alerta_prazo,
    send_email_async,
)
from app.services.filtros_service import mapa_temas_rede
from app.services.governanca_service import (
    GovernancaRepository,
    adicionar_meses,
)
from app.services.hooks.reuniao_hooks import (
    montar_alvo_reuniao,
    rotulo_reuniao,
    url_reuniao,
)
from app.services.notificacao_service import (
    AlvoNotificacao,
    Mensagem,
    notificar,
    resolver_destinatarios,
)
from app.services.relatorios_service import (
    TITULOS_RELATORIOS,
    calcular_completude_relatorio,
    obter_ou_inicializar_relatorio,
)
from app.tasks.monitoring.regua_alertas import (
    EVENTO_POR_MARCO,
    JANELAS_PADRAO,
    REGUA,
    executar_regua,
    offsets_do_marco,
    registrar_disparo,
)


logger = logging.getLogger(__name__)

# Fallback (marcos/relatórios sem evento próprio na matriz 4.4). A régua por evento
# (deslocamentos e destinatários próprios) vive em `regua_alertas.REGUA`.
JANELAS_DIAS_ALERTA = {30, 15, 7}

MAPA_MARCO_PARA_RELATORIO = {
    "RELATORIO_ANO_1": "RELATORIO_ANUAL_MONITORAMENTO",
    "AVALIACAO_INTERMEDIARIA_ANO_2": "AVALIACAO_INTERMEDIARIA",
    "RELATORIO_ANO_3": "RELATORIO_ANUAL_MONITORAMENTO",
    "AVALIACAO_FINAL_ANO_5": "AVALIACAO_FINAL",
    "INDICADORES_EVOLUCAO": "INDICADORES_EVOLUCAO",
    "ATA_INICIAL_60_DIAS": "ATA_PRIMEIRA_REUNIAO",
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
    "ATA_PRIMEIRA_REUNIAO": "Ata da 1ª Reunião do Comitê Gestor (60 dias)",
}


def _escopo_notificacao_marco(db: Session, marco: MarcoGovernanca) -> dict[str, Any]:
    """Escopo (tema/projeto) e coordenador do projeto para marcos de projeto (matriz 4.4).

    Restringe a Coordenação de Tema ao tema do projeto e inclui o Coordenador de Projeto
    como destinatário extra do alerta.
    """
    if not marco.projeto_id:
        return {"tema_id": str(marco.tema_id) if marco.tema_id else None}
    projeto = (
        db.query(Projeto)
        .filter(Projeto.id == marco.projeto_id, Projeto.rede_id == marco.rede_id)
        .first()
    )
    tema_id = marco.tema_id or (projeto.tema_id if projeto else None)
    extras: list[dict[str, str]] = []
    if projeto is not None and projeto.coordenador_beneficiario_id:
        ben = (
            db.query(BeneficiarioRede)
            .filter(
                BeneficiarioRede.id == projeto.coordenador_beneficiario_id,
                BeneficiarioRede.rede_id == marco.rede_id,
            )
            .first()
        )
        if ben is not None and ben.email:
            extras.append({"email": ben.email, "uid": ben.email})
    return {
        "projeto_id": str(marco.projeto_id),
        "tema_id": str(tema_id) if tema_id else None,
        "extras": extras,
    }


def _janelas_marco(tipo_marco: str) -> set[int]:
    """Valores de `dias_restantes` que disparam alerta para o marco (régua por evento, 4.4)."""
    return {-o for o in offsets_do_marco(tipo_marco)}


def _janelas_relatorio(tipo_relatorio: str) -> set[int]:
    for marco, rel in MAPA_MARCO_PARA_RELATORIO.items():
        if rel == tipo_relatorio:
            return _janelas_marco(marco)
    return {-o for o in JANELAS_PADRAO}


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

    # 1. Consulta redes ativas
    query_redes = db.query(Rede.id, Rede.nome)
    if rede_id_filtro:
        query_redes = query_redes.filter(Rede.id == rede_id_filtro)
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
            if dias_restantes in _janelas_marco(marco.tipo_marco) or forcar_disparo:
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
                        "tipo_marco": marco.tipo_marco,
                        "tipo_relatorio": tipo_rel,
                        "nome_peca": nome_peca,
                        "data_limite": marco.data_limite_capes,
                        "dias_restantes": dias_restantes,
                        "ano_referencia": getattr(marco, "ano_referencia", None),
                        **_escopo_notificacao_marco(db, marco),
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
            if (
                dias_restantes in _janelas_relatorio(rel.tipo_relatorio) or forcar_disparo
            ) and not any(it["tipo_relatorio"] == rel.tipo_relatorio for it in itens_a_verificar):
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

            # Trava de deduplicação por marco (4.4): não repete o aviso do mesmo marco.
            if (
                not dry_run
                and not forcar_disparo
                and (pct < 100.0)
                and not registrar_disparo(
                    db, rede_id, f"PECA:{tipo_rel}", item["id"], -int(item["dias_restantes"])
                )
            ):
                continue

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
                evento_marco = REGUA.get(EVENTO_POR_MARCO.get(item.get("tipo_marco") or "", ""))
                if not dry_run and evento_marco is not None:
                    # Marco com evento na matriz 4.4: alerta in-app + e-mail aos papéis previstos.
                    enviado = bool(
                        notificar(
                            db,
                            AlvoNotificacao(
                                rede=rede_id,
                                papeis=list(evento_marco.papeis),
                                extras=item.get("extras") or [],
                                tema_id=item.get("tema_id"),
                                projeto_id=item.get("projeto_id"),
                            ),
                            Mensagem(
                                tipo=f"regua_{evento_marco.chave.lower()}",
                                titulo=item["nome_peca"],
                                resumo="; ".join(pendentes[:3]) or item["nome_peca"],
                                corpo_html=corpo_html,
                                link=link_acesso,
                                assunto=assunto,
                                meta={
                                    "evento": evento_marco.chave,
                                    "marco": -int(item["dias_restantes"]),
                                    "base_legal": evento_marco.base_legal,
                                },
                            ),
                        )
                    )
                    destinatarios_alerta = list(evento_marco.papeis)
                elif not dry_run and emails_destino:
                    enviado = await send_email_async(
                        to=emails_destino,
                        subject=assunto,
                        html_body=corpo_html,
                    )
                    destinatarios_alerta = emails_destino
                else:
                    destinatarios_alerta = emails_destino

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
                    "destinatarios": destinatarios_alerta,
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

        # 6. Avisos individuais ao responsável de cada Ação do Plano de Ação (quando e-mail informado)
        alertas_acoes = await _verificar_acoes_plano_acao_async(
            db=db,
            rede_id=rede_id,
            nome_rede=nome_rede,
            hoje_ref=hoje_ref,
            itens_marcos=itens_a_verificar,
            dry_run=dry_run,
            forcar_disparo=forcar_disparo,
        )
        alertas_gerados.extend(alertas_acoes)

        # 7. Avisos sobre reuniões/checkpoints e pendência de comprovantes (CG e Coord. de Tema)
        alertas_reunioes = await _verificar_reunioes_e_checkpoints_async(
            db=db,
            rede_id=rede_id,
            nome_rede=nome_rede,
            hoje_ref=hoje_ref,
            dry_run=dry_run,
            forcar_disparo=forcar_disparo,
        )
        alertas_gerados.extend(alertas_reunioes)

        # 8. Régua por evento da matriz 4.4 (designação, pós-retorno, afastamento de
        #    coordenador, desistência da Rede, prestação de contas de repasses)
        alertas_regua = executar_regua(
            db, rede_id, nome_rede, hoje_ref, dry_run=dry_run, forcar=forcar_disparo
        )
        alertas_gerados.extend(alertas_regua)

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
                # Alertas D-30/D+30/D+45/D+60 vêm de `regua_alertas` (evento RETORNO_BOLSA).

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
            # Seguro-saúde/chegada (D+15, D+25, D+30): evento SEGURO_SAUDE em `regua_alertas`.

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


_MARCOS_AVALIACAO_ACOES = frozenset(
    {
        "RELATORIO_ANO_1",
        "AVALIACAO_INTERMEDIARIA_ANO_2",
        "RELATORIO_ANO_3",
        "AVALIACAO_FINAL_ANO_5",
    }
)


async def _despachar_aviso_acao_async(
    db: Session,
    *,
    rede_id: str,
    nome_rede: str,
    categoria: str,
    tipo_notif: str,
    email_destino: str,
    nome_peca: str,
    dias_restantes: int,
    data_limite: date,
    completude_pct: float,
    itens_pendentes: list[str],
    link_acesso: str,
    meta: dict[str, Any],
    dry_run: bool,
) -> dict[str, Any]:
    """Gera e envia o alerta por e-mail e in-app para o responsável de uma ação."""
    assunto, corpo_html = gerar_template_alerta_prazo(
        rede_nome=nome_rede,
        nome_peca=nome_peca,
        dias_restantes=dias_restantes,
        data_limite=data_limite,
        completude_pct=completude_pct,
        itens_pendentes=itens_pendentes,
        link_acesso=link_acesso,
    )
    enviado = False
    if not dry_run:
        enviado = await send_email_async(
            to=[email_destino],
            subject=assunto,
            html_body=corpo_html,
        )
        try:
            resumo_prazo = (
                f"Prazo vencido há {-dias_restantes} dia(s)."
                if dias_restantes < 0
                else (
                    "Prazo vence hoje."
                    if dias_restantes == 0
                    else f"Faltam {dias_restantes} dia(s) (até {data_limite.strftime('%d/%m/%Y')})."
                )
            )
            db.add(
                Notificacao(
                    rede_id=rede_id,
                    destinatario=email_destino,
                    tipo=tipo_notif,
                    titulo=nome_peca[:512],
                    mensagem=f"{resumo_prazo} {itens_pendentes[0] if itens_pendentes else ''}".strip(),
                    link=link_acesso[:1024],
                    meta=meta,
                    lida=False,
                    criado_em=datetime.now(UTC),
                )
            )
            db.commit()
        except Exception as exc:
            logger.debug(
                "[monitoramento_prazos] Falha ao gravar notificação in-app para %s: %s",
                email_destino,
                exc,
            )
            db.rollback()

    return {
        "rede_id": rede_id,
        "rede_nome": nome_rede,
        "categoria": categoria,
        "tipo_relatorio": categoria,
        "nome_peca": nome_peca,
        "data_limite": data_limite.isoformat(),
        "dias_restantes": dias_restantes,
        "percentual_completude": completude_pct,
        "itens_pendentes": itens_pendentes,
        "destinatarios": [email_destino],
        "assunto": assunto,
        "email_enviado": enviado,
        "preview_html": corpo_html,
    }


async def _verificar_acoes_plano_acao_async(
    db: Session,
    rede_id: str,
    nome_rede: str,
    hoje_ref: date,
    itens_marcos: list[dict[str, Any]],
    dry_run: bool = False,
    forcar_disparo: bool = False,
) -> list[dict[str, Any]]:
    """
    Dispara avisos direcionados ao responsável pela Ação do Plano de Ação quando
    `responsavel_email` estiver cadastrado:
      1. Nas janelas de 30, 15, 7, 0 e -1 dias do `prazo` (ou `data_fim`) da ação;
      2. Nos marcos de avaliação (Ano 1, Ano 2, Ano 3, Ano 5) em 30/15/7 dias para
         ações ainda incompletas (< 100%).
    """
    alertas: list[dict[str, Any]] = []
    status_encerrados = {"concluido", "cancelado", "rascunho"}
    janelas_acao = JANELAS_DIAS_ALERTA | {0, -1}

    try:
        acoes = (
            db.query(PlanoAcao)
            .filter(
                PlanoAcao.rede_id == rede_id,
                PlanoAcao.responsavel_email.isnot(None),
                PlanoAcao.responsavel_email != "",
            )
            .all()
        )
    except Exception as exc:
        logger.debug(
            "[monitoramento_prazos] Ignorando consulta de plano_acao em %s: %s", rede_id, exc
        )
        return []

    acoes_ativas: list[PlanoAcao] = []
    for acao in acoes:
        tipo_ac = str(getattr(acao, "tipo", "") or "").strip().lower()
        status_ac = str(getattr(acao, "status", "") or "").strip().lower()
        email_resp = str(getattr(acao, "responsavel_email", "") or "").strip().lower()
        if not email_resp or "@" not in email_resp:
            continue
        if tipo_ac == "plano_estrategico" or status_ac in status_encerrados:
            continue
        acoes_ativas.append(acao)

    if not acoes_ativas:
        return []

    # 1. Alertas pelo prazo/término individual de cada ação
    for acao in acoes_ativas:
        data_limite = getattr(acao, "prazo", None) or getattr(acao, "data_fim", None)
        if not isinstance(data_limite, date):
            continue
        dias_rest = (data_limite - hoje_ref).days
        if dias_rest not in janelas_acao and not forcar_disparo:
            continue

        email_resp = str(acao.responsavel_email).strip().lower()
        prog = float(acao.progresso if acao.progresso is not None else 0.0)
        titulo_acao = str(acao.titulo or "Ação do Plano de Ação").strip()
        tema_nome = str(acao.tema_nome or "").strip()

        pendencias = [f"Progresso atual da ação: {int(prog)}%"]
        if not getattr(acao, "arquivo_id", None):
            pendencias.append("Anexar evidência / documento comprobatório (PDF) quando aplicável")
        if dias_rest < 0:
            pendencias.append(
                f"Prazo vencido desde {data_limite.strftime('%d/%m/%Y')} — atualizar situação ou justificar não execução"
            )
        else:
            pendencias.append("Atualizar andamento, indicadores e metas na ficha da ação")

        link_acao = (
            f"{settings.SITE_URL.rstrip('/')}/redes/cadastro.html"
            f"?rede={rede_id}&colecao=planos&id={acao.id}&modo=visualizar"
        )
        nome_peca = f"Ação do Plano de Ação — {titulo_acao}" + (
            f" ({tema_nome})" if tema_nome else ""
        )
        alertas.append(
            await _despachar_aviso_acao_async(
                db,
                rede_id=rede_id,
                nome_rede=nome_rede,
                categoria="ACAO_PLANO_PRAZO",
                tipo_notif="acao_prazo_aviso",
                email_destino=email_resp,
                nome_peca=nome_peca,
                dias_restantes=dias_rest,
                data_limite=data_limite,
                completude_pct=prog,
                itens_pendentes=pendencias,
                link_acesso=link_acao,
                meta={"plano_id": str(acao.id), "rede": rede_id},
                dry_run=dry_run,
            )
        )

    # 2. Alertas consolidados por responsável quando um marco de avaliação do Plano está próximo
    marcos_acoes = [
        it
        for it in itens_marcos
        if it.get("origem") == "marco" and it.get("tipo_marco") in _MARCOS_AVALIACAO_ACOES
    ]
    if marcos_acoes:
        incompletas = [a for a in acoes_ativas if float(a.progresso or 0) < 100.0]
        por_email: dict[str, list[PlanoAcao]] = {}
        for a in incompletas:
            por_email.setdefault(str(a.responsavel_email).strip().lower(), []).append(a)

        for marco in marcos_acoes:
            for email_resp, lista_acoes in por_email.items():
                media_prog = sum(float(a.progresso or 0) for a in lista_acoes) / len(lista_acoes)
                pendencias_marco = [
                    f"{a.titulo or 'Ação'} — progresso {int(a.progresso or 0)}%"
                    for a in lista_acoes
                ]
                link_painel = f"{settings.SITE_URL.rstrip('/')}/{rede_id}/plano-acao/"
                alertas.append(
                    await _despachar_aviso_acao_async(
                        db,
                        rede_id=rede_id,
                        nome_rede=nome_rede,
                        categoria="ACAO_PLANO_MARCO_CHECKPOINT",
                        tipo_notif="acao_marco_checkpoint",
                        email_destino=email_resp,
                        nome_peca=f"Atualização de Ações para {marco['nome_peca']}",
                        dias_restantes=marco["dias_restantes"],
                        data_limite=marco["data_limite"],
                        completude_pct=round(media_prog, 1),
                        itens_pendentes=pendencias_marco,
                        link_acesso=link_painel,
                        meta={
                            "marco_id": marco["id"],
                            "tipo_marco": marco.get("tipo_marco"),
                            "plano_ids": [str(a.id) for a in lista_acoes],
                        },
                        dry_run=dry_run,
                    )
                )

    return alertas


_JANELAS_REUNIAO_PROXIMA = {30, 15, 7, 1, 0}
_JANELAS_REUNIAO_SEM_COMPROVANTE = {1, 3, 7, 15, 30}


async def _despachar_aviso_reuniao_async(
    db: Session,
    *,
    rede_id: str,
    nome_rede: str,
    reuniao: ReuniaoRede,
    categoria: str,
    tipo_notif: str,
    nome_peca: str,
    dias_restantes: int,
    completude_pct: float,
    itens_pendentes: list[str],
    link_acesso: str,
    destinatarios: list[Any],
    dry_run: bool,
) -> dict[str, Any]:
    """Envia alerta por e-mail e grava notificação in-app para CG e Coordenação de Tema."""
    emails = [d.email for d in destinatarios if getattr(d, "email", None) and "@" in d.email]
    assunto, corpo_html = gerar_template_alerta_prazo(
        rede_nome=nome_rede,
        nome_peca=nome_peca,
        dias_restantes=dias_restantes,
        data_limite=reuniao.data,
        completude_pct=completude_pct,
        itens_pendentes=itens_pendentes,
        link_acesso=link_acesso,
    )
    enviado = False
    if not dry_run:
        if emails:
            enviado = await send_email_async(
                to=emails,
                subject=assunto,
                html_body=corpo_html,
            )
        try:
            agora = datetime.now(UTC)
            resumo_prazo = (
                f"Reunião realizada há {-dias_restantes} dia(s) ({reuniao.data.strftime('%d/%m/%Y')}) sem comprovantes."
                if dias_restantes < 0
                else (
                    f"Reunião/Checkpoint hoje ({reuniao.data.strftime('%d/%m/%Y')})."
                    if dias_restantes == 0
                    else f"Faltam {dias_restantes} dia(s) para a reunião/checkpoint ({reuniao.data.strftime('%d/%m/%Y')})."
                )
            )
            msg_texto = f"{resumo_prazo} {itens_pendentes[0] if itens_pendentes else ''}".strip()
            vistos_uid: set[str] = set()
            for dest in destinatarios:
                alvo_uid = (
                    str(getattr(dest, "uid", None) or getattr(dest, "email", "") or "")
                    .strip()
                    .lower()
                )
                if not alvo_uid or alvo_uid in vistos_uid:
                    continue
                vistos_uid.add(alvo_uid)
                db.add(
                    Notificacao(
                        rede_id=rede_id,
                        destinatario=alvo_uid,
                        tipo=tipo_notif,
                        titulo=nome_peca[:512],
                        mensagem=msg_texto,
                        link=link_acesso[:1024],
                        meta={
                            "reuniao_id": str(reuniao.id),
                            "tipo_reuniao": reuniao.tipo_reuniao,
                            "instancia": reuniao.instancia,
                            "tema_id": str(reuniao.tema_id) if reuniao.tema_id else None,
                            "rede": rede_id,
                        },
                        lida=False,
                        criado_em=agora,
                    )
                )
            if vistos_uid:
                db.commit()
        except Exception as exc:
            logger.debug(
                "[monitoramento_prazos] Falha ao gravar notificação de reunião %s: %s",
                reuniao.id,
                exc,
            )
            db.rollback()

    return {
        "rede_id": rede_id,
        "rede_nome": nome_rede,
        "categoria": categoria,
        "tipo_relatorio": categoria,
        "nome_peca": nome_peca,
        "data_limite": reuniao.data.isoformat(),
        "dias_restantes": dias_restantes,
        "percentual_completude": completude_pct,
        "itens_pendentes": itens_pendentes,
        "destinatarios": emails,
        "assunto": assunto,
        "email_enviado": enviado,
        "preview_html": corpo_html,
    }


async def _verificar_reunioes_e_checkpoints_async(
    db: Session,
    rede_id: str,
    nome_rede: str,
    hoje_ref: date,
    dry_run: bool = False,
    forcar_disparo: bool = False,
) -> list[dict[str, Any]]:
    """
    Avisa Comitê Gestor e Coordenadores de Tema sobre:
      1. Reuniões e checkpoints próximos (30, 15, 7, 1, 0 dias);
      2. Reuniões/checkpoints já realizados sem comprovantes anexados (ata/anexos).
    """
    alertas: list[dict[str, Any]] = []
    try:
        reunioes = (
            db.query(ReuniaoRede)
            .filter(ReuniaoRede.rede_id == rede_id, ReuniaoRede.data.isnot(None))
            .all()
        )
    except Exception as exc:
        logger.debug(
            "[monitoramento_prazos] Ignorando consulta de reunioes em %s: %s", rede_id, exc
        )
        return []

    if not reunioes:
        return []

    try:
        anexo_counts = dict(
            db.query(ReuniaoAnexo.reuniao_id, func.count(ReuniaoAnexo.id))
            .filter(ReuniaoAnexo.rede_id == rede_id)
            .group_by(ReuniaoAnexo.reuniao_id)
            .all()
        )
    except Exception:
        anexo_counts = {}

    mapa_temas = mapa_temas_rede(db, rede_id)

    for reuniao in reunioes:
        if not isinstance(reuniao.data, date):
            continue
        dias_rest = (reuniao.data - hoje_ref).days
        tem_comprovantes = bool(reuniao.arquivo_id) or (anexo_counts.get(reuniao.id, 0) > 0)
        tema_id_str = str(reuniao.tema_id) if reuniao.tema_id else None
        tema_nome = mapa_temas.get(reuniao.tema_id, "") if reuniao.tema_id else ""
        rotulo = rotulo_reuniao(
            {
                "tipo_reuniao": reuniao.tipo_reuniao,
                "periodo_referencia": reuniao.periodo_referencia,
                "tema_nome": tema_nome,
            }
        )
        destinatarios = resolver_destinatarios(
            db, montar_alvo_reuniao(db, rede_id, tema_id=tema_id_str)
        )
        if not destinatarios:
            continue

        link_acesso = url_reuniao(rede_id, str(reuniao.id))

        if dias_rest >= 0 and (dias_rest in _JANELAS_REUNIAO_PROXIMA or forcar_disparo):
            pendencias = []
            if reuniao.pauta:
                pendencias.append(f"Pauta prevista: {reuniao.pauta.strip()[:160]}")
            else:
                pendencias.append("Confirmar pauta e participantes da reunião/checkpoint")
            if not tem_comprovantes:
                pendencias.append(
                    "Após a realização, anexar ata assinada, lista de presença e slides"
                )
            alertas.append(
                await _despachar_aviso_reuniao_async(
                    db,
                    rede_id=rede_id,
                    nome_rede=nome_rede,
                    reuniao=reuniao,
                    categoria="REUNIAO_CHECKPOINT_PROXIMA",
                    tipo_notif="reuniao_proxima",
                    nome_peca=f"Reunião / Checkpoint — {rotulo}",
                    dias_restantes=dias_rest,
                    completude_pct=100.0 if tem_comprovantes else 50.0,
                    itens_pendentes=pendencias,
                    link_acesso=link_acesso,
                    destinatarios=destinatarios,
                    dry_run=dry_run,
                )
            )
        elif dias_rest < 0 and not tem_comprovantes:
            dias_apos = -dias_rest
            deve_cobrar = (
                dias_apos in _JANELAS_REUNIAO_SEM_COMPROVANTE
                or (dias_apos > 30 and dias_apos % 15 == 0)
                or forcar_disparo
            )
            if not deve_cobrar:
                continue
            pendencias = [
                "Falta enviar a ata assinada (PDF) da reunião/checkpoint",
                "Anexar lista de presença, apresentação/slides e link da gravação (quando houver)",
            ]
            alertas.append(
                await _despachar_aviso_reuniao_async(
                    db,
                    rede_id=rede_id,
                    nome_rede=nome_rede,
                    reuniao=reuniao,
                    categoria="REUNIAO_SEM_COMPROVANTES",
                    tipo_notif="reuniao_sem_comprovantes",
                    nome_peca=f"Falta enviar comprovantes — {rotulo}",
                    dias_restantes=dias_rest,
                    completude_pct=0.0,
                    itens_pendentes=pendencias,
                    link_acesso=link_acesso,
                    destinatarios=destinatarios,
                    dry_run=dry_run,
                )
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
