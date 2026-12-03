# -*- coding: utf-8 -*-
"""
pedido_hooks.py — Lógica que reage a escritas em pedidos (fluxoDoPedido + notificarPedido).

Registrado via core/events.on("pedidos", ...). Chamado após cada escrita na
coleção pedidos de uma rede.
"""

import logging
import re
from datetime import UTC, datetime

from sqlalchemy.orm import Session

from app.services import pedidos_repo
from app.services.email_templates import (
    destaque,
    esc,
    fmt_data,
    fmt_valor,
    paragrafo,
    paragrafo_html,
    tabela,
    url_modulo,
)
from app.services.notificacao_service import (
    AlvoNotificacao,
    Mensagem,
    get_rede_info,
    notificar,
)


logger = logging.getLogger(__name__)

APROVADO = {
    "aprovado",
    "em_execucao",
    "executado",
    "prest_pendente",
    "prest_em_analise",
    "prest_pendencia",
    "prest_aprovada",
    "prest_inadimplente",
}

# 4.4 / 4.2 B: a prestação de contas individual vence 30 dias após o fim da ação, e o pedido
# passa a `prest_pendente` no dia seguinte ao fim (D+1), quando começa a régua de alertas.
DIAS_PARA_PRESTAR = 30
DIAS_PARA_PENDENCIA = 1

FILA_APROVACAO = ["comite_administrativo", "comite_gestor"]
EXECUCAO_FINANCEIRA = ["comite_administrativo", "comite_gestor"]
ANALISE_PRESTACAO = ["comite_administrativo", "comite_gestor"]


def _somar_meses(iso: str, n: int) -> str:
    a, m, d = int(iso[:4]), int(iso[5:7]), int(iso[8:10])
    from calendar import monthrange

    total = a * 12 + (m - 1) + n
    ano_alvo, mes_alvo = divmod(total, 12)
    mes_alvo += 1
    ultimo = monthrange(ano_alvo, mes_alvo)[1]
    return f"{ano_alvo:04d}-{mes_alvo:02d}-{min(d, ultimo):02d}"


def _somar_dias(iso: str, n: int) -> str:
    from datetime import timedelta

    a, m, d = int(iso[:4]), int(iso[5:7]), int(iso[8:10])
    dt = datetime(a, m, d, tzinfo=UTC) + timedelta(days=n)
    return dt.strftime("%Y-%m-%d")


def _fim_do_uso(p: dict) -> str | None:
    def iso(v):
        return v if isinstance(v, str) and re.match(r"^\d{4}-\d{2}-\d{2}$", v) else None

    volta = iso(p.get("data_volta"))
    if iso(p.get("data_ida")) and volta:
        return volta

    inicio = iso(p.get("data_inicio"))
    try:
        meses = int(p.get("meses", 0))
    except (TypeError, ValueError):
        meses = 0
    if inicio and meses > 0:
        return _somar_meses(inicio, meses)
    return None


def fim_da_acao(p: dict) -> str | None:
    """Último dia da ação (volta da viagem ou fim da vigência), em ISO."""
    return _fim_do_uso(p)


def prazo_da_prestacao(p: dict) -> str | None:
    """Fim da ação + 30 dias; sem datas de uso, o prazo já gravado no pedido."""
    fim = _fim_do_uso(p)
    if fim:
        return _somar_dias(fim, DIAS_PARA_PRESTAR)
    gravado = p.get("prazo_prestacao")
    if isinstance(gravado, str) and re.match(r"^\d{4}-\d{2}-\d{2}$", gravado):
        return gravado
    return None


def deve_passar_a_prestacao_pendente(p: dict, hoje: str) -> bool:
    """O pedido aprovado entra em `prest_pendente` em D+1 do fim da ação (não no prazo)."""
    if str(p.get("status", "")) not in ("aprovado", "em_execucao", "executado"):
        return False
    fim = _fim_do_uso(p)
    if not fim:
        return False
    return hoje >= _somar_dias(fim, DIAS_PARA_PENDENCIA)


# ═══════════════════════════════════════════════════════════════
# Hook 1: Fluxo do pedido (ficha do beneficiário + despesa na aprovação)
# ═══════════════════════════════════════════════════════════════


