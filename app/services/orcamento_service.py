# -*- coding: utf-8 -*-
"""
orcamento_service.py — Regras de negócio, cálculos e persistência de orçamentos,
repasses e despesas.

Fiel a execucaoFinanceira.ts: vocabulário controlado, chave estável,
anti-double-posting, checagem de saldo na mesma transação.
"""

import json
import logging
import re
import unicodedata
import uuid
from datetime import UTC, datetime
from typing import Any

from fastapi import HTTPException
from sqlalchemy import text as sa_text
from sqlalchemy.orm import Session

from app.models import (
    Arquivo,
    BolsaCota,
    CatalogoContrapartidaObrigatoria,
    CatalogoSubrubricaAuxpe,
    CatalogoVedacao,
    Contrapartida,
    DespesaRede,
    DespesaVedacaoChecklist,
    Devolucao,
    DiagnosticoIes,
    Fap,
    Orcamento,
    OrcamentoEnvelope,
    OrcamentoEnvelopeLinha,
    Projeto,
    RedeParametrosOrcamentarios,
    RepasseRecurso,
    TemaPpg,
)
from app.models.acesso import Pedido
from app.models.ocorrencia import OcorrenciaBolsa
from app.schemas.orcamento import (
    BolsaCotaCreate,
    BolsaCotaUpdate,
    CatalogoSubrubricaItem,
    CoberturaContrapartidasResponse,
    ContrapartidaCreate,
    DevolucaoCreate,
    DevolucaoUpdate,
    ExecucaoFinanceiraIesItem,
    FapCreate,
    OrcamentoCreate,
    OrcamentoResumo,
    OrcamentoUpdate,
    ParametrosOrcamentariosPayload,
    TetoOrcamentarioResponse,
    UsoCartaoItemResponse,
    UsoCartaoResumoResponse,
)
from app.schemas.pedidos import ParecerPrestacaoPayload
from app.services.filtros_service import aplicar_filtros_cruzados
from app.services.redes_service import exigir_pode_gerir_rede


logger = logging.getLogger(__name__)


# ── Vocabulário controlado (espelha execucaoFinanceira.ts e SCHEMA.md) ────

RUBRICAS = ["missoes_trabalho", "manutencao_projetos", "acoes_institucionais", "bolsas"]
FONTES = ["capes", "cnpq", "fapeg", "fap", "contrapartida_ies", "internacional", "outra"]
NIVEIS = ["comite_gestor", "tema", "projeto"]
ESCOPOS = ["tema", "ies"]
NATUREZAS = ["custeio", "capital", "missoes", "bolsas"]
TIPOS_DESPESA = ["custeio", "capital", "devolucao"]
FORMAS_PAGAMENTO = [
    "compra_credito",
    "saque",
    "boleto_gru",
    "ted",
    "cartao_pesquisador_credito",
    "saque_bb_autorizado",
    "gru_devolucao",
    "ted_convenio",
]
MAPA_MEIO_PAGAMENTO_AUXPE: dict[str, str] = {
    "compra_credito": "CARTAO_CREDITO",
    "cartao_pesquisador_credito": "CARTAO_CREDITO",
    "saque": "SAQUE_TAA_BB",
    "saque_bb_autorizado": "SAQUE_TAA_BB",
    "boleto_gru": "BOLETO_GRU_TAA",
    "gru_devolucao": "BOLETO_GRU_TAA",
    "ted": "TED_TAA_BB",
    "ted_convenio": "TED_TAA_BB",
}
MEIOS_PAGAMENTO_AUXPE_VALIDOS = frozenset(
    {
        "CARTAO_CREDITO",
        "SAQUE_TAA_BB",
        "SAQUE_VISA_PLUS_EXTERIOR",
        "BOLETO_GRU_TAA",
        "BOLETO_GRU_CAIXA",
        "TED_TAA_BB",
    }
)
SUBTIPOS_VEDADOS_AUXPE = {
    "obras",
    "reforma_predial",
    "taxa_administracao",
    "material_expediente_rotineiro",
    "bem_permanente",
    "equipamento_permanente",
    "capital",
    "anuidade_associacao",
    "assinatura_periodico",
    # Edital 13.5 / Manual AUXPE: demais vedações verificadas automaticamente.
    "palestra",
    "palestras",
    "consultoria",
    "consultoria_externa",
    "consultoria_pessoa_fisica",
    "palestrante_externo",
    "taxa_inscricao",
    "inscricao",
    "tuition",
    "taxa_matricula",
    "taxas_academicas",
    "apoio_administrativo",
    "servicos_administrativos",
    "curso_idiomas",
    "idiomas",
    "ensino_idiomas",
    "item_nao_tecnico_evento",
    "coffee_break",
    "brindes",
    "alimentacao_evento",
    "decoracao_evento",
    "multa",
    "multas",
    "juros",
    "encargos_financeiros",
    "juros_e_multas",
}
# Teto do Cartão BB Pesquisa/CAPES (Manual AUXPE Seção 4; 4.1 C.5) — espelha vw_uso_cartao_dia_mes.
LIMITES_CARTAO_BB = {
    "qtd_saques_dia": 5,
    "saques_mes": 40_000.0,
    "boletos_dia": 20_000.0,
    "boletos_mes": 120_000.0,
    "ted_dia": 20_000.0,
}
LIMITE_PPGS_REDE_ITEM_14_3 = 200


def calcular_teto_por_porte(x: int, k: int) -> dict[str, float | int]:
    """Calcula o teto orçamentário anual e total (4 anos) pela equação do item 14.3 do Edital nº 13/2025.

    Equação validada no PDF original do Edital (SEI 2634820, pág. 9 / F-02):
      y_k(x) = 10^5 * min(x, 200) + 10^6 * k
    - x: soma do porte institucional (PPGs stricto sensu recomendados com nota >= 3) da rede
    - k: quantidade de instituições participantes (4 a 6)
    """
    if x < 0:
        raise ValueError("Quantidade de PPGs (x) não pode ser negativa.")
    if k < 0:
        raise ValueError("Quantidade de instituições (k) não pode ser negativa.")
    x_limitado = min(int(x), LIMITE_PPGS_REDE_ITEM_14_3)
    teto_anual = round(100_000.0 * x_limitado + 1_000_000.0 * int(k), 2)
    teto_total_4_anos = round(teto_anual * 4.0, 2)
    return {
        "porte_agregado_ppgs": int(x),
        "porte_agregado_limitado": x_limitado,
        "qtd_ies": int(k),
        "teto_anual": teto_anual,
        "teto_total_4_anos": teto_total_4_anos,
    }


TIPOS_INSTRUMENTO = ["auxpe", "ted", "convenio"]
TIPOS_DOC_FAVORECIDO = ["cpf", "cnpj", "passaporte", "outro"]

LIMITE_PESQUISA_PRECO = 17600
EXERCICIO_MIN = 2020
EXERCICIO_MAX = 2040

RE_DATA = re.compile(r"^\d{4}-\d{2}-\d{2}$")
RE_PROCESSO_SEI = re.compile(r"^\d{5}\.\d{6}/\d{4}-\d{2}$")

CORRIGIVEIS: dict[str, list[str]] = {
    "orcamento": [
        "aprovado",
        "solicitado",
        "valor_empenhado",
        "data_empenho",
        "coordenador",
        "papel",
        "ordem",
        "ies_tema",
        "projeto_id",
        "instrumento_repasse",
        "numero_instrumento",
        "missao_parametros",
        "natureza_despesa",
        "ativa",
    ],
    "repasses": [
        "vigencia",
        "prazo_prestacao_contas",
        "parcelas",
        "cronograma_desembolso",
        "situacao",
        "valor_total",
        "numero_auxpe",
        "anexos_formalizacao",
        "rendimentos_aplicacao",
        "prorrogacao",
        "diligencias",
        "declaracao_veracidade",
        "cartao_pesquisa",
        "ies",
        "projeto_id",
    ],
    "despesas": [
        "valor",
        "data_despesa",
        "descricao",
        "subtipo_despesa",
        "tipo_despesa",
        "forma_pagamento",
        "natureza_despesa",
        "comprovante_despesa",
        "comprovante_viagem",
        "pesquisa_preco",
        "declaracao_ausencia_parentesco",
        "analise",
        "pedido_id",
        "projeto_id",
        "repasse_id",
        "orcamento_id",
        "favorecido",
    ],
}


# ── Helpers puros (compartilhados com onDespesaEscrita) ───────────────────


def slug(s) -> str:
    v = str(s) if s is not None else ""
    v = unicodedata.normalize("NFD", v)
    v = "".join(c for c in v if unicodedata.category(c) != "Mn")
    v = v.lower()
    v = re.sub(r"[^a-z0-9]+", "-", v)
    v = v.strip("-")
    return v[:40]


def chave_orcamento(
    exercicio: int, fonte: str, nivel: str, rubrica: str, escopo: str, nome: str, ies: str = ""
) -> str:
    partes = [str(exercicio), slug(fonte), slug(nivel), slug(rubrica), slug(escopo), slug(nome)]
    ies_slug = slug(ies)
    if ies_slug and ies_slug != slug(nome):
        partes.append(ies_slug)
    return "__".join(partes)


def id_despesa(numero_comprovante: str, documento_favorecido: str, sequencia=None) -> str:
    base = f"{slug(numero_comprovante) or 'sem-comprovante'}__{slug(documento_favorecido) or 'sem-doc'}"
    return f"{base}__{slug(sequencia)}" if sequencia else base


NATUREZA_DEVOLUCAO_SALDO = "saldo_nao_executado"
NATUREZA_DEVOLUCAO_EXECUTADO = "valor_ja_executado"


def arredondar(v) -> float:
    return round(float(v or 0) * 100) / 100


def valor_assinado(valor: float, tipo_despesa: str) -> float:
    return -valor if tipo_despesa == "devolucao" else valor


def _somar_execucao(despesas: list[dict]) -> dict[str, Any]:
    bruto, devolvido, contadas = 0.0, 0.0, 0
    for d in despesas:
        if d.get("cancelada"):
            continue
        v = d.get("valor")
        if not isinstance(v, int | float):
            continue
        contadas += 1
        va = valor_assinado(float(v), d.get("tipo_despesa", ""))
        if va < 0:
            devolvido += -va
        else:
            bruto += va
    return {
        "executado": arredondar(bruto - devolvido),
        "bruto": arredondar(bruto),
        "devolvido": arredondar(devolvido),
        "contadas": contadas,
    }


# ── Validadores de entrada ────────────────────────────────────────────────


def _exigir_texto(v, campo: str) -> str:
    s = str(v or "").strip()
    if not s:
        raise HTTPException(400, f"{campo} é obrigatório.")
    return s


def _exigir_um_de(v, valores: list, campo: str) -> str:
    s = str(v or "").strip()
    if s not in valores:
        raise HTTPException(400, f'{campo} inválido: "{s}". Use um de: {", ".join(valores)}.')
    return s


def _exigir_valor(v, campo: str) -> float:
    try:
        n = float(v)
    except (TypeError, ValueError):
        raise HTTPException(400, f"{campo} não é um número.")
    if n <= 0:
        raise HTTPException(400, f"{campo} deve ser maior que zero (recebido: {n}).")
    return arredondar(n)


def _valor_opcional(v, campo: str):
    if v is None or v == "":
        return None
    try:
        n = float(v)
    except (TypeError, ValueError):
        raise HTTPException(400, f"{campo} deve ser um número >= 0.")
    if n < 0:
        raise HTTPException(400, f"{campo} deve ser um número >= 0.")
    return arredondar(n)


def _exigir_data(v, campo: str) -> str:
    s = str(v or "").strip()
    if not RE_DATA.match(s):
        raise HTTPException(400, f'{campo} deve estar no formato AAAA-MM-DD (recebido: "{s}").')
    try:
        datetime.strptime(s, "%Y-%m-%d")
    except ValueError:
        raise HTTPException(400, f'{campo} data inválida: "{s}".')
    return s


def _exigir_exercicio(v) -> int:
    try:
        n = int(v)
    except (TypeError, ValueError):
        raise HTTPException(
            400,
            f"exercicio é obrigatório e deve ser um ano entre {EXERCICIO_MIN} e {EXERCICIO_MAX}.",
        )
    if n < EXERCICIO_MIN or n > EXERCICIO_MAX:
        raise HTTPException(400, f"exercicio deve ser entre {EXERCICIO_MIN} e {EXERCICIO_MAX}.")
    return n


def _evento(user: dict, acao: str, detalhe: str, extra: dict | None = None) -> dict:
    ev = {
        "acao": acao,
        "por": user.get("sub") or user.get("email"),
        "por_nome": user.get("nome") or user.get("email"),
        "em": datetime.now(UTC).isoformat(),
        "detalhe": detalhe,
    }
    if extra:
        ev.update(extra)
    return ev


def _uuid_repasse(rede: str, chave: str) -> uuid.UUID:
    try:
        return uuid.UUID(str(chave))
    except ValueError:
        return uuid.uuid5(uuid.NAMESPACE_DNS, f"{rede}:repasses:{chave}")


def _buscar_repasse(db: Session, rede: str, chave: str) -> RepasseRecurso | None:
    return (
        db.query(RepasseRecurso)
        .filter(
            RepasseRecurso.rede_id == rede,
            (RepasseRecurso.chave == chave) | (RepasseRecurso.id == _uuid_repasse(rede, chave)),
        )
        .first()
    )


def _iso(v: Any) -> str | None:
    return v.isoformat() if v is not None and hasattr(v, "isoformat") else v


def _repasse_para_dict(r: RepasseRecurso) -> dict[str, Any]:
    return {
        "id": r.chave or str(r.id),
        "tipo_instrumento": r.tipo_instrumento,
        "numero_processo": r.numero_processo,
        "numero_auxpe": r.numero_auxpe,
        "ies": r.ies,
        "projeto_id": r.projeto_id,
        "fonte": r.fonte,
        "valor_total": float(r.valor_repassado) if r.valor_repassado is not None else None,
        "vigencia": {"inicio": _iso(r.vigencia_inicio), "fim": _iso(r.vigencia_fim)},
        "prazo_prestacao_contas": _iso(r.prazo_prestacao_contas),
        "parcelas": r.parcelas or [],
        "cronograma_desembolso": r.cronograma_desembolso or [],
        "situacao": r.situacao,
        "anexos_formalizacao": r.anexos_formalizacao or [],
        "historico": r.historico or [],
        "criado_em": _iso(r.criado_em),
        "criado_por": r.criado_por,
        "atualizado_em": _iso(r.atualizado_em),
        "atualizado_por": r.atualizado_por,
    }


def _data_ou_none(v: Any):
    if not v:
        return None
    try:
        return datetime.fromisoformat(str(v)[:10]).date()
    except ValueError:
        return None


def _salvar_repasse(db: Session, rede: str, chave: str, dados: dict[str, Any]) -> RepasseRecurso:
    r = _buscar_repasse(db, rede, chave)
    if r is None:
        r = RepasseRecurso(id=_uuid_repasse(rede, chave), rede_id=rede)
        db.add(r)
    r.chave = chave
    vig = dados.get("vigencia") or {}
    r.tipo_instrumento = dados.get("tipo_instrumento")
    r.numero_processo = dados.get("numero_processo")
    r.numero_auxpe = dados.get("numero_auxpe")
    r.ies = dados.get("ies")
    r.projeto_id = dados.get("projeto_id")
    r.fonte = dados.get("fonte")
    r.valor_repassado = dados.get("valor_total")
    r.situacao = dados.get("situacao")
    r.vigencia_inicio = _data_ou_none(vig.get("inicio"))
    r.vigencia_fim = _data_ou_none(vig.get("fim"))
    r.ano = r.vigencia_inicio.year if r.vigencia_inicio else r.ano
    r.prazo_prestacao_contas = _data_ou_none(dados.get("prazo_prestacao_contas"))
    r.parcelas = dados.get("parcelas") or []
    r.cronograma_desembolso = dados.get("cronograma_desembolso") or []
    r.anexos_formalizacao = dados.get("anexos_formalizacao") or []
    r.historico = dados.get("historico") or []
    r.criado_por = dados.get("criado_por") or r.criado_por
    r.atualizado_por = dados.get("atualizado_por")
    return r


def _linha_orcamento_para_dict(o: Orcamento) -> dict[str, Any]:
    out: dict[str, Any] = {}
    for col in o.__table__.columns:
        v = getattr(o, col.name)
        if v is not None and hasattr(v, "is_finite"):  # Decimal
            v = float(v)
        out[col.name] = _iso(v) if hasattr(v, "isoformat") else v
    return out


# ── Despesas (tabela `despesas`) ─────────────────────────────────────────
# Colunas com domínio restrito no banco: valor fora dele vai para dados_extras.
_DESPESA_DOMINIOS = {
    "tipo_despesa": {"custeio", "devolucao"},
    "rubrica": {"missoes_trabalho", "manutencao_projetos", "acoes_institucionais"},
}
_DESPESA_COLUNAS_TEXTO = (
    "ies",
    "tema",
    "pedido_id",
    "subtipo_despesa",
    "forma_pagamento",
    "numero_comprovante",
    "instituicao_id",
    "tema_id",
    "justificativa_necessidade",
    "favorecido_documento",
    "favorecido_nome",
    "criado_por",
    "atualizado_por",
    "status",
    "descricao",
    "fonte",
    "natureza_despesa",
    "beneficiario_id",
    "orcamento_id",
)


def _uuid_despesa(rede: str, chave: str) -> uuid.UUID:
    try:
        return uuid.UUID(str(chave))
    except ValueError:
        return uuid.uuid5(uuid.NAMESPACE_DNS, f"{rede}:despesas:{chave}")


def _buscar_despesa(db: Session, rede: str, chave: str) -> DespesaRede | None:
    return (
        db.query(DespesaRede)
        .filter(
            DespesaRede.rede_id == rede,
            (DespesaRede.chave == chave) | (DespesaRede.id == _uuid_despesa(rede, chave)),
        )
        .first()
    )


def _despesa_para_dict(d: DespesaRede) -> dict[str, Any]:
    out: dict[str, Any] = dict(d.dados_extras or {})
    for col in d.__table__.columns:
        if col.name == "dados_extras":
            continue
        v = getattr(d, col.name)
        if v is None and col.name in out:
            continue  # valor fora do domínio da coluna, guardado nos extras
        if v is not None and hasattr(v, "is_finite"):
            v = float(v)
        elif isinstance(v, uuid.UUID):
            v = str(v)
        elif v is not None and hasattr(v, "isoformat"):
            v = v.isoformat()
        out[col.name] = v
    out["id"] = d.chave or str(d.id)
    out["cancelada"] = bool(d.cancelada)
    return out


