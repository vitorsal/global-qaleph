# -*- coding: utf-8 -*-
"""
notificar_prazos.py — Varre prazos de todas as redes e avisa quem responde por eles.

Equivalente a notificarPrazos (onSchedule) em notificarPrazos.ts.
Horário: diário 07:30 BRT (10:30 UTC).

Três fontes de prazo: prestação de contas, relatórios, vigência de repasse,
parcerias com setor não acadêmico, e formulário anual de governança.
UM e-mail por pessoa, nos dias 1/10/20 ou quando cruza um marco.
"""

import logging
import re
from dataclasses import dataclass
from datetime import UTC, datetime

from sqlalchemy import text

from app.core.database import SessionLocal
from app.services.email_templates import (
    destaque,
    esc,
    fmt_valor,
    grade,
    paragrafo,
    paragrafo_html,
    url_modulo,
)
from app.services.notificacao_service import (
    Destinatario,
    MembroAtivo,
    Mensagem,
    enviar_notificacao,
    get_rede_info,
    listar_membros_ativos,
)
from app.tasks.lib.contexto_db import redes_ativas


logger = logging.getLogger(__name__)

JANELA_DIAS = 60
ATRASO_DIAS = 30
MARCOS = {60, 30, 15, 7, 3, 1, 0, -1, -7, -15, -30}
DIAS_RESUMO = {1, 10, 20}

PARCERIA_JANELA_DIAS = 120
PARCERIA_ATRASO_DIAS = 180
PARCERIA_MARCOS = {120, 90, 60, 30, 15, 7, 1, 0, -1, -7, -30, -60, -90, -180}

GOV_PRAZO_MES_DIA = "-11-30"
GOV_MARCOS = {60, 30, 0, -30, -60, -90}

PEDIDO_PRESTACAO_ABERTA = {"aprovado", "prest_pendente", "prest_pendencia"}
RELATORIO_ABERTO = {"", "pendente", "com_pendencia"}
REPASSE_ENCERRADO = {"concluido", "arquivado", "aprovado", "aprovado_com_ressalva"}
PARCERIA_PROSPECCAO = "prospeccao"

ROTULO_RELATORIO = {
    "relatorio_anual": "Relatório anual",
    "avaliacao_intermediaria": "Avaliação intermediária",
    "avaliacao_final": "Avaliação final",
    "relatorio_tecnico_parcial": "Relatório técnico parcial",
    "relatorio_tecnico_final": "Relatório técnico final",
    "prestacao_contas_anual": "Prestação de contas anual",
    "prestacao_contas_final": "Prestação de contas final",
    "solicitacao_avulsa": "Solicitação avulsa",
}

TITULO_CATEGORIA = {
    "prestacao": "Prestação de contas",
    "relatorio": "Relatórios e entregas periódicas",
    "repasse": "Vigência de repasse",
    "parceria": "Parcerias com setor não acadêmico",
    "governanca": "Formulário anual de governança",
}


@dataclass
class Item:
    rede: str
    sigla: str
    categoria: str
    tipo: str
    identificacao: str
    prazo: str
    dias: int
    gatilho: bool
    link: str
    destinatarios: list[Destinatario]
    valor: str = ""


def _hoje_sp() -> str:
    from zoneinfo import ZoneInfo

    return datetime.now(ZoneInfo("America/Sao_Paulo")).strftime("%Y-%m-%d")


def _dias_ate(prazo_iso: str, hoje: str) -> int:
    try:
        diff = datetime.strptime(prazo_iso, "%Y-%m-%d").replace(tzinfo=UTC) - datetime.strptime(
            hoje, "%Y-%m-%d"
        ).replace(tzinfo=UTC)
        return diff.days
    except (ValueError, TypeError):
        return 999999


def _somar_dias(iso: str, n: int) -> str:
    from datetime import timedelta

    dt = datetime.strptime(iso, "%Y-%m-%d") + timedelta(days=n)
    return dt.strftime("%Y-%m-%d")


