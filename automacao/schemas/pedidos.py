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

from typing import Optional, List, Dict, Any, Union
from pydantic import BaseModel, Field, model_validator


# ── Constantes Canônicas de Modalidades de Bolsas ──────────────────────────────
MODALIDADE_DOUTORADO_SANDUICHE = "DOUTORADO_SANDUICHE"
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
    item_ou_modalidade: Optional[str],
    rubrica: Optional[str] = None,
    calculo: Optional[str] = None,
) -> Optional[str]:
    """
    Identifica se o item/modalidade do pedido corresponde a uma bolsa CAPES
    e retorna o código canônico da modalidade.
    """
    if not item_ou_modalidade and not rubrica:
        return None

    texto = remover_acentos(str(item_ou_modalidade or ""))
    rub = remover_acentos(str(rubrica or ""))
    calc = remover_acentos(str(calculo or ""))

    # 1. Doutorado Sanduíche
    if "doutorado" in texto and ("sanduiche" in texto or "sandu" in texto):
        return MODALIDADE_DOUTORADO_SANDUICHE

    # 2. Capacitação Curta / Estágio Curto
    if "capacitacao" in texto and ("curta" in texto or "curto" in texto or "estagio" in texto):
        return MODALIDADE_CAPACITACAO_CURTA
    if "estagio" in texto and ("curta" in texto or "curto" in texto):
        return MODALIDADE_CAPACITACAO_CURTA
    if "capacitacao" in texto and "curta" in texto:
        return MODALIDADE_CAPACITACAO_CURTA

    # 3. Professor Visitante no Brasil (IN)
    if "professor" in texto and "visitante" in texto and ("brasil" in texto or " in" in texto or "estrangeiro" in texto):
        return MODALIDADE_PROF_VISITANTE_IN
    if "visitante" in texto and "brasil" in texto:
        return MODALIDADE_PROF_VISITANTE_IN

    # 4. Professor Visitante no Exterior (OUT - Sênior ou Júnior)
    if "professor" in texto and ("visitante" in texto or "senior" in texto or "junior" in texto):
        if "exterior" in texto or "senior" in texto or "junior" in texto or "out" in texto or "saida" in texto:
            return MODALIDADE_PROF_VISITANTE_OUT
        if rub == "bolsas" and "brasil" not in texto:
            return MODALIDADE_PROF_VISITANTE_OUT

    # 5. Jovem Talento
    if "jovem" in texto and "talento" in texto:
        return MODALIDADE_JOVEM_TALENTO

    # 6. Pós-Doutorado (IN)
    if ("pos" in texto and "doc" in texto) or "pos-doutorado" in texto:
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
    duracao_meses: Optional[float],
    duracao_dias: Optional[int] = None,
):
    """
    Aplica as travas estritas de vigência da CAPES:
    * Doutorado Sanduíche: 4 a 9 meses.
    * Professor Visitante (Sênior/Júnior): 2 a 10 meses.
    * Capacitação Curta: 15 dias a 3 meses (0,5 a 3 meses ou 15 a 90 dias).
    * Professor Visitante no Brasil (IN): até 12 meses.
    * Jovem Talento / Pós-Doc (IN): mínimo de 6 meses.
    """
    if duracao_meses is None and duracao_dias is None:
        return

    # 1. Doutorado Sanduíche: 4 a 9 meses
    if modalidade_canonica == MODALIDADE_DOUTORADO_SANDUICHE:
        if duracao_meses is not None:
            if duracao_meses < 4.0 or duracao_meses > 9.0:
                raise ValueError(
                    f"A vigência para Doutorado Sanduíche deve ser de 4 a 9 meses (informado: {duracao_meses} meses)."
                )

    # 2. Professor Visitante (Sênior / Júnior - OUT): 2 a 10 meses
    elif modalidade_canonica == MODALIDADE_PROF_VISITANTE_OUT:
        if duracao_meses is not None:
            if duracao_meses < 2.0 or duracao_meses > 10.0:
                raise ValueError(
                    f"A vigência para Professor Visitante no Exterior (Sênior/Júnior) deve ser de 2 a 10 meses (informado: {duracao_meses} meses)."
                )

    # 3. Capacitação Curta: 15 dias a 3 meses (0.5 a 3 meses)
    elif modalidade_canonica == MODALIDADE_CAPACITACAO_CURTA:
        if duracao_meses is not None:
            if duracao_meses < 0.5 or duracao_meses > 3.0:
                raise ValueError(
                    f"A vigência para Capacitação Curta deve ser entre 15 dias e 3 meses / 0,5 a 3 meses (informado: {duracao_meses} meses)."
                )
        if duracao_dias is not None:
            if duracao_dias < 15 or duracao_dias > 90:
                raise ValueError(
                    f"A vigência em dias para Capacitação Curta deve ser entre 15 e 90 dias (informado: {duracao_dias} dias)."
                )

    # 4. Professor Visitante no Brasil (IN): até 12 meses
    elif modalidade_canonica == MODALIDADE_PROF_VISITANTE_IN:
        if duracao_meses is not None:
            if duracao_meses > 12.0 or duracao_meses <= 0:
                raise ValueError(
                    f"A vigência para Professor Visitante no Brasil (IN) deve ser de até 12 meses (informado: {duracao_meses} meses)."
                )

    # 5. Jovem Talento / Pós-Doc (IN): mínimo de 6 meses
    elif modalidade_canonica in (MODALIDADE_JOVEM_TALENTO, MODALIDADE_POS_DOC_IN):
        rotulo = "Jovem Talento" if modalidade_canonica == MODALIDADE_JOVEM_TALENTO else "Pós-Doutorado (IN)"
        if duracao_meses is not None:
            if duracao_meses < 6.0:
                raise ValueError(
                    f"A vigência para {rotulo} deve ser de no mínimo 6 meses (informado: {duracao_meses} meses)."
                )


