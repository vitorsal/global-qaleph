# -*- coding: utf-8 -*-
"""
planilha-bolsas-2027.py: le a planilha de orcamento da Rede GAIA (a aba
'Bolsas 2027 - Ajuste dos Temas') e escreve dados/bolsas-2027-ajuste.json: o
quadro final das cotas de bolsa de 2027 dos quatro temas, por modalidade,
destino e duracao, como aprovado pelos Coordenadores de Tema em agosto de
2026 ("quadro final para registro na plataforma CAPES Global.edu ate
31/08/2026", valores por beneficiario dos Anexos VI e VII do Edital 13/2025).

A planilha NAO fica no repositorio (outras abas trazem nome e e-mail de
pessoas); fica o JSON que sai daqui, com a origem anotada. Para refazer:

    python planilha-bolsas-2027.py <planilha.xlsx> [saida.json]

O que confere antes de gravar: cada linha fecha (quantidade x valor por
beneficiario = subtotal), cada tema fecha (soma das linhas = "Total do Tema")
e fica dentro do teto, e o "Resumo da Rede" da propria aba bate com as
linhas (cotas e valor por tema). Qualquer diferenca acima de 5 centavos
para a execucao: a planilha e' a prova, e nao se grava o que nao confere.
"""
import json
import os
import re
import sys
import unicodedata
from datetime import date

import openpyxl

ABA = 'Bolsas 2027 · Ajuste dos Temas'
ANO = 2027
TEMAS = [
    'Biodiversidade e Sustentabilidade',
    'Saúde Única',
    'Equidade, Diversidade e Redução das Desigualdades',
    'Ciência e Inovação para o Desenvolvimento Sustentável',
]
FONTES = [
    'https://docs.google.com/spreadsheets/d/1EfoCEaqGZvwbsR5cEzlwuqcD0bX4d5Tq/ (REDE GAIA - Orcamento, aba "Bolsas 2027 - Ajuste dos Temas")',
    'https://docs.google.com/spreadsheets/d/1g_80rIo6R4bBrYgT9jFhS_epa67jwIpR/ (Adequacoes 2027, abas "Consolidacao" e "Tema N")',
]


def norm(s):
    s = unicodedata.normalize('NFD', str(s or ''))
    s = ''.join(c for c in s if unicodedata.category(c) != 'Mn')
    return re.sub(r'\s+', ' ', s).strip().lower()


def modalidade_de(texto, destino):
    t = norm(texto)
    if 'senior' in t:
        return 'prof_visitante_senior'
    if 'junior' in t:
        return 'prof_visitante_junior'
    if 'visitante' in t:
        if destino != 'brasil':
            raise SystemExit(f'professor visitante no exterior sem "senior"/"junior": {texto!r}')
        return 'prof_visitante_brasil'
    if 'sanduiche' in t:
        return 'doutorado_sanduiche'
    if 'capacita' in t:
        return 'capacitacao'
    if 'pos-doutorado' in t or 'pos doutorado' in t or 'posdoutorado' in t:
        return 'pos_doutorado'
    if 'jovem' in t:
        return 'jovem_talento'
    raise SystemExit(f'modalidade desconhecida na planilha: {texto!r}')


def destino_de(texto):
    t = norm(texto)
    if t.startswith('exterior'):
        return 'exterior'
    if t.startswith('brasil'):
        return 'brasil'
    raise SystemExit(f'destino desconhecido na planilha: {texto!r}')


def meses_de(texto):
    m = re.match(r'^\s*(\d+(?:[.,]\d+)?)\s*(mes|meses|mês|dia|dias)\b', norm(texto))
    if not m:
        raise SystemExit(f'duracao ilegivel na planilha: {texto!r}')
    n = float(m.group(1).replace(',', '.'))
    if m.group(2).startswith('dia'):
        n = n / 30.0
    return int(n) if float(n).is_integer() else round(n, 2)


def num(v):
    if v is None or v == '':
        return None
    if isinstance(v, (int, float)):
        return float(v)
    s = str(v).replace('R$', '').replace('.', '').replace(',', '.').strip()
    return float(s)


def ler(caminho):
    wb = openpyxl.load_workbook(caminho, data_only=True, read_only=True)
    if ABA not in wb.sheetnames:
        raise SystemExit(f'aba {ABA!r} nao existe; abas: {wb.sheetnames}')
    linhas = [list(l) for l in wb[ABA].iter_rows(values_only=True)]

    resumo = {}
    temas = []
    atual = None
    em_resumo = False
    for l in linhas:
        a = l[0] if l else None
        if a is None or str(a).strip() == '':
            continue
        txt = str(a).strip()
        if norm(txt) == 'resumo da rede':
            em_resumo = True
            continue
        if em_resumo and txt in TEMAS:
            resumo[txt] = {'cotas_sistema': num(l[1]), 'cotas': num(l[2]), 'valor': num(l[3]),
                           'teto': num(l[4]), 'saldo': num(l[5])}
            continue
        if em_resumo and norm(txt).startswith('total da rede'):
            resumo['TOTAL'] = {'cotas': num(l[2]), 'valor': num(l[3]), 'teto': num(l[4]), 'saldo': num(l[5])}
            em_resumo = False
            continue
        if txt in TEMAS and len([v for v in l if v not in (None, '')]) == 1:
            atual = {'tema': txt, 'linhas': [], 'total_cotas': None, 'total': None, 'teto': None, 'saldo': None}
            temas.append(atual)
            continue
        if atual is None:
            continue
        if norm(txt) == 'modalidade':
            continue
        if norm(txt).startswith('total do tema'):
            atual['total_cotas'] = num(l[4])
            atual['total'] = num(l[5])
            continue
        if norm(txt).startswith('teto de bolsas'):
            atual['teto'] = num(l[5])
            continue
        if norm(txt).startswith('saldo'):
            atual['saldo'] = num(l[5])
            atual = None
            continue
        # Uma linha de cota: Modalidade | Destino | Duracao | Valor por beneficiario | Qtd | Subtotal
        if l[1] in (None, '') or l[4] in (None, ''):
            continue
        destino = destino_de(l[1])
        linha = {
            'modalidade': modalidade_de(txt, destino),
            'destino': destino,
            'duracao_meses': meses_de(l[2]),
            'valor_unitario': round(num(l[3]), 2),
            'quantidade': int(num(l[4])),
            'valor_total': round(num(l[5]), 2),
            'origem': f'{txt} | {l[1]} | {l[2]}',
        }
        atual['linhas'].append(linha)
    return temas, resumo