def _para_iso(v) -> str | None:
    if not v:
        return None
    if isinstance(v, str):
        m = re.match(r"^\d{4}-\d{2}-\d{2}", v.strip())
        return m.group(0) if m else None
    return None


def _situacao(dias: int) -> str:
    if dias == 0:
        return "vence hoje"
    if dias > 0:
        return f"vence em {dias} dia{'s' if dias != 1 else ''}"
    atraso = -dias
    return f"VENCIDO há {atraso} dia{'s' if atraso != 1 else ''}"


def _por_papel(membros: list[MembroAtivo], papeis: list[str]) -> list[Destinatario]:
    return [
        Destinatario(uid=m.uid, nome=m.nome, email=m.email, papel=m.papel)
        for m in membros
        if m.papel in papeis
    ]


def _varrer_pedidos(db, rede, sigla, membros, hoje) -> list[Item]:
    de = _somar_dias(hoje, -ATRASO_DIAS)
    ate = _somar_dias(hoje, JANELA_DIAS)
    itens = []
    from app.services import pedidos_repo

    rows = [
        (p["id"], p)
        for p in pedidos_repo.listar_dicts(db, rede)
        if p.get("prazo_prestacao") and de <= str(p["prazo_prestacao"])[:10] <= ate
    ]
    for doc_id, dados in rows:
        if str(dados.get("status", "")) not in PEDIDO_PRESTACAO_ABERTA:
            continue
        prazo = _para_iso(dados.get("prazo_prestacao"))
        if not prazo:
            continue
        dias = _dias_ate(prazo, hoje)
        solicitante = Destinatario(
            uid=dados.get("solicitante_uid") or dados.get("criadoPor"),
            nome=str(dados.get("solicitante_nome") or dados.get("clientName") or "Solicitante"),
            email=str(dados.get("solicitante_email") or dados.get("clientContact") or "").strip(),
        )
        rub = dados.get("rubrica")
        ident = f"#{doc_id}{f' — {rub}' if rub else ''}"
        itens.append(
            Item(
                rede=rede,
                sigla=sigla,
                categoria="prestacao",
                tipo="Prestação de contas de pedido",
                identificacao=ident,
                valor=fmt_valor(dados.get("valor")),
                prazo=prazo,
                dias=dias,
                gatilho=dias in MARCOS,
                link=url_modulo(rede, "capes-pedidos", {"pedido": doc_id}),
                destinatarios=[solicitante, *_por_papel(membros, ["comite_administrativo"])],
            )
        )
    return itens


def _varrer_relatorios(db, rede, sigla, membros, hoje) -> list[Item]:
    itens = []
    rows = db.execute(
        text(
            "SELECT id, chave, tipo_relatorio, titulo, ano_referencia, prazo_limite, ies "
            "FROM relatorios_prestacao_contas "
            "WHERE rede_id = :r AND status NOT IN ('ENVIADO', 'APROVADO', 'CONCLUIDO')"
        ),
        {"r": rede},
    ).fetchall()
    for rid, chave, tipo_rel, titulo, ano_ref, prazo_limite, ies_rel in rows:
        doc_id = chave or str(rid)
        dados = {
            "tipo": tipo_rel,
            "ano_referencia": ano_ref,
            "escopo": "ies" if ies_rel else "rede",
            "vinculo_id": ies_rel or "",
        }
        prazo = _para_iso(prazo_limite.isoformat() if prazo_limite else None)
        if not prazo:
            continue
        dias = _dias_ate(prazo, hoje)
        if dias > JANELA_DIAS or dias < -ATRASO_DIAS:
            continue
        tipo_str = str(dados.get("tipo", ""))
        rotulo = ROTULO_RELATORIO.get(tipo_str, titulo or tipo_str or "Entrega periódica")
        partes = []
        if dados.get("ano_referencia"):
            partes.append(f"exercício {dados['ano_referencia']}")
        escopo = str(dados.get("escopo", "rede"))
        vinculo_id = str(dados.get("vinculo_id", ""))
        if escopo and escopo != "rede":
            partes.append(f"{escopo} {vinculo_id}")
        itens.append(
            Item(
                rede=rede,
                sigla=sigla,
                categoria="relatorio",
                tipo=rotulo,
                identificacao=" — ".join(partes) or doc_id,
                prazo=prazo,
                dias=dias,
                gatilho=dias in MARCOS,
                link=url_modulo(rede, "painel"),
                destinatarios=[
                    *_por_papel(membros, ["comite_administrativo", "comite_gestor"]),
                ],
            )
        )
    return itens