def _salvar_despesa(db: Session, rede: str, chave: str, dados: dict[str, Any]) -> DespesaRede:
    d = _buscar_despesa(db, rede, chave)
    if d is None:
        d = DespesaRede(id=_uuid_despesa(rede, chave), rede_id=rede, chave=chave)
        db.add(d)
    extras: dict[str, Any] = {}
    for k, v in dados.items():
        if k in ("id", "rede", "rede_id", "chave", "criado_em", "atualizado_em"):
            continue
        if k in _DESPESA_DOMINIOS:
            if v in _DESPESA_DOMINIOS[k] or v is None:
                setattr(d, k, v)
            else:
                setattr(d, k, None)
                extras[k] = v
        elif k in _DESPESA_COLUNAS_TEXTO:
            setattr(d, k, str(v) if v is not None else None)
        elif k == "projeto_id":
            existe = v and db.query(Projeto.id).filter(Projeto.id == str(v)).first()
            d.projeto_id = str(v) if existe else None
            if v and not existe:
                extras[k] = v
        elif k == "repasse_id":
            rep = _buscar_repasse(db, rede, str(v)) if v else None
            d.repasse_id = rep.id if rep else None
            if v and not rep:
                extras[k] = v
        elif k == "valor":
            d.valor = v
        elif k == "exercicio":
            d.exercicio = int(v) if v not in (None, "") else None
        elif k == "data_despesa":
            d.data_despesa = _data_ou_none(v)
        elif k in ("cancelada", "declaracao_ausencia_parentesco", "vedacao_verificada"):
            setattr(d, k, v is True)
        else:
            extras[k] = v
    d.dados_extras = json.loads(json.dumps(extras, default=str)) or None
    if d.declaracao_ausencia_parentesco is None:
        d.declaracao_ausencia_parentesco = False
    return d


def listar_despesas(db: Session, rede: str, orcamento_id: str | None = None) -> list[dict]:
    q = db.query(DespesaRede).filter(DespesaRede.rede_id == rede)
    if orcamento_id is not None:
        q = q.filter(DespesaRede.orcamento_id == orcamento_id)
    return [_despesa_para_dict(d) for d in q.all()]


def _obter_doc(db: Session, rede: str, colecao: str, doc_id: str) -> dict[str, Any] | None:
    if colecao == "repasses":
        r = _buscar_repasse(db, rede, doc_id)
        return _repasse_para_dict(r) if r else None
    if colecao == "orcamento":
        o = db.query(Orcamento).filter(Orcamento.rede_id == rede, Orcamento.id == doc_id).first()
        return _linha_orcamento_para_dict(o) if o else None
    if colecao == "despesas":
        d = _buscar_despesa(db, rede, doc_id)
        return _despesa_para_dict(d) if d else None
    raise ValueError(f"Coleção sem armazenamento: {colecao}")


def _upsert_doc(db: Session, rede: str, colecao: str, doc_id: str, dados: dict):
    if colecao == "repasses":
        _salvar_repasse(db, rede, doc_id, dados)
        return
    if colecao == "orcamento":
        o = db.query(Orcamento).filter(Orcamento.rede_id == rede, Orcamento.id == doc_id).first()
        if o is None:
            raise HTTPException(404, f"Linha orçamentária {doc_id} não existe.")
        colunas = {c.name for c in Orcamento.__table__.columns}
        for k, v in dados.items():
            if k in colunas and k not in ("id", "rede_id", "criado_em", "atualizado_em"):
                setattr(o, k, v)
        return
    if colecao == "despesas":
        _salvar_despesa(db, rede, doc_id, dados)
        return
    raise ValueError(f"Coleção sem armazenamento: {colecao}")


def _listar_despesas_da_linha(db: Session, rede: str, orcamento_id: str) -> list[dict]:
    return listar_despesas(db, rede, orcamento_id)


def sanitizar_chave(texto: str | None) -> str:
    """Gera identificador canônico sem acentos ou caracteres especiais."""
    if not texto:
        return "geral"
    limpo = re.sub(r"[^\w\-]", "_", str(texto).strip().lower())
    return limpo or "geral"


def gerar_id_orcamento(dados: OrcamentoCreate) -> str:
    """
    Gera o ID canônico da linha orçamentária conforme convenção do SCHEMA.md:
    exercicio__fonte__nivel__rubrica__escopo__nome[__ies]
    """
    if dados.id:
        return dados.id

    partes = [
        str(dados.exercicio),
        sanitizar_chave(dados.fonte),
        sanitizar_chave(dados.nivel or "rede"),
        sanitizar_chave(dados.rubrica),
        sanitizar_chave(dados.tema_id or dados.tema or dados.projeto_id or dados.ies or "geral"),
    ]
    if dados.ies and dados.ies != (dados.tema_id or dados.tema):
        partes.append(sanitizar_chave(dados.ies))

    return "__".join(partes)


def listar_orcamentos(
    db: Session,
    rede_id: str,
    exercicio: int | None = None,
    rubrica: str | None = None,
    escopo: str | None = None,
    ies: str | None = None,
    tema: str | None = None,
    tema_id: str | None = None,
    ano: int | None = None,
) -> list[Orcamento]:
    """Lista linhas orçamentárias aplicando filtros opcionais."""
    query = db.query(Orcamento).filter(Orcamento.rede_id == rede_id)

    if rubrica:
        query = query.filter(Orcamento.rubrica == rubrica)
    if escopo:
        nivel_filtro = "comite_gestor" if escopo == "ies" else escopo
        query = query.filter(Orcamento.nivel == nivel_filtro)
    query = aplicar_filtros_cruzados(
        query,
        db,
        rede_id,
        Orcamento,
        ies=ies,
        tema_id=tema_id or tema,
        ano=ano if ano is not None else exercicio,
    )

    return query.order_by(Orcamento.exercicio.desc(), Orcamento.rubrica.asc()).all()


def obter_orcamento(db: Session, rede_id: str, orcamento_id: str) -> Orcamento:
    """Recupera uma linha orçamentária específica ou lança 404."""
    orcamento = (
        db.query(Orcamento)
        .filter(
            Orcamento.rede_id == rede_id,
            Orcamento.id == orcamento_id,
        )
        .first()
    )

    if not orcamento:
        raise HTTPException(
            status_code=404,
            detail=f"Linha orçamentária '{orcamento_id}' não encontrada na rede '{rede_id}'.",
        )
    return orcamento


def exigir_instituicao_coordenadora(db: Session, user: dict | None, rede_id: str):
    """
    Valida se o usuário pertence à Instituição Coordenadora da rede ou é administrador da plataforma.
    Conforme o Edital CAPES, apenas a Instituição Coordenadora pode alocar ou alterar orçamento
    nos níveis de Tema e Projeto.
    """
    if not user:
        raise HTTPException(status_code=401, detail="Usuário não autenticado.")

    # 1. Administrador global da plataforma tem acesso irrestrito
    if user.get("plataforma") or user.get("is_admin") or user.get("admin"):
        return

    email = user.get("email")
    if not email:
        raise HTTPException(
            status_code=401, detail="Identificação de e-mail não encontrada na sessão."
        )

    # 2. Usuários com prerrogativa executiva ou comitê administrativo no token
    papel_token = str(user.get("papel") or user.get("role") or "").strip().lower()
    if papel_token in ("coordenador_geral", "comite_administrativo", "gestor", "admin"):
        return

    # 3. Identifica a IES Coordenadora da rede
    row_rede = db.execute(
        sa_text("SELECT ies_coordenadora FROM redes WHERE id = :r"),
        {"r": rede_id},
    ).fetchone()
    ies_coord = row_rede[0] if row_rede and row_rede[0] else None

    if not ies_coord:
        row_diag = db.execute(
            sa_text(
                "SELECT ies FROM diagnostico_ies WHERE rede_id = :r AND (is_coordenadora = TRUE OR LOWER(papel) = 'coordenadora') LIMIT 1"
            ),
            {"r": rede_id},
        ).fetchone()
        ies_coord = row_diag[0] if row_diag and row_diag[0] else None

    # Se a IES informada no token coincide com a IES coordenadora
    ies_token = (user.get("ies") or user.get("ies_origem") or "").strip().upper()
    if ies_coord and ies_token and ies_token == ies_coord.strip().upper():
        return

    # 4. Identifica o vínculo do usuário na rede
    membro = db.execute(
        sa_text(
            "SELECT ies_origem, papel, ativo FROM membros_rede "
            "WHERE rede_id = LOWER(:r) AND email = LOWER(:email)"
        ),
        {"r": rede_id, "email": email},
    ).fetchone()

    if not membro:
        # Se a IES coordenadora ainda não foi cadastrada na rede (onboarding inicial), permite continuar
        if not ies_coord:
            return
        raise HTTPException(
            status_code=403,
            detail=f"Usuário '{email}' não está cadastrado como membro da rede '{rede_id}'.",
        )

    ies_usuario = (membro[0] or "").strip().upper()
    papel_usuario = (membro[1] or "").strip().lower()
    ativo = membro[2] is not False

    if not ativo:
        raise HTTPException(status_code=403, detail="Usuário desativado na rede.")

    # Gestores gerais ou comitê administrativo da rede possuem prerrogativa executiva
    if papel_usuario in ("coordenador_geral", "comite_administrativo", "gestor"):
        return

    if ies_coord and ies_usuario and ies_usuario == ies_coord.strip().upper():
        return

    if not ies_coord:
        return

    raise HTTPException(
        status_code=403,
        detail=(
            f"Acesso negado: apenas a Instituição Coordenadora ({ies_coord or 'definida no Edital'}) "
            "tem autorização para salvar ou alterar orçamento nos níveis de Tema e Projeto."
        ),
    )


def criar_orcamento(
    db: Session,
    rede_id: str,
    dados: OrcamentoCreate,
    user: dict | None = None,
) -> Orcamento:
    """Cria ou atualiza (upsert) uma linha orçamentária mantendo a estabilidade da chave."""
    # Garante integridade referencial com redes
    db.execute(
        sa_text("""
            INSERT INTO redes (id, nome, ativa)
            VALUES (:r, :r, TRUE)
            ON CONFLICT (id) DO NOTHING
        """),
        {"r": rede_id},
    )

    ex = dados.exercicio

    # Resolução dos 3 níveis mutuamente exclusivos:
    # Nível 3: Projeto
    # Nível 2: Tema
    # Nível 1: Instituição (Comitê Gestor)
    proj_id = dados.projeto_id
    t_id = dados.tema_id or dados.tema
    inst_id = dados.instituicao_id or dados.ies
    t_nome: str | None = None

    if dados.nivel == "projeto" or proj_id:
        t_id = None
        inst_id = None
        nivel_efetivo = "projeto"
    elif dados.nivel == "tema" or t_id:
        from app.services.filtros_service import resolver_tema

        proj_id = None
        inst_id = None
        nivel_efetivo = "tema"
        tema_obj = resolver_tema(db, rede_id, t_id, obrigatorio=True)
        t_id = tema_obj.id
        t_nome = tema_obj.nome
    else:
        inst_id = inst_id or "comite_gestor"
        t_id = None
        proj_id = None
        nivel_efetivo = "comite_gestor"

    # Validação de permissões: apenas a Instituição Coordenadora salva orçamento nos níveis Tema e Projeto
    if nivel_efetivo in ("tema", "projeto") and user is not None:
        exigir_instituicao_coordenadora(db=db, user=user, rede_id=rede_id)

    doc_id = gerar_id_orcamento(dados)
    ies_val = dados.ies or inst_id

    orcamento = (
        db.query(Orcamento)
        .filter(
            Orcamento.rede_id == rede_id,
            Orcamento.id == doc_id,
        )
        .first()
    )

    auto_num = (dados.autorizacao_previa_capes_numero or "").strip() or None
    permitir_rem = bool(dados.permitir_remanejamento)

    if not orcamento:
        orcamento = Orcamento(
            id=doc_id,
            rede_id=rede_id,
            exercicio=ex,
            rubrica=dados.rubrica,
            fonte=dados.fonte or "capes",
            fonte_nome=dados.fonte_nome or "",
            coordenador=dados.coordenador,
            papel=dados.papel,
            aprovado=dados.aprovado or 0.0,
            executado=dados.executado or 0.0,
            devolvido=dados.devolvido or 0.0,
            solicitado=dados.solicitado or 0.0,
            # 4.1 C.3: o Reservado nasce zerado e só o fluxo dos pedidos o move.
            valor_empenhado=0.0,
            instrumento_repasse=dados.instrumento_repasse,
            natureza_despesa=dados.natureza_despesa,
            nivel=nivel_efetivo,
            instituicao_id=inst_id,
            tema_id=t_id,
            projeto_id=proj_id,
            tema=t_nome,
            ies=ies_val,
            tipo_recurso_auxpe=dados.tipo_recurso_auxpe,
            vedacao_verificada=bool(dados.vedacao_verificada),
            permitir_remanejamento=permitir_rem,
            autorizacao_previa_capes_numero=auto_num,
            autorizacao_previa_capes_data=dados.autorizacao_previa_capes_data,
            arquivo_autorizacao_id=dados.arquivo_autorizacao_id,
            arquivo_id=dados.arquivo_id,
            **(
                {"missao_parametros": dados.missao_parametros}
                if dados.missao_parametros is not None
                else {}
            ),
        )
        db.add(orcamento)
    else:
        # Atualização idempotente dos valores
        orcamento.exercicio = ex
        orcamento.aprovado = dados.aprovado or 0.0
        orcamento.executado = dados.executado or 0.0
        orcamento.devolvido = dados.devolvido or 0.0
        orcamento.solicitado = dados.solicitado or 0.0
        orcamento.nivel = nivel_efetivo
        orcamento.instituicao_id = inst_id
        orcamento.tema_id = t_id
        orcamento.projeto_id = proj_id
        orcamento.tema = t_nome
        if dados.tipo_recurso_auxpe:
            orcamento.tipo_recurso_auxpe = dados.tipo_recurso_auxpe
        orcamento.vedacao_verificada = bool(dados.vedacao_verificada)
        orcamento.permitir_remanejamento = permitir_rem
        if auto_num is not None:
            orcamento.autorizacao_previa_capes_numero = auto_num
        if dados.autorizacao_previa_capes_data is not None:
            orcamento.autorizacao_previa_capes_data = dados.autorizacao_previa_capes_data
        if dados.arquivo_autorizacao_id is not None:
            orcamento.arquivo_autorizacao_id = dados.arquivo_autorizacao_id
        if dados.arquivo_id is not None:
            orcamento.arquivo_id = dados.arquivo_id
        if ies_val:
            orcamento.ies = ies_val
        if dados.fonte_nome:
            orcamento.fonte_nome = dados.fonte_nome
        if dados.instrumento_repasse:
            orcamento.instrumento_repasse = dados.instrumento_repasse
        if dados.missao_parametros:
            orcamento.missao_parametros = dados.missao_parametros

    db.commit()
    db.refresh(orcamento)
    return orcamento


def atualizar_orcamento(
    db: Session,
    rede_id: str,
    orcamento_id: str,
    dados: OrcamentoUpdate,
    user: dict | None = None,
) -> Orcamento:
    """Aplica atualizações parciais nos campos de uma linha orçamentária existente."""
    orcamento = obter_orcamento(db, rede_id, orcamento_id)

    nivel_efetivo = dados.nivel or orcamento.nivel
    if not nivel_efetivo:
        if dados.projeto_id or orcamento.projeto_id:
            nivel_efetivo = "projeto"
        elif dados.tema_id or dados.tema or orcamento.tema_id or orcamento.tema:
            nivel_efetivo = "tema"
        else:
            nivel_efetivo = "comite_gestor"

    if nivel_efetivo in ("tema", "projeto") and user is not None:
        exigir_instituicao_coordenadora(db=db, user=user, rede_id=rede_id)

    update_dict = dados.model_dump(exclude_unset=True)
    # 4.1 C.3: o Reservado é movido só pelo fluxo dos pedidos (`reserva_orcamentaria`).
    update_dict.pop("valor_empenhado", None)
    rubrica_final = update_dict.get("rubrica") or orcamento.rubrica
    permitir_final = update_dict.get("permitir_remanejamento", orcamento.permitir_remanejamento)
    if "autorizacao_previa_capes_numero" in update_dict:
        update_dict["autorizacao_previa_capes_numero"] = (
            update_dict["autorizacao_previa_capes_numero"] or ""
        ).strip() or None
    autorizacao_final = update_dict.get(
        "autorizacao_previa_capes_numero", orcamento.autorizacao_previa_capes_numero
    )
    if permitir_final:
        if rubrica_final != "manutencao_projetos":
            raise HTTPException(
                422,
                "Remanejamento interno só é permitido na rubrica `Manutenção de projetos`, dentro do "
                "mesmo exercício e com autorização prévia da CAPES (4.1 C.4).",
            )
        if not str(autorizacao_final or "").strip():
            raise HTTPException(
                422,
                "Remanejamento interno exige o Nº da Autorização Prévia da CAPES (4.1 C.4).",
            )

    if any(k in update_dict for k in ("instituicao_id", "tema_id", "projeto_id", "nivel")):
        proj = update_dict.get(
            "projeto_id", orcamento.projeto_id if nivel_efetivo == "projeto" else None
        )
        tema = update_dict.get("tema_id", orcamento.tema_id if nivel_efetivo == "tema" else None)
        inst = update_dict.get(
            "instituicao_id", orcamento.instituicao_id if nivel_efetivo == "comite_gestor" else None
        )

        if nivel_efetivo == "projeto":
            update_dict["projeto_id"] = proj
            update_dict["tema_id"] = None
            update_dict["tema"] = None
            update_dict["instituicao_id"] = None
        elif nivel_efetivo == "tema":
            from app.services.filtros_service import resolver_tema

            tema_obj = resolver_tema(db, rede_id, tema, obrigatorio=True)
            update_dict["tema_id"] = tema_obj.id
            update_dict["tema"] = tema_obj.nome
            update_dict["projeto_id"] = None
            update_dict["instituicao_id"] = None
        else:
            update_dict["instituicao_id"] = inst or "comite_gestor"
            update_dict["ies"] = update_dict["instituicao_id"]
            update_dict["tema_id"] = None
            update_dict["tema"] = None
            update_dict["projeto_id"] = None

    for campo, valor in update_dict.items():
        if hasattr(orcamento, campo):
            setattr(orcamento, campo, valor)

    db.commit()
    db.refresh(orcamento)
    return orcamento


