"""Conversão canônica de duração (4.1 B.1) e interstício (4.1 A.4).

- `duracao_dias_corridos`: base de conferência de vigência e prazos.
- `duracao_mensalidades`: base financeira; 1 mensalidade = 30 dias corridos, arredondada
  ao passo de 0,5 (estadias de até 15 dias computam 0,5).
- O interstício tem duração igual ao tempo de financiamento concedido, contado da data
  de retorno ao Brasil.
"""

from __future__ import annotations

import calendar
import math
from datetime import date, timedelta
from typing import Any


DIAS_POR_MENSALIDADE = 30


def dias_para_mensalidades(dias: int | float | None) -> float | None:
    """1 mensalidade = 30 dias; arredonda para cima ao passo de 0,5 (≤15 dias → 0,5)."""
    if dias is None or dias <= 0:
        return None
    return math.ceil(float(dias) / (DIAS_POR_MENSALIDADE / 2) - 1e-9) / 2


def normalizar_duracao(
    duracao_meses: Any = None, duracao_dias: Any = None
) -> tuple[int | None, float | None]:
    """Devolve (dias corridos, mensalidades) a partir da unidade em que a duração foi capturada.

    Capacitação de Curta Duração é capturada em dias; as demais modalidades, em meses
    (passo 0,5). Se vierem os dois, prevalecem os dias (valor mais granular).
    """
    if duracao_dias not in (None, "", 0):
        dias = int(duracao_dias)
        return dias, dias_para_mensalidades(dias)
    if duracao_meses not in (None, "", 0):
        meses = float(duracao_meses)
        return round(meses * DIAS_POR_MENSALIDADE), round(meses * 2) / 2
    return None, None


def _adicionar_meses_calendario(data_ref: date, meses: int) -> date:
    """Soma um número inteiro de meses calendário preservando o último dia válido do mês (F-14)."""
    total_meses = data_ref.month - 1 + meses
    ano = data_ref.year + total_meses // 12
    mes = total_meses % 12 + 1
    dia = min(data_ref.day, calendar.monthrange(ano, mes)[1])
    return date(ano, mes, dia)


def calcular_fim_intersticio_exato(data_inicio_intersticio: date, duracao_meses: float) -> date:
    """Calcula término exato do interstício em meses calendário (Portaria 289/2018 arts. 98-99 / F-14)."""
    meses_float = float(duracao_meses)
    meses_int = int(meses_float)
    dias_frac = round((meses_float - meses_int) * 30)
    base = (
        _adicionar_meses_calendario(data_inicio_intersticio, meses_int)
        if meses_int > 0
        else data_inicio_intersticio
    )
    return base + timedelta(days=dias_frac)


def fim_intersticio(
    data_retorno: date | None, duracao_meses: Any = None, duracao_dias: Any = None
) -> date | None:
    """Fim do interstício = data de retorno + tempo de financiamento concedido."""
    if data_retorno is None:
        return None
    if duracao_meses not in (None, "", 0):
        return calcular_fim_intersticio_exato(data_retorno, float(duracao_meses))
    if duracao_dias not in (None, "", 0):
        return data_retorno + timedelta(days=int(duracao_dias))
    return None


def aplicar_canonicos_bolsa(bolsa: Any) -> None:
    """Persiste duração canônica e interstício na bolsa (create/update)."""
    dias, mens = normalizar_duracao(bolsa.duracao_meses, bolsa.duracao_dias)
    bolsa.duracao_dias_corridos = dias
    bolsa.duracao_mensalidades = mens
    fim = fim_intersticio(bolsa.data_retorno_brasil, bolsa.duracao_meses, bolsa.duracao_dias)
    if fim is not None:
        bolsa.intersticio_inicio = bolsa.data_retorno_brasil
        bolsa.intersticio_fim = fim
        bolsa.intersticio_prazo_limite = fim


def normalizar_cota(cota: Any) -> None:
    """Valida a unidade de duração de uma cota e preenche a base canônica (4.1 B.1).

    Dias (15–90) apenas na Capacitação de Curta Duração; meses (passo 0,5) nas demais.
    """
    if cota.duracao_meses is None and cota.duracao_dias is None:
        return
    modalidade = cota.modalidade or ""
    em_dias = modalidade in ("CAPACITACAO_CURTA_DURACAO", "CAPACITACAO_CURTA") or (
        not modalidade and cota.duracao_dias is not None and cota.duracao_meses is None
    )
    if em_dias:
        if cota.duracao_dias is not None and not 15 <= int(cota.duracao_dias) <= 90:
            raise ValueError("Capacitação de Curta Duração: duração de 15 a 90 dias.")
        cota.duracao_meses = None
    else:
        if cota.duracao_meses is not None and (float(cota.duracao_meses) * 2) % 1 != 0:
            raise ValueError("A duração em meses deve seguir o passo de 0,5.")
        cota.duracao_dias = None
    dias, mens = normalizar_duracao(cota.duracao_meses, cota.duracao_dias)
    cota.duracao_dias_corridos = dias
    cota.duracao_mensalidades = mens
