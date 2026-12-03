# -*- coding: utf-8 -*-
"""
pedidos.py — Schemas Pydantic e regras de validação da CAPES para o Módulo de Pedidos.

Aplica as travas de vigência estritas do Edital CAPES para concessão/implementação
de bolsas de mobilidade acadêmica (Dimensão 5):
* Doutorado Sanduíche: 4 a 9 meses.
* Professor Visitante (Sênior/Júnior): 2 a 10 meses.
* Capacitação Curta: 15 dias a 3 meses (0,5 a 3 meses).
* Professor Visitante no Brasil (IN): até 12 meses.
* Jovem Talento / Pós-Doc (IN): mínimo de 6 meses.
"""

import re
from datetime import date
from typing import Any, Literal
from uuid import UUID

from pydantic import BaseModel, Field, model_validator

from app.core.duracao_canonica import validar_faixa_duracao_modalidade


# ── Constantes Canônicas de Modalidades de Bolsas ──────────────────────────────
MODALIDADE_DOUTORADO_SANDUICHE = "DOUTORADO_SANDUICHE"
MODALIDADE_DOUTORADO_SANDUICHE_BRASIL = "DOUTORADO_SANDUICHE_BRASIL"
MODALIDADE_PROF_VISITANTE_OUT = "PROFESSOR_VISITANTE_OUT"
MODALIDADE_CAPACITACAO_CURTA = "CAPACITACAO_CURTA"
MODALIDADE_PROF_VISITANTE_IN = "PROFESSOR_VISITANTE_IN"
MODALIDADE_JOVEM_TALENTO = "JOVEM_TALENTO"
MODALIDADE_POS_DOC_IN = "POS_DOC_IN"


def remover_acentos(texto: str) -> str:
    """Remove caracteres acentuados comuns para comparação textual robusta."""
    return (
        texto.lower()
        .replace("á", "a")
        .replace("à", "a")
        .replace("ã", "a")
        .replace("â", "a")
        .replace("é", "e")
        .replace("ê", "e")
        .replace("í", "i")
        .replace("ó", "o")
        .replace("õ", "o")
        .replace("ô", "o")
        .replace("ú", "u")
        .replace("ç", "c")
    )


def identificar_modalidade_bolsa(
    item_ou_modalidade: str | None,
    rubrica: str | None = None,
    calculo: str | None = None,
) -> str | None:
    """
    Identifica se o item/modalidade do pedido corresponde a uma bolsa CAPES
    e retorna o código canônico da modalidade.
    """
    if not item_ou_modalidade and not rubrica:
        return None

    texto = remover_acentos(str(item_ou_modalidade or ""))
    rub = remover_acentos(str(rubrica or ""))
    calc = remover_acentos(str(calculo or ""))

    # 1. Doutorado Sanduíche (Brasil IN vs Exterior OUT)
    if "doutorado" in texto and ("sanduiche" in texto or "sandu" in texto):
        if "brasil" in texto or " in" in texto or "inbound" in texto:
            return MODALIDADE_DOUTORADO_SANDUICHE_BRASIL
        return MODALIDADE_DOUTORADO_SANDUICHE

    # 2. Capacitação Curta / Estágio Curto
    if "capacitacao" in texto and ("curta" in texto or "curto" in texto or "estagio" in texto):
        return MODALIDADE_CAPACITACAO_CURTA
    if "estagio" in texto and ("curta" in texto or "curto" in texto):
        return MODALIDADE_CAPACITACAO_CURTA
    if "capacitacao" in texto and "curta" in texto:
        return MODALIDADE_CAPACITACAO_CURTA

    # 3. Professor Visitante no Brasil (IN)
    if (
        "professor" in texto
        and "visitante" in texto
        and ("brasil" in texto or " in" in texto or "estrangeiro" in texto)
    ):
        return MODALIDADE_PROF_VISITANTE_IN
    if "visitante" in texto and "brasil" in texto:
        return MODALIDADE_PROF_VISITANTE_IN

    # 4. Professor Visitante no Exterior (OUT - Sênior ou Júnior)
    if "professor" in texto and ("visitante" in texto or "senior" in texto or "junior" in texto):
        if (
            "exterior" in texto
            or "senior" in texto
            or "junior" in texto
            or "out" in texto
            or "saida" in texto
        ):
            return MODALIDADE_PROF_VISITANTE_OUT
        if rub == "bolsas" and "brasil" not in texto:
            return MODALIDADE_PROF_VISITANTE_OUT

    # 5. Jovem Talento
    if "jovem" in texto and "talento" in texto:
        return MODALIDADE_JOVEM_TALENTO

    # 6. Pós-Doutorado (IN)
    if (
        ("pos" in texto and "doc" in texto)
        or "pos-doutorado" in texto
        or "pos_doutorado" in texto
        or "pos doutorado" in texto
    ):
        return MODALIDADE_POS_DOC_IN

    # Se a rubrica for explicitamente bolsas, tenta aproximações mais amplas
    if rub == "bolsas" or calc in ("bolsa_brasil", "bolsa_exterior"):
        if "sanduiche" in texto:
            return MODALIDADE_DOUTORADO_SANDUICHE
        if "capacita" in texto:
            return MODALIDADE_CAPACITACAO_CURTA
        if "jovem" in texto:
            return MODALIDADE_JOVEM_TALENTO
        if "pos" in texto:
            return MODALIDADE_POS_DOC_IN

    return None