def exigir_linha_excluivel(db: Session, rede_id: str, orcamento: Orcamento) -> None:
    """Bloqueia (HTTP 409) a exclusão de linha com reservado/executado/devolvido ou vínculos.

    As FKs de pedidos, devoluções e ocorrências são `SET NULL`: apagar a linha orfanaria
    reservas, GRUs e estornos; `despesas` (RESTRICT) viraria erro 500.
    """
    from app.services.reserva_orcamentaria import saldo_da_linha

    saldo = saldo_da_linha(orcamento)
    motivos = [
        f"{rotulo} R$ {valor:.2f}"
        for rotulo, valor in (
            ("reservado", saldo["reservado"]),
            ("executado", saldo["executado"]),
            ("devolvido", saldo["devolvido_saldo_nao_executado"]),
        )
        if valor > 0
    ]
    oid = str(orcamento.id)
    for rotulo, modelo in (
        ("pedidos", Pedido),
        ("despesas", DespesaRede),
        ("devoluções", Devolucao),
        ("ocorrências", OcorrenciaBolsa),
    ):
        if (
            db.query(modelo.id)
            .filter(modelo.rede_id == rede_id, modelo.orcamento_id == oid)
            .first()
        ):
            motivos.append(f"{rotulo} vinculados")
    if motivos:
        raise HTTPException(
            status_code=409,
            detail=(
                "Linha orçamentária não pode ser excluída (" + "; ".join(motivos) + "). "
                "Zere/estorne a movimentação ou cancele os vínculos com justificativa."
            ),
        )


def deletar_orcamento(
    db: Session,
    rede_id: str,
    orcamento_id: str,
    user: dict | None = None,
) -> bool:
    """Exclui uma linha orçamentária sem movimentação (4.3 / 4.1 C.3); com movimentação → 409."""
    orcamento = obter_orcamento(db, rede_id, orcamento_id)
    if orcamento.nivel in ("tema", "projeto") and user is not None:
        exigir_instituicao_coordenadora(db=db, user=user, rede_id=rede_id)
    exigir_linha_excluivel(db, rede_id, orcamento)
    db.delete(orcamento)
    db.commit()
    return True


def obter_resumo_financeiro(
    db: Session,
    rede_id: str,
    exercicio: int | None = None,
    ies: str | None = None,
    tema_id: str | None = None,
    ano: int | None = None,
) -> OrcamentoResumo:
    """Calcula a soma de orçamentos, execução, saldos e detalhamento por rubrica."""
    orcamentos = listar_orcamentos(
        db, rede_id, exercicio=exercicio, ies=ies, tema_id=tema_id, ano=ano
    )

    total_solicitado = 0.0
    total_aprovado = 0.0
    total_empenhado = 0.0
    total_executado = 0.0
    total_devolvido_orc = 0.0
    total_comite_gestor = 0.0
    total_temas_projetos = 0.0
    total_capes = 0.0
    total_fap_orc = 0.0

    por_rubrica: dict[str, dict[str, float]] = {}
    por_exercicio: dict[str, dict[str, float]] = {}
    por_ies: dict[str, dict[str, float]] = {}

    for o in orcamentos:
        sol = float(o.solicitado or 0.0)
        apr = float(o.aprovado or 0.0)
        emp = float(o.valor_empenhado or 0.0)
        exe = float(o.executado or 0.0)
        dev = float(getattr(o, "devolvido", 0.0) or 0.0)

        total_solicitado += sol
        total_aprovado += apr
        total_empenhado += emp
        total_executado += exe
        total_devolvido_orc += dev

        fonte_norm = (getattr(o, "fonte", None) or "capes").strip().lower()
        if fonte_norm in ("fap", "fapeg"):
            total_fap_orc += apr
        elif fonte_norm == "capes":
            total_capes += apr

        if (o.nivel or "") == "comite_gestor":
            total_comite_gestor += apr
        else:
            total_temas_projetos += apr

        ies_chave = o.ies or o.instituicao_id
        if ies_chave and ies_chave not in ("geral", "comite_gestor"):
            if ies_chave not in por_ies:
                por_ies[ies_chave] = {"aprovado": 0.0, "executado": 0.0, "empenhado": 0.0}
            por_ies[ies_chave]["aprovado"] += apr
            por_ies[ies_chave]["executado"] += exe
            por_ies[ies_chave]["empenhado"] += emp

        # Agrupamento por rubrica
        rub = o.rubrica or "outros"
        if rub not in por_rubrica:
            por_rubrica[rub] = {"aprovado": 0.0, "executado": 0.0, "empenhado": 0.0}
        por_rubrica[rub]["aprovado"] += apr
        por_rubrica[rub]["executado"] += exe
        por_rubrica[rub]["empenhado"] += emp

        # Agrupamento por exercício
        ex = str(o.exercicio)
        if ex not in por_exercicio:
            por_exercicio[ex] = {"aprovado": 0.0, "executado": 0.0, "empenhado": 0.0}
        por_exercicio[ex]["aprovado"] += apr
        por_exercicio[ex]["executado"] += exe
        por_exercicio[ex]["empenhado"] += emp

    # Devoluções registradas na tabela canônica `devolucoes` (FIN-008)
    dev_query = db.query(Devolucao).filter(Devolucao.rede_id == rede_id)
    ex_filtro = exercicio if exercicio is not None else ano
    if ex_filtro is not None:
        dev_query = dev_query.filter(Devolucao.exercicio == ex_filtro)
    if ies and ies.strip() and ies.strip().lower() not in ("todos", "todas"):
        dev_query = dev_query.filter(Devolucao.ies == ies.strip())
    tema_filtro_obj = None
    tema_filtro_ativo = bool(
        tema_id and str(tema_id).strip() and str(tema_id).strip().lower() not in ("todos", "todas")
    )
    if tema_filtro_ativo:
        from app.services.filtros_service import buscar_tema_por_ref

        tema_filtro_obj = buscar_tema_por_ref(db, rede_id, tema_id)
    if tema_filtro_ativo:
        if tema_filtro_obj:
            dev_query = dev_query.filter(Devolucao.tema_id == tema_filtro_obj.id)
        else:
            dev_query = dev_query.filter(False)
    dev_registros = dev_query.all()
    total_devolvido_tabela = sum(float(getattr(d, "valor", 0.0) or 0.0) for d in dev_registros)
    total_devolvido = total_devolvido_tabela if total_devolvido_tabela > 0 else total_devolvido_orc
    # 4.1 C.3: só a devolução de SALDO NÃO EXECUTADO abate o saldo. Devolução de valor já
    # executado (glosa) já está em `Executado` e não pode ser abatida em dobro.
    if total_devolvido_tabela > 0:
        total_devolvido_saldo = sum(
            float(getattr(d, "valor", 0.0) or 0.0)
            for d in dev_registros
            if (getattr(d, "natureza", None) or NATUREZA_DEVOLUCAO_SALDO)
            == NATUREZA_DEVOLUCAO_SALDO
        )
    else:
        total_devolvido_saldo = total_devolvido_orc

    # Aportes FAP da tabela `faps` (FIN-011)
    fap_query = db.query(Fap).filter(Fap.rede_id == rede_id)
    if ex_filtro is not None:
        fap_query = fap_query.filter(Fap.exercicio == ex_filtro)
    if ies and ies.strip() and ies.strip().lower() not in ("todos", "todas"):
        fap_query = fap_query.filter(Fap.ies_beneficiaria == ies.strip())
    if tema_filtro_ativo:
        if tema_filtro_obj:
            fap_query = fap_query.filter(Fap.tema_id == tema_filtro_obj.id)
        else:
            fap_query = fap_query.filter(False)
    fap_registros = fap_query.all()
    total_fap = total_fap_orc + sum(
        float(getattr(f, "valor_repassado", None) or getattr(f, "valor_estimado", 0.0) or 0.0)
        for f in fap_registros
    )

    # 4.1 C.3: Saldo = Aprovado − Reservado − Executado − Devolvido à CAPES (saldo não executado).
    # A devolução via GRU não recompõe o saldo (o recurso retornou à União).
    saldo_remanescente = total_aprovado - total_empenhado - total_executado - total_devolvido_saldo
    percentual_executado = (total_executado / total_aprovado * 100) if total_aprovado > 0 else 0.0

    # Índice de equidade ponderado pelo número de PPGs por IES (FIN-009), default None
    ppgs_por_ies: dict[str, set[str]] = {}
    try:
        rows_ppg = db.query(TemaPpg).filter(TemaPpg.rede_id == rede_id).all()
        for row in rows_ppg:
            ies_sigla = (getattr(row, "ies", None) or "").strip().upper()
            cod_ppg = (getattr(row, "codigo_ppg", None) or "").strip()
            if ies_sigla and cod_ppg:
                ppgs_por_ies.setdefault(ies_sigla, set()).add(cod_ppg)
    except Exception:
        ppgs_por_ies = {}

    ies_ativas = [(k, v["aprovado"]) for k, v in por_ies.items() if v["aprovado"] > 0]
    if len(ies_ativas) > 1:
        pesos = [max(len(ppgs_por_ies.get(k.strip().upper(), set())), 1) for k, _ in ies_ativas]
        total_pesos = sum(pesos)
        total_apr_ies = sum(apr for _, apr in ies_ativas)
        media_por_ppg = total_apr_ies / total_pesos if total_pesos > 0 else 0.0
        if media_por_ppg > 0:
            desvio_ponderado = (
                sum(
                    p * abs((apr / p) - media_por_ppg)
                    for (_, apr), p in zip(ies_ativas, pesos, strict=False)
                )
                / total_pesos
            )
            indice_equidade_ies: float | None = round(
                max(0.0, 100.0 - (desvio_ponderado / media_por_ppg * 100.0)), 2
            )
        else:
            indice_equidade_ies = None
    else:
        indice_equidade_ies = None

    params_teto = (
        db.query(RedeParametrosOrcamentarios)
        .filter(RedeParametrosOrcamentarios.rede_id == rede_id)
        .first()
    )
    if params_teto:
        calc_teto = calcular_teto_por_porte(
            params_teto.porte_agregado_ppgs or 0, params_teto.qtd_ies or 0
        )
        porte_agregado = int(calc_teto["porte_agregado_limitado"])
        teto_anual_rede = float(params_teto.teto_anual or calc_teto["teto_anual"])
        teto_total_rede = float(params_teto.teto_total_4_anos or calc_teto["teto_total_4_anos"])
    else:
        porte_agregado = 0
        teto_anual_rede = 0.0
        teto_total_rede = 0.0

    percentual_teto_utilizado = (
        round((total_aprovado / teto_total_rede) * 100.0, 2)
        if teto_total_rede > 0 and total_aprovado > 0
        else 0.0
    )

    return OrcamentoResumo(
        total_solicitado=round(total_solicitado, 2),
        total_aprovado=round(total_aprovado, 2),
        total_empenhado=round(total_empenhado, 2),
        total_executado=round(total_executado, 2),
        total_devolvido=round(total_devolvido, 2),
        total_devolvido_saldo_nao_executado=round(total_devolvido_saldo, 2),
        saldo_remanescente=round(saldo_remanescente, 2),
        percentual_executado=round(percentual_executado, 1),
        por_rubrica=por_rubrica,
        por_exercicio=por_exercicio,
        total_comite_gestor=round(total_comite_gestor, 2),
        total_temas_projetos=round(total_temas_projetos, 2),
        total_fap=round(total_fap, 2),
        total_capes=round(total_capes, 2),
        porte_agregado=porte_agregado,
        teto_anual_rede=teto_anual_rede,
        teto_total_rede=teto_total_rede,
        percentual_teto_utilizado=percentual_teto_utilizado,
        por_ies=por_ies,
        indice_equidade_ies=indice_equidade_ies,
    )


# ══════════════════════════════════════════════════════════════════
# registrarRepasse — AUXPE/TED com vigência, parcelas, cronograma
# ══════════════════════════════════════════════════════════════════


def _exigir_recursos_nao_suspensos(db: Session, rede: str) -> None:
    """MET-12 (Edital 25.3): Bloqueia movimentação financeira quando há marco com suspensão ativa."""
    from app.models.governanca import MarcoGovernanca

    suspenso = (
        db.query(MarcoGovernanca)
        .filter(
            MarcoGovernanca.rede_id == rede,
            MarcoGovernanca.liberacao_recursos_suspensa.is_(True),
            MarcoGovernanca.status_entrega != "APROVADA_CAPES",
        )
        .first()
    )
    if suspenso:
        raise HTTPException(
            status_code=422,
            detail=(
                f"Liberação de recursos suspensa pelo marco '{suspenso.tipo_marco}' "
                "(Edital 25.3 / MET-12)."
            ),
        )


def registrar_repasse(db: Session, rede: str, payload: dict, user: dict) -> dict[str, Any]:
    exigir_pode_gerir_rede(db, user, rede)
    _exigir_recursos_nao_suspensos(db, rede)

    tipo = _exigir_um_de(payload.get("tipo_instrumento"), TIPOS_INSTRUMENTO, "tipo_instrumento")
    processo = _exigir_texto(payload.get("numero_processo"), "numero_processo")
    if tipo != "convenio" and not RE_PROCESSO_SEI.match(processo):
        raise HTTPException(
            400, f'numero_processo deve seguir 99999.999999/9999-99 (recebido: "{processo}").'
        )
    if tipo == "auxpe" and not str(payload.get("numero_auxpe") or "").strip():
        raise HTTPException(400, "AUXPE exige numero_auxpe — é a chave da prestação no SIPREC.")

    vig = payload.get("vigencia") or {}
    inicio = _exigir_data(vig.get("inicio"), "vigencia.inicio")
    fim = _exigir_data(vig.get("fim"), "vigencia.fim")
    if inicio > fim:
        raise HTTPException(400, f"vigencia.inicio ({inicio}) é posterior a vigencia.fim ({fim}).")

    prazo = _exigir_data(payload.get("prazo_prestacao_contas"), "prazo_prestacao_contas")
    if prazo < inicio:
        raise HTTPException(
            400, f"prazo_prestacao_contas ({prazo}) é anterior ao início da vigência ({inicio})."
        )

    total = _valor_opcional(payload.get("valor_total"), "valor_total")

    parcelas_in = payload.get("parcelas") or []
    parcelas: list[dict] = []
    vistos: set = set()
    soma_parcelas = 0.0
    for i, item in enumerate(parcelas_in):
        numero = int(item.get("numero", 0))
        if numero <= 0:
            raise HTTPException(400, f"parcelas[{i}].numero deve ser inteiro positivo.")
        if numero in vistos:
            raise HTTPException(400, f"parcelas[{i}]: numero {numero} repetido.")
        vistos.add(numero)
        valor = _exigir_valor(item.get("valor"), f"parcelas[{i}].valor")
        soma_parcelas += valor
        p: dict[str, Any] = {
            "numero": numero,
            "valor": valor,
            "liberada": bool(item.get("liberada")),
        }
        if item.get("data_recebimento"):
            p["data_recebimento"] = _exigir_data(
                item["data_recebimento"], f"parcelas[{i}].data_recebimento"
            )
        if item.get("extrato_bancario_parcial"):
            p["extrato_bancario_parcial"] = item["extrato_bancario_parcial"]
        if item.get("relatorio_execucao"):
            p["relatorio_execucao"] = item["relatorio_execucao"]
        parcelas.append(p)

    if total is not None and parcelas and abs(arredondar(soma_parcelas) - total) > 0.01:
        raise HTTPException(
            400,
            f"A soma das parcelas ({arredondar(soma_parcelas)}) não fecha com valor_total ({total}).",
        )

    cronograma_in = payload.get("cronograma_desembolso") or []
    cronograma: list[dict] = []
    anos_vistos: set = set()
    ano_inicio = int(inicio[:4])
    ano_fim = int(fim[:4])
    for i, item in enumerate(cronograma_in):
        ex = _exigir_exercicio(item.get("exercicio"))
        if ex in anos_vistos:
            raise HTTPException(400, f"cronograma_desembolso[{i}]: exercicio {ex} repetido.")
        anos_vistos.add(ex)
        if ex < ano_inicio or ex > ano_fim:
            raise HTTPException(
                400,
                f"cronograma_desembolso[{i}]: exercicio {ex} está fora da vigência ({inicio} a {fim}).",
            )
        c: dict[str, Any] = {
            "exercicio": ex,
            "valor": _exigir_valor(item.get("valor"), f"cronograma_desembolso[{i}].valor"),
        }
        if isinstance(item.get("quantidade_dias"), int | float):
            c["quantidade_dias"] = int(item["quantidade_dias"])
        cronograma.append(c)

    doc_id = slug(processo) or slug(payload.get("numero_auxpe"))
    existente = _obter_doc(db, rede, "repasses", doc_id)

    dados: dict[str, Any] = {
        "tipo_instrumento": tipo,
        "numero_processo": processo,
        "numero_auxpe": str(payload.get("numero_auxpe") or "").strip() or None,
        "ies": str(payload.get("ies") or "").strip() or None,
        "projeto_id": str(payload.get("projeto_id") or "").strip() or None,
        "fonte": _exigir_um_de(payload.get("fonte"), FONTES, "fonte")
        if payload.get("fonte")
        else "capes",
        "valor_total": total,
        "vigencia": {"inicio": inicio, "fim": fim},
        "prazo_prestacao_contas": prazo,
        "parcelas": parcelas,
        "cronograma_desembolso": cronograma,
        "situacao": str(payload.get("situacao") or "").strip() or "em_execucao",
        "anexos_formalizacao": payload.get("anexos_formalizacao") or [],
        "atualizado_em": datetime.now(UTC).isoformat(),
        "atualizado_por": user.get("sub") or user.get("email"),
    }

    criado = existente is None
    if criado:
        dados["criado_em"] = datetime.now(UTC).isoformat()
        dados["criado_por"] = user.get("sub") or user.get("email")
        dados["historico"] = [
            _evento(user, "repasse_registrado", f"{tipo} {processo} · {inicio} a {fim}")
        ]
    else:
        vig_antes = existente.get("vigencia") or {}
        mudou_vigencia = vig_antes.get("inicio") != inicio or vig_antes.get("fim") != fim
        if mudou_vigencia and not str(payload.get("motivo") or "").strip():
            raise HTTPException(
                400,
                f"A vigência mudaria de ({vig_antes.get('inicio')} a {vig_antes.get('fim')}) para ({inicio} a {fim}). "
                "Reenvie com `motivo`: despesas já lançadas podem ficar fora da nova janela.",
            )
        historico = existente.get("historico") or []
        historico.append(
            _evento(
                user,
                "repasse_atualizado",
                (
                    f"vigência: {vig_antes.get('inicio')}..{vig_antes.get('fim')} → {inicio}..{fim}"
                    if mudou_vigencia
                    else "dados atualizados"
                )
                + (f" — {str(payload['motivo']).strip()}" if payload.get("motivo") else ""),
                {
                    "valores_anteriores": {
                        "vigencia": vig_antes,
                        "valor_total": existente.get("valor_total"),
                    }
                },
            )
        )
        dados["historico"] = historico
        dados["criado_em"] = existente.get("criado_em")
        dados["criado_por"] = existente.get("criado_por")

    _upsert_doc(db, rede, "repasses", doc_id, dados)
    db.commit()

    return {
        "ok": True,
        "rede": rede,
        "repasse_id": doc_id,
        "criado": criado,
        "vigencia": {"inicio": inicio, "fim": fim},
    }


