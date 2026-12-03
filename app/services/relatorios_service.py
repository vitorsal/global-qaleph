# -*- coding: utf-8 -*-
"""
relatorios_service.py — Regras de negócio para cronograma e ciclo de vida
dos relatórios obrigatórios à CAPES.

Três operações do ciclo de vida (fiéis a relatorios.ts):
  registrar_envio_relatorio      pendente | com_pendencia  →  enviado
  registrar_parecer_relatorio    enviado | em_analise      →  aprovado | com_pendencia | reprovado
  registrar_devolucao_relatorio  devolução de recurso ao erário (não muda status)
"""

import contextlib
import csv
import io
import json
import uuid
from datetime import UTC, date, datetime, timedelta
from typing import Any

import openpyxl
from fastapi import HTTPException
from openpyxl.styles import Alignment, Font, PatternFill
from openpyxl.utils import get_column_letter
from reportlab.lib import colors
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
from reportlab.lib.units import cm
from reportlab.platypus import (
    Paragraph,
    SimpleDocTemplate,
    Spacer,
    Table,
    TableStyle,
)
from sqlalchemy.orm import Session

from app.models import (
    Devolucao,
    MarcoGovernanca,
    Rede,
    RelatorioPrestacaoContas,
)
from app.schemas.relatorios import (
    ItemStatusRelatorio,
    RelatorioDetalheResponse,
    SalvarRelatorioPayload,
    StatusRelatorioEnum,
    StatusRelatoriosResponse,
    TipoRelatorioPrestacaoEnum,
    validar_conteudo_relatorio_tipado,
)
from app.services.governanca_service import adicionar_meses
from app.services.redes_service import exigir_pode_gerir_rede


# ── Constantes (cronogramaRelatorios.ts) ──────────────────────────────────

META_MINIMA_PERCENTUAL = 80
MIN_JUSTIFICATIVA = 80
PAPEIS_RELATORIOS = ["comite_administrativo", "comite_gestor"]

RESULTADOS_VALIDOS = {"aprovado", "com_pendencia", "reprovado"}

RE_DATA = r"^\d{4}-\d{2}-\d{2}$"


# ── Helpers ───────────────────────────────────────────────────────────────


def _hoje() -> str:
    return date.today().isoformat()


def _eh_data_valida(s: str) -> bool:
    import re

    if not re.match(RE_DATA, s):
        return False
    try:
        datetime.strptime(s, "%Y-%m-%d")
        return True
    except ValueError:
        return False


def _diff_dias(d1: str, d2: str) -> int:
    """Dias entre d2 e d1 (positivo se d2 > d1)."""
    a = datetime.strptime(d1, "%Y-%m-%d")
    b = datetime.strptime(d2, "%Y-%m-%d")
    return (b - a).days


def _data_passada(valor: str | None, campo: str) -> str:
    d = valor.strip() if valor else _hoje()
    if not _eh_data_valida(d) or len(d) != 10:
        raise HTTPException(400, f"{campo} deve ser uma data 'AAAA-MM-DD' válida.")
    if _diff_dias(_hoje(), d) > 0:
        raise HTTPException(400, f"{campo} não pode estar no futuro ({d}).")
    return d


def _exigir_papel_relatorios(db: Session, user: dict, rede: str):
    """Exige que o usuário tenha papel de CA ou CG na rede."""
    if user.get("plataforma"):
        return
    email = user.get("email")
    from app.services import membros_repo

    if membros_repo.papel_ativo(db, rede, email or "") in PAPEIS_RELATORIOS:
        return
    raise HTTPException(
        403,
        f"Apenas o Comitê Administrativo ou Comitê Gestor pode operar relatórios (papéis: {', '.join(PAPEIS_RELATORIOS)}).",
    )


_STATUS_COLUNA = {
    "pendente": "PENDENTE",
    "com_pendencia": "EM_PREENCHIMENTO",
    "enviado": "ENVIADO",
    "em_analise": "ENVIADO",
    "aprovado": "APROVADO",
}


def _buscar_relatorio(db: Session, rede: str, rel_id: str) -> RelatorioPrestacaoContas | None:
    filtro = RelatorioPrestacaoContas.chave == rel_id
    with contextlib.suppress(ValueError):
        filtro = filtro | (RelatorioPrestacaoContas.id == uuid.UUID(str(rel_id)))
    return (
        db.query(RelatorioPrestacaoContas)
        .filter(RelatorioPrestacaoContas.rede_id == rede, filtro)
        .first()
    )


def _obter_relatorio(db: Session, rede: str, rel_id: str) -> dict[str, Any]:
    """Estado da entrega (fluxo envio/parecer/devolução) guardado no relatório."""
    r = _buscar_relatorio(db, rede, rel_id)
    if r is None:
        raise HTTPException(404, f'Relatório "{rel_id}" não existe na rede "{rede}".')
    return dict((r.conteudo or {}).get("_entrega") or {})


def _salvar_relatorio(db: Session, rede: str, rel_id: str, dados: dict):
    r = _buscar_relatorio(db, rede, rel_id)
    if r is None:
        raise HTTPException(404, f'Relatório "{rel_id}" não existe na rede "{rede}".')
    conteudo = dict(r.conteudo or {})
    conteudo["_entrega"] = json.loads(json.dumps(dados, default=str))
    r.conteudo = conteudo
    r.status = _STATUS_COLUNA.get(str(dados.get("status") or ""), r.status or "PENDENTE")
    db.commit()


def _evento(user: dict, acao: str, detalhe: str) -> dict:
    return {
        "acao": acao,
        "por": user.get("sub") or user.get("email"),
        "por_nome": user.get("nome") or user.get("email"),
        "em": datetime.now(UTC).isoformat(),
        "detalhe": detalhe,
    }


# ── Cronograma (já existia) ──────────────────────────────────────────────


