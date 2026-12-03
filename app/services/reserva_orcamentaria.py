# -*- coding: utf-8 -*-
"""
reserva_orcamentaria.py — Reserva de saldo na Linha Orçamentária (4.1 C.3 e 4.2 A).

Fonte única do `Reservado`: a coluna `orcamento.valor_empenhado`, movida só por aqui
(aprovação, estorno e consumo pela despesa do pedido) e pelo estorno proporcional das
ocorrências (Form. 9.12). O pedido guarda a linha em que reservou (`pedidos.orcamento_id`)
e quanto da reserva ainda está de pé (`pedidos.valor_reservado`).

    Saldo Disponível = Aprovado − Reservado − Executado − Devolvido à CAPES (saldo não executado)

`orcamento.devolvido` já soma só as devoluções de natureza `saldo_nao_executado`
(gatilho `trg_devolucoes_sync_orcamento`), e `orcamento.executado` é recalculado a cada
despesa (`despesa_hooks`).
"""

import re
from datetime import date
from typing import Any

from fastapi import HTTPException
from sqlalchemy.orm import Session

from app.models.acesso import Pedido
from app.models.orcamento import Orcamento


# Status em que o pedido mantém reserva na linha (Aprovado / Em Vigência até a prestação
# ser aprovada). `prest_aprovada` baixa a diferença entre o reservado e o executado (4.2 B.4).
STATUS_COM_RESERVA = {
    "aprovado",
    "em_execucao",
    "executado",
    "prest_pendente",
    "prest_em_analise",
    "prest_pendencia",
    # Rejeitada/inadimplente: a reserva fica de pé até a restituição (GRU) ou a regularização.
    "prest_inadimplente",
}

# Rubricas em que a Rede desembolsa: sem linha orçamentária não há de onde reservar.
# Em `bolsas` a CAPES paga direto ao bolsista; a reserva só acontece se houver linha de cota.
RUBRICAS_CUSTEIO = {"missoes_trabalho", "manutencao_projetos", "acoes_institucionais"}

_ALIASES_RUBRICA = {
    "missoes": "missoes_trabalho",
    "missao": "missoes_trabalho",
    "missao_trabalho": "missoes_trabalho",
    "manutencao": "manutencao_projetos",
    "manutencao_projeto": "manutencao_projetos",
    "acoes": "acoes_institucionais",
    "bolsa": "bolsas",
}

_TOL = 0.005


def _num(v: Any) -> float:
    try:
        return float(v or 0)
    except (TypeError, ValueError):
        return 0.0


def _norm(v: Any) -> str:
    return str(v or "").strip().lower()


def normalizar_rubrica(v: Any) -> str:
    r = re.sub(r"[^a-z0-9]+", "_", _norm(v)).strip("_")
    return _ALIASES_RUBRICA.get(r, r)


def saldo_da_linha(orc: Orcamento, executado: float | None = None) -> dict[str, float]:
    """Componentes do Saldo Disponível da linha (4.1 C.3).

    `executado` permite passar a execução apurada das despesas da linha quando ela for
    mais recente que a coluna (ex.: dentro de `registrar_despesa`).
    """
    aprovado = _num(orc.aprovado)
    reservado = max(0.0, _num(orc.valor_empenhado))
    exe = _num(orc.executado) if executado is None else float(executado)
    devolvido = max(0.0, _num(getattr(orc, "devolvido", 0)))
    return {
        "aprovado": round(aprovado, 2),
        "reservado": round(reservado, 2),
        "executado": round(exe, 2),
        "devolvido_saldo_nao_executado": round(devolvido, 2),
        "disponivel": round(aprovado - reservado - exe - devolvido, 2),
    }


def _get(ped: Any, chave: str) -> Any:
    if isinstance(ped, dict):
        return ped.get(chave)
    return getattr(ped, chave, None)


def _exercicio_do_pedido(ped: Any) -> int | None:
    ano = _get(ped, "ano")
    if ano:
        try:
            return int(str(ano)[:4])
        except ValueError:
            pass
    for campo in ("data_inicio", "data_ida"):
        v = _get(ped, campo)
        if isinstance(v, date):
            return v.year
        if v and re.match(r"^\d{4}-", str(v)):
            return int(str(v)[:4])
    return None


