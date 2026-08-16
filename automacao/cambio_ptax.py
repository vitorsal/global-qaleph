# -*- coding: utf-8 -*-
"""
cambio_ptax.py — cotacao oficial das moedas usadas nas bolsas no exterior.

Grava uma cotacao por moeda por dia em `cgt_cambio`, lendo a PTAX do Banco
Central (API Olinda, aberta e sem credencial).

Por que guardar serie historica em vez de so a cotacao de hoje: a conversao de
uma bolsa tem de usar a taxa da DATA do pagamento, nao a de agora. Sem o
historico, refazer uma prestacao de contas de 2027 em 2029 da um numero
diferente do que foi pago.

A PTAX nao publica em fim de semana e feriado; o coletor busca uma janela de
dias e grava o que existir.

Uso:
    python cambio_ptax.py --dry-run
    python cambio_ptax.py --dias 30
"""

import os
import sys
from datetime import date, timedelta

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from _lib.coletor import Coletor, http_json  # noqa: E402

OLINDA = ('https://olinda.bcb.gov.br/olinda/servico/PTAX/versao/v1/odata/'
          'CotacaoMoedaPeriodo(moeda=@moeda,dataInicial=@di,dataFinalCotacao=@df)')

# Moedas dos Anexos VI/VII (bolsa no exterior) mais as de uso frequente.
MOEDAS = ['USD', 'EUR', 'GBP', 'CAD', 'AUD', 'JPY', 'CHF', 'SEK', 'DKK', 'NOK']


def main():
    c = Coletor('cambio_ptax',
                'Cotacao PTAX diaria das moedas de bolsa no exterior',
                extra_args=[('--dias', {'type': int, 'default': 7,
                                        'help': 'janela de dias para tras (default 7)'})])

    fim = date.today()
    ini = fim - timedelta(days=c.args.dias)
    fmt = '%m-%d-%Y'   # a Olinda exige MM-DD-AAAA entre aspas simples

    for moeda in MOEDAS:
        try:
            r = http_json(OLINDA, params={
                '@moeda': f"'{moeda}'",
                '@di': f"'{ini.strftime(fmt)}'",
                '@df': f"'{fim.strftime(fmt)}'",
                '$format': 'json',
                '$select': 'cotacaoCompra,cotacaoVenda,dataHoraCotacao,tipoBoletim',
            }, pausa=0.2)
        except RuntimeError as e:
            c.erro(f'{moeda}: {e}')
            continue

        valores = [v for v in ((r or {}).get('value') or [])
                   if v.get('tipoBoletim') == 'Fechamento']
        if not valores:
            c.aviso(f'{moeda}: sem cotacao de fechamento na janela')
            continue

        for v in valores:
            dia = (v.get('dataHoraCotacao') or '')[:10]
            if not dia:
                continue
            ref = c.col('cambio').document(f'{dia}_{moeda}')
            c.lidos += 1
            c.gravar(ref, {
                'data': dia,
                'moeda': moeda,
                'compra': v.get('cotacaoCompra'),
                'venda': v.get('cotacaoVenda'),
                'fonte': 'PTAX/BCB',
            }, ['data', 'moeda', 'compra', 'venda', 'fonte'])

        ult = valores[-1]
        print(f'  {moeda}  {len(valores)} dia(s)  ultima: '
              f'{(ult.get("dataHoraCotacao") or "")[:10]} = R$ {ult.get("cotacaoVenda")}')

    return c.encerrar()


if __name__ == '__main__':
    sys.exit(main())
