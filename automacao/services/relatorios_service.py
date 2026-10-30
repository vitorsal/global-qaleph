# -*- coding: utf-8 -*-
"""
relatorios_service.py — Regras de negócio para cronograma e ciclo de vida
dos relatórios obrigatórios à CAPES.

Três operações do ciclo de vida (fiéis a relatorios.ts):
  registrar_envio_relatorio      pendente | com_pendencia  →  enviado
  registrar_parecer_relatorio    enviado | em_analise      →  aprovado | com_pendencia | reprovado
  registrar_devolucao_relatorio  devolução de recurso ao erário (não muda status)
"""

import json
from datetime import date, datetime, timezone
from typing import Dict, Any, List
from fastapi import HTTPException
from sqlalchemy import text
from sqlalchemy.orm import Session

from automacao.services.redes_service import exigir_pode_gerir_rede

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
    membro = db.execute(
        text("""
            SELECT dados->>'papel', dados->>'ativo'
            FROM colecoes_documentos
            WHERE rede_id = :r AND colecao = 'membros' AND LOWER(dados->>'email') = LOWER(:email)
        """),
        {"r": rede, "email": email},
    ).fetchone()
    if membro and membro[0] in PAPEIS_RELATORIOS and str(membro[1]).lower() != "false":
        return
    raise HTTPException(
        403,
        f"Apenas o Comitê Administrativo ou Comitê Gestor pode operar relatórios (papéis: {', '.join(PAPEIS_RELATORIOS)}).",
    )


def _obter_relatorio(db: Session, rede: str, rel_id: str) -> Dict[str, Any]:
    row = db.execute(
        text("SELECT dados FROM colecoes_documentos WHERE rede_id = :r AND colecao = 'relatorios' AND doc_id = :id"),
        {"r": rede, "id": rel_id},
    ).fetchone()
    if not row:
        raise HTTPException(404, f'Relatório "{rel_id}" não existe na rede "{rede}".')
    return row[0] if isinstance(row[0], dict) else {}


def _salvar_relatorio(db: Session, rede: str, rel_id: str, dados: dict):
    db.execute(
        text("""
            UPDATE colecoes_documentos SET dados = CAST(:dados AS jsonb), atualizado_em = NOW()
            WHERE rede_id = :r AND colecao = 'relatorios' AND doc_id = :id
        """),
        {"r": rede, "id": rel_id, "dados": json.dumps(dados, default=str)},
    )
    db.commit()


def _evento(user: dict, acao: str, detalhe: str) -> dict:
    return {
        "acao": acao,
        "por": user.get("sub") or user.get("email"),
        "por_nome": user.get("nome") or user.get("email"),
        "em": datetime.now(timezone.utc).isoformat(),
        "detalhe": detalhe,
    }


# ── Cronograma (já existia) ──────────────────────────────────────────────

def gerar_cronograma_relatorios(db: Session, rede: str, user: dict) -> Dict[str, Any]:
    """Monta o calendário obrigatório de relatórios anuais (5 anos) + final à CAPES."""
    exigir_pode_gerir_rede(db, user, rede)

    rede_row = db.execute(text("SELECT config FROM redes WHERE id = :r"), {"r": rede}).fetchone()
    config = rede_row[0] if rede_row and rede_row[0] else {}
    vigencia = config.get("vigencia") or {}
    ano_inicio = int(str(vigencia.get("inicio", "2025"))[:4])

    relatorios_gerados: List[str] = []
    for i in range(1, 6):
        doc_id = f"anual_{ano_inicio + i - 1}"
        rel_dados = {
            "tipo": "anual",
            "ano": ano_inicio + i - 1,
            "periodo": f"{ano_inicio + i - 1}",
            "status": "pendente",
            "prazo_entrega": f"{ano_inicio + i}-02-28",
        }
        db.execute(
            text("""
                INSERT INTO colecoes_documentos (rede_id, colecao, doc_id, dados, criado_em, atualizado_em)
                VALUES (:r, 'relatorios', :id, CAST(:dados AS jsonb), NOW(), NOW())
                ON CONFLICT (rede_id, colecao, doc_id) DO NOTHING;
            """),
            {"r": rede, "id": doc_id, "dados": json.dumps(rel_dados)},
        )
        relatorios_gerados.append(doc_id)

    db.commit()
    return {"ok": True, "relatorios": relatorios_gerados}


# ── registrarEnvioRelatorio ───────────────────────────────────────────────