def fluxo_do_pedido(
    db: Session, rede: str, pedido_id: str, antes: dict | None, depois: dict | None
) -> None:
    if not depois:
        return

    # 1. Ficha do beneficiário (tabela relacional `beneficiarios`) + acesso na rede
    nome = str(depois.get("beneficiario") or depois.get("nome_viajante") or "").strip()
    email = str(depois.get("beneficiario_email") or "").strip().lower()
    doc_bruto = str(depois.get("beneficiario_documento") or "").strip() or None
    status_atual = str(depois.get("status") or "").strip().lower()

    if nome and (email or doc_bruto) and not depois.get("beneficiario_id"):
        try:
            from app.core.events import dispatch
            from app.services.beneficiarios_service import (
                localizar_ou_criar_beneficiario,
                mascarar_cpf_se_numerico,
            )

            ben, criado = localizar_ou_criar_beneficiario(
                db,
                rede_id=rede,
                nome=nome,
                email=email or None,
                documento=doc_bruto,
                vinculo=depois.get("beneficiario_vinculo"),
                ies=depois.get("ies"),
                tema_id=depois.get("tema_id") or depois.get("tema"),
                ano=depois.get("ano"),
                origem="pedido",
                criado_por_pedido=str(pedido_id),
            )
            patch_ped: dict = {"beneficiario_id": str(ben.id)}
            doc_masc = mascarar_cpf_se_numerico(doc_bruto)
            if doc_masc and doc_masc != doc_bruto:
                patch_ped["beneficiario_documento"] = doc_masc
                depois["beneficiario_documento"] = doc_masc
            pedidos_repo.atualizar(db, rede, pedido_id, patch_ped)
            depois["beneficiario_id"] = str(ben.id)
            if criado:
                dispatch(
                    db,
                    rede,
                    "beneficiarios",
                    str(ben.id),
                    None,
                    {
                        "id": str(ben.id),
                        "nome": ben.nome,
                        "email": ben.email,
                        "ies": ben.ies,
                        "orcid_id": ben.orcid_id,
                        "lattes_id": ben.lattes_id,
                        "has_pendencia_orcid": ben.has_pendencia_orcid,
                        "has_pendencia_lattes": ben.has_pendencia_lattes,
                    },
                )
        except Exception:
            logger.error("[pedido] beneficiario não criado em %s", rede, exc_info=True)
            db.rollback()

    # Garante acesso do beneficiário na rede quando o pedido sair de rascunho
    if email and status_atual and status_atual != "rascunho":
        try:
            from app.services.beneficiarios_service import garantir_acesso_beneficiario_rede

            garantir_acesso_beneficiario_rede(
                db,
                rede_id=rede,
                email=email,
                nome=nome or email,
                ies_origem=depois.get("ies"),
                tema_id=depois.get("tema_id") or depois.get("tema"),
                projeto_id=depois.get("projeto_id"),
                origem_acao="pedido_custeio",
            )
            db.commit()
        except Exception:
            logger.error("[pedido] acesso beneficiario não criado em %s", rede, exc_info=True)
            db.rollback()

    # 1b. Prazo de prestação de contas
    fim = _fim_do_uso(depois)
    prazo = _somar_dias(fim, DIAS_PARA_PRESTAR) if fim else None
    if (depois.get("prazo_prestacao") or None) != prazo:
        try:
            pedidos_repo.atualizar(db, rede, pedido_id, {"prazo_prestacao": prazo})
        except Exception:
            logger.error("[pedido] prazo não gravado em %s", rede, exc_info=True)
            db.rollback()

    # 2. Despesa na aprovação
    era_aprovado = str((antes or {}).get("status", "")) in APROVADO
    esta_aprovado = str(depois.get("status", "")) in APROVADO
    eh_missao = str(depois.get("rubrica") or "").strip().lower() in ("missoes_trabalho", "missoes")
    if esta_aprovado and not era_aprovado and not eh_missao:
        despesa_id = f"PED-{pedido_id}"
        try:
            from app.services.orcamento_service import _buscar_despesa, _salvar_despesa

            if _buscar_despesa(db, rede, despesa_id) is None:
                despesa_dados = {
                    "pedido_id": pedido_id,
                    "origem": "pedido",
                    "valor": float(depois.get("valor_aprovado") or depois.get("valor") or 0),
                    "descricao": depois.get("descricao"),
                    "rubrica": depois.get("rubrica"),
                    "tipo_despesa": "custeio",
                    "exercicio": int(depois.get("ano", 0)) if depois.get("ano") else None,
                    "beneficiario_id": depois.get("beneficiario_id"),
                    "ies": depois.get("ies"),
                    "tema": depois.get("tema"),
                    "projeto_id": depois.get("projeto_id"),
                    "status": "a_prestar_contas",
                    "criado_por": "fluxo_do_pedido",
                }
                _salvar_despesa(db, rede, despesa_id, despesa_dados)
                db.commit()
        except Exception:
            logger.error("[pedido] despesa não criada em %s", rede, exc_info=True)
            db.rollback()

    # 2b. Missão de trabalho (Form 5.5): criada/atualizada na aprovação, sem Despesa antecipada
    if esta_aprovado and eh_missao:
        try:
            from app.services.mobilidade_service import registrar_missao_de_pedido

            registrar_missao_de_pedido(db, rede, pedido_id, depois)
        except Exception:
            logger.error("[pedido] missão não registrada em %s", rede, exc_info=True)
            db.rollback()