# ══════════════════════════════════════════════════════════════════
# registrarDespesa — gasto realizado, validação completa
# ══════════════════════════════════════════════════════════════════


def _tem_arquivo_comprovante(val: Any) -> bool:
    if not val:
        return False
    if isinstance(val, str):
        return bool(val.strip())
    if isinstance(val, list):
        return any(bool(str(x).strip()) for x in val if x is not None)
    if isinstance(val, dict):
        return bool(str(val.get("arquivo_id") or val.get("arquivo") or val.get("id") or "").strip())
    return bool(str(val).strip())


def _apurar_pendencias(
    valor: float,
    subtipo: str,
    tipo_despesa: str,
    comprovante_viagem: Any,
    pesquisa_preco: Any,
    favorecido: dict,
    declaracao: bool | None,
) -> list[str]:
    pend: list[str] = []
    sub = slug(subtipo)
    tem_pesquisa = _tem_arquivo_comprovante(pesquisa_preco) or (
        isinstance(pesquisa_preco, dict)
        and bool(str(pesquisa_preco.get("justificativa") or "").strip())
    )
    if valor > LIMITE_PESQUISA_PRECO and sub != "diarias" and not tem_pesquisa:
        pend.append(
            f"pesquisa_preco: acima de R$ {LIMITE_PESQUISA_PRECO} exige documento ou justificativa"
        )
    if sub == "passagem" and not _tem_arquivo_comprovante(comprovante_viagem):
        pend.append("comprovante_viagem: passagem exige cartão de embarque ou bilhete")
    if favorecido.get("tipo_documento") == "cpf" and declaracao is not True:
        pend.append("declaracao_ausencia_parentesco: pessoa física exige a declaração")
    return pend


def exercicios_de_origem_do_repasse(repasse: dict[str, Any]) -> set[int]:
    """Exercícios cuja dotação o repasse descentralizou (cronograma; sem ele, o ano de início)."""
    anos: set[int] = set()
    for item in repasse.get("cronograma_desembolso") or []:
        try:
            anos.add(int(item.get("exercicio")))
        except (TypeError, ValueError, AttributeError):
            continue
    if not anos:
        inicio = str((repasse.get("vigencia") or {}).get("inicio") or "")
        if inicio[:4].isdigit():
            anos.add(int(inicio[:4]))
    return anos


def _exigir_exercicio_de_origem(
    orc: Orcamento, repasse: dict[str, Any], exercicio_informado: int, ano_gasto: int
) -> int:
    """4.1 C.4: devolve o exercício da despesa (o da linha) ou recusa a reatribuição de dotação."""
    if orc.exercicio is None:
        return exercicio_informado
    ex_linha = int(orc.exercicio)
    if ex_linha > ano_gasto:
        raise HTTPException(
            422,
            f"A despesa é de {ano_gasto} e a linha é do exercício {ex_linha}: dotação de exercício "
            "futuro não pode ser antecipada (vedação de remanejamento entre exercícios — "
            "FAQ item 24 / 4.1 C.4).",
        )
    origem = exercicios_de_origem_do_repasse(repasse)
    if origem and ex_linha not in origem:
        anos = ", ".join(str(a) for a in sorted(origem))
        raise HTTPException(
            422,
            f"O repasse descentralizou dotação do(s) exercício(s) {anos}, e a linha escolhida é de "
            f"{ex_linha}. Lance a despesa na linha do exercício que originou o repasse; reatribuir "
            "dotação a outro exercício é vedado, mesmo com autorização (4.1 C.4).",
        )
    return ex_linha


def _remanejamento_interno_autorizado(orc: Orcamento) -> bool:
    """4.1 C.4: alteração interna só em `Manutenção de projetos`, com autorização prévia da CAPES."""
    return bool(
        (orc.rubrica or "") == "manutencao_projetos"
        and getattr(orc, "permitir_remanejamento", False)
        and getattr(orc, "autorizacao_previa_capes_numero", None)
    )


_STATUS_PROJETO_INATIVOS = ("encerrado", "cancelado", "inativo")


def rede_possui_projetos_no_exercicio(
    db: Session, rede_id: str, exercicio: int | None = None
) -> bool:
    """True quando a rede possui ao menos um Projeto de Cooperação ativo no exercício (Seção 2.3)."""
    from datetime import date

    from sqlalchemy import extract, func, or_

    ano_ref = exercicio if exercicio is not None else date.today().year
    rede_norm = (rede_id or "").strip().lower()
    return (
        db.query(Projeto.id)
        .filter(
            func.lower(Projeto.rede_id) == rede_norm,
            or_(
                Projeto.status.is_(None),
                ~func.lower(Projeto.status).in_(_STATUS_PROJETO_INATIVOS),
            ),
            or_(
                Projeto.vigencia_inicio.is_(None),
                extract("year", Projeto.vigencia_inicio) <= ano_ref,
            ),
            or_(
                Projeto.vigencia_fim.is_(None),
                extract("year", Projeto.vigencia_fim) >= ano_ref,
            ),
        )
        .first()
        is not None
    )


def projetos_do_coordenador(db: Session, rede_id: str, ctx: dict[str, Any]) -> set[str]:
    """Retorna os IDs dos Projetos vinculados ao Coordenador de Projeto no contexto/cadastro."""
    from sqlalchemy import func

    from app.core.security import valores_escopo_do_papel
    from app.models import BeneficiarioRede

    ids = {
        pid for pid in valores_escopo_do_papel(ctx, "responsavel_plano_acao", "projeto_id") if pid
    }
    email = str(ctx.get("email") or "").strip().lower()
    if email:
        ben_ids = [
            bid
            for (bid,) in db.query(BeneficiarioRede.id)
            .filter(
                BeneficiarioRede.rede_id == rede_id,
                func.lower(BeneficiarioRede.email) == email,
            )
            .all()
        ]
        if ben_ids:
            for (pid,) in (
                db.query(Projeto.id)
                .filter(
                    Projeto.rede_id == rede_id,
                    Projeto.coordenador_beneficiario_id.in_(ben_ids),
                )
                .all()
            ):
                if pid:
                    ids.add(str(pid))
    return ids


def validar_custeio_projeto_coordenador(
    db: Session,
    rede_id: str,
    projeto_id: str,
    rubrica: str,
    exercicio: int | None,
    valor: float,
    excluir_pedido_id: Any = None,
) -> dict[str, Any]:
    """Valida que o custeio solicitado pelo Coordenador de Projeto respeita o saldo do seu Projeto."""
    from app.services import reserva_orcamentaria

    rub_norm = reserva_orcamentaria.normalizar_rubrica(rubrica)
    q = db.query(Orcamento).filter(
        Orcamento.rede_id == rede_id,
        Orcamento.projeto_id == str(projeto_id).strip(),
        Orcamento.rubrica == rub_norm,
    )
    if exercicio is not None:
        q = q.filter(Orcamento.exercicio == exercicio)
    linhas = q.all()
    if not linhas:
        raise HTTPException(
            status_code=422,
            detail=(
                "Não há linha orçamentária cadastrada para o seu Projeto nesta rubrica "
                f"({rub_norm or '?'}) e exercício ({exercicio or '?'})."
            ),
        )
    disponivel_total = sum(reserva_orcamentaria.saldo_da_linha(o)["disponivel"] for o in linhas)
    if excluir_pedido_id:
        for o in linhas:
            disponivel_total += reserva_orcamentaria.reserva_propria(
                db, rede_id, excluir_pedido_id, o.id
            )
    if valor > disponivel_total + 0.005:
        raise HTTPException(
            status_code=422,
            detail=(
                f"Valor solicitado (R$ {valor:.2f}) excede o saldo disponível do seu Projeto "
                f"(R$ {disponivel_total:.2f}) nesta rubrica e exercício."
            ),
        )
    return {"disponivel": round(disponivel_total, 2), "orcamento_ids": [o.id for o in linhas]}


def _emails_do_documento(db: Session, rede: str, doc: str) -> tuple[set[str], set[str]]:
    """(emails de membros ativos, emails de qualquer membro/beneficiário) cujo CPF == `doc`."""
    from app.core.security import gerar_hash_cpf
    from app.models import BeneficiarioRede, MembroRede

    h = gerar_hash_cpf(doc)
    if not h:
        return set(), set()
    ativos: set[str] = set()
    todos: set[str] = set()
    for email, ativo in (
        db.query(MembroRede.email, MembroRede.ativo)
        .filter(MembroRede.rede_id == rede, MembroRede.cpf_hash == h)
        .all()
    ):
        if email:
            todos.add(email.strip().lower())
            if ativo:
                ativos.add(email.strip().lower())
    for (email,) in (
        db.query(BeneficiarioRede.email)
        .filter(BeneficiarioRede.rede_id == rede, BeneficiarioRede.cpf_hash == h)
        .all()
    ):
        if email:
            todos.add(email.strip().lower())
    return ativos, todos


def _validar_favorecido_vedado(
    db: Session,
    rede: str,
    *,
    favorecido: dict,
    repasse: dict,
    ies: str | None,
    meio_pagamento_auxpe: str,
    user: dict,
    titular_conta_documento: Any = None,
) -> None:
    """4.1 C.1: favorecido não pode ser membro ativo da IES, parente (até 3º grau) do portador
    do repasse nem o próprio portador numa TED (mesmo titular)."""
    import re

    from app.models import MembroRede
    from app.services.conflito_interesse_service import _parente

    if favorecido.get("tipo_documento") != "cpf":
        return
    doc = re.sub(r"\D", "", str(favorecido.get("documento") or ""))
    if len(doc) != 11:
        return
    ativos, todos = _emails_do_documento(db, rede, doc)
    if ies:
        ativos_ies = {
            (e or "").strip().lower()
            for (e,) in db.query(MembroRede.email)
            .filter(
                MembroRede.rede_id == rede,
                MembroRede.ativo.is_(True),
                MembroRede.ies_origem == ies,
                MembroRede.cpf_hash.isnot(None),
            )
            .all()
        } & ativos
    else:
        ativos_ies = ativos
    if ativos_ies:
        raise HTTPException(
            422,
            "Favorecido é membro ativo da IES: pagamento vedado (Edital 13.5 / Manual AUXPE).",
        )

    portadores = {
        str(repasse.get(k) or "").strip().lower()
        for k in ("portador_email", "responsavel_email", "coordenador_email")
    }
    portadores.add(str(user.get("email") or "").strip().lower())
    portadores.discard("")
    for email in todos:
        parente = _parente(db, rede, email, portadores)
        if parente:
            raise HTTPException(
                422,
                "Favorecido possui vínculo de parentesco até o 3º grau com o portador do "
                "repasse/AUXPE: despesa vedada (4.1 C.1).",
            )
    if meio_pagamento_auxpe == "TED_TAA_BB":
        doc_titular = re.sub(r"\D", "", str(titular_conta_documento or ""))
        if doc_titular and doc_titular == doc:
            raise HTTPException(422, "TED para conta do mesmo titular é vedada (Manual AUXPE).")
        for email in portadores:
            if email in todos:
                raise HTTPException(
                    422,
                    "TED para o próprio portador do repasse/AUXPE (mesmo titular) é vedada "
                    "(Manual AUXPE Seções 2 e 4).",
                )


def avaliar_tetos_cartao_bb(uso: dict[str, float], meio: str, valor: float) -> str | None:
    """Pura: devolve a mensagem de bloqueio se o lançamento romper um teto do Cartão BB."""
    L = LIMITES_CARTAO_BB
    if meio in ("SAQUE_TAA_BB", "SAQUE_VISA_PLUS_EXTERIOR"):
        if uso.get("qtd_saques_dia", 0) + 1 > L["qtd_saques_dia"]:
            return "Limite de 5 saques por dia no Cartão BB excedido (Manual AUXPE Seção 4-b)."
        if uso.get("valor_saques_mes", 0.0) + valor > L["saques_mes"] + 1e-6:
            return "Limite mensal de saques (R$ 40.000,00) do Cartão BB excedido."
    elif meio in ("BOLETO_GRU_TAA", "BOLETO_GRU_CAIXA"):
        if uso.get("valor_boletos_dia", 0.0) + valor > L["boletos_dia"] + 1e-6:
            return "Limite diário de boletos/GRU (R$ 20.000,00) do Cartão BB excedido."
        if uso.get("valor_boletos_mes", 0.0) + valor > L["boletos_mes"] + 1e-6:
            return "Limite mensal de boletos/GRU (R$ 120.000,00) do Cartão BB excedido."
    elif meio == "TED_TAA_BB" and uso.get("valor_ted_dia", 0.0) + valor > L["ted_dia"] + 1e-6:
        return "Limite diário de TED em TAA (R$ 20.000,00) do Cartão BB excedido."
    return None


def _exigir_tetos_cartao_bb(
    db: Session, rede: str, repasse_uuid: Any, data_despesa: str, meio: str, valor: float
) -> None:
    """4.1 C.5: bloqueia (antes do commit) lançamento que rompa os tetos de `vw_uso_cartao_dia_mes`."""
    if meio not in (
        "SAQUE_TAA_BB",
        "SAQUE_VISA_PLUS_EXTERIOR",
        "BOLETO_GRU_TAA",
        "BOLETO_GRU_CAIXA",
        "TED_TAA_BB",
    ):
        return
    rows = (
        db.execute(
            sa_text(
                "SELECT data_despesa, qtd_saques_dia, valor_boletos_dia, valor_ted_dia, "
                "valor_saques_mes, valor_boletos_mes FROM vw_uso_cartao_dia_mes "
                "WHERE rede_id = :r AND repasse_id = :rep "
                "AND mes_referencia = DATE_TRUNC('month', CAST(:dt AS date))::date"
            ),
            {"r": rede, "rep": repasse_uuid, "dt": data_despesa},
        )
        .mappings()
        .all()
    )
    uso: dict[str, float] = {}
    for r in rows:
        uso["valor_saques_mes"] = float(r["valor_saques_mes"] or 0)
        uso["valor_boletos_mes"] = float(r["valor_boletos_mes"] or 0)
        if str(r["data_despesa"]) == data_despesa:
            uso["qtd_saques_dia"] = float(r["qtd_saques_dia"] or 0)
            uso["valor_boletos_dia"] = float(r["valor_boletos_dia"] or 0)
            uso["valor_ted_dia"] = float(r["valor_ted_dia"] or 0)
    msg = avaliar_tetos_cartao_bb(uso, meio, valor)
    if msg:
        raise HTTPException(422, msg)