def gerar_cronograma_relatorios(db: Session, rede: str, user: dict) -> dict[str, Any]:
    """Monta o calendário obrigatório de relatórios anuais (5 anos) + final à CAPES a partir de `redes`."""
    exigir_pode_gerir_rede(db, user, rede)

    from app.services import governanca_service

    painel_cfg = db.query(Rede).filter(Rede.id == rede).first()
    datas_marcos = governanca_service.calcular_datas_marcos_capes(painel_cfg, db=db, rede_id=rede)
    inicio_vigencia = datas_marcos["_periodo_inicio"]
    fim_vigencia = datas_marcos["_periodo_fim"]

    ano_inicio = inicio_vigencia.year
    relatorios_gerados: list[str] = []
    for i in range(1, 6):
        doc_id = f"anual_{ano_inicio + i - 1}"
        prazo_data = (
            fim_vigencia + timedelta(days=90)
            if i == 5
            else adicionar_meses(inicio_vigencia, i * 12)
        )
        rel_dados = {
            "tipo": "anual",
            "ano": ano_inicio + i - 1,
            "periodo": f"{ano_inicio + i - 1}",
            "status": "pendente",
            "prazo_entrega": prazo_data.isoformat(),
        }
        if _buscar_relatorio(db, rede, doc_id) is None:
            db.add(
                RelatorioPrestacaoContas(
                    id=uuid.uuid5(uuid.NAMESPACE_DNS, f"{rede}:relatorios:{doc_id}"),
                    rede_id=rede,
                    chave=doc_id,
                    tipo_relatorio="RELATORIO_ANUAL_MONITORAMENTO",
                    ano_referencia=ano_inicio + i - 1,
                    titulo=f"Relatório anual {ano_inicio + i - 1}",
                    prazo_limite=prazo_data,
                    status="PENDENTE",
                    conteudo={"_entrega": rel_dados},
                )
            )
        relatorios_gerados.append(doc_id)

    db.commit()
    return {"ok": True, "relatorios": relatorios_gerados}


def _normalizar_id_anexo(val: Any) -> str:
    if val is None:
        return ""
    if isinstance(val, list):
        return ",".join(str(x).strip() for x in val if x is not None and str(x).strip())
    if isinstance(val, dict):
        return str(val.get("id") or val.get("arquivo_id") or val.get("arquivo") or "").strip()
    return str(val).strip()


# ── registrarEnvioRelatorio ───────────────────────────────────────────────


def registrar_envio_relatorio(
    db: Session, rede: str, rel_id: str, payload: dict, user: dict
) -> dict[str, Any]:
    _exigir_papel_relatorios(db, user, rede)

    from pydantic import ValidationError

    from app.schemas.relatorios import EnvioRelatorioPayload

    try:
        EnvioRelatorioPayload(
            rede=rede,
            relatorio_id=rel_id,
            protocolo_sei=(payload.get("protocolo_sei") or "").strip(),
            arquivo_id=payload.get("arquivo_id") or payload.get("arquivo"),
            data_envio=payload.get("data_envio"),
            percentual_metas_cumpridas=payload.get("percentual_metas_cumpridas"),
            justificativa_nao_execucao=payload.get("justificativa_nao_execucao"),
            observacoes=payload.get("observacoes"),
        )
    except ValidationError as exc:
        raise HTTPException(400, str(exc.errors()[0].get("msg", exc))) from exc

    protocolo = (payload.get("protocolo_sei") or "").strip()
    arquivo = _normalizar_id_anexo(payload.get("arquivo_id") or payload.get("arquivo"))
    if not protocolo:
        raise HTTPException(
            400, "protocolo_sei é obrigatório — é a prova de que a entrega chegou à CAPES."
        )
    if not arquivo:
        raise HTTPException(
            400, "arquivo é obrigatório — sem o documento enviado não há o que auditar."
        )

    data_envio = _data_passada(payload.get("data_envio"), "data_envio")

    percentual: float | None = None
    if payload.get("percentual_metas_cumpridas") is not None:
        n = float(payload["percentual_metas_cumpridas"])
        if n < 0 or n > 100:
            raise HTTPException(
                400, f"percentual_metas_cumpridas deve estar entre 0 e 100 (recebido: {n})."
            )
        percentual = n
    justificativa = (payload.get("justificativa_nao_execucao") or "").strip()

    d = _obter_relatorio(db, rede, rel_id)

    reenvio = d.get("status") == "com_pendencia"
    if d.get("status") != "pendente" and not reenvio:
        raise HTTPException(
            400,
            f'Esta entrega está como "{d.get("status")}". Só cabe registrar envio em '
            '"pendente" (1ª vez) ou "com_pendencia" (reenvio).',
        )

    minimo = (
        d.get("meta_minima_percentual")
        if d.get("meta_minima_percentual") is not None
        else META_MINIMA_PERCENTUAL
    )

    if d.get("exige_percentual_metas") and percentual is None:
        raise HTTPException(
            400,
            f'A entrega "{d.get("titulo") or d.get("tipo")}" precisa declarar percentual_metas_cumpridas: '
            f"o edital exige demonstrar o cumprimento de pelo menos {minimo}% das metas.",
        )

    if percentual is not None and percentual < minimo and len(justificativa) < MIN_JUSTIFICATIVA:
        raise HTTPException(
            400,
            f"{percentual}% das metas cumpridas está abaixo dos {minimo}% exigidos (Edital 13/2025, item 27.3). "
            f"Preencha justificativa_nao_execucao com a justificativa fundamentada "
            f"(mínimo {MIN_JUSTIFICATIVA} caracteres; recebido: {len(justificativa)}).",
        )

    prazo = d.get("prazo") or d.get("prazo_entrega")
    atraso = _diff_dias(prazo, data_envio) if prazo else 0
    em_atraso = atraso > 0

    envios = d.get("envios") if isinstance(d.get("envios"), list) else []
    tentativa = len(envios) + 1

    novo_envio = {
        "tentativa": tentativa,
        "data_envio": data_envio,
        "protocolo_sei": protocolo,
        "arquivo": arquivo,
        "percentual_metas_cumpridas": percentual,
        "justificativa_nao_execucao": justificativa or None,
        "observacoes": (payload.get("observacoes") or "").strip() or None,
        "reenvio": reenvio,
        "em_atraso": em_atraso,
        "dias_atraso": atraso if em_atraso else 0,
        "por": user.get("sub") or user.get("email"),
        "por_nome": user.get("nome") or user.get("email"),
        "em": datetime.now(UTC).isoformat(),
    }

    d["status"] = "enviado"
    d["data_envio"] = data_envio
    d["protocolo_sei"] = protocolo
    d["arquivo"] = arquivo
    d["percentual_metas_cumpridas"] = percentual
    d["justificativa_nao_execucao"] = justificativa or None
    d["em_atraso"] = em_atraso
    d["dias_atraso"] = atraso if em_atraso else 0
    d["data_corte"] = data_envio
    d["envios"] = envios + [novo_envio]
    d.setdefault("historico", [])
    d["historico"].append(
        _evento(
            user,
            "reenviado" if reenvio else "enviado",
            f"SEI {protocolo} em {data_envio}"
            + (f" · metas {percentual}%" if percentual is not None else "")
            + (f" · {atraso} dia(s) após o prazo" if em_atraso else ""),
        )
    )

    _salvar_relatorio(db, rede, rel_id, d)

    return {
        "ok": True,
        "rede": rede,
        "relatorio_id": rel_id,
        "status": "enviado",
        "tentativa": tentativa,
        "reenvio": reenvio,
        "em_atraso": em_atraso,
        "dias_atraso": atraso if em_atraso else 0,
        "abaixo_da_meta": percentual is not None and percentual < minimo,
    }