def extrair_meses_do_payload(dados: dict) -> Optional[float]:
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
            if isinstance(item, dict) and item.get("nome") in ("meses", "duracao_meses", "tempo_bolsa"):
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


def extrair_dias_do_payload(dados: dict) -> Optional[int]:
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
    modalidade: str = Field(..., description="Modalidade da bolsa (Doutorado Sanduíche, Professor Visitante, etc.)")
    beneficiario_nome: Optional[str] = Field(None, description="Nome do beneficiário")
    beneficiario_email: Optional[str] = Field(None, description="E-mail do beneficiário")
    beneficiario_cpf: Optional[str] = Field(None, description="CPF do beneficiário (quando couber)")
    duracao_meses: Optional[float] = Field(None, description="Duração em meses")
    duracao_dias: Optional[int] = Field(None, description="Duração em dias (ex: capacitação curta)")
    data_inicio: Optional[str] = Field(None, description="Data prevista de início (AAAA-MM-DD)")
    pais_destino: Optional[str] = Field(None, description="País de destino ou origem")
    tema_id: Optional[str] = Field(None, description="Tema estratégico associado")
    projeto_id: Optional[str] = Field(None, description="Projeto orçamentário associado")
    valor: Optional[float] = Field(None, description="Valor estimado ou calculado")
    observacoes: Optional[str] = Field(None, description="Justificativa ou observações")

    @model_validator(mode="after")
    def validar_vigencia_capes(self) -> "SolicitacaoBolsaPayload":
        modalidade_norm = identificar_modalidade_bolsa(self.modalidade, rubrica="bolsas")
        if modalidade_norm:
            validar_regras_duracao_capes(modalidade_norm, self.duracao_meses, self.duracao_dias)
        return self


class PedidoGenericoPayload(BaseModel):
    """Schema Pydantic genérico para pedidos com validação de regras de bolsas da CAPES."""
    id: Optional[str] = None
    rubrica: Optional[str] = None
    item: Optional[str] = None
    item_id: Optional[str] = None
    descricao: Optional[str] = None
    status: Optional[str] = "rascunho"
    valor: Optional[float] = None
    meses: Optional[float] = None
    data_inicio: Optional[str] = None
    data_ida: Optional[str] = None
    data_volta: Optional[str] = None
    ies: Optional[str] = None
    tema: Optional[str] = None
    projeto_id: Optional[str] = None
    beneficiario: Optional[str] = None
    beneficiario_email: Optional[str] = None
    beneficiario_id: Optional[str] = None
    calculo_campos: Optional[Dict[str, Any]] = None
    memoria_calculo: Optional[Dict[str, Any]] = None
    campos_valores: Optional[Union[List[Dict[str, Any]], Dict[str, Any]]] = None

    @model_validator(mode="after")
    def validar_regras_bolsa(self) -> "PedidoGenericoPayload":
        payload_dict = self.model_dump(exclude_none=True)
        validar_payload_pedido_bolsa(payload_dict)
        return self

