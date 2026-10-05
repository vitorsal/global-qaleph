# -*- coding: utf-8 -*-
"""
planilha-ppgs.py: le a planilha de adequacoes da Rede GAIA (abas 'Orcamento
por PPG e Ano' e 'Distribuicao por PPG Atualizada') e escreve
dados/ppgs-orcamento.json: o orcamento de cada um dos 54 PPGs, por exercicio
(2027 a 2030) e rubrica (bolsas, missoes, manutencao), mais as cotas de bolsa
estimadas por modalidade. E' o que a abertura publica mostra quando se clica
no nome do PPG (como a pagina de divulgacao pos-ufg.com/gaia mostrava).

A planilha NAO fica no repositorio; fica o JSON que sai daqui. Para refazer:

    python planilha-ppgs.py <planilha-adequacoes.xlsx> [saida.json]

O que confere antes de gravar: em cada PPG, a soma dos anos e' o total de
cada rubrica e a soma das rubricas e' o total do PPG; os 4 anos de cada PPG
batem entre as duas abas; e a soma dos PPGs de cada tema e' a linha de
subtotal da aba. Qualquer diferenca acima de 5 centavos para a execucao.

ATENCAO, e a abertura diz isso ao leitor: esta distribuicao por PPG e' uma
ESTIMATIVA de rateio (a propria planilha a chama de "valores de 4 anos
rateados"), feita antes da conversao final das bolsas de 2027. Ela soma
R$ 55.422.332,44, R$ 311.048,00 a mais que o orcamento aprovado dos temas
(R$ 55.111.284,44), porque 8 das 10 capacitacoes dos PPGs nota 3 e sem nota
(8 x R$ 38.881) foram acrescentadas sem ainda descontar as bolsas de
doutorado sanduiche que as custeiam; as 2 do tema Equidade ja' estavam
descontadas na redistribuicao de 12/08. O teto que vale e' o do tema; o PPG
e' a leitura por programa, e a caixa avisa que e' estimativa.
"""
import json
import os
import re
import sys
import unicodedata
from datetime import date

import openpyxl

ABA_ANO = 'Orçamento por PPG e Ano'
ABA_DIST = 'Distribuição por PPG Atualizada'
ANOS = [2027, 2028, 2029, 2030]
TEMA_ABREV = {
    'biodiversidade': 'Biodiversidade e Sustentabilidade',
    'saude unica': 'Saúde Única',
    'equidade e diversidade': 'Equidade, Diversidade e Redução das Desigualdades',
    'ciencia e inovacao': 'Ciência e Inovação para o Desenvolvimento Sustentável',
}
FONTE = ('https://docs.google.com/spreadsheets/d/1g_80rIo6R4bBrYgT9jFhS_epa67jwIpR/ '
         '(Adequacoes 2027, abas "Orcamento por PPG e Ano" e "Distribuicao por PPG Atualizada")')


def norm(s):
    s = unicodedata.normalize('NFD', str(s or ''))
    s = ''.join(c for c in s if unicodedata.category(c) != 'Mn')
    return re.sub(r'\s+', ' ', s).strip().lower()


def tema_de(texto):
    t = norm(texto)
    for k, v in TEMA_ABREV.items():
        if t.startswith(k):
            return v
    raise SystemExit(f'tema desconhecido na planilha: {texto!r}')


def num(v):
    if v is None or v == '':
        return 0.0
    if isinstance(v, (int, float)):
        return float(v)
    s = str(v).replace('R$', '').replace('.', '').replace(',', '.').strip()
    return float(s) if s not in ('-', '') else 0.0


def nota_de(v):
    # Celula numerica vem como float (6.0): a nota e' '6', como no sistema.
    if isinstance(v, float) and v.is_integer():
        v = int(v)
    s = str(v if v is not None else '').strip()
    return s if s and s not in ('-', 's/ nota', 'S/ nota') else None


def linhas(ws):
    return [list(l) for l in ws.iter_rows(values_only=True)]


def ler_por_ano(ws):
    """# | Tema | IES | PPG | Nota | bolsas 2027..2030, total | missoes x5 | manutencao x5 | total x5 (col B em diante)."""
    saida, subtotais = {}, {}
    for l in linhas(ws):
        l = l[1:]  # a coluna A e' vazia nesta aba
        if len(l) < 25:
            continue
        if isinstance(l[0], (int, float)) and l[2] and l[3]:
            chave = (str(l[2]).strip(), str(l[3]).strip())
            saida[chave] = {
                'numero': int(l[0]), 'tema': tema_de(l[1]), 'ies': chave[0], 'ppg': chave[1], 'nota': nota_de(l[4]),
                'bolsas': [round(num(x), 2) for x in l[5:9]], 'bolsas_total': round(num(l[9]), 2),
                'missoes': [round(num(x), 2) for x in l[10:14]], 'missoes_total': round(num(l[14]), 2),
                'manutencao': [round(num(x), 2) for x in l[15:19]], 'manutencao_total': round(num(l[19]), 2),
                'total': [round(num(x), 2) for x in l[20:24]], 'total_4anos': round(num(l[24]), 2),
            }
        elif l[3] and str(l[3]).strip().lower().startswith('subtotal'):
            subtotais[tema_de(str(l[3]).split('-', 1)[1])] = {
                'bolsas': round(num(l[9]), 2), 'missoes': round(num(l[14]), 2),
                'manutencao': round(num(l[19]), 2), 'total': round(num(l[24]), 2)}
    return saida, subtotais