# ── registrarParecerRelatorio ─────────────────────────────────────────────


def registrar_parecer_relatorio(
    db: Session, rede: str, rel_id: str, payload: dict, user: dict
) -> dict[str, Any]:
    _exigir_papel_relatorios(db, user, rede)

    novo_status = payload.get("resultado", "").strip()
    if novo_status not in RESULTADOS_VALIDOS:
        raise HTTPException(400, f"resultado deve ser: {' | '.join(RESULTADOS_VALIDOS)}.")

    parecer = (payload.get("parecer_capes") or "").strip()
    if not parecer:
        raise HTTPException(
            400, "parecer_capes é obrigatório — transcreva o retorno da CAPES, não só a conclusão."
        )

    pendencias = [s.strip() for s in (payload.get("pendencias") or []) if s and s.strip()]
    if novo_status == "com_pendencia" and not pendencias:
        raise HTTPException(
            400,
            "Parecer com pendência exige `pendencias` listadas — sem elas ninguém sabe o que reenviar.",
        )

    data_parecer = _data_passada(payload.get("data_parecer"), "data_parecer")
    prazo_resposta: str | None = None
    if payload.get("prazo_resposta"):
        prazo_resposta = payload["prazo_resposta"].strip()
        if not _eh_data_valida(prazo_resposta) or len(prazo_resposta) != 10:
            raise HTTPException(400, "prazo_resposta deve ser 'AAAA-MM-DD'.")

    d = _obter_relatorio(db, rede, rel_id)

    if d.get("status") not in ("enviado", "em_analise"):
        raise HTTPException(
            400,
            f'Não há o que analisar: a entrega está como "{d.get("status")}". '
            'Parecer só entra sobre "enviado" ou "em_analise".',
        )

    decisao = None
    if d.get("decide_continuidade"):
        decisao = (
            "aprovada"
            if novo_status == "aprovado"
            else "condicionada"
            if novo_status == "com_pendencia"
            else "negada"
        )

    d["status"] = novo_status
    d["parecer_capes"] = parecer
    d["data_parecer"] = data_parecer
    d["pendencias"] = [] if novo_status == "aprovado" else pendencias
    d["prazo_resposta_pendencia"] = prazo_resposta if novo_status == "com_pendencia" else None
    if decisao:
        d["decisao_continuidade"] = decisao
    d.setdefault("historico", [])
    d["historico"].append(
        _evento(
            user,
            f"parecer_{novo_status}",
            data_parecer
            + (f" · {len(pendencias)} pendência(s)" if pendencias else "")
            + (f" · responder até {prazo_resposta}" if prazo_resposta else "")
            + (f" · continuidade {decisao}" if decisao else ""),
        )
    )

    _salvar_relatorio(db, rede, rel_id, d)

    alertas: list[str] = []
    if d.get("decide_continuidade") and novo_status != "aprovado":
        alertas.append(
            "Esta é a avaliação que decide a continuidade do financiamento (Edital 13/2025, item 27.6)."
        )
    if novo_status == "reprovado":
        alertas.append(
            "Parecer de rendimento insatisfatório pode levar à revogação da concessão "
            "e à devolução de recursos ao erário (Portaria 08/2018, art. 72)."
        )

    return {
        "ok": True,
        "rede": rede,
        "relatorio_id": rel_id,
        "status": novo_status,
        "decisao_continuidade": decisao,
        "alertas": alertas,
    }


# ── registrarDevolucaoRelatorio ───────────────────────────────────────────


def _persistir_devolucao_tabela(db: Session, rede: str, rel_id: str, nova: dict) -> None:
    """Espelha a devolução na tabela canônica `devolucoes` (Form 9.11), sem commit."""
    rel = _buscar_relatorio(db, rede, rel_id)
    comprovante = None
    with contextlib.suppress(ValueError, TypeError):
        comprovante = uuid.UUID(str(nova.get("comprovante") or ""))
    data = date.fromisoformat(nova["data"])
    db.add(
        Devolucao(
            rede_id=rede,
            relatorio_id=rel.id if rel else None,
            ies=rel.ies if rel else None,
            tema_id=rel.tema_id if rel else None,
            exercicio=data.year,
            valor=nova["valor"],
            motivo=nova["motivo"],
            natureza=nova["natureza"],
            numero_gru=nova.get("numero_gru"),
            data_devolucao=data,
            comprovante_arquivo_id=comprovante,
        )
    )


def registrar_devolucao_relatorio(
    db: Session, rede: str, rel_id: str, payload: dict, user: dict
) -> dict[str, Any]:
    _exigir_papel_relatorios(db, user, rede)

    valor = payload.get("valor")
    if not isinstance(valor, int | float) or valor <= 0:
        raise HTTPException(400, "valor deve ser um número maior que zero.")
    valor = float(valor)

    motivo = (payload.get("motivo") or "").strip()
    if not motivo:
        raise HTTPException(
            400, "motivo é obrigatório — a auditoria pergunta por que o dinheiro voltou."
        )

    data = _data_passada(payload.get("data"), "data")

    natureza = (payload.get("natureza") or "saldo_nao_executado").strip()
    if natureza not in ("saldo_nao_executado", "valor_ja_executado"):
        raise HTTPException(
            400, "natureza deve ser 'saldo_nao_executado' ou 'valor_ja_executado' (glosa)."
        )

    d = _obter_relatorio(db, rede, rel_id)

    if d.get("status") == "cancelado":
        raise HTTPException(
            400, "Entrega cancelada não recebe devolução — lance na entrega vigente do período."
        )

    atuais = d.get("devolucoes") if isinstance(d.get("devolucoes"), list) else []
    comprovante = (
        _normalizar_id_anexo(payload.get("comprovante_id") or payload.get("comprovante")) or None
    )

    nova = {
        "seq": len(atuais) + 1,
        "valor": valor,
        "motivo": motivo,
        "natureza": natureza,
        "data": data,
        "comprovante": comprovante,
        "numero_gru": (payload.get("numero_gru") or "").strip() or None,
        "comprovado": bool(comprovante),
        "por": user.get("sub") or user.get("email"),
        "por_nome": user.get("nome") or user.get("email"),
        "em": datetime.now(UTC).isoformat(),
    }

    total = round((d.get("total_devolvido") or 0) + valor, 2)

    _persistir_devolucao_tabela(db, rede, rel_id, nova)

    d["devolucoes"] = atuais + [nova]
    d["total_devolvido"] = total
    d.setdefault("historico", [])
    d["historico"].append(
        _evento(
            user,
            "devolucao_registrada",
            f"R$ {valor:.2f} em {data} — {motivo}"
            + ("" if comprovante else " (sem comprovante ainda)"),
        )
    )

    _salvar_relatorio(db, rede, rel_id, d)

    return {
        "ok": True,
        "rede": rede,
        "relatorio_id": rel_id,
        "seq": nova["seq"],
        "total_devolvido": total,
        "comprovado": nova["comprovado"],
    }