def localizar_linha_do_pedido(db: Session, rede: str, ped: Any) -> Orcamento | None:
    """Linha Orçamentária do pedido: exercício + rubrica + instância (Projeto, Tema ou CG)."""
    explicita = _get(ped, "orcamento_id")
    if explicita:
        return (
            db.query(Orcamento)
            .filter(Orcamento.rede_id == rede, Orcamento.id == str(explicita))
            .first()
        )

    exercicio = _exercicio_do_pedido(ped)
    rubrica = normalizar_rubrica(_get(ped, "rubrica"))
    if not exercicio or not rubrica:
        return None

    q = db.query(Orcamento).filter(
        Orcamento.rede_id == rede,
        Orcamento.exercicio == exercicio,
        Orcamento.rubrica == rubrica,
    )
    projeto_id = _get(ped, "projeto_id")
    tema_id = _get(ped, "tema_id")
    if not tema_id and _get(ped, "tema"):
        from app.services.filtros_service import buscar_tema_por_ref

        tema_obj = buscar_tema_por_ref(db, rede, _get(ped, "tema"))
        tema_id = tema_obj.id if tema_obj else None
    if projeto_id:
        q = q.filter(Orcamento.projeto_id == str(projeto_id))
    elif tema_id:
        q = q.filter(Orcamento.tema_id == tema_id, Orcamento.projeto_id.is_(None))
    else:
        q = q.filter(Orcamento.nivel == "comite_gestor")

    linhas = q.order_by(Orcamento.id).all()
    if len(linhas) > 1:
        ies = _norm(_get(ped, "ies"))
        da_ies = [
            linha for linha in linhas if ies and _norm(linha.ies or linha.instituicao_id) == ies
        ]
        if da_ies:
            linhas = da_ies
        capes = [linha for linha in linhas if _norm(linha.fonte or "capes") == "capes"]
        if capes:
            linhas = capes
        # Entre linhas equivalentes, a de maior saldo livre.
        linhas.sort(key=lambda linha: -saldo_da_linha(linha)["disponivel"])
    return linhas[0] if linhas else None


def _valor_do_pedido(ped: Any) -> float:
    return round(_num(_get(ped, "valor_aprovado") or _get(ped, "valor")), 2)


def reservar_na_aprovacao(db: Session, rede: str, pedido: Pedido) -> dict[str, Any] | None:
    """Reserva o valor do pedido na linha ao entrar em `aprovado` (4.2 A.6).

    Levanta 422 quando o valor passa do Saldo Disponível ou quando um pedido de custeio
    não tem linha orçamentária. Não faz commit: roda na mesma transação da gravação do
    pedido, então a recusa desfaz a aprovação.
    """
    if pedido.orcamento_id and _num(pedido.valor_reservado) > 0:
        return None  # já reservado (reenvio do mesmo status)
    valor = _valor_do_pedido(pedido)
    if valor <= 0:
        return None
    linha = localizar_linha_do_pedido(db, rede, pedido)
    rubrica = normalizar_rubrica(pedido.rubrica)
    if linha is None:
        if rubrica in RUBRICAS_CUSTEIO:
            raise HTTPException(
                422,
                "Não há Linha Orçamentária para reservar este pedido "
                f"(exercício {_exercicio_do_pedido(pedido) or '?'}, rubrica {rubrica or '?'}, "
                "mesma instância — Projeto, Tema ou Comitê Gestor). Cadastre a linha no "
                "Formulário 9.1 antes de aprovar (4.1 C.3).",
            )
        return None
    db.refresh(linha, with_for_update=True)
    saldo = saldo_da_linha(linha)
    if valor > saldo["disponivel"] + _TOL:
        raise HTTPException(
            422,
            f'Saldo insuficiente na linha "{linha.id}" para aprovar o pedido: '
            f"disponível {saldo['disponivel']:.2f} (aprovado {saldo['aprovado']:.2f} − reservado "
            f"{saldo['reservado']:.2f} − executado {saldo['executado']:.2f} − devolvido "
            f"{saldo['devolvido_saldo_nao_executado']:.2f}), pedido {valor:.2f} (4.1 C.3).",
        )
    linha.valor_empenhado = round(saldo["reservado"] + valor, 2)
    pedido.orcamento_id = linha.id
    pedido.valor_reservado = valor
    return {"orcamento_id": linha.id, "valor": valor}


def estornar_reserva(db: Session, rede: str, pedido: Pedido) -> float:
    """Devolve ao Saldo Disponível o que resta da reserva do pedido (4.2 A.7 e B.4)."""
    resto = round(_num(pedido.valor_reservado), 2)
    if resto <= 0 or not pedido.orcamento_id:
        pedido.valor_reservado = 0 if pedido.orcamento_id else pedido.valor_reservado
        return 0.0
    linha = (
        db.query(Orcamento)
        .filter(Orcamento.rede_id == rede, Orcamento.id == pedido.orcamento_id)
        .with_for_update()
        .first()
    )
    if linha is not None:
        linha.valor_empenhado = round(max(0.0, _num(linha.valor_empenhado) - resto), 2)
    pedido.valor_reservado = 0
    return resto