def ler_distribuicao(ws):
    """# | Tema | IES | PPG | Nota | Valor Anual | Valor 4 Anos | Missao | Manutencao | Bolsas R$ | DS Brasil | DS Exterior | Capacitacao | Prof Vis BR | Total."""
    saida = {}
    for l in linhas(ws):
        if len(l) < 15:
            continue
        if isinstance(l[0], (int, float)) and l[2] and l[3]:
            chave = (str(l[2]).strip(), str(l[3]).strip())
            saida[chave] = {
                'valor_4anos': round(num(l[6]), 2), 'missao': round(num(l[7]), 2), 'manutencao': round(num(l[8]), 2),
                'bolsas_valor': round(num(l[9]), 2),
                'cotas': {'doutorado_sanduiche_brasil': int(num(l[10])), 'doutorado_sanduiche_exterior': int(num(l[11])),
                          'capacitacao': int(num(l[12])), 'prof_visitante_brasil': int(num(l[13])), 'total': int(num(l[14]))},
            }
    return saida


def main():
    if len(sys.argv) < 2:
        print(__doc__)
        sys.exit(2)
    saida = sys.argv[2] if len(sys.argv) > 2 else os.path.join(os.path.dirname(os.path.abspath(__file__)), 'dados', 'ppgs-orcamento.json')
    wb = openpyxl.load_workbook(sys.argv[1], data_only=True, read_only=True)
    for aba in (ABA_ANO, ABA_DIST):
        if aba not in wb.sheetnames:
            raise SystemExit(f'aba {aba!r} nao existe; abas: {wb.sheetnames}')
    por_ano, subtotais = ler_por_ano(wb[ABA_ANO])
    dist = ler_distribuicao(wb[ABA_DIST])

    erros = []
    if len(por_ano) != 54:
        erros.append(f'{len(por_ano)} PPGs na aba por ano, esperados 54')
    if set(por_ano) != set(dist):
        erros.append(f'PPGs diferentes entre as abas: {sorted(set(por_ano) ^ set(dist))[:6]}')
    ppgs = []
    soma_tema = {}
    for chave, p in sorted(por_ano.items(), key=lambda kv: kv[1]['numero']):
        d = dist.get(chave) or {}
        for rub in ('bolsas', 'missoes', 'manutencao', 'total'):
            if abs(sum(p[rub]) - p[rub + '_total' if rub != 'total' else 'total_4anos']) > 0.05:
                erros.append(f'{chave}: {rub} soma {round(sum(p[rub]), 2)} contra o total da linha')
        for i, ano in enumerate(ANOS):
            if abs(p['bolsas'][i] + p['missoes'][i] + p['manutencao'][i] - p['total'][i]) > 0.05:
                erros.append(f'{chave}: rubricas de {ano} nao somam o total do ano')
        if d and abs(d['valor_4anos'] - p['total_4anos']) > 0.05:
            erros.append(f'{chave}: 4 anos {p["total_4anos"]} por ano contra {d["valor_4anos"]} na distribuicao')
        if d and abs(d['bolsas_valor'] - p['bolsas_total']) > 0.05:
            erros.append(f'{chave}: bolsas {p["bolsas_total"]} por ano contra {d["bolsas_valor"]} na distribuicao')
        st = soma_tema.setdefault(p['tema'], {'bolsas': 0.0, 'missoes': 0.0, 'manutencao': 0.0, 'total': 0.0})
        for rub in st:
            st[rub] = round(st[rub] + (p[rub + '_total'] if rub != 'total' else p['total_4anos']), 2)
        ppgs.append({
            'numero': p['numero'], 'tema': p['tema'], 'ies': p['ies'], 'ppg': p['ppg'], 'nota_planilha': p['nota'],
            'anos': ANOS,
            'rubricas': {'bolsas': p['bolsas'], 'missoes_trabalho': p['missoes'], 'manutencao_projetos': p['manutencao']},
            'totais': {'bolsas': p['bolsas_total'], 'missoes_trabalho': p['missoes_total'],
                       'manutencao_projetos': p['manutencao_total'], 'total': p['total_4anos']},
            'por_ano': p['total'],
            'cotas': d.get('cotas') or {},
        })
    for tema, st in soma_tema.items():
        esp = subtotais.get(tema)
        if not esp:
            erros.append(f'{tema}: sem linha de subtotal na aba por ano')
            continue
        for rub in st:
            if abs(st[rub] - esp[rub]) > 0.05:
                erros.append(f'{tema}: {rub} dos PPGs soma {st[rub]}, subtotal da aba diz {esp[rub]}')
    total = round(sum(p['totais']['total'] for p in ppgs), 2)
    for p in ppgs:
        print(f'  {p["numero"]:2d} {p["ies"]:10s} {p["ppg"][:42]:42s} {p["totais"]["total"]:>14,.2f}  cotas {p["cotas"].get("total", 0):3d}')
    print(f'  {"TOTAL 54 PPGs":55s} {total:>14,.2f}')
    if erros:
        print('ERROS:')
        for x in erros:
            print('  -', x)
        sys.exit(1)
    pacote = {
        'descricao': 'Orcamento por PPG da Rede GAIA, por exercicio (2027-2030) e rubrica, com as cotas de bolsa '
                     'estimadas por modalidade. Rateio proporcional da planilha de adequacoes (ago/2026), anterior '
                     'a conversao final das bolsas de 2027: e' + ' estimativa por programa; o teto que vale e' + ' o do tema.',
        'fontes': [FONTE], 'lido_em': date.today().isoformat(), 'anos': ANOS,
        'total': total, 'subtotais_tema': subtotais, 'ppgs': ppgs,
    }
    os.makedirs(os.path.dirname(saida), exist_ok=True)
    with open(saida, 'w', encoding='utf-8') as f:
        json.dump(pacote, f, ensure_ascii=False, indent=1)
    print(f'{saida}: {len(ppgs)} PPGs, R$ {total:,.2f}')


if __name__ == '__main__':
    main()