# ── Mapeamento dos 5 Relatórios de Prestação de Contas (Edital CAPES) ─────────

_CAMPOS_PRESTACAO_FINANCEIRA: list[tuple[str, str]] = [
    ("custeio_institucional.comprovantes_ted", "Comprovantes TED (Custeio Institucional)"),
    (
        "custeio_institucional.execucao_orcamentaria",
        "Execução Orçamentária (Custeio Institucional)",
    ),
    ("custeio_institucional.notas_fiscais", "Notas Fiscais (Custeio Institucional)"),
    ("custeio_institucional.recibos_eventos", "Recibos de Eventos (Custeio Institucional)"),
    (
        "custeio_temas_projetos_auxpe.extratos_bancarios",
        "Extratos Bancários AUXPE (Temas/Projetos)",
    ),
    (
        "custeio_temas_projetos_auxpe.recibos_missoes",
        "Recibos de Missões: Diárias 7-20 dias, Seguro (Temas/Projetos)",
    ),
    ("custeio_temas_projetos_auxpe.nfs_consumo", "NFs de Consumo (Temas/Projetos)"),
    ("bolsas_mobilidade.relatorios_frequencia", "Relatórios de Frequência (Bolsas Mobilidade)"),
    ("bolsas_mobilidade.atividades_individuais", "Atividades Individuais (Bolsas Mobilidade)"),
    (
        "bolsas_mobilidade.comprovantes_embarque_homologados",
        "Comprovantes de Embarque Homologados (Bolsas Mobilidade)",
    ),
]

CAMPOS_OBRIGATORIOS_POR_TIPO: dict[str, list[tuple[str, str]]] = {
    "PRESTACAO_CONTAS_FINANCEIRA": _CAMPOS_PRESTACAO_FINANCEIRA,
    "PRESTACAO_CONTAS_ANUAL": _CAMPOS_PRESTACAO_FINANCEIRA,
    "PRESTACAO_CONTAS_FINAL": _CAMPOS_PRESTACAO_FINANCEIRA,
    "RELATORIO_ANUAL_MONITORAMENTO": [
        ("andamento_fisico_academico", "Andamento Físico-Acadêmico por Tema/Projeto"),
        ("missoes_eventos_realizados", "Missões e Eventos Realizados no Período"),
        (
            "demonstrativo_financeiro_sintetico",
            "Demonstrativo Financeiro Sintético (Orçado vs. Executado)",
        ),
        (
            "atualizacao_producao_intelectual",
            "Atualização da Produção Intelectual (com Crédito CAPES 001)",
        ),
    ],
    "AVALIACAO_INTERMEDIARIA": [
        ("relatorio_consolidado_anos_1_2", "Relatório Consolidado de Avanço dos Anos 1 e 2"),
        ("matriz_metas", "Matriz de Metas (Cumprimento Mínimo >= 80%)"),
        ("relatorio_reducao_assimetrias", "Relatório de Redução de Assimetrias entre as IES"),
        ("parecer_governanca", "Parecer de Autoavaliação da Governança e Gestão de Riscos"),
    ],
    "AVALIACAO_FINAL": [
        ("relatorio_final_consolidado", "Relatório Final Consolidado dos 5 Anos"),
        ("balanco_final_metas", "Balanço Final de Atingimento Global de Metas (>= 80%)"),
        (
            "destaques_impacto_produtos",
            "Destaques de Impacto, Produtos, Patentes e Dupla Titulação",
        ),
        ("relatorio_sustentabilidade", "Relatório de Sustentabilidade Institucional Pós-CAPES"),
    ],
    "INDICADORES_EVOLUCAO": [
        (
            "governanca_compromisso_institucional",
            "D1 — Governança e Compromisso Institucional (RI, PEI, Riscos, Comunicação)",
        ),
        ("novos_acordos_cooperacao", "D2 — Novos Acordos e Parcerias Internacionais"),
        (
            "disciplinas_lingua_estrangeira",
            "D3 — Disciplinas em Língua Estrangeira (Linha de Base vs. Execução)",
        ),
        ("eventos_iah", "D4 — Eventos Internacionais no Campus (IaH)"),
        ("mobilidades_continente", "D5 — Mobilidades de Entrada e Saída por Continente"),
        (
            "producao_intelectual_internacionalizada",
            "D6 — Produção Intelectual Internacionalizada e Crédito CAPES",
        ),
        ("projetos_inovacao_sociedade", "D7 — Projetos de Inovação e Parcerias Não Acadêmicas"),
    ],
}

TITULOS_RELATORIOS: dict[str, str] = {
    "PRESTACAO_CONTAS_FINANCEIRA": "Prestação de Contas Financeira (Anual e Final)",
    "PRESTACAO_CONTAS_ANUAL": "Prestação de Contas Anual (Portaria 8/2018 Art. 70)",
    "PRESTACAO_CONTAS_FINAL": "Prestação de Contas Final (Portaria 8/2018 Art. 73)",
    "RELATORIO_ANUAL_MONITORAMENTO": "Relatórios Anuais de Monitoramento (Anos 1 e 3)",
    "AVALIACAO_INTERMEDIARIA": "Avaliação Intermediária (Ano 2)",
    "AVALIACAO_FINAL": "Avaliação Final (Ano 5)",
    "INDICADORES_EVOLUCAO": "Formulário de Indicadores de Evolução (Anexo III)",
}