def registrar_despesa(db: Session, rede: str, payload: dict, user: dict) -> dict[str, Any]:
    from app.core.security import (
        papeis_do_contexto,
        resolver_contexto_acesso,
        usuario_eh_plataforma,
        valores_escopo_do_papel,
    )

    is_plat = usuario_eh_plataforma(user)
    ctx = resolver_contexto_acesso(db, user, rede)
    papeis = papeis_do_contexto(ctx)
    eh_gestor = is_plat or bool(papeis & {"comite_administrativo", "comite_gestor"})
    if not eh_gestor:
        if papeis & {"coord_tema", "responsavel_plano_acao"}:
            tipo_in = _exigir_um_de(payload.get("tipo_despesa"), TIPOS_DESPESA, "tipo_despesa")
            if tipo_in != "devolucao":
                raise HTTPException(
                    status_code=403,
                    detail=(
                        "Apenas Comitê Administrativo ou Comitê Gestor podem registrar despesas de "
                        "custeio; Coordenador de Projeto/Tema pode submeter apenas devoluções via "
                        "GRU (Form. 9.11)."
                    ),
                )
        else:
            exigir_pode_gerir_rede(db, user, rede)
    _exigir_recursos_nao_suspensos(db, rede)

    valor = _exigir_valor(payload.get("valor"), "valor")
    data_despesa = _exigir_data(payload.get("data_despesa"), "data_despesa")
    exercicio = _exigir_exercicio(payload.get("exercicio") or int(data_despesa[:4]))
    try:
        n_parcelas = int(payload.get("parcelas") or 1)
    except (TypeError, ValueError) as exc:
        raise HTTPException(422, "parcelas deve ser um número inteiro.") from exc
    if payload.get("compra_parcelada") is True or n_parcelas > 1:
        # 4.1 C.5: vale também para o caminho /api/functions, que não passa pelo schema.
        raise HTTPException(
            422,
            "Compra parcelada é vedada no Cartão BB Pesquisa/CAPES: use crédito à vista "
            "(Manual AUXPE, p. 13–15; 4.1 C.5).",
        )
    tipo_despesa = _exigir_um_de(payload.get("tipo_despesa"), TIPOS_DESPESA, "tipo_despesa")
    forma_pagamento = _exigir_um_de(
        payload.get("forma_pagamento"), FORMAS_PAGAMENTO, "forma_pagamento"
    )
    numero_comprovante = _exigir_texto(payload.get("numero_comprovante"), "numero_comprovante")

    fav_in = payload.get("favorecido") or {}
    favorecido = {
        "tipo_documento": _exigir_um_de(
            fav_in.get("tipo_documento"), TIPOS_DOC_FAVORECIDO, "favorecido.tipo_documento"
        ),
        "documento": _exigir_texto(fav_in.get("documento"), "favorecido.documento"),
        "nome": _exigir_texto(fav_in.get("nome"), "favorecido.nome"),
    }

    comp_raw = payload.get("comprovante_despesa_id") or payload.get("comprovante_despesa")
    if isinstance(comp_raw, dict):
        comp = comp_raw
        arquivo_comprovante = str(
            comp.get("arquivo_id") or comp.get("arquivo") or comp.get("id") or ""
        ).strip()
    elif isinstance(comp_raw, list):
        comp = {}
        arquivo_comprovante = ",".join(
            str(x).strip() for x in comp_raw if x is not None and str(x).strip()
        )
    else:
        comp = {}
        arquivo_comprovante = str(comp_raw or "").strip()
    if not arquivo_comprovante:
        raise HTTPException(400, "comprovante_despesa.arquivo é obrigatório.")

    ano_gasto = int(data_despesa[:4])

    repasse_id = _exigir_texto(payload.get("repasse_id"), "repasse_id")
    repasse = _obter_doc(db, rede, "repasses", repasse_id)
    if not repasse:
        raise HTTPException(404, f'Repasse "{repasse_id}" não existe nesta rede.')
    vig = repasse.get("vigencia") or {}
    vi, vf = str(vig.get("inicio") or ""), str(vig.get("fim") or "")
    if not vi or not vf:
        raise HTTPException(400, f'O repasse "{repasse_id}" está sem vigência.')
    if data_despesa < vi or data_despesa > vf:
        raise HTTPException(
            400, f"Despesa de {data_despesa} está fora da vigência do repasse ({vi} a {vf})."
        )
    if not payload.get("exercicio") and not payload.get("orcamento_id"):
        # Sem exercício informado, a linha é a do exercício que originou o repasse (4.1 C.4).
        origem_repasse = exercicios_de_origem_do_repasse(repasse)
        if len(origem_repasse) == 1:
            exercicio = next(iter(origem_repasse))

    fonte = (
        _exigir_um_de(payload.get("fonte"), FONTES, "fonte") if payload.get("fonte") else "capes"
    )
    subtipo_norm = slug(payload.get("subtipo_despesa") or "").replace("-", "_")
    if fonte == "capes" and (tipo_despesa == "capital" or subtipo_norm in SUBTIPOS_VEDADOS_AUXPE):
        raise HTTPException(
            400,
            "Despesa vedada pelo Manual AUXPE/Edital 13/2025: capital, obras, taxa de administração "
            "ou material rotineiro não são financiáveis com recurso CAPES.",
        )

    # 4.1 C.1: o checklist manual de 22 vedações foi substituído por validação automática
    # (subtipos vedados, parentesco/membros, mesmo titular) + declaração única de ciência.
    vedacoes_in = payload.get("vedacoes_verificadas")
    codigos_vedacao_ativos: set[str] = set()
    if vedacoes_in:
        # Legado: persiste as linhas do checklist informado (sem exigir completude).
        codigos_vedacao_ativos = {
            r[0]
            for r in db.query(CatalogoVedacao.codigo).filter(CatalogoVedacao.ativo.is_(True)).all()
        }
    if payload.get("declaracao_ciencia_vedacoes") is not True and not vedacoes_in:
        raise HTTPException(
            422,
            "É obrigatório declarar ciência das vedações do Manual AUXPE / Edital 13.5 "
            "(declaracao_ciencia_vedacoes).",
        )

    meio_in = str(payload.get("meio_pagamento_auxpe") or "").strip().upper()
    meio_pagamento_auxpe = (
        meio_in
        if meio_in in MEIOS_PAGAMENTO_AUXPE_VALIDOS
        else MAPA_MEIO_PAGAMENTO_AUXPE.get(forma_pagamento, "CARTAO_CREDITO")
    )

    _validar_favorecido_vedado(
        db,
        rede,
        favorecido=favorecido,
        repasse=repasse,
        ies=str(payload.get("ies") or repasse.get("ies") or "").strip() or None,
        meio_pagamento_auxpe=meio_pagamento_auxpe,
        user=user,
        titular_conta_documento=payload.get("titular_conta_documento"),
    )

    orcamento_id = str(payload.get("orcamento_id") or "").strip()
    if not orcamento_id:
        orcamento_id = chave_orcamento(
            exercicio,
            fonte,
            _exigir_um_de(payload.get("nivel"), NIVEIS, "nivel"),
            _exigir_um_de(payload.get("rubrica"), RUBRICAS, "rubrica"),
            _exigir_um_de(payload.get("escopo"), ESCOPOS, "escopo"),
            _exigir_texto(payload.get("nome"), "nome (tema ou sigla da IES)"),
            str(payload.get("ies") or "").strip(),
        )

    pendencias = _apurar_pendencias(
        valor,
        str(payload.get("subtipo_despesa") or ""),
        tipo_despesa,
        payload.get("comprovante_viagem"),
        payload.get("pesquisa_preco"),
        favorecido,
        payload.get("declaracao_ausencia_parentesco"),
    )

    desp_id = id_despesa(numero_comprovante, favorecido["documento"], payload.get("sequencia"))

    existente = _obter_doc(db, rede, "despesas", desp_id)
    if existente:
        raise HTTPException(
            409,
            f'Já existe lançamento com o comprovante "{numero_comprovante}" para o favorecido '
            f"{favorecido['documento']} (id {desp_id}). Use corrigir_lancamento ou informe `sequencia`.",
        )

    orc = (
        db.query(Orcamento).filter(Orcamento.rede_id == rede, Orcamento.id == orcamento_id).first()
    )
    if not orc:
        raise HTTPException(
            400, f'Não existe linha orçamentária "{orcamento_id}" (exercício {exercicio}).'
        )

    if not eh_gestor:
        if "coord_tema" in papeis:
            temas_coord = {
                str(t).strip()
                for t in valores_escopo_do_papel(ctx, "coord_tema", "tema_id")
                if str(t or "").strip()
            }
            tema_orc = str(orc.tema_id) if orc.tema_id else ""
            if not tema_orc and orc.projeto_id:
                proj_orc = (
                    db.query(Projeto.tema_id)
                    .filter(Projeto.rede_id == rede, Projeto.id == orc.projeto_id)
                    .first()
                )
                tema_orc = str(proj_orc[0]) if proj_orc and proj_orc[0] else ""
            if not temas_coord or tema_orc not in temas_coord:
                raise HTTPException(
                    status_code=403,
                    detail="Coordenação de Tema só pode submeter GRU vinculada ao seu próprio Tema.",
                )
        else:
            if not rede_possui_projetos_no_exercicio(db, rede, exercicio):
                raise HTTPException(
                    status_code=403,
                    detail=(
                        "Perfil Coordenador de Projeto desabilitado: não há Projetos de Cooperação "
                        "cadastrados no exercício (permissão unificada sob a Coordenação de Tema)."
                    ),
                )
            projetos_coord = projetos_do_coordenador(db, rede, ctx)
            proj_payload = str(payload.get("projeto_id") or "").strip()
            if not orc.projeto_id or str(orc.projeto_id) not in projetos_coord:
                raise HTTPException(
                    status_code=403,
                    detail="Coordenador de Projeto só pode submeter GRU vinculada ao seu próprio Projeto.",
                )
            if proj_payload and proj_payload != str(orc.projeto_id):
                raise HTTPException(
                    status_code=403,
                    detail="Coordenador de Projeto não pode vincular GRU a outro Projeto.",
                )
            if not proj_payload:
                payload = {**payload, "projeto_id": str(orc.projeto_id)}

    # 4.1 C.4: a despesa fica vinculada à linha do exercício que ORIGINOU o repasse, mesmo
    # quando executada em ano posterior (execução de saldo já repassado, até 2031). O que se
    # veda é reatribuir a dotação a outro exercício, e nenhuma autorização libera isso.
    exercicio = _exigir_exercicio_de_origem(orc, repasse, exercicio, ano_gasto)
    exercicio_divergente = ano_gasto != exercicio

    # 4.1 C.3: Saldo Disponível = Aprovado − Reservado − Executado − Devolvido (saldo não
    # executado). A despesa de um pedido consome a própria reserva, que não entra no desconto.
    from app.services import reserva_orcamentaria

    irmas = _listar_despesas_da_linha(db, rede, orcamento_id)
    atual = _somar_execucao(irmas)
    saldo_linha = reserva_orcamentaria.saldo_da_linha(orc, executado=atual["executado"])
    aprovado = saldo_linha["aprovado"]
    pedido_ref = str(payload.get("pedido_id") or "").strip()
    reserva_do_pedido = (
        reserva_orcamentaria.reserva_propria(db, rede, pedido_ref, orcamento_id)
        if pedido_ref
        else 0.0
    )
    disponivel = arredondar(saldo_linha["disponivel"] + reserva_do_pedido)
    lancamento = valor_assinado(valor, tipo_despesa)
    depois = arredondar(atual["executado"] + lancamento)
    estoura = lancamento > disponivel + 0.005

    if estoura and not _remanejamento_interno_autorizado(orc):
        raise HTTPException(
            422,
            f'Saldo insuficiente na rubrica "{orc.rubrica}" do exercício {exercicio}: disponível '
            f"{disponivel} (aprovado {aprovado} − reservado {saldo_linha['reservado']}"
            + (f" [+ {reserva_do_pedido} reservados por este pedido]" if reserva_do_pedido else "")
            + f" − executado {atual['executado']} − devolvido "
            f"{saldo_linha['devolvido_saldo_nao_executado']}), este lançamento {valor}. "
            "Sem suplementação além do aprovado (4.1 C.3 / Edital 14.6 / FIN-13).",
        )
    if estoura and not str(payload.get("justificativa_estouro") or "").strip():
        raise HTTPException(
            422,
            "Lançamento acima do saldo da linha sob alteração interna autorizada pela CAPES exige "
            "justificativa_estouro (4.1 C.4).",
        )

    desp_dados: dict[str, Any] = {
        "rede": rede,
        "orcamento_id": orcamento_id,
        "repasse_id": repasse_id,
        "exercicio": exercicio,
        "fonte": fonte,
        "rubrica": orc.rubrica,
        "nivel": orc.nivel,
        "valor": valor,
        "data_despesa": data_despesa,
        "tipo_despesa": tipo_despesa,
        "subtipo_despesa": str(payload.get("subtipo_despesa") or "").strip() or None,
        "natureza_despesa": _exigir_um_de(
            payload["natureza_despesa"], NATUREZAS, "natureza_despesa"
        )
        if payload.get("natureza_despesa")
        else None,
        "forma_pagamento": forma_pagamento,
        "numero_comprovante": numero_comprovante,
        "favorecido": favorecido,
        "favorecido_documento": favorecido["documento"],
        "descricao": str(payload.get("descricao") or "").strip() or None,
        "comprovante_despesa": {
            "arquivo": arquivo_comprovante,
            "formato": comp.get("formato") or "pdf",
        },
        "comprovante_viagem": payload.get("comprovante_viagem"),
        "pesquisa_preco": payload.get("pesquisa_preco"),
        "declaracao_ausencia_parentesco": payload.get("declaracao_ausencia_parentesco") is True,
        "projeto_id": str(payload.get("projeto_id") or "").strip() or None,
        "pedido_id": str(payload.get("pedido_id") or "").strip() or None,
        "cancelada": False,
        "estoura_saldo": estoura,
        "justificativa_estouro": str(payload["justificativa_estouro"]).strip() if estoura else None,
        # Execução de saldo já repassado em ano posterior ao exercício de origem (4.1 C.4).
        "exercicio_divergente": exercicio_divergente,
        "justificativa_exercicio": str(payload.get("justificativa_exercicio") or "").strip() or None
        if exercicio_divergente
        else None,
        "analise": {
            "status": "pendente" if pendencias else "aprovado",
            "justificativa_rejeicao": None,
        },
        "pendencias": pendencias,
        "origem": "callable",
        "criado_em": datetime.now(UTC).isoformat(),
        "criado_por": user.get("sub") or user.get("email"),
        "criado_por_nome": user.get("nome") or user.get("email"),
        "historico": [
            _evento(
                user,
                "despesa_registrada",
                f"{valor} · {data_despesa} · {favorecido['nome']}"
                + (" · ESTOURO AUTORIZADO" if estoura else ""),
            )
        ],
    }

    # Resolve RepasseRecurso e valida FIN-007 (sum(despesas.valor) <= repasses.valor_repassado)
    rep_rel = None
    try:
        rep_uuid_cand = uuid.UUID(str(repasse_id))
        rep_rel = (
            db.query(RepasseRecurso)
            .filter(RepasseRecurso.rede_id == rede, RepasseRecurso.id == rep_uuid_cand)
            .first()
        )
    except ValueError:
        rep_uuid_cand = None

    if rep_rel is None:
        rep_uuid_det = uuid.uuid5(uuid.NAMESPACE_DNS, f"{rede}:repasses:{repasse_id}")
        rep_rel = (
            db.query(RepasseRecurso)
            .filter(RepasseRecurso.rede_id == rede, RepasseRecurso.id == rep_uuid_det)
            .first()
        )

    if rep_rel is None:
        rep_rel = (
            db.query(RepasseRecurso)
            .filter(
                RepasseRecurso.rede_id == rede,
                (RepasseRecurso.numero_processo == repasse_id)
                | (RepasseRecurso.numero_auxpe == repasse_id),
            )
            .first()
        )

    if rep_rel is None:
        rep_uuid_novo = rep_uuid_cand or uuid.uuid5(
            uuid.NAMESPACE_DNS, f"{rede}:repasses:{repasse_id}"
        )
        rep_rel = RepasseRecurso(
            id=rep_uuid_novo,
            rede_id=rede,
            ies=repasse.get("ies"),
            numero_auxpe=repasse.get("numero_auxpe"),
            numero_processo=repasse.get("numero_processo"),
            situacao=repasse.get("situacao"),
            tipo_instrumento=repasse.get("tipo_instrumento"),
            valor_repassado=repasse.get("valor_total"),
            ano=int(vi[:4]) if vi[:4].isdigit() else None,
        )
        db.add(rep_rel)
        db.flush()

    soma_atual = (
        db.execute(
            sa_text(
                "SELECT COALESCE(SUM(CASE WHEN tipo_despesa = 'devolucao' THEN -valor ELSE valor END), 0) "
                "FROM despesas WHERE repasse_id = :rep_id"
            ),
            {"rep_id": rep_rel.id},
        ).scalar()
        or 0
    )
    if rep_rel.valor_repassado is not None and (
        float(soma_atual) + valor_assinado(valor, tipo_despesa)
        > float(rep_rel.valor_repassado) + 1e-6
    ):
        raise HTTPException(
            400,
            f"Valor acumulado das despesas excede o valor repassado ({rep_rel.valor_repassado}) para o repasse {repasse_id} (FIN-007).",
        )

    _exigir_tetos_cartao_bb(db, rede, rep_rel.id, data_despesa, meio_pagamento_auxpe, valor)

    desp_rel = _salvar_despesa(db, rede, desp_id, desp_dados)

    arquivo_uuid = None
    try:
        cand_arq = uuid.UUID(str(arquivo_comprovante))
        if db.query(Arquivo.id).filter(Arquivo.id == cand_arq).first() is not None:
            arquivo_uuid = cand_arq
    except ValueError:
        arquivo_uuid = None

    projeto_id_rel = None
    if desp_dados["projeto_id"] and (
        db.query(Projeto.id).filter(Projeto.id == desp_dados["projeto_id"]).first() is not None
    ):
        projeto_id_rel = desp_dados["projeto_id"]

    mapa_tipo_doc_rel = {
        "cpf": "CPF",
        "cnpj": "CNPJ",
        "passaporte": "PASSAPORTE",
        "outro": "ESTRANGEIRO",
        "estrangeiro": "ESTRANGEIRO",
    }
    fav_tipo_rel = mapa_tipo_doc_rel.get(favorecido["tipo_documento"].lower())
    subrubrica_cod = str(payload.get("subrubrica_codigo") or "").strip().upper() or None
    subrubrica_cod_fk = subrubrica_cod

    beneficiario_uuid = None
    if payload.get("beneficiario_id"):
        try:
            beneficiario_uuid = uuid.UUID(str(payload["beneficiario_id"]))
        except ValueError:
            beneficiario_uuid = None

    plano_trab_uuid = None
    if payload.get("plano_trabalho_id"):
        try:
            plano_trab_uuid = uuid.UUID(str(payload["plano_trabalho_id"]))
        except ValueError:
            plano_trab_uuid = None

    desp_rel.ies = orc.ies or orc.instituicao_id
    desp_rel.tema = orc.tema or (str(orc.tema_id) if orc.tema_id else None)
    desp_rel.projeto_id = projeto_id_rel
    desp_rel.pedido_id = (
        uuid.UUID(str(desp_dados["pedido_id"])) if desp_dados.get("pedido_id") else None
    )
    desp_rel.repasse_id = rep_rel.id
    desp_rel.instituicao_id = orc.instituicao_id
    desp_rel.tema_id = orc.tema_id
    desp_rel.rubrica = orc.rubrica
    desp_rel.subrubrica_codigo = subrubrica_cod_fk
    desp_rel.justificativa_necessidade = (
        str(payload.get("justificativa_necessidade") or "").strip() or None
    )
    desp_rel.meio_pagamento_auxpe = meio_pagamento_auxpe
    desp_rel.favorecido_nome = favorecido["nome"]
    desp_rel.favorecido_documento = favorecido["documento"]
    desp_rel.favorecido_tipo_documento = fav_tipo_rel
    desp_rel.favorecido_socios_declarados = bool(payload.get("favorecido_socios_declarados"))
    desp_rel.moeda = str(payload.get("moeda") or "BRL").strip().upper()[:8]
    desp_rel.valor_moeda_original = payload.get("valor_moeda_original")
    desp_rel.taxa_conversao = payload.get("taxa_conversao")
    desp_rel.fonte_taxa = payload.get("fonte_taxa")
    desp_rel.plano_trabalho_id = plano_trab_uuid
    desp_rel.beneficiario_id = beneficiario_uuid
    desp_rel.vedacao_verificada = True
    desp_rel.arquivo_id = arquivo_uuid
    if pedido_ref and reserva_do_pedido > 0:
        reserva_orcamentaria.consumir_reserva(db, rede, pedido_ref, orcamento_id, lancamento)
    if vedacoes_in is not None and codigos_vedacao_ativos:
        db.flush()
        verificador = user.get("email") or user.get("sub")
        for cod in sorted({str(v).strip().upper() for v in vedacoes_in if str(v).strip()}):
            if cod in codigos_vedacao_ativos:
                db.add(
                    DespesaVedacaoChecklist(
                        despesa_id=desp_rel.id,
                        vedacao_codigo=cod,
                        verificado=True,
                        verificado_por=verificador,
                    )
                )
    db.commit()

    from app.core.events import dispatch

    try:
        dispatch(db, rede, "despesas", desp_id, None, desp_dados)
    except Exception as e:
        logger.error("[orcamento] falha no dispatch de despesa: %s", e)

    alertas_cartao = _verificar_alertas_uso_cartao_despesa(
        db, rede_id=rede, repasse_id=rep_rel.id, data_despesa_str=data_despesa
    )

    return {
        "ok": True,
        "rede": rede,
        "despesa_id": desp_id,
        "orcamento_id": orcamento_id,
        "exercicio": exercicio,
        "valor": valor,
        "estoura_saldo": estoura,
        "saldo_previsto": arredondar(disponivel - lancamento),
        "pendencias": pendencias,
        "executado_previsto": depois,
        "alertas_cartao": alertas_cartao,
    }


