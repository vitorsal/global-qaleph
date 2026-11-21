# -*- coding: utf-8 -*-
"""
cambio_ptax.py — cotacao oficial das moedas usadas nas bolsas no exterior.

Grava uma cotacao por moeda por dia em `cgt_cambio`, lendo a PTAX do Banco
Central (API Olinda, aberta e sem credencial).

Uso:
    python -m app.tasks.coletores.cambio_ptax --dry-run
    python -m app.tasks.coletores.cambio_ptax --dias 30
"""

import sys
from datetime import date, timedelta

from app.tasks.lib.coletor import Coletor, http_json


OLINDA = (
    "https://olinda.bcb.gov.br/olinda/servico/PTAX/versao/v1/odata/"
    "CotacaoMoedaPeriodo(moeda=@moeda,dataInicial=@di,dataFinalCotacao=@df)"
)

MOEDAS = ["USD", "EUR", "GBP", "CAD", "AUD", "JPY", "CHF", "SEK", "DKK", "NOK"]


def main():
    c = Coletor(
        "cambio_ptax",
        "Cotacao PTAX diaria das moedas de bolsa no exterior",
        extra_args=[
            ("--dias", {"type": int, "default": 7, "help": "janela de dias para tras (default 7)"})
        ],
    )

    fim = date.today()
    ini = fim - timedelta(days=c.args.dias)
    fmt = "%m-%d-%Y"

    for moeda in MOEDAS:
        try:
            r = http_json(
                OLINDA,
                params={
                    "@moeda": f"'{moeda}'",
                    "@di": f"'{ini.strftime(fmt)}'",
                    "@df": f"'{fim.strftime(fmt)}'",
                    "$format": "json",
                    "$select": "cotacaoCompra,cotacaoVenda,dataHoraCotacao,tipoBoletim",
                },
                pausa=0.2,
            )
        except RuntimeError as e:
            c.erro(f"{moeda}: {e}")
            continue

        valores = [
            v for v in ((r or {}).get("value") or []) if v.get("tipoBoletim") == "Fechamento"
        ]
        if not valores:
            c.aviso(f"{moeda}: sem cotacao de fechamento na janela")
            continue

        for v in valores:
            dia = (v.get("dataHoraCotacao") or "")[:10]
            if not dia:
                continue
            ref = c.col("cambio").document(f"{dia}_{moeda}")
            c.lidos += 1
            c.gravar(
                ref,
                {
                    "data": dia,
                    "moeda": moeda,
                    "compra": v.get("cotacaoCompra"),
                    "venda": v.get("cotacaoVenda"),
                    "fonte": "PTAX/BCB",
                },
                ["data", "moeda", "compra", "venda", "fonte"],
            )

        ult = valores[-1]
        print(
            f"  {moeda}  {len(valores)} dia(s)  ultima: "
            f"{(ult.get('dataHoraCotacao') or '')[:10]} = R$ {ult.get('cotacaoVenda')}"
        )

    return c.encerrar()


if __name__ == "__main__":
    sys.exit(main())