def registrar_envio_relatorio(db: Session, rede: str, rel_id: str, payload: dict, user: dict) -> Dict[str, Any]:
    _exigir_papel_relatorios(db, user, rede)

    protocolo = (payload.get("protocolo_sei") or "").strip()
    arquivo = (payload.get("arquivo") or "").strip()
    if not protocolo:
        raise HTTPException(400, "protocolo_sei é obrigatório — é a prova de que a entrega chegou à CAPES.")
    if not arquivo:
        raise HTTPException(400, "arquivo é obrigatório — sem o documento enviado não há o que auditar.")

    data_envio = _data_passada(payload.get("data_envio"), "data_envio")

    percentual: float | None = None
    if payload.get("percentual_metas_cumpridas") is not None:
        n = float(payload["percentual_metas_cumpridas"])
        if n < 0 or n > 100:
            raise HTTPException(400, f"percentual_metas_cumpridas deve estar entre 0 e 100 (recebido: {n}).")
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

    minimo = d.get("meta_minima_percentual") if d.get("meta_minima_percentual") is not None else META_MINIMA_PERCENTUAL

    if d.get("exige_percentual_metas") and percentual is None:
        raise HTTPException(
            400,
            f'A entrega "{d.get("titulo") or d.get("tipo")}" precisa declarar percentual_metas_cumpridas: '
            f"o edital exige demonstrar o cumprimento de pelo menos {minimo}% das metas.",
        )

    if percentual is not None and percentual < minimo:
        if len(justificativa) < MIN_JUSTIFICATIVA:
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
        "em": datetime.now(timezone.utc).isoformat(),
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
    d["historico"].append(_evento(
        user,
        "reenviado" if reenvio else "enviado",
        f"SEI {protocolo} em {data_envio}"
        + (f" · metas {percentual}%" if percentual is not None else "")
        + (f" · {atraso} dia(s) após o prazo" if em_atraso else ""),
    ))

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

def registrar_parecer_relatorio(db: Session, rede: str, rel_id: str, payload: dict, user: dict) -> Dict[str, Any]:
    _exigir_papel_relatorios(db, user, rede)

    novo_status = payload.get("resultado", "").strip()
    if novo_status not in RESULTADOS_VALIDOS:
        raise HTTPException(400, f"resultado deve ser: {' | '.join(RESULTADOS_VALIDOS)}.")

    parecer = (payload.get("parecer_capes") or "").strip()
    if not parecer:
        raise HTTPException(400, "parecer_capes é obrigatório — transcreva o retorno da CAPES, não só a conclusão.")

    pendencias = [s.strip() for s in (payload.get("pendencias") or []) if s and s.strip()]
    if novo_status == "com_pendencia" and not pendencias:
        raise HTTPException(400, "Parecer com pendência exige `pendencias` listadas — sem elas ninguém sabe o que reenviar.")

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
            "aprovada" if novo_status == "aprovado"
            else "condicionada" if novo_status == "com_pendencia"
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
    d["historico"].append(_evento(
        user,
        f"parecer_{novo_status}",
        data_parecer
        + (f" · {len(pendencias)} pendência(s)" if pendencias else "")
        + (f" · responder até {prazo_resposta}" if prazo_resposta else "")
        + (f" · continuidade {decisao}" if decisao else ""),
    ))

    _salvar_relatorio(db, rede, rel_id, d)

    alertas: List[str] = []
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

def registrar_devolucao_relatorio(db: Session, rede: str, rel_id: str, payload: dict, user: dict) -> Dict[str, Any]:
    _exigir_papel_relatorios(db, user, rede)

    valor = payload.get("valor")
    if not isinstance(valor, (int, float)) or valor <= 0:
        raise HTTPException(400, "valor deve ser um número maior que zero.")
    valor = float(valor)

    motivo = (payload.get("motivo") or "").strip()
    if not motivo:
        raise HTTPException(400, "motivo é obrigatório — a auditoria pergunta por que o dinheiro voltou.")

    data = _data_passada(payload.get("data"), "data")

    d = _obter_relatorio(db, rede, rel_id)

    if d.get("status") == "cancelado":
        raise HTTPException(400, "Entrega cancelada não recebe devolução — lance na entrega vigente do período.")

    atuais = d.get("devolucoes") if isinstance(d.get("devolucoes"), list) else []
    comprovante = (payload.get("comprovante") or "").strip() or None

    nova = {
        "seq": len(atuais) + 1,
        "valor": valor,
        "motivo": motivo,
        "data": data,
        "comprovante": comprovante,
        "numero_gru": (payload.get("numero_gru") or "").strip() or None,
        "comprovado": bool(comprovante),
        "por": user.get("sub") or user.get("email"),
        "por_nome": user.get("nome") or user.get("email"),
        "em": datetime.now(timezone.utc).isoformat(),
    }

    total = round((d.get("total_devolvido") or 0) + valor, 2)

    d["devolucoes"] = atuais + [nova]
    d["total_devolvido"] = total
    d.setdefault("historico", [])
    d["historico"].append(_evento(
        user,
        "devolucao_registrada",
        f"R$ {valor:.2f} em {data} — {motivo}"
        + ("" if comprovante else " (sem comprovante ainda)"),
    ))

    _salvar_relatorio(db, rede, rel_id, d)

    return {
        "ok": True,
        "rede": rede,
        "relatorio_id": rel_id,
        "seq": nova["seq"],
        "total_devolvido": total,
        "comprovado": nova["comprovado"],
    }