# ══════════════════════════════════════════════════════════════════
# corrigirLancamento — correção com motivo, sem apagar
# ══════════════════════════════════════════════════════════════════


def corrigir_lancamento(db: Session, rede: str, payload: dict, user: dict) -> dict[str, Any]:
    exigir_pode_gerir_rede(db, user, rede)

    colecao = _exigir_um_de(payload.get("colecao"), list(CORRIGIVEIS.keys()), "colecao")
    doc_id = _exigir_texto(payload.get("id"), "id")
    motivo = _exigir_texto(payload.get("motivo"), "motivo")
    if len(motivo) < 5:
        raise HTTPException(400, "motivo precisa dizer alguma coisa — ele é a defesa em auditoria.")

    campos = payload.get("campos") or {}
    cancelar = payload.get("cancelar") is True

    proibidos = [c for c in campos if c not in CORRIGIVEIS[colecao]]
    if proibidos:
        raise HTTPException(
            400, f"Campo(s) não corrigível(is) em {colecao}: {', '.join(proibidos)}."
        )
    if not campos and not cancelar:
        raise HTTPException(400, "Informe `campos` a corrigir ou `cancelar: true`.")
    if cancelar and colecao != "despesas":
        raise HTTPException(400, "Só despesa se cancela.")

    atual = _obter_doc(db, rede, colecao, doc_id)
    if not atual:
        raise HTTPException(404, f"{colecao}/{doc_id} não existe na rede {rede}.")

    patch: dict[str, Any] = {}
    anteriores: dict[str, Any] = {}
    mudancas: list[str] = []

    for campo, valor_novo in campos.items():
        if json.dumps(atual.get(campo), default=str, sort_keys=True) == json.dumps(
            valor_novo, default=str, sort_keys=True
        ):
            continue
        anteriores[campo] = atual.get(campo)
        patch[campo] = valor_novo
        mudancas.append(campo)

    if colecao == "despesas" and not cancelar:
        valor_final = (
            _exigir_valor(patch["valor"], "campos.valor")
            if "valor" in patch
            else float(atual.get("valor") or 0)
        )
        if "valor" in patch:
            patch["valor"] = valor_final

        data_final = (
            _exigir_data(patch["data_despesa"], "campos.data_despesa")
            if "data_despesa" in patch
            else str(atual.get("data_despesa") or "")
        )
        if "data_despesa" in patch:
            patch["data_despesa"] = data_final

        repasse_final = str(patch.get("repasse_id", atual.get("repasse_id")) or "")
        orc_final = str(patch.get("orcamento_id", atual.get("orcamento_id")) or "")

        if "orcamento_id" in patch:
            orc_alvo = (
                db.query(Orcamento)
                .filter(Orcamento.rede_id == rede, Orcamento.id == orc_final)
                .first()
            )
            if not orc_alvo:
                raise HTTPException(400, f'Linha orçamentária "{orc_final}" não existe.')
            rep_alvo = _obter_doc(db, rede, "repasses", repasse_final) if repasse_final else None
            if data_final[:4].isdigit():
                # 4.1 C.4: a nova linha também tem de ser a do exercício de origem do repasse.
                patch["exercicio"] = _exigir_exercicio_de_origem(
                    orc_alvo,
                    rep_alvo or {},
                    int(atual.get("exercicio") or data_final[:4]),
                    int(data_final[:4]),
                )

        if repasse_final:
            rep = _obter_doc(db, rede, "repasses", repasse_final)
            if rep:
                rv = rep.get("vigencia") or {}
                rvi, rvf = str(rv.get("inicio") or ""), str(rv.get("fim") or "")
                if rvi and rvf and (data_final < rvi or data_final > rvf):
                    raise HTTPException(
                        400,
                        f"A data corrigida ({data_final}) fica fora da vigência do repasse ({rvi} a {rvf}).",
                    )

        mexe_no_saldo = any(k in patch for k in ("valor", "tipo_despesa", "orcamento_id"))
        if mexe_no_saldo and orc_final:
            orc = (
                db.query(Orcamento)
                .filter(Orcamento.rede_id == rede, Orcamento.id == orc_final)
                .first()
            )
            if not orc:
                raise HTTPException(400, f'Linha orçamentária "{orc_final}" não existe.')
            irmas = _listar_despesas_da_linha(db, rede, orc_final)
            outras = [d for d in irmas if d.get("_doc_id") != doc_id]
            tipo_final = str(patch.get("tipo_despesa", atual.get("tipo_despesa")) or "")
            from app.services import reserva_orcamentaria

            exec_outras = _somar_execucao(outras)["executado"]
            saldo_linha = reserva_orcamentaria.saldo_da_linha(orc, executado=exec_outras)
            lancamento = valor_assinado(valor_final, tipo_final)
            # 4.1 C.3: mesma fórmula do resumo e de registrar_despesa.
            estoura = lancamento > saldo_linha["disponivel"] + 0.005
            if estoura and not (
                payload.get("permitir_estouro") and _remanejamento_interno_autorizado(orc)
            ):
                raise HTTPException(
                    400,
                    f"A correção levaria o lançamento a {lancamento}, acima do Saldo Disponível "
                    f"{saldo_linha['disponivel']} da linha (aprovado {saldo_linha['aprovado']} − "
                    f"reservado {saldo_linha['reservado']} − executado {exec_outras} − devolvido "
                    f"{saldo_linha['devolvido_saldo_nao_executado']}).",
                )
            patch["estoura_saldo"] = estoura

    if colecao == "repasses" and "vigencia" in patch:
        v = patch["vigencia"] or {}
        vi = _exigir_data(v.get("inicio"), "campos.vigencia.inicio")
        vf = _exigir_data(v.get("fim"), "campos.vigencia.fim")
        if vi > vf:
            raise HTTPException(400, f"vigencia.inicio ({vi}) é posterior a vigencia.fim ({vf}).")
        patch["vigencia"] = {"inicio": vi, "fim": vf}

    if colecao == "orcamento" and "aprovado" in patch:
        patch["aprovado"] = _exigir_valor(patch["aprovado"], "campos.aprovado")
        executado = float(atual.get("executado") or 0)
        reservado = float(atual.get("valor_empenhado") or atual.get("empenhado") or 0)
        devolvido_saldo = float(atual.get("devolvido") or 0)
        patch["saldo"] = arredondar(patch["aprovado"] - reservado - executado - devolvido_saldo)
        patch["estourada"] = patch["aprovado"] < executado

    if cancelar:
        if atual.get("cancelada"):
            return {
                "ok": True,
                "rede": rede,
                "colecao": colecao,
                "id": doc_id,
                "alterado": False,
                "mudancas": [],
                "cancelada": True,
            }
        patch["cancelada"] = True
        patch["cancelada_em"] = datetime.now(UTC).isoformat()
        patch["cancelada_por"] = user.get("sub") or user.get("email")
        patch["motivo_cancelamento"] = motivo
        mudancas.append("cancelada")

    if not mudancas:
        return {
            "ok": True,
            "rede": rede,
            "colecao": colecao,
            "id": doc_id,
            "alterado": False,
            "mudancas": [],
            "cancelada": False,
        }

    historico = atual.get("historico") or []
    historico.append(
        _evento(
            user,
            "lancamento_cancelado" if cancelar else "lancamento_corrigido",
            f"{', '.join(mudancas)} — {motivo}",
            {"valores_anteriores": anteriores},
        )
    )
    patch["historico"] = historico
    patch["atualizado_em"] = datetime.now(UTC).isoformat()
    patch["atualizado_por"] = user.get("sub") or user.get("email")
    patch["corrigido_em"] = datetime.now(UTC).strftime("%Y-%m-%d")

    merged = {**atual, **patch}
    _upsert_doc(db, rede, colecao, doc_id, merged)
    db.commit()

    if colecao == "despesas":
        from app.core.events import dispatch

        try:
            dispatch(db, rede, "despesas", doc_id, atual, merged)
        except Exception as e:
            logger.error("[orcamento] falha no dispatch de correção de despesa: %s", e)

    return {
        "ok": True,
        "rede": rede,
        "colecao": colecao,
        "id": doc_id,
        "alterado": True,
        "mudancas": mudancas,
        "cancelada": cancelar,
    }


# ── Envelopes orçamentários (novo modelo por agência financiadora) ─────────────


def _fonte_de_agencia(nome: str) -> tuple[str, str]:
    n = str(nome or "").strip()
    lower = n.lower()
    if lower == "capes":
        return "capes", ""
    if lower in ("cnpq", "cnpq."):
        return "cnpq", "CNPq"
    if lower == "fapeg":
        return "fap", "FAPEG"
    if lower.startswith("fap"):
        return "fap", n
    return "outra", n


def _envelope_para_dict(e: OrcamentoEnvelope) -> dict[str, Any]:
    valor = float(e.valor_total_aprovado) if e.valor_total_aprovado is not None else 0.0
    return {
        "id": e.id,
        "rede_id": e.rede_id,
        "envelope": True,
        "agenciaFinanciadora": e.agencia_financiadora,
        "valorTotalAprovado": valor,
        "vigenciaInicio": e.vigencia_inicio,
        "vigenciaFim": e.vigencia_fim,
        "fonte": e.fonte or "",
        "fonte_nome": e.fonte_nome or "",
        "aprovado": valor,
        "exercicio": e.exercicio,
        "nivel": "comite_gestor",
        "escopo": "geral",
        "linhas": [
            {
                "tema": ln.tema,
                "rubrica": ln.rubrica,
                "ano": ln.ano,
                "valor": float(ln.valor) if ln.valor is not None else 0.0,
            }
            for ln in e.linhas
        ],
        "criado_em": _iso(e.criado_em),
        "criado_por": e.criado_por,
        "atualizado_em": _iso(e.atualizado_em),
        "atualizado_por": e.atualizado_por,
    }


def _definir_linhas_envelope(e: OrcamentoEnvelope, linhas: list) -> None:
    e.linhas = [
        OrcamentoEnvelopeLinha(
            ordem=i,
            tema=ln.tema,
            rubrica=ln.rubrica,
            ano=ln.ano,
            valor=ln.valor or 0,
        )
        for i, ln in enumerate(linhas or [])
    ]


def _obter_envelope(db: Session, rede_id: str, envelope_id: str) -> OrcamentoEnvelope | None:
    return (
        db.query(OrcamentoEnvelope)
        .filter(OrcamentoEnvelope.rede_id == rede_id, OrcamentoEnvelope.id == envelope_id)
        .first()
    )


def listar_orcamentos_envelope(db: Session, rede_id: str) -> list[dict]:
    envelopes = (
        db.query(OrcamentoEnvelope)
        .filter(OrcamentoEnvelope.rede_id == rede_id)
        .order_by(OrcamentoEnvelope.criado_em.asc())
        .all()
    )
    return [_envelope_para_dict(e) for e in envelopes]


def criar_orcamento_envelope(db: Session, rede_id: str, dados, user=None) -> dict:
    fonte, fonte_nome = _fonte_de_agencia(dados.agenciaFinanciadora)
    exercicio = int(dados.vigenciaInicio[:4]) if dados.vigenciaInicio else datetime.now(UTC).year
    e = OrcamentoEnvelope(
        id=f"env_{uuid.uuid4().hex}",
        rede_id=rede_id,
        agencia_financiadora=dados.agenciaFinanciadora,
        fonte=fonte,
        fonte_nome=fonte_nome,
        valor_total_aprovado=dados.valorTotalAprovado,
        vigencia_inicio=dados.vigenciaInicio,
        vigencia_fim=dados.vigenciaFim,
        exercicio=exercicio,
        criado_por=(user or {}).get("sub") or (user or {}).get("email"),
    )
    _definir_linhas_envelope(e, dados.linhas)
    db.add(e)
    db.commit()
    db.refresh(e)
    return _envelope_para_dict(e)


def atualizar_orcamento_envelope(
    db: Session, rede_id: str, envelope_id: str, dados, user=None
) -> dict:
    e = _obter_envelope(db, rede_id, envelope_id)
    if e is None:
        raise HTTPException(status_code=404, detail="Envelope não encontrado")

    if dados.agenciaFinanciadora is not None:
        e.agencia_financiadora = dados.agenciaFinanciadora
        e.fonte, e.fonte_nome = _fonte_de_agencia(dados.agenciaFinanciadora)
    if dados.valorTotalAprovado is not None:
        e.valor_total_aprovado = dados.valorTotalAprovado
    if dados.vigenciaInicio is not None:
        e.vigencia_inicio = dados.vigenciaInicio
        if dados.vigenciaInicio:
            e.exercicio = int(dados.vigenciaInicio[:4])
    if dados.vigenciaFim is not None:
        e.vigencia_fim = dados.vigenciaFim
    if dados.linhas is not None:
        _definir_linhas_envelope(e, dados.linhas)
    e.atualizado_por = (user or {}).get("sub") or (user or {}).get("email")
    e.atualizado_em = datetime.now(UTC)
    db.commit()
    db.refresh(e)
    return _envelope_para_dict(e)


def excluir_orcamento_envelope(db: Session, rede_id: str, envelope_id: str) -> None:
    e = _obter_envelope(db, rede_id, envelope_id)
    if e is None:
        raise HTTPException(status_code=404, detail="Envelope não encontrado")
    db.delete(e)
    db.commit()


# ── Contrapartidas Institucionais e Aportes das FAPs ────────────────────────


def listar_contrapartidas(
    db: Session,
    rede_id: str,
    exercicio: int | None = None,
    ies: str | None = None,
    tema_id: str | None = None,
    ano: int | None = None,
) -> list[Contrapartida]:
    query = db.query(Contrapartida).filter(Contrapartida.rede_id == rede_id)
    query = aplicar_filtros_cruzados(
        query,
        db,
        rede_id,
        Contrapartida,
        ies=ies,
        tema_id=tema_id,
        ano=ano if ano is not None else exercicio,
    )
    return query.order_by(Contrapartida.exercicio.desc(), Contrapartida.ies.asc()).all()


def criar_contrapartida(db: Session, rede_id: str, dados: ContrapartidaCreate) -> Contrapartida:
    from app.services.filtros_service import resolver_tema_id

    tema_uuid = resolver_tema_id(db, rede_id, dados.tema_id, obrigatorio=False)
    reg = Contrapartida(
        id=uuid.uuid4(),
        rede_id=rede_id,
        ies=dados.ies,
        codigo_contrapartida=dados.codigo_contrapartida,
        descricao=dados.descricao,
        valor_estimado=dados.valor_estimado or 0,
        exercicio=dados.exercicio,
        responsavel=dados.responsavel,
        status=dados.status or "ofertada",
        comprovacao=dados.comprovacao,
        tema_id=tema_uuid,
        arquivo_id=dados.arquivo_id,
        criado_em=datetime.now(UTC),
        atualizado_em=datetime.now(UTC),
    )
    db.add(reg)
    db.commit()
    db.refresh(reg)
    return reg


def obter_contrapartida(db: Session, rede_id: str, contrapartida_id: uuid.UUID) -> Contrapartida:
    reg = (
        db.query(Contrapartida)
        .filter(Contrapartida.id == contrapartida_id, Contrapartida.rede_id == rede_id)
        .first()
    )
    if not reg:
        raise HTTPException(status_code=404, detail="Contrapartida não encontrada.")
    return reg


def atualizar_contrapartida(
    db: Session, rede_id: str, contrapartida_id: uuid.UUID, dados: ContrapartidaCreate
) -> Contrapartida:
    reg = (
        db.query(Contrapartida)
        .filter(Contrapartida.id == contrapartida_id, Contrapartida.rede_id == rede_id)
        .first()
    )
    if not reg:
        raise HTTPException(status_code=404, detail="Contrapartida não encontrada.")
    reg.ies = dados.ies
    reg.codigo_contrapartida = dados.codigo_contrapartida
    reg.descricao = dados.descricao
    reg.valor_estimado = dados.valor_estimado or 0
    reg.exercicio = dados.exercicio
    reg.responsavel = dados.responsavel
    reg.status = dados.status or reg.status or "ofertada"
    reg.comprovacao = dados.comprovacao
    if dados.tema_id is not None:
        from app.services.filtros_service import resolver_tema_id

        reg.tema_id = resolver_tema_id(db, rede_id, dados.tema_id, obrigatorio=False)
    # Sem novo upload, mantém o comprovante já anexado.
    if dados.arquivo_id is not None:
        reg.arquivo_id = dados.arquivo_id
    reg.atualizado_em = datetime.now(UTC)
    db.commit()
    db.refresh(reg)
    return reg


def _listar_ies_da_rede(db: Session, rede_id: str) -> list[str]:
    return [
        row[0]
        for row in db.query(DiagnosticoIes.ies).filter(DiagnosticoIes.rede_id == rede_id).all()
    ]


def _listar_catalogo_contrapartidas_obrigatorias(
    db: Session, rede_id: str
) -> list[CatalogoContrapartidaObrigatoria]:
    return (
        db.query(CatalogoContrapartidaObrigatoria)
        .filter(CatalogoContrapartidaObrigatoria.rede_id == rede_id)
        .order_by(CatalogoContrapartidaObrigatoria.ordem)
        .all()
    )


def pre_carregar_contrapartidas_gaia(
    db: Session, rede_id: str, exercicio: int = 2026
) -> dict[str, Any]:
    """Pré-carrega de forma idempotente as contrapartidas obrigatórias por IES, conforme o
    catálogo cadastrado para a rede (`catalogo_contrapartida_obrigatoria`) e as IES
    registradas (`diagnostico_ies`)."""
    ies_da_rede = _listar_ies_da_rede(db, rede_id)
    catalogo = _listar_catalogo_contrapartidas_obrigatorias(db, rede_id)

    existentes = (
        db.query(Contrapartida)
        .filter(Contrapartida.rede_id == rede_id, Contrapartida.exercicio == exercicio)
        .all()
    )
    chaves_existentes = {(c.ies, c.codigo_contrapartida) for c in existentes}

    criadas = 0
    for ies in ies_da_rede:
        for item in catalogo:
            if (ies, item.codigo) in chaves_existentes:
                continue
            db.add(
                Contrapartida(
                    id=uuid.uuid4(),
                    rede_id=rede_id,
                    ies=ies,
                    codigo_contrapartida=item.codigo,
                    descricao=item.descricao,
                    valor_estimado=0,
                    exercicio=exercicio,
                    status="ofertada",
                    criado_em=datetime.now(UTC),
                    atualizado_em=datetime.now(UTC),
                )
            )
            criadas += 1

    if criadas:
        db.commit()

    total_apos = (
        db.query(Contrapartida)
        .filter(Contrapartida.rede_id == rede_id, Contrapartida.exercicio == exercicio)
        .count()
    )
    return {
        "ok": True,
        "rede_id": rede_id,
        "exercicio": exercicio,
        "criadas": criadas,
        "total_no_exercicio": total_apos,
        "esperado_rede_gaia": len(ies_da_rede) * len(catalogo),
    }