# ═══════════════════════════════════════════════════════════════
# Hook 2: Notificações do pedido
# ═══════════════════════════════════════════════════════════════


def _detectar_momento(antes: dict | None, depois: dict) -> str | None:
    de = (antes or {}).get("status")
    para = depois.get("status")
    if not para or para == "rascunho":
        return None
    if de == para:
        return None
    if de is None and para != "enviado":
        return None
    mapa = {
        "enviado": "criado",
        "em_analise": "em_aprovacao",
        "devolvido": "devolvido",
        "aprovado": "aprovado",
        "rejeitado": "rejeitado",
        "prest_pendente": "prest_pendente",
        "prest_em_analise": "prest_em_analise",
        "prest_pendencia": "prest_pendencia",
        "prest_aprovada": "prest_aprovada",
    }
    return mapa.get(para)


def _achar_solicitante(p: dict) -> dict:
    uid = p.get("solicitante_uid") or p.get("criadoPor") or None
    email = str(p.get("solicitante_email") or p.get("clientContact") or "").strip()
    nome = str(p.get("solicitante_nome") or p.get("clientName") or email or "Solicitante").strip()
    return {"uid": str(uid) if uid else None, "nome": nome, "email": email}


def _bloco_pedido(pedido_id: str, sigla: str, p: dict, solicitante: dict) -> str:
    return tabela(
        [
            ("Pedido", pedido_id),
            ("Rede", sigla),
            ("IES", p.get("ies")),
            ("Solicitante", solicitante["nome"]),
            ("Beneficiário", p.get("beneficiario")),
            ("Tema", p.get("tema")),
            ("Rubrica", p.get("rubrica")),
            ("Valor", fmt_valor(p.get("valor"))),
            ("Descrição", p.get("descricao")),
        ]
    )


