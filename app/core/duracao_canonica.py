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

# Faixas normativas por modalidade em meses (Edital 13.3/13.4 e 4.1 B.1).
# Capacitação de Curta Duração é tratada separadamente em dias (15 a 90 dias).
FAIXAS_DURACAO_MESES: dict[str, tuple[float, float, str]] = {
    "DOUTORADO_SANDUICHE": (4.0, 9.0, "Doutorado Sanduíche no Exterior"),
    "DOUTORADO_SANDUICHE_EXTERIOR": (4.0, 9.0, "Doutorado Sanduíche no Exterior"),
    "DOUTORADO_SANDUICHE_BRASIL": (6.0, 10.0, "Doutorado Sanduíche no Brasil"),
    "PROFESSOR_VISITANTE_OUT": (2.0, 10.0, "Professor Visitante no Exterior"),
    "PROFESSOR_VISITANTE_SENIOR": (2.0, 10.0, "Professor Visitante Sênior"),
    "PROFESSOR_VISITANTE_JUNIOR": (2.0, 10.0, "Professor Visitante Júnior"),
    "PROFESSOR_VISITANTE_IN": (0.5, 12.0, "Professor Visitante no Brasil"),
    "PROFESSOR_VISITANTE_BRASIL": (0.5, 12.0, "Professor Visitante no Brasil"),
    "JOVEM_TALENTO": (6.0, 12.0, "Jovem Talento no Brasil"),
    "JOVEM_TALENTO_BRASIL": (6.0, 12.0, "Jovem Talento no Brasil"),
    "POS_DOC_IN": (6.0, 12.0, "Pós-Doutorado no Brasil"),
    "POS_DOUTORADO_BRASIL": (6.0, 12.0, "Pós-Doutorado no Brasil"),
}


def validar_passo_meio_mes(duracao_meses: Any) -> float:
    """Garante que a duração em meses siga estritamente o passo de 0,5 (4.1 B.1)."""
    meses = float(duracao_meses)
    if abs(meses * 2 - round(meses * 2)) > 1e-9:
        raise ValueError("A duração em meses deve seguir o passo de 0,5.")
    return meses


def validar_faixa_duracao_modalidade(
    modalidade: str | None,
    duracao_meses: float | None,
    duracao_dias: int | None,
    *,
    rejeitar_meses_em_curta_legado: bool = True,
) -> None:
    """Valida passo 0,5, unidade por modalidade e faixas mín/máx (Edital 13.3/13.4 e 4.1 B.1)."""
    mod_up = str(modalidade or "").strip().upper().replace(" ", "_")
    if duracao_meses is not None:
        validar_passo_meio_mes(duracao_meses)

    if mod_up in ("CAPACITACAO_CURTA_DURACAO", "CAPACITACAO_CURTA"):
        if duracao_meses is not None and (
            mod_up == "CAPACITACAO_CURTA_DURACAO" or rejeitar_meses_em_curta_legado
        ):
            raise ValueError(
                "Capacitação de Curta Duração é capturada em dias (15 a 90), não em meses (4.1 B.1)."
            )
        if duracao_meses is not None and (float(duracao_meses) < 0.5 or float(duracao_meses) > 3.0):
            raise ValueError(
                f"A duração para {mod_up} deve ser entre 15 dias (0.5 mês) e 3 meses. "
                f"Informado: {duracao_meses} meses."
            )
        if duracao_dias is not None and (int(duracao_dias) < 15 or int(duracao_dias) > 90):
            raise ValueError(
                f"Capacitação de Curta Duração: duração de 15 a 90 dias (informado: {duracao_dias} dias)."
            )
        return

    faixa = FAIXAS_DURACAO_MESES.get(mod_up)
    if faixa and duracao_meses is not None:
        min_m, max_m, rotulo = faixa
        if float(duracao_meses) < min_m or float(duracao_meses) > max_m:
            raise ValueError(
                f"A duração para {rotulo} ({mod_up}) deve ser entre {min_m:g} e {max_m:g} meses "
                f"(informado: {float(duracao_meses):g} meses)."
            )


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


PRAZO_ATUALIZACAO_CADASTRAL_DIAS = 10


def prazo_atualizacao_cadastral(data_retorno: date | None, tipo_fluxo: str | None) -> date | None:
    """Prazo de 10 dias corridos após o retorno para atualizar o cadastro (Form. 5.4; só OUT)."""
    if data_retorno is None or not sofre_intersticio(tipo_fluxo):
        return None
    return data_retorno + timedelta(days=PRAZO_ATUALIZACAO_CADASTRAL_DIAS)


def sofre_intersticio(tipo_fluxo: str | None) -> bool:
    """Interstício (4.1 A.4) vale exclusivamente para bolsas OUT; nunca para IN."""
    return str(tipo_fluxo or "OUT").strip().upper() == "OUT"


def fim_intersticio(
    data_retorno: date | None,
    duracao_meses: Any = None,
    duracao_dias: Any = None,
    tipo_fluxo: str | None = "OUT",
) -> date | None:
    """Fim do interstício = data de retorno + tempo de financiamento concedido (apenas OUT)."""
    if data_retorno is None or not sofre_intersticio(tipo_fluxo):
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
    fim = fim_intersticio(
        bolsa.data_retorno_brasil,
        bolsa.duracao_meses,
        bolsa.duracao_dias,
        getattr(bolsa, "tipo_fluxo", "OUT"),
    )
    if fim is not None:
        bolsa.intersticio_inicio = bolsa.data_retorno_brasil
        bolsa.intersticio_fim = fim
        bolsa.intersticio_prazo_limite = fim


def normalizar_cota(cota: Any) -> None:
    """Valida a unidade e faixas de duração de uma cota e preenche a base canônica (4.1 B.1).

    Dias (15–90) apenas na Capacitação de Curta Duração; meses (passo 0,5 e faixas mín/máx
    por modalidade) nas demais.
    """
    if cota.duracao_meses is None and cota.duracao_dias is None:
        return
    modalidade = str(cota.modalidade or "").strip().upper().replace(" ", "_")
    em_dias = modalidade in ("CAPACITACAO_CURTA_DURACAO", "CAPACITACAO_CURTA") or (
        not modalidade and cota.duracao_dias is not None and cota.duracao_meses is None
    )
    if em_dias:
        if cota.duracao_meses is not None:
            raise ValueError(
                "Capacitação de Curta Duração é capturada em dias (15 a 90), não em meses (4.1 B.1)."
            )
        if cota.duracao_dias is not None and not 15 <= int(cota.duracao_dias) <= 90:
            raise ValueError("Capacitação de Curta Duração: duração de 15 a 90 dias.")
        cota.duracao_meses = None
    else:
        if cota.duracao_meses is None and cota.duracao_dias is not None:
            raise ValueError(
                "Duração em dias é exclusiva de Capacitação de Curta Duração; informe a duração em meses."
            )
        if cota.duracao_meses is not None:
            validar_faixa_duracao_modalidade(
                modalidade,
                float(cota.duracao_meses),
                None,
                rejeitar_meses_em_curta_legado=True,
            )
        cota.duracao_dias = None
    dias, mens = normalizar_duracao(cota.duracao_meses, cota.duracao_dias)
    cota.duracao_dias_corridos = dias
    cota.duracao_mensalidades = mens