def conferir(temas, resumo):
    erros = []
    if [t['tema'] for t in temas] != TEMAS and sorted(t['tema'] for t in temas) != sorted(TEMAS):
        erros.append(f'temas lidos: {[t["tema"] for t in temas]}')
    for t in temas:
        soma = 0.0
        cotas = 0
        for x in t['linhas']:
            esperado = round(x['quantidade'] * x['valor_unitario'], 2)
            if abs(esperado - x['valor_total']) > 0.05:
                erros.append(f'{t["tema"]}: {x["origem"]}: {x["quantidade"]} x {x["valor_unitario"]} = {esperado}, planilha diz {x["valor_total"]}')
            soma += x['valor_total']
            cotas += x['quantidade']
        soma = round(soma, 2)
        if t['total'] is None or abs(soma - t['total']) > 0.05:
            erros.append(f'{t["tema"]}: linhas somam {soma}, "Total do Tema" diz {t["total"]}')
        if t['total_cotas'] is not None and cotas != int(t['total_cotas']):
            erros.append(f'{t["tema"]}: {cotas} cotas nas linhas, "Total do Tema" diz {t["total_cotas"]}')
        if t['teto'] is None or soma > t['teto'] + 0.005:
            erros.append(f'{t["tema"]}: {soma} passa do teto {t["teto"]}')
        if t['teto'] is not None and t['saldo'] is not None and abs((t['teto'] - soma) - t['saldo']) > 0.05:
            erros.append(f'{t["tema"]}: saldo calculado {round(t["teto"] - soma, 2)}, planilha diz {t["saldo"]}')
        r = resumo.get(t['tema'])
        if not r:
            erros.append(f'{t["tema"]}: sem linha no "Resumo da Rede"')
        else:
            if int(r['cotas']) != cotas or abs(r['valor'] - soma) > 0.05 or abs(r['teto'] - t['teto']) > 0.005:
                erros.append(f'{t["tema"]}: resumo diz {r["cotas"]} cotas / {r["valor"]} / teto {r["teto"]}, linhas dao {cotas} / {soma} / {t["teto"]}')
    tot = resumo.get('TOTAL')
    cotas_rede = sum(x['quantidade'] for t in temas for x in t['linhas'])
    valor_rede = round(sum(x['valor_total'] for t in temas for x in t['linhas']), 2)
    if not tot or int(tot['cotas']) != cotas_rede or abs(tot['valor'] - valor_rede) > 0.05:
        erros.append(f'rede: linhas dao {cotas_rede} cotas / {valor_rede}; "TOTAL DA REDE" diz {tot}')
    return erros, cotas_rede, valor_rede


def main():
    if len(sys.argv) < 2:
        print(__doc__)
        sys.exit(2)
    entrada = sys.argv[1]
    saida = sys.argv[2] if len(sys.argv) > 2 else os.path.join(os.path.dirname(os.path.abspath(__file__)), 'dados', 'bolsas-2027-ajuste.json')
    temas, resumo = ler(entrada)
    erros, cotas, valor = conferir(temas, resumo)
    for t in temas:
        print(f'  {t["tema"]:55s} {sum(x["quantidade"] for x in t["linhas"]):4d} cotas  R$ {sum(x["valor_total"] for x in t["linhas"]):>13,.2f}  teto {t["teto"]:>13,.2f}  saldo {t["saldo"]:>10,.2f}')
    print(f'  {"REDE":55s} {cotas:4d} cotas  R$ {valor:>13,.2f}')
    if erros:
        print('ERROS:')
        for x in erros:
            print('  -', x)
        sys.exit(1)
    pacote = {
        'descricao': 'Cotas de bolsa de 2027 dos temas da Rede GAIA, quadro final do ajuste aprovado pelos '
                     'Coordenadores de Tema (ago/2026) para registro na plataforma CAPES Global.edu ate 31/08/2026. '
                     'Valores por beneficiario dos Anexos VI e VII do Edital 13/2025.',
        'fontes': FONTES,
        'aba': ABA,
        'lido_em': date.today().isoformat(),
        'ano': ANO,
        'alocacao_instancia': 'tema',
        'total_cotas': cotas,
        'total_valor': valor,
        'teto_total': resumo.get('TOTAL', {}).get('teto'),
        'temas': [{'tema': t['tema'], 'teto': t['teto'], 'total': t['total'], 'saldo': t['saldo'],
                   'linhas': [{k: v for k, v in x.items()} for x in t['linhas']]} for t in temas],
    }
    os.makedirs(os.path.dirname(saida), exist_ok=True)
    with open(saida, 'w', encoding='utf-8') as f:
        json.dump(pacote, f, ensure_ascii=False, indent=1)
    print(f'{saida}: {len(temas)} temas, {sum(len(t["linhas"]) for t in temas)} linhas, {cotas} cotas, R$ {valor:,.2f}')


if __name__ == '__main__':
    main()