def validar_regras_duracao_capes(
    modalidade_canonica: str,
    duracao_meses: float | None,
    duracao_dias: int | None = None,
):
    """
    Aplica as travas estritas de vigência da CAPES:
    * Doutorado Sanduíche (Exterior): 4 a 9 meses.
    * Doutorado Sanduíche no Brasil (IN): 6 a 10 meses.
    * Professor Visitante (Sênior/Júnior): 2 a 10 meses.
    * Capacitação Curta: 15 dias a 3 meses (0,5 a 3 meses ou 15 a 90 dias).
    * Professor Visitante no Brasil (IN): até 12 meses.
    * Jovem Talento / Pós-Doc (IN): 6 a 12 meses por período.
    """
    if duracao_meses is None and duracao_dias is None:
        return
    validar_faixa_duracao_modalidade(
        modalidade_canonica,
        duracao_meses,
        duracao_dias,
        rejeitar_meses_em_curta_legado=False,
    )


def extrair_meses_do_payload(dados: dict) -> float | None:
    """Extrai o número de meses da bolsa de diferentes estruturas possíveis no payload do pedido."""
    # 1. Campo direto no topo
    if dados.get("meses") is not None:
        try:
            return float(dados["meses"])
        except (ValueError, TypeError):
            pass

    # 2. Em calculo_campos
    calc_campos = dados.get("calculo_campos")
    if isinstance(calc_campos, dict) and calc_campos.get("meses") is not None:
        try:
            return float(calc_campos["meses"])
        except (ValueError, TypeError):
            pass

    # 3. Em campos_valores (array de {nome, valor})
    campos_valores = dados.get("campos_valores")
    if isinstance(campos_valores, list):
        for item in campos_valores:
            if isinstance(item, dict) and item.get("nome") in (
                "meses",
                "duracao_meses",
                "tempo_bolsa",
            ):
                try:
                    return float(item.get("valor"))
                except (ValueError, TypeError):
                    pass
    elif isinstance(campos_valores, dict) and campos_valores.get("meses") is not None:
        try:
            return float(campos_valores["meses"])
        except (ValueError, TypeError):
            pass

    return None


def extrair_dias_do_payload(dados: dict) -> int | None:
    """Extrai dias calculados ou informados diretamente no pedido."""
    if dados.get("duracao_dias") is not None:
        try:
            return int(dados["duracao_dias"])
        except (ValueError, TypeError):
            pass

    memoria = dados.get("memoria_calculo")
    if isinstance(memoria, dict) and memoria.get("dias") is not None:
        try:
            return int(memoria["dias"])
        except (ValueError, TypeError):
            pass

    return None


def validar_payload_pedido_bolsa(payload: dict) -> dict:
    """
    Função utilitária executada antes de salvar um pedido na coleção 'pedidos'.
    Se for uma bolsa ou solicitação de mobilidade com vigência informada,
    valida rigorosamente contra as diretrizes da CAPES.
    """
    item = payload.get("item") or payload.get("item_id") or payload.get("modalidade")
    rubrica = payload.get("rubrica")
    calculo = payload.get("calculo") or (payload.get("memoria_calculo") or {}).get("modo")

    modalidade_norm = identificar_modalidade_bolsa(item, rubrica, calculo)
    if modalidade_norm:
        meses = extrair_meses_do_payload(payload)
        dias = extrair_dias_do_payload(payload)
        status_pedido = payload.get("status")

        # Em rascunho sem valor preenchido não bloqueia; bloqueia se o valor preenchido for inválido
        # ou se o pedido estiver sendo enviado/aprovado.
        if meses is not None or dias is not None:
            validar_regras_duracao_capes(modalidade_norm, meses, dias)
        elif status_pedido in ("enviado", "aprovado", "em_execucao", "executado"):
            # Para modalidades que exigem vigência, se enviado sem duração, acusa falta
            raise ValueError(
                f"A vigência (meses de duração) é obrigatória para pedidos de bolsas na modalidade {modalidade_norm}."
            )

    return payload


# ── Schemas Pydantic para Solicitação / Implementação de Bolsas ──────────────