def _varrer_repasses(db, rede, sigla, membros, hoje) -> list[Item]:
    itens = []
    responsaveis = _por_papel(membros, ["comite_administrativo"])
    from app.models.onda0_entidades import RepasseRecurso
    from app.services.orcamento_service import _repasse_para_dict

    rows = [
        (d["id"], d)
        for d in (
            _repasse_para_dict(r)
            for r in db.query(RepasseRecurso).filter(RepasseRecurso.rede_id == rede).all()
        )
    ]
    for doc_id, dados in rows:
        if str(dados.get("situacao", "")) in REPASSE_ENCERRADO:
            continue
        identificacao = str(dados.get("numero_processo") or dados.get("numero_auxpe") or doc_id)
        link = url_modulo(rede, "painel")
        vig = dados.get("vigencia") or {}
        fim = _para_iso(vig.get("fim") if isinstance(vig, dict) else None)
        if fim:
            dias = _dias_ate(fim, hoje)
            if -ATRASO_DIAS <= dias <= JANELA_DIAS:
                tipo_instr = str(dados.get("tipo_instrumento", "repasse"))
                itens.append(
                    Item(
                        rede=rede,
                        sigla=sigla,
                        categoria="repasse",
                        tipo=f"Fim da vigência ({tipo_instr})",
                        identificacao=identificacao,
                        prazo=fim,
                        dias=dias,
                        gatilho=dias in MARCOS,
                        link=link,
                        destinatarios=responsaveis,
                    )
                )
        prazo_pc = _para_iso(
            dados.get("prazo_prestacao_contas_data") or dados.get("prazo_prestacao_contas")
        )
        if prazo_pc:
            dias = _dias_ate(prazo_pc, hoje)
            if -ATRASO_DIAS <= dias <= JANELA_DIAS:
                itens.append(
                    Item(
                        rede=rede,
                        sigla=sigla,
                        categoria="prestacao",
                        tipo="Prestação de contas do repasse",
                        identificacao=identificacao,
                        prazo=prazo_pc,
                        dias=dias,
                        gatilho=dias in MARCOS,
                        link=link,
                        destinatarios=responsaveis,
                    )
                )
    return itens


def _varrer_parcerias(db, rede, sigla, membros, hoje) -> list[Item]:
    itens = []
    responsaveis = _por_papel(membros, ["comite_administrativo", "comite_gestor"])
    if not responsaveis:
        return itens
    rows = db.execute(
        text(
            "SELECT id, nome_entidade, status, data_fim FROM parceiros_nao_academicos "
            "WHERE rede_id = :r"
        ),
        {"r": rede},
    ).fetchall()
    for rid, nome_entidade, status_parc, data_fim in rows:
        doc_id = str(rid)
        dados = {
            "situacao": status_parc,
            "fim": data_fim.isoformat() if data_fim else None,
            "nome_organizacao": nome_entidade,
        }
        if str(dados.get("situacao", "")) == PARCERIA_PROSPECCAO:
            continue
        fim = _para_iso(dados.get("fim"))
        if not fim:
            continue
        dias = _dias_ate(fim, hoje)
        if dias > 0:
            if dias > PARCERIA_JANELA_DIAS:
                continue
            tipo = "Fim da parceria — preparar renovação"
        else:
            if str(dados.get("resultado", "")).strip():
                continue
            if dias < -PARCERIA_ATRASO_DIAS:
                continue
            tipo = "Resultado da parceria por registrar"
        itens.append(
            Item(
                rede=rede,
                sigla=sigla,
                categoria="parceria",
                tipo=tipo,
                identificacao=str(dados.get("nome_organizacao") or doc_id),
                prazo=fim,
                dias=dias,
                gatilho=dias in PARCERIA_MARCOS,
                link=url_modulo(rede, "dimensoes/setor-nao-academico"),
                destinatarios=responsaveis,
            )
        )
    return itens