def baixar_na_prestacao(
    db: Session, rede: str, pedido: Pedido, valor_executado: float
) -> dict[str, float]:
    """Consolida a execução do pedido na linha e estorna o que sobrou da reserva (4.2 B.4).

    `Reservado − Executado` volta ao Saldo Disponível; a parte do executado ainda não
    lançada como despesa passa de Reservado para Executado. Não faz commit.
    Retorna `{aprovado, executado, diferenca, estornado, consolidado_na_linha}`.
    """
    aprovado = _valor_do_pedido(pedido)
    executado = round(max(0.0, float(valor_executado)), 2)
    if aprovado > 0 and executado > aprovado + _TOL:
        raise HTTPException(
            422,
            f"valor_executado ({executado:.2f}) excede o valor aprovado/reservado "
            f"({aprovado:.2f}); suplementação exige novo pedido (4.2 B.4).",
        )
    resto = round(max(0.0, _num(pedido.valor_reservado)), 2)
    ja_consumido = round(max(0.0, aprovado - resto), 2)
    consolidar = round(min(resto, max(0.0, executado - ja_consumido)), 2)
    estornar = round(resto - consolidar, 2)
    if pedido.orcamento_id and resto > 0:
        linha = (
            db.query(Orcamento)
            .filter(Orcamento.rede_id == rede, Orcamento.id == pedido.orcamento_id)
            .with_for_update()
            .first()
        )
        if linha is not None:
            linha.valor_empenhado = round(max(0.0, _num(linha.valor_empenhado) - resto), 2)
            if consolidar > 0:
                linha.executado = round(_num(linha.executado) + consolidar, 2)
    pedido.valor_reservado = 0
    return {
        "aprovado": aprovado,
        "executado": executado,
        "diferenca": round(max(0.0, aprovado - executado), 2),
        "estornado": estornar,
        "consolidado_na_linha": consolidar,
    }


def consumir_reserva(
    db: Session, rede: str, pedido_id: Any, orcamento_id: str, valor: float
) -> float:
    """A despesa do pedido consome a própria reserva na mesma linha (Reservado → Executado)."""
    try:
        import uuid

        pid = uuid.UUID(str(pedido_id))
    except (TypeError, ValueError):
        return 0.0
    pedido = (
        db.query(Pedido).filter(Pedido.rede_id == rede, Pedido.id == pid).with_for_update().first()
    )
    if pedido is None or pedido.orcamento_id != orcamento_id:
        return 0.0
    consumo = round(min(max(valor, 0.0), _num(pedido.valor_reservado)), 2)
    if consumo <= 0:
        return 0.0
    linha = (
        db.query(Orcamento)
        .filter(Orcamento.rede_id == rede, Orcamento.id == orcamento_id)
        .with_for_update()
        .first()
    )
    if linha is not None:
        linha.valor_empenhado = round(max(0.0, _num(linha.valor_empenhado) - consumo), 2)
    pedido.valor_reservado = round(_num(pedido.valor_reservado) - consumo, 2)
    return consumo


def reserva_propria(db: Session, rede: str, pedido_id: Any, orcamento_id: str) -> float:
    """Quanto da reserva de `pedido_id` está na linha `orcamento_id` (0 se nenhuma)."""
    try:
        import uuid

        pid = uuid.UUID(str(pedido_id))
    except (TypeError, ValueError):
        return 0.0
    pedido = db.query(Pedido).filter(Pedido.rede_id == rede, Pedido.id == pid).first()
    if pedido is None or pedido.orcamento_id != orcamento_id:
        return 0.0
    return round(max(0.0, _num(pedido.valor_reservado)), 2)


def aplicar_transicao(db: Session, rede: str, pedido: Pedido, status_anterior: str | None) -> None:
    """Move a reserva conforme a transição de status do pedido (antes do commit)."""
    novo = _norm(pedido.status)
    antigo = _norm(status_anterior)
    if novo in STATUS_COM_RESERVA and antigo not in STATUS_COM_RESERVA:
        reservar_na_aprovacao(db, rede, pedido)
    elif novo not in STATUS_COM_RESERVA and (
        antigo in STATUS_COM_RESERVA or _num(pedido.valor_reservado) > 0
    ):
        # Rejeição, devolução, cancelamento/interrupção ou prestação aprovada: o que não
        # foi consumido por despesa volta ao Saldo Disponível.
        estornar_reserva(db, rede, pedido)