def obter_resumo_contrapartidas_gaia(
    db: Session, rede_id: str, exercicio: int | None = None
) -> dict[str, Any]:
    """Audita o cumprimento das contrapartidas obrigatórias por IES, conforme o catálogo
    cadastrado para a rede."""
    ies_da_rede = _listar_ies_da_rede(db, rede_id)
    meta_obrigatoria = len(ies_da_rede) * len(
        _listar_catalogo_contrapartidas_obrigatorias(db, rede_id)
    )

    query = db.query(Contrapartida).filter(Contrapartida.rede_id == rede_id)
    if exercicio is not None:
        query = query.filter(Contrapartida.exercicio == exercicio)
    regs = query.all()

    por_ies: dict[str, dict[str, Any]] = {}
    for ies in ies_da_rede:
        por_ies[ies] = {"total": 0, "cumpridas": 0, "codigos": []}

    for r in regs:
        bucket = por_ies.setdefault(r.ies, {"total": 0, "cumpridas": 0, "codigos": []})
        bucket["total"] += 1
        if r.status == "cumprida":
            bucket["cumpridas"] += 1
        cod = r.codigo_contrapartida
        if cod and cod not in bucket["codigos"]:
            bucket["codigos"].append(cod)

    return {
        "rede_id": rede_id,
        "exercicio": exercicio,
        "total_registradas": len(regs),
        "meta_obrigatoria": meta_obrigatoria,
        "por_ies": por_ies,
    }


def deletar_contrapartida(db: Session, rede_id: str, contrapartida_id: uuid.UUID) -> None:
    reg = (
        db.query(Contrapartida)
        .filter(Contrapartida.id == contrapartida_id, Contrapartida.rede_id == rede_id)
        .first()
    )
    if not reg:
        raise HTTPException(status_code=404, detail="Contrapartida não encontrada.")
    db.delete(reg)
    db.commit()


def listar_faps(
    db: Session,
    rede_id: str,
    exercicio: int | None = None,
    ies: str | None = None,
    tema_id: str | None = None,
    ano: int | None = None,
) -> list[Fap]:
    query = db.query(Fap).filter(Fap.rede_id == rede_id)
    query = aplicar_filtros_cruzados(
        query,
        db,
        rede_id,
        Fap,
        ies=ies,
        tema_id=tema_id,
        ano=ano if ano is not None else exercicio,
    )
    return query.order_by(Fap.exercicio.desc(), Fap.fap.asc()).all()


def obter_fap(db: Session, rede_id: str, fap_id: uuid.UUID) -> Fap:
    reg = db.query(Fap).filter(Fap.id == fap_id, Fap.rede_id == rede_id).first()
    if not reg:
        raise HTTPException(status_code=404, detail="Aporte de FAP não encontrado.")
    return reg


def criar_fap(db: Session, rede_id: str, dados: FapCreate) -> Fap:
    reg = Fap(
        id=uuid.uuid4(),
        rede_id=rede_id,
        fap=dados.fap,
        ies_beneficiaria=dados.ies_beneficiaria,
        itens_fomentados=dados.itens_fomentados or [],
        valor_estimado=dados.valor_estimado or 0,
        valor_repassado=dados.valor_repassado or 0,
        valor_executado=dados.valor_executado or 0,
        exercicio=dados.exercicio,
        status=dados.status or "vigente",
        criado_em=datetime.now(UTC),
        atualizado_em=datetime.now(UTC),
    )
    db.add(reg)
    db.commit()
    db.refresh(reg)
    return reg


def atualizar_fap(db: Session, rede_id: str, fap_id: uuid.UUID, dados: FapCreate) -> Fap:
    reg = obter_fap(db=db, rede_id=rede_id, fap_id=fap_id)
    reg.fap = dados.fap
    reg.ies_beneficiaria = dados.ies_beneficiaria
    reg.itens_fomentados = dados.itens_fomentados or []
    reg.valor_estimado = dados.valor_estimado or 0
    reg.valor_repassado = dados.valor_repassado or 0
    reg.valor_executado = dados.valor_executado or 0
    reg.exercicio = dados.exercicio
    reg.status = dados.status or reg.status or "vigente"
    reg.atualizado_em = datetime.now(UTC)
    db.commit()
    db.refresh(reg)
    return reg


def deletar_fap(db: Session, rede_id: str, fap_id: uuid.UUID) -> None:
    reg = obter_fap(db=db, rede_id=rede_id, fap_id=fap_id)
    db.delete(reg)
    db.commit()


# ── Cotas de Bolsas (bolsas_cotas) ─────────────────────────────────────────────


def listar_bolsas_cotas(
    db: Session,
    rede_id: str,
    ies: str | None = None,
    tema: str | None = None,
    ano: int | None = None,
) -> list[BolsaCota]:
    """Lista cotas planejadas de bolsas de mobilidade da rede."""
    query = db.query(BolsaCota).filter(BolsaCota.rede_id == rede_id)
    query = aplicar_filtros_cruzados(query, db, rede_id, BolsaCota, ies=ies, tema_id=tema, ano=ano)
    return query.order_by(BolsaCota.ano.desc().nullslast(), BolsaCota.criado_em.desc()).all()


def obter_bolsa_cota(db: Session, rede_id: str, cota_id: uuid.UUID) -> BolsaCota:
    """Obtém uma cota de bolsa pelo ID."""
    reg = db.query(BolsaCota).filter(BolsaCota.id == cota_id, BolsaCota.rede_id == rede_id).first()
    if not reg:
        raise HTTPException(status_code=404, detail="Cota de bolsa não encontrada.")
    return reg


def criar_bolsa_cota(db: Session, rede_id: str, dados: BolsaCotaCreate) -> BolsaCota:
    """Cria nova cota de bolsa na tabela bolsas_cotas."""
    reg = BolsaCota(rede_id=rede_id, **dados.model_dump())
    db.add(reg)
    db.commit()
    db.refresh(reg)
    return reg


def atualizar_bolsa_cota(
    db: Session, rede_id: str, cota_id: uuid.UUID, dados: BolsaCotaUpdate
) -> BolsaCota:
    """Atualiza parcialmente uma cota de bolsa."""
    reg = obter_bolsa_cota(db, rede_id, cota_id)
    for k, v in dados.model_dump(exclude_unset=True).items():
        setattr(reg, k, v)
    reg.atualizado_em = datetime.now(UTC)
    db.commit()
    db.refresh(reg)
    return reg


def remover_bolsa_cota(db: Session, rede_id: str, cota_id: uuid.UUID) -> None:
    """Remove uma cota de bolsa."""
    reg = obter_bolsa_cota(db, rede_id, cota_id)
    db.delete(reg)
    db.commit()


# ── Listagens filtradas de Despesas e Repasses ─────────────────────────────────


def _serializar_despesa_item(d: DespesaRede) -> dict:
    return {
        "id": str(d.id),
        "rede_id": d.rede_id,
        "repasse_id": str(d.repasse_id) if d.repasse_id else None,
        "orcamento_id": str(d.orcamento_id) if d.orcamento_id else None,
        "exercicio": d.exercicio,
        "rubrica": d.rubrica,
        "ies": d.ies,
        "tema": getattr(d, "tema", None),
        "projeto_id": getattr(d, "projeto_id", None),
        "valor": float(d.valor) if d.valor is not None else 0.0,
        "data_despesa": d.data_despesa.isoformat() if d.data_despesa else None,
        "tipo_despesa": d.tipo_despesa,
        "subtipo_despesa": d.subtipo_despesa,
        "forma_pagamento": d.forma_pagamento,
        "meio_pagamento_auxpe": getattr(d, "meio_pagamento_auxpe", None),
        "vedacao_verificada": getattr(d, "vedacao_verificada", None),
        "numero_comprovante": d.numero_comprovante,
        "arquivo_id": str(d.arquivo_id) if getattr(d, "arquivo_id", None) else None,
        "moeda": getattr(d, "moeda", None),
        "valor_moeda_original": (
            float(d.valor_moeda_original)
            if getattr(d, "valor_moeda_original", None) is not None
            else None
        ),
        "taxa_conversao": (
            float(d.taxa_conversao) if getattr(d, "taxa_conversao", None) is not None else None
        ),
        "favorecido_socios_declarados": getattr(d, "favorecido_socios_declarados", None),
        "plano_trabalho_id": (
            str(d.plano_trabalho_id) if getattr(d, "plano_trabalho_id", None) else None
        ),
        "subrubrica_codigo": getattr(d, "subrubrica_codigo", None),
        "declaracao_ausencia_parentesco": getattr(d, "declaracao_ausencia_parentesco", None),
    }


def listar_despesas_rede(
    db: Session,
    rede_id: str,
    ies: str | None = None,
    tema_id: str | None = None,
    ano: int | None = None,
) -> list[dict]:
    """Lista despesas da rede com filtros globais (ies, tema_id, ano)."""
    query = db.query(DespesaRede).filter(DespesaRede.rede_id == rede_id)
    query = aplicar_filtros_cruzados(
        query, db, rede_id, DespesaRede, ies=ies, tema_id=tema_id, ano=ano
    )
    itens = query.order_by(
        DespesaRede.data_despesa.desc().nullslast(), DespesaRede.criado_em.desc()
    ).all()
    return [_serializar_despesa_item(d) for d in itens]


def obter_despesa_rede(db: Session, rede_id: str, despesa_id: uuid.UUID) -> dict:
    """Obtém detalhes de uma despesa específica da rede."""
    item = (
        db.query(DespesaRede)
        .filter(DespesaRede.rede_id == rede_id, DespesaRede.id == despesa_id)
        .first()
    )
    if not item:
        raise HTTPException(status_code=404, detail="Despesa não encontrada.")
    return _serializar_despesa_item(item)


def listar_repasses_rede(
    db: Session,
    rede_id: str,
    ies: str | None = None,
    tema_id: str | None = None,
    ano: int | None = None,
) -> list[dict]:
    """Lista repasses da rede com filtros globais (ies, tema_id, ano)."""
    query = db.query(RepasseRecurso).filter(RepasseRecurso.rede_id == rede_id)
    query = aplicar_filtros_cruzados(
        query, db, rede_id, RepasseRecurso, ies=ies, tema_id=tema_id, ano=ano
    )
    itens = query.order_by(RepasseRecurso.criado_em.desc()).all()
    resultado = []
    for r in itens:
        valor = float(r.valor_repassado) if r.valor_repassado is not None else 0.0
        resultado.append(
            {
                "id": str(r.id),
                "rede_id": r.rede_id,
                "tipo_instrumento": r.tipo_instrumento,
                "numero_processo": r.numero_processo,
                "numero_auxpe": r.numero_auxpe,
                "ies": r.ies,
                "tema_id": r.tema_id,
                "ano": r.ano,
                "valor_repassado": valor,
                # alias legado consumido pelo frontend (antes lia coluna inexistente → HTTP 500)
                "valor_total": valor,
                "data_repasse": _iso(r.data_repasse),
                "situacao": r.situacao,
                "arquivo_id": str(r.arquivo_id) if r.arquivo_id else None,
            }
        )
    return resultado


def obter_teto_rede(db: Session, rede_id: str) -> TetoOrcamentarioResponse:
    """Retorna o teto orçamentário da rede a partir dos parâmetros salvos ou do porte em tema_ppg."""
    params = (
        db.query(RedeParametrosOrcamentarios)
        .filter(RedeParametrosOrcamentarios.rede_id == rede_id)
        .first()
    )
    if params:
        qtd_ies = int(params.qtd_ies or 0)
        porte_ppgs = int(params.porte_agregado_ppgs or 0)
    else:
        qtd_ies = db.query(DiagnosticoIes).filter(DiagnosticoIes.rede_id == rede_id).count()
        ppgs = db.query(TemaPpg).filter(TemaPpg.rede_id == rede_id).all()
        vistos = {
            (str(p.ies), str(p.codigo_ppg))
            for p in ppgs
            if str(p.nota or "").strip().upper() in ("3", "4", "5", "6", "7")
            and str(getattr(p, "situacao_ppg", "em_funcionamento") or "em_funcionamento")
            .strip()
            .lower()
            not in ("em_desativacao", "desativado")
        }
        porte_ppgs = len(vistos)

    calc = calcular_teto_por_porte(porte_ppgs, qtd_ies)
    teto_total = float(calc["teto_total_4_anos"])
    linhas = db.query(Orcamento).filter(Orcamento.rede_id == rede_id).all()
    aprovado_atual = sum(float(o.aprovado or 0.0) for o in linhas)
    pct = round((aprovado_atual / teto_total) * 100.0, 2) if teto_total > 0 else 0.0

    memoria = (
        f"Teto anual = 100.000 × min({int(calc['porte_agregado_ppgs'])}, "
        f"12×{int(calc['qtd_ies'])}={12 * int(calc['qtd_ies'])}) "
        f"+ 1.000.000 × {int(calc['qtd_ies'])} = R$ {float(calc['teto_anual']):,.2f}; "
        f"Teto 4 anos = 4 × R$ {float(calc['teto_anual']):,.2f} = R$ {teto_total:,.2f}"
    )

    return TetoOrcamentarioResponse(
        rede_id=rede_id,
        qtd_ies=int(calc["qtd_ies"]),
        porte_agregado_ppgs=int(calc["porte_agregado_ppgs"]),
        porte_agregado_limitado=int(calc["porte_agregado_limitado"]),
        teto_anual=float(calc["teto_anual"]),
        teto_total_4_anos=teto_total,
        valor_aprovado_atual=round(aprovado_atual, 2),
        percentual_utilizado=pct,
        memoria_calculo=memoria,
    )


def salvar_parametros_orcamentarios(
    db: Session, rede_id: str, payload: ParametrosOrcamentariosPayload
) -> RedeParametrosOrcamentarios:
    """Cria ou atualiza os parâmetros orçamentários da rede (FIN-002)."""
    calc = calcular_teto_por_porte(payload.porte_agregado_ppgs, payload.qtd_ies)
    teto_anual = float(calc["teto_anual"])
    teto_total = float(calc["teto_total_4_anos"])
    if payload.valor_aprovado is not None and payload.valor_aprovado > teto_total:
        raise HTTPException(
            status_code=422,
            detail=f"valor_aprovado ({payload.valor_aprovado}) excede o teto dos 4 anos ({teto_total}).",
        )

    reg = (
        db.query(RedeParametrosOrcamentarios)
        .filter(RedeParametrosOrcamentarios.rede_id == rede_id)
        .first()
    )
    if not reg:
        reg = RedeParametrosOrcamentarios(rede_id=rede_id)
        db.add(reg)

    reg.qtd_ies = int(calc["qtd_ies"])
    reg.porte_agregado_ppgs = int(calc["porte_agregado_ppgs"])
    reg.porte_agregado_limitado = int(calc["porte_agregado_limitado"])
    reg.teto_anual = teto_anual
    reg.teto_total_4_anos = teto_total
    reg.valor_solicitado = payload.valor_solicitado
    reg.valor_aprovado = payload.valor_aprovado
    reg.percentual_reducao = payload.percentual_reducao
    reg.arquivo_readequacao_id = payload.arquivo_readequacao_id
    db.commit()
    db.refresh(reg)
    return reg


_CONTRAPARTIDAS_OBRIGATORIAS_AUXPE = (
    "VI_MANUTENCAO_INSTITUCIONAL",
    "VII_ASSINATURAS_ANUIDADES",
    "VIII_LOCACAO_EQUIPAMENTOS_ROTINEIROS",
)


def obter_cobertura_contrapartidas(db: Session, rede_id: str) -> CoberturaContrapartidasResponse:
    """Verifica cobertura de contrapartidas por IES e obrigações do Manual AUXPE (FIN-012)."""
    ies_rede = sorted(
        {r.ies for r in db.query(DiagnosticoIes).filter(DiagnosticoIes.rede_id == rede_id).all()}
    )
    itens = db.query(Contrapartida).filter(Contrapartida.rede_id == rede_id).all()

    ies_com_contra = {c.ies for c in itens if c.ies}
    ies_sem = [ies for ies in ies_rede if ies not in ies_com_contra]

    codigos_presentes = {str(c.codigo_contrapartida or "").strip().upper() for c in itens}
    obrigatorias_faltantes = [
        cod for cod in _CONTRAPARTIDAS_OBRIGATORIAS_AUXPE if cod not in codigos_presentes
    ]

    nao_cumpridas = [
        {
            "id": str(c.id),
            "ies": c.ies,
            "codigo_contrapartida": c.codigo_contrapartida,
            "status": c.status,
        }
        for c in itens
        if str(c.status or "").strip().lower() == "nao_cumprida"
    ]

    atende = not ies_sem and not obrigatorias_faltantes and not nao_cumpridas
    return CoberturaContrapartidasResponse(
        rede_id=rede_id,
        ies_rede=ies_rede,
        ies_sem_contrapartida=ies_sem,
        obrigatorias_nao_declaradas=obrigatorias_faltantes,
        nao_cumpridas=nao_cumpridas,
        atende_regra=atende,
    )


def listar_catalogo_subrubricas(db: Session) -> list[CatalogoSubrubricaItem]:
    """Lista as 26 subrubricas oficiais do Manual AUXPE (FIN-004)."""
    rows = (
        db.query(CatalogoSubrubricaAuxpe)
        .filter(CatalogoSubrubricaAuxpe.ativo.is_(True))
        .order_by(CatalogoSubrubricaAuxpe.categoria, CatalogoSubrubricaAuxpe.codigo)
        .all()
    )
    return [CatalogoSubrubricaItem.model_validate(r) for r in rows]