def notificar_pedido(
    db: Session, rede: str, pedido_id: str, antes: dict | None, depois: dict | None
) -> None:
    if not depois:
        return
    if depois.get("silenciar_notificacoes") is True:
        return

    momento = _detectar_momento(antes, depois)
    if not momento:
        return

    info = get_rede_info(db, rede)
    sigla = info["sigla"]
    link = url_modulo(rede, "capes-pedidos", {"pedido": pedido_id})
    solicitante = _achar_solicitante(depois)
    cab = _bloco_pedido(pedido_id, sigla, depois, solicitante)
    meta = {
        "pedido_id": pedido_id,
        "rede": rede,
        "momento": momento,
        "tipo_fluxo": depois.get("tipo_fluxo"),
        "modalidade": depois.get("modalidade") or depois.get("item"),
    }

    def alvo_solicitante():
        return AlvoNotificacao(
            rede=rede,
            extras=[
                {
                    "uid": solicitante["uid"],
                    "nome": solicitante["nome"],
                    "email": solicitante["email"],
                }
            ],
        )

    def alvo_papeis(papeis):
        return AlvoNotificacao(
            rede=rede,
            papeis=papeis,
            excluir=[solicitante["uid"]] if solicitante["uid"] else [],
            tema_id=depois.get("tema_id"),
            projeto_id=depois.get("projeto_id"),
        )

    envios: list[tuple[AlvoNotificacao, Mensagem]] = []

    if momento == "criado":
        envios.append(
            (
                alvo_solicitante(),
                Mensagem(
                    tipo="pedido_criado",
                    titulo="Pedido de gasto recebido",
                    assunto=f"Pedido #{pedido_id} recebido — Rede {sigla}",
                    resumo=f"Seu pedido #{pedido_id} foi recebido e aguarda análise.",
                    corpo_html=paragrafo(
                        "Seu pedido de gasto foi registrado e entrou na fila de análise."
                    )
                    + cab
                    + paragrafo("Você será avisado(a) a cada mudança de situação."),
                    link=link,
                    meta=meta,
                ),
            )
        )
        envios.append(
            (
                alvo_papeis(FILA_APROVACAO),
                Mensagem(
                    tipo="pedido_aguardando_analise",
                    titulo="Novo pedido de gasto aguardando análise",
                    assunto=f"Novo pedido #{pedido_id} na fila — Rede {sigla}",
                    resumo=f"Pedido #{pedido_id} de {solicitante['nome']} entrou na fila de análise.",
                    corpo_html=paragrafo_html(
                        f"<strong>{esc(solicitante['nome'])}</strong> submeteu um pedido de gasto que aguarda decisão do comitê."
                    )
                    + cab
                    + paragrafo(
                        "Abra o pedido no sistema para aprovar, devolver para correção ou rejeitar."
                    ),
                    link=link,
                    meta=meta,
                ),
            )
        )

    elif momento == "aprovado":
        prazo = fmt_data(depois.get("prazo_prestacao"))
        envios.append(
            (
                alvo_solicitante(),
                Mensagem(
                    tipo="pedido_aprovado",
                    titulo="Pedido aprovado",
                    assunto=f"Pedido #{pedido_id} aprovado — Rede {sigla}",
                    resumo=f"Seu pedido #{pedido_id} foi aprovado.",
                    corpo_html=paragrafo_html(
                        'Seu pedido foi <span style="color:#2E7D32;font-weight:600;">aprovado</span>.'
                    )
                    + cab
                    + destaque(
                        "Próximo passo: prestação de contas",
                        paragrafo(
                            f"Após a execução, envie os comprovantes pelo sistema até {prazo}."
                            if prazo
                            else "Após a execução, envie os comprovantes pelo sistema."
                        ),
                        "aviso",
                    ),
                    link=link,
                    meta=meta,
                ),
            )
        )
        envios.append(
            (
                alvo_papeis(EXECUCAO_FINANCEIRA),
                Mensagem(
                    tipo="pedido_aprovado_execucao",
                    titulo="Pedido aprovado — providenciar execução",
                    assunto=f"Pedido #{pedido_id} aprovado, aguardando execução — Rede {sigla}",
                    resumo=f"Pedido #{pedido_id} aprovado e aguarda execução financeira.",
                    corpo_html=paragrafo(
                        "O pedido abaixo foi aprovado e aguarda a execução financeira."
                    )
                    + cab,
                    link=link,
                    meta=meta,
                ),
            )
        )

    elif momento == "devolvido":
        motivo = str(depois.get("motivoDevolucao", "")).strip()
        envios.append(
            (
                alvo_solicitante(),
                Mensagem(
                    tipo="pedido_devolvido",
                    titulo="Pedido devolvido para correção",
                    assunto=f"Pedido #{pedido_id} devolvido — Rede {sigla}",
                    resumo=f"Seu pedido #{pedido_id} foi devolvido para correção.",
                    corpo_html=paragrafo(
                        "Seu pedido foi devolvido: falta documento ou informação para a análise seguir."
                    )
                    + cab
                    + destaque(
                        "Motivo da devolução", paragrafo(motivo or "Não informado."), "aviso"
                    )
                    + paragrafo("Corrija os itens acima e reenvie o pedido pelo sistema."),
                    link=link,
                    meta=meta,
                ),
            )
        )

    elif momento == "rejeitado":
        motivo = str(depois.get("motivoRejeicao", "")).strip()
        envios.append(
            (
                alvo_solicitante(),
                Mensagem(
                    tipo="pedido_rejeitado",
                    titulo="Pedido rejeitado",
                    assunto=f"Pedido #{pedido_id} rejeitado — Rede {sigla}",
                    resumo=f"Seu pedido #{pedido_id} foi rejeitado.",
                    corpo_html=paragrafo_html(
                        'Seu pedido foi <span style="color:#D32F2F;font-weight:600;">rejeitado</span>.'
                    )
                    + cab
                    + destaque("Motivo", paragrafo(motivo or "Não informado."), "alerta")
                    + paragrafo("Em caso de dúvida, procure o Comitê Administrativo da rede."),
                    link=link,
                    meta=meta,
                ),
            )
        )

    elif momento == "prest_pendente":
        prazo = fmt_data(depois.get("prazo_prestacao"))
        envios.append(
            (
                alvo_solicitante(),
                Mensagem(
                    tipo="prestacao_pendente",
                    titulo="Prestação de contas pendente",
                    assunto=f"Prestação de contas do pedido {pedido_id} — Rede {sigla}",
                    resumo=f"Prestação de contas do pedido {pedido_id} pendente.",
                    corpo_html=paragrafo(
                        "A viagem ou a bolsa deste pedido terminou, e o prazo de cinco "
                        "dias para a prestação de contas se encerrou."
                    )
                    + cab
                    + paragrafo("Perder o prazo de prestação de contas caracteriza inadimplência."),
                    link=link,
                    meta=meta,
                ),
            )
        )

    elif momento == "prest_em_analise":
        envios.append(
            (
                alvo_papeis(ANALISE_PRESTACAO),
                Mensagem(
                    tipo="prestacao_para_analise",
                    titulo="Prestação de contas aguardando conferência",
                    assunto=f"Prestação do pedido #{pedido_id} para conferir — Rede {sigla}",
                    resumo=f"Prestação de contas do pedido #{pedido_id} foi enviada.",
                    corpo_html=paragrafo_html(
                        f"<strong>{esc(solicitante['nome'])}</strong> enviou a prestação de contas do pedido abaixo."
                    )
                    + cab,
                    link=link,
                    meta=meta,
                ),
            )
        )

    elif momento == "prest_pendencia":
        envios.append(
            (
                alvo_solicitante(),
                Mensagem(
                    tipo="prestacao_com_pendencia",
                    titulo="Prestação de contas com pendência",
                    assunto=f"Prestação do pedido #{pedido_id} com pendência — Rede {sigla}",
                    resumo=f"A prestação de contas do pedido #{pedido_id} tem documentos a corrigir.",
                    corpo_html=paragrafo(
                        "Um ou mais documentos da prestação de contas precisam ser reenviados."
                    )
                    + cab
                    + paragrafo_html("Abra o pedido e clique em <strong>Prestar contas</strong>."),
                    link=link,
                    meta=meta,
                ),
            )
        )

    elif momento == "prest_aprovada":
        envios.append(
            (
                alvo_solicitante(),
                Mensagem(
                    tipo="prestacao_aprovada",
                    titulo="Prestação de contas aprovada",
                    assunto=f"Prestação do pedido #{pedido_id} aprovada — Rede {sigla}",
                    resumo=f"A prestação de contas do pedido #{pedido_id} foi aprovada.",
                    corpo_html=paragrafo_html(
                        'A prestação de contas foi <span style="color:#2E7D32;font-weight:600;">aprovada</span> '
                        "e o pedido está encerrado."
                    )
                    + cab,
                    link=link,
                    meta=meta,
                ),
            )
        )

    for alvo, msg in envios:
        notificar(db, alvo, msg)

    # Comunica ao beneficiário indicado no pedido de custeio com link direto para Meus dados
    if momento == "criado":
        benef_email = str(depois.get("beneficiario_email") or "").strip().lower()
        if benef_email:
            try:
                from app.models.acesso import Notificacao
                from app.services.email_service import send_email
                from app.services.email_templates import build_indicacao_custeio
                from app.services.notificacao_service import beneficiario_eh_inbound

                benef_nome = str(
                    depois.get("beneficiario") or depois.get("nome_viajante") or ""
                ).strip()
                ida = fmt_data(depois.get("data_ida") or depois.get("data_inicio"))
                volta = fmt_data(depois.get("data_volta"))
                periodo = f"{ida} a {volta}" if (ida and volta) else (ida or "")
                eh_inbound = beneficiario_eh_inbound(
                    db,
                    rede,
                    email=benef_email,
                    beneficiario_id=depois.get("beneficiario_id"),
                    pedido_id=pedido_id,
                    meta={
                        "tipo_fluxo": depois.get("tipo_fluxo"),
                        "modalidade": depois.get("modalidade") or depois.get("item"),
                    },
                )
                assunto_b, tit_b, corpo_b = build_indicacao_custeio(
                    email=benef_email,
                    nome=benef_nome,
                    rede=rede,
                    rede_nome=info.get("nome") or sigla,
                    pedido_id=pedido_id,
                    ies=str(depois.get("ies") or ""),
                    rubrica=str(depois.get("rubrica") or ""),
                    item=str(depois.get("item") or ""),
                    tema=str(depois.get("tema") or depois.get("tema_id") or ""),
                    valor=depois.get("valor"),
                    periodo=periodo,
                    bilingue=eh_inbound,
                )
                link_meus_dados = url_modulo(rede, "meus-dados")
                db.add(
                    Notificacao(
                        rede_id=rede,
                        destinatario=benef_email,
                        tipo="pedido_indicacao_beneficiario",
                        titulo=tit_b,
                        mensagem=f"Pedido #{pedido_id} registrado em seu nome. Complete seus dados em Meus dados.",
                        link=link_meus_dados,
                        meta={"pedido_id": pedido_id, "rede": rede},
                        lida=False,
                        criado_em=datetime.now(UTC),
                    )
                )
                db.commit()
                send_email(benef_email, assunto_b, corpo_b)
            except Exception:
                logger.warning(
                    "[pedido] falha ao notificar beneficiario %s em %s",
                    benef_email,
                    rede,
                    exc_info=True,
                )
                db.rollback()