def _obter_valor_aninhado(d: dict, caminho: str) -> Any:
    """Busca valor em dicionário recursivo usando notação pontilhada."""
    partes = caminho.split(".")
    atual = d
    for p in partes:
        if not isinstance(atual, dict):
            return None
        atual = atual.get(p)
    return atual


def _is_preenchido(valor: Any) -> bool:
    """Verifica se um campo obrigatório está devidamente preenchido."""
    if valor is None:
        return False
    if isinstance(valor, str):
        return len(valor.strip()) > 0
    if isinstance(valor, list | dict):
        return len(valor) > 0
    return bool(isinstance(valor, int | float | bool))


def calcular_completude_relatorio(
    tipo_relatorio: str, conteudo: dict
) -> tuple[int, int, float, list[str]]:
    """
    Calcula (campos_preenchidos, campos_totais, percentual_completude, itens_pendentes)
    com base nos requisitos estritos do Edital CAPES.
    """
    tipo_norm = str(tipo_relatorio).upper()
    campos = CAMPOS_OBRIGATORIOS_POR_TIPO.get(tipo_norm, [])
    total = len(campos)
    if total == 0:
        return 0, 0, 0.0, []

    preenchidos = 0
    pendentes: list[str] = []

    for caminho, rotulo in campos:
        val = _obter_valor_aninhado(conteudo or {}, caminho)
        if _is_preenchido(val):
            preenchidos += 1
        else:
            pendentes.append(rotulo)

    pct = round((preenchidos / total) * 100.0, 1)
    return preenchidos, total, pct, pendentes


def obter_ou_inicializar_relatorio(
    db: Session, rede_id: str, tipo_relatorio: str
) -> RelatorioPrestacaoContas:
    """Recupera ou cria rascunho inicial do relatório na base relacional."""
    tipo_norm = str(tipo_relatorio).upper()
    relatorio = (
        db.query(RelatorioPrestacaoContas)
        .filter(
            RelatorioPrestacaoContas.rede_id == rede_id,
            RelatorioPrestacaoContas.tipo_relatorio == tipo_norm,
        )
        .first()
    )

    if not relatorio:
        mapa_marcos = {
            "RELATORIO_ANUAL_MONITORAMENTO": "RELATORIO_ANO_1",
            "AVALIACAO_INTERMEDIARIA": "AVALIACAO_INTERMEDIARIA_ANO_2",
            "AVALIACAO_FINAL": "AVALIACAO_FINAL_ANO_5",
            "INDICADORES_EVOLUCAO": "INDICADORES_EVOLUCAO",
        }
        marco_tipo = mapa_marcos.get(tipo_norm)
        prazo = None
        if marco_tipo:
            marco = (
                db.query(MarcoGovernanca)
                .filter(
                    MarcoGovernanca.rede_id == rede_id,
                    MarcoGovernanca.tipo_marco == marco_tipo,
                )
                .first()
            )
            if marco:
                prazo = marco.data_limite_capes

        campos_p, campos_t, pct, _ = calcular_completude_relatorio(tipo_norm, {})
        relatorio = RelatorioPrestacaoContas(
            id=uuid.uuid4(),
            rede_id=rede_id,
            tipo_relatorio=tipo_norm,
            titulo=TITULOS_RELATORIOS.get(tipo_norm, tipo_norm),
            prazo_limite=prazo,
            status="PENDENTE",
            conteudo={},
            campos_preenchidos=campos_p,
            campos_totais=campos_t,
            percentual_completude=pct,
            criado_em=datetime.now(UTC),
            atualizado_em=datetime.now(UTC),
        )
        db.add(relatorio)
        db.commit()
        db.refresh(relatorio)

    return relatorio


def obter_status_relatorios(
    db: Session,
    rede_id: str,
    ies: str | None = None,
    tema_id: str | None = None,
    ano: int | None = None,
) -> StatusRelatoriosResponse:
    """
    Retorna a lista das 5 peças de prestação de contas, prazos e percentual
    de completude para alimentar a barra de progresso da UI.
    """
    itens: list[ItemStatusRelatorio] = []
    soma_pct = 0.0

    for tipo in TipoRelatorioPrestacaoEnum:
        rel = obter_ou_inicializar_relatorio(db, rede_id, tipo.value)
        if (
            ano is not None
            and rel.ano_referencia is not None
            and int(rel.ano_referencia) != int(ano)
        ):
            continue
        preenchidos, total, pct, pendentes = calcular_completude_relatorio(tipo.value, rel.conteudo)

        if (
            rel.percentual_completude != pct
            or rel.campos_preenchidos != preenchidos
            or rel.campos_totais != total
        ):
            rel.campos_preenchidos = preenchidos
            rel.campos_totais = total
            rel.percentual_completude = pct
            if pct == 100.0 and rel.status in ("PENDENTE", "EM_PREENCHIMENTO"):
                rel.status = "CONCLUIDO"
            elif pct > 0.0 and rel.status == "PENDENTE":
                rel.status = "EM_PREENCHIMENTO"
            db.commit()

        soma_pct += pct
        itens.append(
            ItemStatusRelatorio(
                tipo_relatorio=tipo,
                titulo=rel.titulo or TITULOS_RELATORIOS.get(tipo.value, tipo.value),
                ano_referencia=rel.ano_referencia,
                prazo_limite=rel.prazo_limite,
                status=StatusRelatorioEnum(rel.status)
                if rel.status in StatusRelatorioEnum.__members__
                else StatusRelatorioEnum.PENDENTE,
                campos_preenchidos=preenchidos,
                campos_totais=total,
                percentual_completude=pct,
                itens_pendentes=pendentes,
            )
        )

    completude_media = round(soma_pct / len(itens), 1) if itens else 0.0
    concluidos = sum(
        1
        for it in itens
        if it.percentual_completude >= 100.0
        or it.status
        in (
            StatusRelatorioEnum.CONCLUIDO,
            StatusRelatorioEnum.ENVIADO,
            StatusRelatorioEnum.APROVADO,
        )
    )

    return StatusRelatoriosResponse(
        rede_id=rede_id,
        completude_global=completude_media,
        total_relatorios=len(itens),
        relatorios_concluidos=concluidos,
        relatorios=itens,
    )