def _varrer_governanca(db, rede, sigla, membros, hoje) -> list[Item]:
    itens = []
    ano_corrente = int(hoje[:4])
    if ano_corrente < 2026:
        return itens
    prazo_gov = f"{ano_corrente}{GOV_PRAZO_MES_DIA}"
    responsaveis = _por_papel(membros, ["comite_gestor", "comite_administrativo"])
    if not responsaveis:
        return itens

    diag_rows = db.execute(
        text("SELECT ies FROM diagnostico_ies WHERE rede_id = :r"),
        {"r": rede},
    ).fetchall()
    gov_rows = db.execute(
        text("SELECT ies, ano FROM governanca_ies WHERE rede_id = :r"),
        {"r": rede},
    ).fetchall()

    por_ies: dict[str, list[int]] = {}
    for ies_gov, ano_gov in gov_rows:
        nome = str(ies_gov or "").strip()
        if not nome:
            continue
        por_ies.setdefault(nome, []).append(int(ano_gov or 0))

    for (ies_diag,) in diag_rows:
        nome = str(ies_diag or "").strip()
        if not nome:
            continue
        respondidos = set(por_ies.get(nome, []))
        if ano_corrente in respondidos:
            continue
        dias = _dias_ate(prazo_gov, hoje)
        if dias not in GOV_MARCOS:
            continue
        itens.append(
            Item(
                rede=rede,
                sigla=sigla,
                categoria="governanca",
                tipo=f"formulário de governança {ano_corrente}",
                identificacao=nome,
                prazo=prazo_gov,
                dias=dias,
                gatilho=True,
                link=url_modulo(rede, "dimensoes/governanca"),
                destinatarios=responsaveis,
            )
        )
    return itens


def _montar_mensagem(itens: list[Item], multi_rede: bool) -> Mensagem:
    vencidos = sum(1 for i in itens if i.dias < 0)
    total = len(itens)

    secoes = ""
    for cat in ("prestacao", "relatorio", "repasse", "parceria", "governanca"):
        do_grupo = [i for i in itens if i.categoria == cat]
        if not do_grupo:
            continue
        if multi_rede:
            cabecalho = ["Rede", "Item", "Identificação", "Prazo", "Situação"]
            linhas = [
                [
                    i.sigla,
                    i.tipo,
                    i.identificacao,
                    "/".join(reversed(i.prazo.split("-"))),
                    _situacao(i.dias),
                ]
                for i in do_grupo
            ]
        else:
            cabecalho = ["Item", "Identificação", "Prazo", "Situação"]
            linhas = [
                [i.tipo, i.identificacao, "/".join(reversed(i.prazo.split("-"))), _situacao(i.dias)]
                for i in do_grupo
            ]
        titulo_cat = TITULO_CATEGORIA.get(cat, cat)
        secoes += (
            f'<p style="font-size:14px;color:#333;margin:18px 0 4px;">'
            f"<strong>{esc(titulo_cat)}</strong></p>" + grade(cabecalho, linhas)
        )

    abertura = paragrafo(
        "Segue o resumo dos prazos sob sua responsabilidade no CAPES-Global, "
        "para acompanhamento e providências."
    )
    alerta_vencidos = ""
    if vencidos:
        alerta_vencidos = destaque(
            f"{vencidos} item(ns) com prazo VENCIDO",
            paragrafo(
                "Prazo vencido de prestação de contas caracteriza inadimplência, "
                "impede o recebimento de novos recursos e pode gerar Tomada de "
                "Contas Especial."
            ),
            "alerta",
        )

    tem_parceria = any(i.categoria == "parceria" for i in itens)
    fecho = paragrafo_html(
        f"Total: <strong>{total}</strong> item(ns) na janela de {JANELA_DIAS} dias"
        + (f", e de {PARCERIA_JANELA_DIAS} dias para parcerias" if tem_parceria else "")
        + "."
    )
    rodape = paragrafo(
        "Mensagem automática: resumo nos dias 1, 10 e 20 de cada mês e "
        "sempre que um prazo cruza um marco de alerta."
    )

    return Mensagem(
        tipo="prazos_a_vencer",
        titulo="Prazos a vencer no CAPES-Global",
        assunto=(
            f"Prazos CAPES-Global: {total} item(ns), {vencidos} vencido(s)"
            if vencidos
            else f"Prazos CAPES-Global: {total} item(ns) a vencer"
        ),
        resumo=(
            f"{total} prazo(s) na janela, {vencidos} já vencido(s)."
            if vencidos
            else f"{total} prazo(s) a vencer nos próximos {JANELA_DIAS} dias."
        ),
        corpo_html=abertura + alerta_vencidos + secoes + fecho + rodape,
        link=itens[0].link if itens else "",
        meta={"total": total, "vencidos": vencidos},
    )