def _verificar_alertas_uso_cartao_despesa(
    db: Session, rede_id: str, repasse_id: Any, data_despesa_str: str
) -> list[str]:
    """Consulta vw_uso_cartao_dia_mes após lançamento e retorna alertas não bloqueantes (F-07)."""
    try:
        row = (
            db.execute(
                sa_text(
                    "SELECT qtd_saques_dia, valor_saques_mes, valor_boletos_mes, "
                    "excede_limite_saques_dia, excede_limite_saques_mes, "
                    "excede_limite_boletos_dia, excede_limite_boletos_mes, excede_limite_ted_dia "
                    "FROM vw_uso_cartao_dia_mes "
                    "WHERE rede_id = :r AND repasse_id = :rep AND data_despesa = :dt "
                    "LIMIT 1"
                ),
                {"r": rede_id, "rep": repasse_id, "dt": data_despesa_str},
            )
            .mappings()
            .first()
        )
    except Exception:
        return []
    if not row:
        return []
    alertas: list[str] = []
    if row["excede_limite_saques_dia"]:
        alertas.append(
            f"Alerta Cartão BB: {int(row['qtd_saques_dia'])} saques no dia (limite: 5 saques/dia — Manual AUXPE Seção 4-b)."
        )
    if row["excede_limite_saques_mes"]:
        alertas.append(
            f"Alerta Cartão BB: saques no mês atingiram R$ {float(row['valor_saques_mes']):,.2f} (limite mensal: R$ 40.000,00)."
        )
    if row["excede_limite_boletos_mes"]:
        alertas.append(
            f"Alerta Cartão BB: boletos/GRUs no mês atingiram R$ {float(row['valor_boletos_mes']):,.2f} (limite mensal: R$ 120.000,00)."
        )
    if row["excede_limite_boletos_dia"]:
        alertas.append(
            "Alerta Cartão BB: boletos/GRUs no dia excedem o limite diário de R$ 20.000,00."
        )
    if row["excede_limite_ted_dia"]:
        alertas.append(
            "Alerta Cartão BB: TEDs em TAA no dia excedem o limite diário de R$ 20.000,00."
        )
    return alertas


def obter_uso_cartao(
    db: Session,
    rede_id: str,
    repasse_id: str | None = None,
    mes: str | None = None,
) -> UsoCartaoResumoResponse:
    """Consome `vw_uso_cartao_dia_mes` para expor limites diários/mensais do Cartão BB (F-07)."""
    conds = ["rede_id = :r"]
    params: dict[str, Any] = {"r": rede_id}
    if repasse_id:
        conds.append("repasse_id::text = :rep")
        params["rep"] = repasse_id.strip()
    if mes and len(mes.strip()) >= 7:
        conds.append("TO_CHAR(mes_referencia, 'YYYY-MM') = :mes")
        params["mes"] = mes.strip()[:7]

    rows = (
        db.execute(
            sa_text(
                f"SELECT rede_id, repasse_id, data_despesa, mes_referencia, "
                f"qtd_saques_dia, valor_saques_dia, valor_boletos_dia, valor_ted_dia, "
                f"valor_saques_mes, valor_boletos_mes, excede_limite_saques_dia, "
                f"excede_limite_saques_mes, excede_limite_boletos_dia, "
                f"excede_limite_boletos_mes, excede_limite_ted_dia "
                f"FROM vw_uso_cartao_dia_mes WHERE {' AND '.join(conds)} "
                f"ORDER BY data_despesa DESC"
            ),
            params,
        )
        .mappings()
        .all()
    )

    itens = [
        UsoCartaoItemResponse(
            rede_id=r["rede_id"],
            repasse_id=r["repasse_id"],
            data_despesa=r["data_despesa"],
            mes_referencia=r["mes_referencia"],
            qtd_saques_dia=int(r["qtd_saques_dia"] or 0),
            valor_saques_dia=float(r["valor_saques_dia"] or 0.0),
            valor_boletos_dia=float(r["valor_boletos_dia"] or 0.0),
            valor_ted_dia=float(r["valor_ted_dia"] or 0.0),
            valor_saques_mes=float(r["valor_saques_mes"] or 0.0),
            valor_boletos_mes=float(r["valor_boletos_mes"] or 0.0),
            excede_limite_saques_dia=bool(r["excede_limite_saques_dia"]),
            excede_limite_saques_mes=bool(r["excede_limite_saques_mes"]),
            excede_limite_boletos_dia=bool(r["excede_limite_boletos_dia"]),
            excede_limite_boletos_mes=bool(r["excede_limite_boletos_mes"]),
            excede_limite_ted_dia=bool(r["excede_limite_ted_dia"]),
        )
        for r in rows
    ]

    return UsoCartaoResumoResponse(
        rede_id=rede_id,
        total_registros=len(itens),
        excede_limite_saques_mes=any(i.excede_limite_saques_mes for i in itens),
        excede_limite_boletos_mes=any(i.excede_limite_boletos_mes for i in itens),
        excede_limite_saques_dia=any(i.excede_limite_saques_dia for i in itens),
        excede_limite_boletos_dia=any(i.excede_limite_boletos_dia for i in itens),
        excede_limite_ted_dia=any(i.excede_limite_ted_dia for i in itens),
        max_saques_dia=max((i.qtd_saques_dia for i in itens), default=0),
        maior_valor_saques_mes=max((i.valor_saques_mes for i in itens), default=0.0),
        maior_valor_boletos_mes=max((i.valor_boletos_mes for i in itens), default=0.0),
        itens=itens,
    )


def obter_execucao_financeira_ies(
    db: Session,
    rede_id: str,
    ies: str | None = None,
) -> list[ExecucaoFinanceiraIesItem]:
    """Consome `vw_analitico_execucao_financeira_ies` (K-03)."""
    conds = ["rede_id = :r"]
    params: dict[str, Any] = {"r": rede_id}
    if ies and ies.strip() and ies.strip().lower() not in ("todos", "todas"):
        conds.append("LOWER(TRIM(ies)) = :ies")
        params["ies"] = ies.strip().lower()

    rows = (
        db.execute(
            sa_text(
                f"SELECT rede_id, ies, papel, regiao, uf, "
                f"orcamento_aprovado, orcamento_empenhado, orcamento_executado, "
                f"total_contrapartidas, contrapartidas_cumpridas, "
                f"total_fap_estimado, total_fap_executado "
                f"FROM vw_analitico_execucao_financeira_ies WHERE {' AND '.join(conds)} "
                f"ORDER BY ies"
            ),
            params,
        )
        .mappings()
        .all()
    )
    return [
        ExecucaoFinanceiraIesItem(
            rede_id=r["rede_id"],
            ies=r["ies"],
            papel=r["papel"],
            regiao=r["regiao"],
            uf=r["uf"],
            orcamento_aprovado=float(r["orcamento_aprovado"] or 0.0),
            orcamento_empenhado=float(r["orcamento_empenhado"] or 0.0),
            orcamento_executado=float(r["orcamento_executado"] or 0.0),
            total_contrapartidas=int(r["total_contrapartidas"] or 0),
            contrapartidas_cumpridas=int(r["contrapartidas_cumpridas"] or 0),
            total_fap_estimado=float(r["total_fap_estimado"] or 0.0),
            total_fap_executado=float(r["total_fap_executado"] or 0.0),
        )
        for r in rows
    ]


# ── Devoluções via GRU (Form 9.11) ────────────────────────────────────────────

_CAMPOS_DEVOLUCAO_EDITAVEIS = (
    "orcamento_id",
    "repasse_id",
    "numero_gru",
    "valor",
    "data_devolucao",
    "motivo",
    "natureza",
    "comprovante_arquivo_id",
)


def _exigir_comprovante_pdf(db: Session, rede: str, arquivo_id: uuid.UUID) -> None:
    arq = db.query(Arquivo).filter(Arquivo.id == arquivo_id).first()
    if arq is None or (arq.rede_id is not None and arq.rede_id != rede):
        raise HTTPException(404, "Comprovante (arquivo) não encontrado na rede.")
    nome = (arq.nome_original or "").lower()
    if arq.mime_type != "application/pdf" and not nome.endswith(".pdf"):
        raise HTTPException(422, "O comprovante da GRU deve ser um arquivo PDF.")


def _resolver_vinculos_devolucao(
    db: Session, rede: str, orcamento_id: str | None, repasse_id: uuid.UUID | None
) -> tuple[Orcamento | None, RepasseRecurso | None]:
    orc = obter_orcamento(db, rede, orcamento_id) if orcamento_id else None
    rep = None
    if repasse_id:
        rep = (
            db.query(RepasseRecurso)
            .filter(RepasseRecurso.rede_id == rede, RepasseRecurso.id == repasse_id)
            .first()
        )
        if rep is None:
            raise HTTPException(404, f"Repasse '{repasse_id}' não encontrado na rede '{rede}'.")
    if not orc and not rep:
        raise HTTPException(422, "Informe orcamento_id e/ou repasse_id.")
    return orc, rep


def _exigir_gru_unica(
    db: Session, rede: str, numero_gru: str, ignorar_id: uuid.UUID | None = None
) -> None:
    q = db.query(Devolucao.id).filter(Devolucao.rede_id == rede, Devolucao.numero_gru == numero_gru)
    if ignorar_id:
        q = q.filter(Devolucao.id != ignorar_id)
    if q.first():
        raise HTTPException(409, f"Já existe devolução registrada com a GRU '{numero_gru}'.")


def _aplicar_vinculos_devolucao(d: Devolucao, orc: Orcamento | None, rep: RepasseRecurso | None):
    d.orcamento_id = orc.id if orc else None
    d.repasse_id = rep.id if rep else None
    d.ies = (orc.ies if orc else None) or (rep.ies if rep else None)
    d.tema_id = (orc.tema_id if orc else None) or (rep.tema_id if rep else None)


def listar_devolucoes(
    db: Session,
    rede: str,
    orcamento_id: str | None = None,
    repasse_id: uuid.UUID | None = None,
    exercicio: int | None = None,
) -> list[Devolucao]:
    q = db.query(Devolucao).filter(Devolucao.rede_id == rede)
    if orcamento_id:
        q = q.filter(Devolucao.orcamento_id == orcamento_id)
    if repasse_id:
        q = q.filter(Devolucao.repasse_id == repasse_id)
    if exercicio:
        q = q.filter(Devolucao.exercicio == exercicio)
    return q.order_by(Devolucao.data_devolucao.desc(), Devolucao.criado_em.desc()).all()


def obter_devolucao(db: Session, rede: str, devolucao_id: uuid.UUID) -> Devolucao:
    d = db.query(Devolucao).filter(Devolucao.rede_id == rede, Devolucao.id == devolucao_id).first()
    if d is None:
        raise HTTPException(404, "Devolução (GRU — Formulário 9.11) não encontrada.")
    return d


def criar_devolucao(
    db: Session,
    rede: str,
    dados: DevolucaoCreate,
    user: dict,
    *,
    commit: bool = True,
) -> Devolucao:
    exigir_pode_gerir_rede(db, user, rede)
    orc, rep = _resolver_vinculos_devolucao(db, rede, dados.orcamento_id, dados.repasse_id)
    _exigir_comprovante_pdf(db, rede, dados.comprovante_arquivo_id)
    _exigir_gru_unica(db, rede, dados.numero_gru)

    d = Devolucao(
        rede_id=rede,
        relatorio_id=dados.relatorio_id,
        exercicio=dados.data_devolucao.year,
        valor=dados.valor,
        motivo=dados.motivo,
        natureza=dados.natureza,
        numero_gru=dados.numero_gru,
        data_devolucao=dados.data_devolucao,
        comprovante_arquivo_id=dados.comprovante_arquivo_id,
    )
    _aplicar_vinculos_devolucao(d, orc, rep)
    db.add(d)
    db.commit() if commit else db.flush()
    db.refresh(d)
    return d


def atualizar_devolucao(
    db: Session, rede: str, devolucao_id: uuid.UUID, dados: DevolucaoUpdate, user: dict
) -> Devolucao:
    exigir_pode_gerir_rede(db, user, rede)
    d = obter_devolucao(db, rede, devolucao_id)
    campos = dados.model_dump(exclude_unset=True)
    for nome in ("numero_gru", "valor", "data_devolucao", "motivo", "natureza"):
        if nome in campos and campos[nome] is None:
            raise HTTPException(422, f"{nome} não pode ser nulo.")

    if "orcamento_id" in campos or "repasse_id" in campos:
        orc_id = campos.get("orcamento_id", d.orcamento_id)
        rep_id = campos.get("repasse_id", d.repasse_id)
        orc, rep = _resolver_vinculos_devolucao(db, rede, orc_id, rep_id)
        _aplicar_vinculos_devolucao(d, orc, rep)
    if campos.get("comprovante_arquivo_id"):
        _exigir_comprovante_pdf(db, rede, campos["comprovante_arquivo_id"])
        d.comprovante_arquivo_id = campos["comprovante_arquivo_id"]
    if "numero_gru" in campos:
        _exigir_gru_unica(db, rede, campos["numero_gru"].strip(), ignorar_id=d.id)
        d.numero_gru = campos["numero_gru"].strip()
    if "data_devolucao" in campos:
        if campos["data_devolucao"] > datetime.now(UTC).date():
            raise HTTPException(422, "data_devolucao não pode estar no futuro.")
        d.data_devolucao = campos["data_devolucao"]
        d.exercicio = d.data_devolucao.year
    for nome in ("valor", "motivo", "natureza"):
        if nome in campos:
            setattr(d, nome, campos[nome].strip() if nome == "motivo" else campos[nome])
    db.commit()
    db.refresh(d)
    return d


# ── Parecer da prestação de contas — Form 9.10 (3.7.9 e 4.2 B) ────────────────

_STATUS_PEDIDO_POR_PARECER = {
    "em_diligencia": "prest_pendencia",
    "aprovada": "prest_aprovada",
    "aprovada_com_ressalva": "prest_aprovada",
    "rejeitada_inadimplente": "prest_inadimplente",
}
_STATUS_PEDIDO_ANALISAVEIS = ("prest_em_analise", "prest_pendencia", "prest_pendente")


def _situacao_beneficiario_apos_parecer(db: Session, rede: str, pedido, situacao: str) -> None:
    """Rejeição marca o beneficiário como inadimplente; aprovação o regulariza."""
    from app.models.onda0_entidades import BeneficiarioRede

    if not pedido.beneficiario_id:
        return
    ben = (
        db.query(BeneficiarioRede)
        .filter(BeneficiarioRede.rede_id == rede, BeneficiarioRede.id == pedido.beneficiario_id)
        .first()
    )
    if ben is None:
        return
    if situacao == "rejeitada_inadimplente":
        ben.situacao_prestacao_contas = "inadimplente"
    elif situacao in ("aprovada", "aprovada_com_ressalva") and (
        ben.situacao_prestacao_contas == "inadimplente"
    ):
        ben.situacao_prestacao_contas = "adimplente"


def registrar_parecer_prestacao(
    db: Session, rede: str, pedido_id: str, dados: ParecerPrestacaoPayload, user: dict
) -> dict[str, Any]:
    """Parecer do aprovador: consolida `executado`, baixa `Reservado − Executado` e registra GRU."""
    from app.core.events import dispatch
    from app.services import membros_repo, pedidos_repo, reserva_orcamentaria
    from app.services.aprovacao_pedidos import validar_decisao_pedido

    exigir_pode_gerir_rede(db, user, rede)
    pedido = pedidos_repo.obter(db, rede, pedido_id)
    if pedido is None:
        raise HTTPException(404, f"Pedido '{pedido_id}' não encontrado na rede '{rede}'.")
    if pedido.status not in _STATUS_PEDIDO_ANALISAVEIS:
        raise HTTPException(
            422,
            f"Só cabe parecer em pedido com prestação enviada (status atual: '{pedido.status}').",
        )

    email = str(user.get("email") or "")
    ctx = {**user, "papel": membros_repo.papel_ativo(db, rede, email) if email else None}
    validar_decisao_pedido(db, rede, ctx, user, {}, pedido)

    antes = pedidos_repo.para_dict(pedido)
    extras = dict(pedido.dados_extras or {})
    prestacao = dict(extras.get("prestacao") or {})
    situacao = dados.situacao

    resultado: dict[str, Any] = {}
    if situacao in ("aprovada", "aprovada_com_ressalva"):
        valor_exec = (
            dados.valor_executado
            if dados.valor_executado is not None
            else prestacao.get("valor_executado")
        )
        if valor_exec is None:
            raise HTTPException(422, "valor_executado é obrigatório para aprovar a prestação.")
        resultado = reserva_orcamentaria.baixar_na_prestacao(db, rede, pedido, float(valor_exec))
        prestacao["valor_executado"] = resultado["executado"]

        # Eventual GRU: a diferença não utilizada já restituída não é cobrada de novo.
        devolvido = 0.0
        if dados.gru_devolucao_id:
            gru = obter_devolucao(db, rede, dados.gru_devolucao_id)
            if gru.natureza != NATUREZA_DEVOLUCAO_SALDO:
                raise HTTPException(
                    422, "A GRU informada não é de saldo não executado (Form 9.11)."
                )
            if pedido.orcamento_id and gru.orcamento_id not in (None, pedido.orcamento_id):
                raise HTTPException(422, "A GRU pertence a outra linha orçamentária.")
            devolvido = round(float(gru.valor), 2)
            prestacao["gru_devolucao_id"] = str(gru.id)
        resultado["devolvido_gru"] = devolvido
        resultado["diferenca_a_restituir"] = round(max(0.0, resultado["diferenca"] - devolvido), 2)
        prestacao["diferenca_a_restituir"] = resultado["diferenca_a_restituir"]
    elif situacao == "rejeitada_inadimplente":
        # Reserva permanece (STATUS_COM_RESERVA) até a restituição ou regularização.
        resultado = {"diferenca_a_restituir": reserva_orcamentaria._num(pedido.valor_reservado)}

    prestacao.update(
        {
            "situacao": situacao,
            "parecer": dados.parecer,
            "parecer_por": user.get("email") or user.get("sub"),
            "parecer_em": datetime.now(UTC).isoformat(),
            "prazo_resposta": dados.prazo_resposta.isoformat() if dados.prazo_resposta else None,
        }
    )
    extras["prestacao"] = json.loads(json.dumps(prestacao, default=str))
    pedido.dados_extras = extras
    pedido.status = _STATUS_PEDIDO_POR_PARECER[situacao]
    _situacao_beneficiario_apos_parecer(db, rede, pedido, situacao)
    db.commit()
    db.refresh(pedido)

    dispatch(db, rede, "pedidos", str(pedido.id), antes, pedidos_repo.para_dict(pedido))
    return {
        "ok": True,
        "pedido_id": str(pedido.id),
        "status": pedido.status,
        "situacao": situacao,
        **resultado,
    }