def _consolidar_recursos_outras_fontes(
    db: Session, rede_id: str, ano_referencia: int | None = None
) -> list[dict[str, Any]]:
    """Consolida planilha de recursos de outras fontes (não CAPES) e FAPs para o relatório anual (Edital 6.8 / F-24)."""
    from app.models import Fap, Orcamento

    itens: list[dict[str, Any]] = []
    q_orc = db.query(Orcamento).filter(
        Orcamento.rede_id == rede_id,
        Orcamento.fonte.isnot(None),
        Orcamento.fonte != "capes",
    )
    if ano_referencia is not None:
        q_orc = q_orc.filter(Orcamento.exercicio == ano_referencia)
    for o in q_orc.order_by(Orcamento.exercicio, Orcamento.ies).all():
        itens.append(
            {
                "fonte": o.fonte_nome or o.fonte,
                "ies": o.ies or o.instituicao_id,
                "rubrica": o.rubrica,
                "exercicio": o.exercicio,
                "valor_aprovado": float(o.aprovado or 0.0),
                "valor_executado": float(o.executado or 0.0),
                "observacao": "Orçamento de outra fonte",
            }
        )

    q_fap = db.query(Fap).filter(Fap.rede_id == rede_id)
    if ano_referencia is not None:
        q_fap = q_fap.filter(Fap.exercicio == ano_referencia)
    for f in q_fap.order_by(Fap.exercicio, Fap.ies_beneficiaria).all():
        itens.append(
            {
                "fonte": f.fap or "FAP",
                "ies": f.ies_beneficiaria,
                "rubrica": "fap",
                "exercicio": f.exercicio,
                "valor_aprovado": float(f.valor_estimado or 0.0),
                "valor_executado": float(f.valor_executado or 0.0),
                "observacao": f"ACT {f.numero_act}" if f.numero_act else "Aporte FAP",
            }
        )
    return itens


def obter_relatorio_detalhe(
    db: Session, rede_id: str, tipo_relatorio: str
) -> RelatorioDetalheResponse:
    """Recupera conteúdo detalhado e estatísticas de completude de um relatório específico."""
    rel = obter_ou_inicializar_relatorio(db, rede_id, tipo_relatorio)
    conteudo = dict(rel.conteudo or {})
    if (
        rel.tipo_relatorio == "RELATORIO_ANUAL_MONITORAMENTO"
        and "recursos_outras_fontes" not in conteudo
    ):
        conteudo["recursos_outras_fontes"] = _consolidar_recursos_outras_fontes(
            db, rede_id, rel.ano_referencia
        )
    preenchidos, total, pct, pendentes = calcular_completude_relatorio(rel.tipo_relatorio, conteudo)

    return RelatorioDetalheResponse(
        id=rel.id,
        rede_id=rel.rede_id,
        tipo_relatorio=TipoRelatorioPrestacaoEnum(rel.tipo_relatorio),
        titulo=rel.titulo,
        ano_referencia=rel.ano_referencia,
        prazo_limite=rel.prazo_limite,
        status=StatusRelatorioEnum(rel.status)
        if rel.status in StatusRelatorioEnum.__members__
        else StatusRelatorioEnum.PENDENTE,
        conteudo=conteudo,
        percentual_completude=pct,
        campos_preenchidos=preenchidos,
        campos_totais=total,
        itens_pendentes=pendentes,
        criado_em=rel.criado_em,
        atualizado_em=rel.atualizado_em,
    )


def _deep_merge_dict(origem: dict, novos: dict) -> dict:
    """Faz a mesclagem profunda (deep merge) de dicionários aninhados."""
    resultado = dict(origem)
    for chave, valor in novos.items():
        if isinstance(valor, dict) and isinstance(resultado.get(chave), dict):
            resultado[chave] = _deep_merge_dict(resultado[chave], valor)
        else:
            resultado[chave] = valor
    return resultado


def salvar_relatorio_conteudo(
    db: Session,
    rede_id: str,
    tipo_relatorio: str,
    dados: SalvarRelatorioPayload,
) -> RelatorioDetalheResponse:
    """Salva os dados de uma peça de prestação de contas e recalcula sua completude."""
    from pydantic import ValidationError

    rel = obter_ou_inicializar_relatorio(db, rede_id, tipo_relatorio)
    conteudo_atual = _deep_merge_dict(rel.conteudo or {}, dados.conteudo)
    try:
        entrega = conteudo_atual.get("_entrega")
        conteudo_validado = validar_conteudo_relatorio_tipado(rel.tipo_relatorio, conteudo_atual)
        if entrega is not None and "_entrega" not in conteudo_validado:
            conteudo_validado["_entrega"] = entrega
        conteudo_atual = conteudo_validado
    except ValidationError as exc:
        raise HTTPException(
            status_code=422,
            detail=f"Conteúdo incompatível com '{rel.tipo_relatorio}': {exc.errors()[0].get('msg', exc)}",
        ) from exc

    preenchidos, total, pct, pendentes = calcular_completude_relatorio(
        rel.tipo_relatorio, conteudo_atual
    )

    rel.conteudo = conteudo_atual
    rel.campos_preenchidos = preenchidos
    rel.campos_totais = total
    rel.percentual_completude = pct

    if dados.status:
        rel.status = dados.status.value if hasattr(dados.status, "value") else str(dados.status)
    elif pct == 100.0 and rel.status in ("PENDENTE", "EM_PREENCHIMENTO"):
        rel.status = "CONCLUIDO"
    elif pct > 0.0 and rel.status == "PENDENTE":
        rel.status = "EM_PREENCHIMENTO"

    if dados.ano_referencia is not None:
        rel.ano_referencia = dados.ano_referencia
    if dados.prazo_limite is not None:
        rel.prazo_limite = dados.prazo_limite

    rel.atualizado_em = datetime.now(UTC)
    db.commit()
    db.refresh(rel)

    return RelatorioDetalheResponse(
        id=rel.id,
        rede_id=rel.rede_id,
        tipo_relatorio=TipoRelatorioPrestacaoEnum(rel.tipo_relatorio),
        titulo=rel.titulo,
        ano_referencia=rel.ano_referencia,
        prazo_limite=rel.prazo_limite,
        status=StatusRelatorioEnum(rel.status)
        if rel.status in StatusRelatorioEnum.__members__
        else StatusRelatorioEnum.PENDENTE,
        conteudo=rel.conteudo,
        percentual_completude=rel.percentual_completude,
        campos_preenchidos=rel.campos_preenchidos,
        campos_totais=rel.campos_totais,
        itens_pendentes=pendentes,
        criado_em=rel.criado_em,
        atualizado_em=rel.atualizado_em,
    )