def executar():
    """Entry point chamado pelo scheduler."""
    hoje = _hoje_sp()
    dia_do_mes = int(hoje[8:10])
    dia_de_resumo = dia_do_mes in DIAS_RESUMO

    db = SessionLocal()
    try:
        # Trava idempotente: uma execução por dia.
        gravou = db.execute(
            text(
                "INSERT INTO execucoes_tarefas (tarefa, dia) VALUES ('notificarPrazos', :dia) "
                "ON CONFLICT DO NOTHING"
            ),
            {"dia": hoje},
        ).rowcount
        db.commit()
        if not gravou:
            logger.info("[notificarPrazos] %s já processado", hoje)
            return

        todos: list[Item] = []
        for rede in redes_ativas():
            info = get_rede_info(db, rede)
            sigla = info.get("sigla", rede.upper())
            try:
                membros = listar_membros_ativos(db, rede)
            except Exception:
                logger.error("[notificarPrazos] rede=%s falha ao ler membros", rede, exc_info=True)
                continue

            varreduras = [
                ("pedidos", _varrer_pedidos),
                ("relatorios", _varrer_relatorios),
                ("repasses", _varrer_repasses),
                ("parcerias", _varrer_parcerias),
                ("governanca", _varrer_governanca),
            ]
            for nome_var, fn in varreduras:
                try:
                    todos.extend(fn(db, rede, sigla, membros, hoje))
                except Exception:
                    logger.error(
                        "[notificarPrazos] rede=%s varredura=%s falhou",
                        rede,
                        nome_var,
                        exc_info=True,
                    )

        if not todos:
            logger.info("[notificarPrazos] %s: nenhum prazo na janela", hoje)
            return

        caixas: dict[str, dict] = {}
        for item in todos:
            for d in item.destinatarios:
                chave = f"uid:{d.uid}" if d.uid else (f"email:{d.email.lower()}" if d.email else "")
                if not chave:
                    continue
                if chave in caixas:
                    if item not in caixas[chave]["itens"]:
                        caixas[chave]["itens"].append(item)
                else:
                    caixas[chave] = {"dest": d, "itens": [item]}

        enviados = 0
        for caixa in caixas.values():
            tem_gatilho = any(i.gatilho for i in caixa["itens"])
            if not dia_de_resumo and not tem_gatilho:
                continue
            caixa["itens"].sort(key=lambda i: i.dias)
            redes_no_resumo = {i.rede for i in caixa["itens"]}
            multi_rede = len(redes_no_resumo) > 1
            msg = _montar_mensagem(caixa["itens"], multi_rede)
            enviar_notificacao(db, caixa["itens"][0].rede, [caixa["dest"]], msg)
            enviados += 1

        logger.info(
            "[notificarPrazos] %s: itens=%d caixas=%d resumos=%d diaDeResumo=%s",
            hoje,
            len(todos),
            len(caixas),
            enviados,
            dia_de_resumo,
        )
    finally:
        db.close()