class SolicitacaoBolsaPayload(BaseModel):
    """Payload específico para solicitação ou implementação de bolsas no Módulo de Pedidos."""

    instituicao_id: str = Field(..., description="IES solicitante (sigla)")
    modalidade: str = Field(
        ..., description="Modalidade da bolsa (Doutorado Sanduíche, Professor Visitante, etc.)"
    )
    beneficiario_nome: str | None = Field(None, description="Nome do beneficiário")
    beneficiario_email: str | None = Field(None, description="E-mail do beneficiário")
    beneficiario_cpf: str | None = Field(None, description="CPF do beneficiário (quando couber)")
    duracao_meses: float | None = Field(None, description="Duração em meses")
    duracao_dias: int | None = Field(None, description="Duração em dias (ex: capacitação curta)")
    data_inicio: str | None = Field(None, description="Data prevista de início (AAAA-MM-DD)")
    pais_destino: str | None = Field(None, description="País de destino ou origem")
    tema_id: UUID | str | None = Field(None, description="Tema estratégico associado")
    projeto_id: str | None = Field(None, description="Projeto orçamentário associado")
    valor: float | None = Field(None, description="Valor estimado ou calculado")
    observacoes: str | None = Field(None, description="Justificativa ou observações")

    @model_validator(mode="after")
    def validar_vigencia_capes(self) -> "SolicitacaoBolsaPayload":
        modalidade_norm = identificar_modalidade_bolsa(self.modalidade, rubrica="bolsas")
        if modalidade_norm:
            validar_regras_duracao_capes(modalidade_norm, self.duracao_meses, self.duracao_dias)
        return self


class PedidoGenericoPayload(BaseModel):
    """Schema Pydantic genérico para pedidos com validação de regras de bolsas da CAPES."""

    id: str | None = None
    rubrica: str | None = None
    item: str | None = None
    item_id: str | None = None
    descricao: str | None = None
    status: str | None = "rascunho"
    valor: float | None = None
    meses: float | None = None
    data_inicio: str | None = None
    data_ida: str | None = None
    data_volta: str | None = None
    ies: str | None = None
    tema: str | None = None
    projeto_id: str | None = None
    beneficiario: str | None = None
    beneficiario_email: str | None = None
    beneficiario_id: str | None = None
    calculo_campos: dict[str, Any] | None = None
    memoria_calculo: dict[str, Any] | None = None
    campos_valores: list[dict[str, Any]] | dict[str, Any] | None = None

    @model_validator(mode="after")
    def validar_regras_bolsa(self) -> "PedidoGenericoPayload":
        payload_dict = self.model_dump(exclude_none=True)
        validar_payload_pedido_bolsa(payload_dict)
        return self


# ── Form 9.10 — Prestação de Contas (3.7.9 e 4.2 B) ──────────────────────────

TipoPrestacao = Literal[
    "relatorio_parcial",
    "relatorio_final",
    "prestacao_contas_financeira",
    "comprovacao_missao",
]
SituacaoPrestacao = Literal[
    "enviada",
    "em_analise",
    "em_diligencia",
    "aprovada",
    "aprovada_com_ressalva",
    "rejeitada_inadimplente",
]
# Situações que o aprovador pode registrar no parecer.
ParecerPrestacao = Literal[
    "em_diligencia", "aprovada", "aprovada_com_ressalva", "rejeitada_inadimplente"
]
_RE_PROTOCOLO_SEI = re.compile(r"^\d{5}\.\d{6}/\d{4}-\d{2}$")


class PrestacaoContasPayload(BaseModel):
    """Campos da prestação enviada pelo beneficiário/coordenador (Form 9.10)."""

    tipo_prestacao: TipoPrestacao
    protocolo_sei: str | None = None
    relatorio_tecnico: str = Field(..., min_length=1)
    valor_executado: float = Field(..., ge=0)

    @model_validator(mode="after")
    def _validar(self) -> "PrestacaoContasPayload":
        if self.protocolo_sei:
            self.protocolo_sei = self.protocolo_sei.strip()
            if not _RE_PROTOCOLO_SEI.match(self.protocolo_sei):
                raise ValueError("protocolo_sei deve seguir 99999.999999/9999-99.")
        self.relatorio_tecnico = self.relatorio_tecnico.strip()
        if not self.relatorio_tecnico:
            raise ValueError("relatorio_tecnico não pode ser vazio.")
        return self


class ParecerPrestacaoPayload(BaseModel):
    """Parecer do aprovador sobre a prestação de contas de um pedido (Form 9.10)."""

    situacao: ParecerPrestacao
    parecer: str | None = None
    prazo_resposta: date | None = None
    valor_executado: float | None = Field(
        None, ge=0, description="Apuração do aprovador; omitido = o informado na prestação."
    )
    gru_devolucao_id: UUID | None = Field(
        None, description="Devolução GRU (Form 9.11) da diferença não utilizada, se houver."
    )

    @model_validator(mode="after")
    def _exige_parecer_e_prazo(self) -> "ParecerPrestacaoPayload":
        self.parecer = (self.parecer or "").strip() or None
        if self.situacao != "aprovada" and not self.parecer:
            raise ValueError("parecer é obrigatório em diligência, ressalva ou rejeição.")
        if self.situacao == "em_diligencia":
            if not self.prazo_resposta:
                raise ValueError("prazo_resposta é obrigatório em diligência.")
            if self.prazo_resposta < date.today():
                raise ValueError("prazo_resposta não pode estar no passado.")
        return self