def exportar_relatorio(
    db: Session,
    rede_id: str,
    tipo_relatorio: str,
    formato: str = "json",
) -> tuple[Any, str, str]:
    """
    Exporta os dados consolidados do relatório no formato solicitado (json, csv, xlsx, pdf).
    Retorna (conteudo, media_type, filename).
    """
    rel = obter_ou_inicializar_relatorio(db, rede_id, tipo_relatorio)
    tipo_norm = rel.tipo_relatorio
    titulo = rel.titulo or TITULOS_RELATORIOS.get(tipo_norm, tipo_norm)
    conteudo_export = dict(rel.conteudo or {})
    if (
        tipo_norm == "RELATORIO_ANUAL_MONITORAMENTO"
        and "recursos_outras_fontes" not in conteudo_export
    ):
        conteudo_export["recursos_outras_fontes"] = _consolidar_recursos_outras_fontes(
            db, rede_id, rel.ano_referencia
        )
    preenchidos, total, pct, pendentes = calcular_completude_relatorio(tipo_norm, conteudo_export)
    formato_norm = formato.lower().strip()

    # 1. Exportação JSON
    if formato_norm == "json":
        dados_export = {
            "rede_id": rede_id,
            "tipo_relatorio": tipo_norm,
            "titulo": titulo,
            "ano_referencia": rel.ano_referencia,
            "prazo_limite": rel.prazo_limite.isoformat() if rel.prazo_limite else None,
            "status": rel.status,
            "percentual_completude": pct,
            "campos_preenchidos": preenchidos,
            "campos_totais": total,
            "itens_pendentes": pendentes,
            "conteudo": conteudo_export,
            "data_extracao": datetime.now(UTC).isoformat(),
        }
        return dados_export, "application/json", f"{tipo_norm.lower()}_{rede_id}.json"

    # 2. Exportação CSV
    elif formato_norm == "csv":
        output = io.StringIO()
        writer = csv.writer(output, delimiter=";")
        writer.writerow(["RELATÓRIO DE PRESTAÇÃO DE CONTAS - CAPES GLOBAL.EDU"])
        writer.writerow(["Rede", rede_id])
        writer.writerow(["Peça / Tipo", tipo_norm])
        writer.writerow(["Título", titulo])
        writer.writerow(["Status", rel.status])
        writer.writerow(["Completude (%)", f"{pct}%"])
        writer.writerow(["Campos Preenchidos", f"{preenchidos} de {total}"])
        writer.writerow(["Data de Extração", datetime.now(UTC).strftime("%d/%m/%Y %H:%M:%S")])
        writer.writerow([])
        writer.writerow(
            ["Item / Campo Obrigatório", "Caminho Técnico", "Situação", "Valor / Conteúdo Resumido"]
        )

        campos = CAMPOS_OBRIGATORIOS_POR_TIPO.get(tipo_norm, [])
        for caminho, rotulo in campos:
            val = _obter_valor_aninhado(rel.conteudo, caminho)
            situacao = "PREENCHIDO" if _is_preenchido(val) else "PENDENTE"
            resumo_val = (
                json.dumps(val, ensure_ascii=False)
                if isinstance(val, dict | list)
                else str(val or "")
            )
            if len(resumo_val) > 150:
                resumo_val = resumo_val[:147] + "..."
            writer.writerow([rotulo, caminho, situacao, resumo_val])

        return output.getvalue(), "text/csv; charset=utf-8", f"{tipo_norm.lower()}_{rede_id}.csv"

    # 3. Exportação XLSX (Excel)
    elif formato_norm == "xlsx":
        wb = openpyxl.Workbook()
        ws_resumo = wb.active
        ws_resumo.title = "Resumo Geral"

        # Estilos
        font_header = Font(name="Calibri", size=14, bold=True, color="FFFFFF")
        font_bold = Font(name="Calibri", size=11, bold=True)
        fill_header = PatternFill(start_color="1F4E79", end_color="1F4E79", fill_type="solid")
        fill_ok = PatternFill(start_color="D9EAD3", end_color="D9EAD3", fill_type="solid")
        fill_pend = PatternFill(start_color="FCE5CD", end_color="FCE5CD", fill_type="solid")

        # Cabeçalho Aba 1
        ws_resumo.merge_cells("A1:D1")
        ws_resumo["A1"] = f"CAPES Global.edu — {titulo}"
        ws_resumo["A1"].font = font_header
        ws_resumo["A1"].fill = fill_header
        ws_resumo["A1"].alignment = Alignment(horizontal="center", vertical="center")
        ws_resumo.row_dimensions[1].height = 35

        metas_info = [
            ("Rede Identificadora:", rede_id),
            ("Tipo de Relatório:", tipo_norm),
            ("Status Atual:", rel.status),
            ("Prazo CAPES:", rel.prazo_limite.strftime("%d/%m/%Y") if rel.prazo_limite else "N/A"),
            ("Completude Geral:", f"{pct}% ({preenchidos}/{total} campos obrigatórios)"),
            ("Data de Emissão:", datetime.now(UTC).strftime("%d/%m/%Y %H:%M UTC")),
        ]
        for row_idx, (rotulo, valor) in enumerate(metas_info, start=3):
            ws_resumo.cell(row=row_idx, column=1, value=rotulo).font = font_bold
            ws_resumo.cell(row=row_idx, column=2, value=valor)

        # Aba 2: Detalhamento dos Campos
        ws_detalhe = wb.create_sheet(title="Campos Obrigatórios")
        headers = ["Nº", "Campo Obrigatório", "Chave Técnica", "Situação", "Conteúdo Registrado"]
        for col_idx, h in enumerate(headers, start=1):
            cell = ws_detalhe.cell(row=1, column=col_idx, value=h)
            cell.font = Font(name="Calibri", size=11, bold=True, color="FFFFFF")
            cell.fill = fill_header
            cell.alignment = Alignment(horizontal="center")

        campos = CAMPOS_OBRIGATORIOS_POR_TIPO.get(tipo_norm, [])
        for row_idx, (caminho, rotulo) in enumerate(campos, start=2):
            val = _obter_valor_aninhado(rel.conteudo, caminho)
            preenchido = _is_preenchido(val)
            resumo_val = (
                json.dumps(val, ensure_ascii=False)
                if isinstance(val, dict | list)
                else str(val or "")
            )

            ws_detalhe.cell(row=row_idx, column=1, value=row_idx - 1)
            ws_detalhe.cell(row=row_idx, column=2, value=rotulo)
            ws_detalhe.cell(row=row_idx, column=3, value=caminho)
            c_sit = ws_detalhe.cell(
                row=row_idx, column=4, value="PREENCHIDO" if preenchido else "PENDENTE"
            )
            c_sit.fill = fill_ok if preenchido else fill_pend
            ws_detalhe.cell(row=row_idx, column=5, value=resumo_val)

        # Ajuste de largura das colunas
        for sheet in (ws_resumo, ws_detalhe):
            for col in sheet.columns:
                max_len = max(len(str(cell.value or "")) for cell in col)
                col_letter = get_column_letter(col[0].column)
                sheet.column_dimensions[col_letter].width = min(max(max_len + 3, 12), 60)

        stream = io.BytesIO()
        wb.save(stream)
        stream.seek(0)
        return (
            stream.getvalue(),
            "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
            f"{tipo_norm.lower()}_{rede_id}.xlsx",
        )

    # 4. Exportação PDF (3.5 — PDF formatado para assinatura e submissão formal)
    elif formato_norm == "pdf":
        return _gerar_pdf_relatorio(
            rede_id=rede_id,
            tipo_norm=tipo_norm,
            titulo=titulo,
            rel=rel,
            pct=pct,
            preenchidos=preenchidos,
            total=total,
            pendentes=pendentes,
        )

    else:
        raise HTTPException(
            status_code=400,
            detail=f"Formato de exportação '{formato}' inválido. Utilize: 'json', 'csv', 'xlsx' ou 'pdf'.",
        )


def _gerar_pdf_relatorio(
    *,
    rede_id: str,
    tipo_norm: str,
    titulo: str,
    rel: RelatorioPrestacaoContas,
    pct: int,
    preenchidos: int,
    total: int,
    pendentes: list[str],
) -> tuple[bytes, str, str]:
    """Gera o PDF formatado do relatório (3.5), apto a assinatura e submissão formal."""
    stream = io.BytesIO()
    doc = SimpleDocTemplate(
        stream,
        pagesize=A4,
        topMargin=2 * cm,
        bottomMargin=2 * cm,
        leftMargin=2 * cm,
        rightMargin=2 * cm,
        title=titulo,
    )
    estilos = getSampleStyleSheet()
    estilo_titulo = ParagraphStyle(
        "TituloRelatorio",
        parent=estilos["Title"],
        fontSize=15,
        textColor=colors.HexColor("#1F4E79"),
    )
    estilo_secao = ParagraphStyle(
        "SecaoRelatorio",
        parent=estilos["Heading2"],
        fontSize=12,
        textColor=colors.HexColor("#1F4E79"),
        spaceBefore=14,
    )
    estilo_corpo = estilos["BodyText"]

    elementos: list[Any] = [
        Paragraph("CAPES Global.edu — Relatório Oficial de Prestação de Contas", estilo_titulo),
        Spacer(1, 10),
        Paragraph(titulo, estilo_secao),
    ]

    metas = [
        ["Rede", rede_id],
        ["Peça", tipo_norm],
        ["Status", rel.status],
        [
            "Prazo CAPES",
            rel.prazo_limite.strftime("%d/%m/%Y") if rel.prazo_limite else "Não estipulado",
        ],
        ["Completude", f"{pct}% ({preenchidos}/{total} campos obrigatórios)"],
        ["Data de emissão", datetime.now(UTC).strftime("%d/%m/%Y %H:%M UTC")],
    ]
    tabela_metas = Table(metas, colWidths=[4.5 * cm, 11 * cm])
    tabela_metas.setStyle(
        TableStyle(
            [
                ("FONTSIZE", (0, 0), (-1, -1), 9),
                ("FONTNAME", (0, 0), (0, -1), "Helvetica-Bold"),
                ("BOTTOMPADDING", (0, 0), (-1, -1), 4),
                ("TOPPADDING", (0, 0), (-1, -1), 4),
                ("LINEBELOW", (0, 0), (-1, -1), 0.5, colors.HexColor("#D9D9D9")),
            ]
        )
    )
    elementos.append(tabela_metas)
    elementos.append(Spacer(1, 14))
    elementos.append(
        Paragraph("Checklist de conformidade e itens obrigatórios do Edital CAPES", estilo_secao)
    )

    campos = CAMPOS_OBRIGATORIOS_POR_TIPO.get(tipo_norm, [])
    linhas_tabela = [["Nº", "Campo obrigatório", "Situação", "Conteúdo registrado"]]
    for idx, (caminho, rotulo) in enumerate(campos, start=1):
        val = _obter_valor_aninhado(rel.conteudo, caminho)
        preenchido = _is_preenchido(val)
        resumo_val = ""
        if preenchido:
            resumo_val = (
                json.dumps(val, ensure_ascii=False) if isinstance(val, dict | list) else str(val)
            )
            if len(resumo_val) > 180:
                resumo_val = resumo_val[:177] + "..."
        linhas_tabela.append(
            [str(idx), rotulo, "Preenchido" if preenchido else "Pendente", resumo_val]
        )

    tabela_campos = Table(
        linhas_tabela, colWidths=[1 * cm, 5 * cm, 2.2 * cm, 7.3 * cm], repeatRows=1
    )
    estilo_tabela = [
        ("FONTSIZE", (0, 0), (-1, -1), 8),
        ("FONTNAME", (0, 0), (-1, 0), "Helvetica-Bold"),
        ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#1F4E79")),
        ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
        ("GRID", (0, 0), (-1, -1), 0.4, colors.HexColor("#D9D9D9")),
        ("VALIGN", (0, 0), (-1, -1), "TOP"),
    ]
    for row_idx, (_caminho, _rotulo) in enumerate(campos, start=1):
        val = _obter_valor_aninhado(rel.conteudo, _caminho)
        cor = colors.HexColor("#D9EAD3") if _is_preenchido(val) else colors.HexColor("#FCE5CD")
        estilo_tabela.append(("BACKGROUND", (2, row_idx), (2, row_idx), cor))
    tabela_campos.setStyle(TableStyle(estilo_tabela))
    elementos.append(tabela_campos)

    if pendentes:
        elementos.append(Spacer(1, 14))
        elementos.append(Paragraph("Pendências para envio homologado", estilo_secao))
        for p in pendentes:
            elementos.append(Paragraph(f"• {p}", estilo_corpo))

    elementos.append(Spacer(1, 30))
    elementos.append(
        Paragraph(
            "Documento gerado eletronicamente pelo sistema Global.Qaleph. "
            "Apto a assinatura e submissão formal à CAPES (item 3.5).",
            estilos["Italic"],
        )
    )

    doc.build(elementos)
    stream.seek(0)
    return stream.getvalue(), "application/pdf", f"{tipo_norm.lower()}_{rede_id}.pdf"
