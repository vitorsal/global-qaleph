# -*- coding: utf-8 -*-
"""
importar_dimensoes.py — o que NAO se deriva das colecoes da rede.

Com o cadastro manual extinto, `redes/{rede}/dimensoes` recebe dado por dois
caminhos e nenhum deles e a tela:

    dimensoes_calcular.py   o VALOR dos indicadores derivaveis, todo dia
    este script             o VALOR dos NAO derivaveis + a META de todos

A meta merece a mesma cerimonia que o valor. Ela nao e medicao, e alvo — e e o
denominador do percentual da dimensao (`soma(valor)/soma(meta)`). Um indicador
gravado sem meta faz a tela usar 1 como denominador e a dimensao inteira sobe
para 100%. Por isso: **linha sem meta nao cria documento**. O calculador
recusa pelo mesmo motivo, e e por isso que a primeira coisa a rodar numa rede
nova e este script, nao aquele.

Fluxo de onboarding de uma rede:

    1. python importar_dimensoes.py --modelo metas-gaia.csv
    2. abrir a planilha, preencher `meta` de todos e `valor` dos nao derivaveis
    3. python importar_dimensoes.py metas-gaia.csv --fonte "Plano de Acao 2026" --dry-run
    4. python importar_dimensoes.py metas-gaia.csv --fonte "Plano de Acao 2026"
    5. o ciclo diario passa a manter os derivaveis sozinho

QUEM GANHA DE QUEM
------------------
  valor de indicador derivavel   sempre do calculador; a coluna e ignorada
  meta posta pela callable       `definirMetaDimensao` grava `meta_definida_por`;
                                 a planilha nao sobrescreve, salvo --forcar.
                                 Decisao datada e assinada ganha de arquivo solto.
  demais campos                  a planilha e a fonte

O id do documento e a coluna `id`. Reimportar o mesmo arquivo atualiza em vez
de duplicar.

Uso:
    python importar_dimensoes.py --modelo metas.csv
    python importar_dimensoes.py metas.csv --fonte "Relatorio anual 2026" --dry-run
    python importar_dimensoes.py metas.csv --fonte "Relatorio anual 2026" --rede gaia
"""

import argparse
import csv
import io
import os
import sys
from datetime import date, datetime, timedelta, timezone

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from _lib import contexto  # noqa: E402
from dimensoes_calcular import CATALOGO, NAO_DERIVAVEIS  # noqa: E402

COLUNAS = ['id', 'dim', 'nome', 'unidade', 'meta', 'valor',
           'periodo_referencia', 'observacao', 'ordem', 'origem', 'nota']

# Campos que a planilha manda. Fora daqui nada e tocado — em especial
# `valor`/`formula`/`calculado_em`/`fontes` dos derivaveis (do calculador) e
# `historico` (da callable).
CAMPOS_DA_PLANILHA = ['dim', 'nome', 'unidade', 'meta', 'ordem',
                      'periodo_referencia', 'observacao']

DERIVAVEIS = {i['id']: i for i in CATALOGO}
IMPORTAVEIS = {i['id']: i for i in NAO_DERIVAVEIS}

VALIDADE_PADRAO = 180        # dias ate o dado importado ser considerado velho


def _num(v):
    """
    Numero em formato brasileiro ou ingles. Devolve None quando vazio.

    '1.240.000,00' -> 1240000.0   ·  '1240000.00' -> 1240000.0  ·  '' -> None
    """
    s = str(v or '').strip().replace('R$', '').replace(' ', '')
    if not s:
        return None
    if ',' in s and '.' in s:
        s = s.replace('.', '').replace(',', '.')
    elif ',' in s:
        s = s.replace(',', '.')
    try:
        return float(s)
    except ValueError:
        return None


def _int(v, padrao=0):
    n = _num(v)
    return int(n) if n is not None else padrao


def _s(v):
    return str(v or '').strip()


# ─────────────────────────────────────────────────────────────────────────

def escrever_modelo(caminho):
    """
    Planilha inicial com o catalogo inteiro: derivaveis e nao derivaveis, na
    mesma folha. O objetivo e que o cliente veja de uma vez o que o sistema
    calcula sozinho e o que ele tera de informar — e por que.
    """
    linhas = []
    for i in sorted(CATALOGO, key=lambda x: (x['dim'], x['ordem'])):
        linhas.append({
            'id': i['id'], 'dim': i['dim'], 'nome': i['nome'], 'unidade': i['unidade'],
            'meta': '', 'valor': '(calculado)', 'periodo_referencia': '',
            'observacao': '', 'ordem': i['ordem'], 'origem': 'calculado',
            'nota': 'valor calculado diariamente — ' + i['formula'],
        })
    for i in sorted(NAO_DERIVAVEIS, key=lambda x: (x['dim'], x['ordem'])):
        linhas.append({
            'id': i['id'], 'dim': i['dim'], 'nome': i['nome'], 'unidade': i['unidade'],
            'meta': '', 'valor': '', 'periodo_referencia': '',
            'observacao': '', 'ordem': i['ordem'], 'origem': 'importado',
            'nota': 'preencha o valor — ' + i['motivo'],
        })

    with io.open(caminho, 'w', encoding='utf-8-sig', newline='') as fh:
        w = csv.DictWriter(fh, fieldnames=COLUNAS, delimiter=';')
        w.writeheader()
        w.writerows(linhas)

    print(f'\nmodelo gravado em {caminho}')
    print(f'  {len(CATALOGO)} indicador(es) calculado(s) — preencha so a coluna `meta`')
    print(f'  {len(NAO_DERIVAVEIS)} indicador(es) importado(s) — preencha `meta` E `valor`')
    print('\nLinha sem `meta` e ignorada: valor sem meta empurra a dimensao para 100%.\n')
    return 0


def ler_planilha(caminho):
    with io.open(caminho, encoding='utf-8-sig', newline='') as fh:
        amostra = fh.read(4096)
        fh.seek(0)
        try:
            dialeto = csv.Sniffer().sniff(amostra, delimiters=';,\t')
        except csv.Error:
            dialeto = csv.excel
            dialeto.delimiter = ';'
        return list(csv.DictReader(fh, dialect=dialeto))


# ─────────────────────────────────────────────────────────────────────────

def main():
    ap = argparse.ArgumentParser(
        description='Importa metas e valores nao derivaveis para redes/{rede}/dimensoes')
    ap.add_argument('planilha', nargs='?', help='CSV com o catalogo preenchido')
    ap.add_argument('--modelo', metavar='ARQUIVO',
                    help='gera a planilha inicial com o catalogo e sai')
    ap.add_argument('--rede', help='rede a processar (default: CGT_REDE do .env)')
    ap.add_argument('--fonte', default='',
                    help='de onde veio o dado — vai gravado em cada documento importado')
    ap.add_argument('--validade-dias', type=int, default=VALIDADE_PADRAO,
                    help=f'dias ate o valor importado envelhecer (default {VALIDADE_PADRAO})')
    ap.add_argument('--dry-run', action='store_true', help='nao grava nada')
    ap.add_argument('--forcar', action='store_true',
                    help='sobrescreve tambem meta definida pela callable definirMetaDimensao')
    args = ap.parse_args()

    if args.modelo:
        return escrever_modelo(args.modelo)
    if not args.planilha:
        ap.error('informe a planilha, ou use --modelo para gerar uma.')
    if not os.path.exists(args.planilha):
        print(f'[ERRO] nao encontrei {args.planilha}')
        return 1

    rede = contexto.definir_rede(args.rede)
    linhas = ler_planilha(args.planilha)
    if not linhas:
        print('[ERRO] planilha sem registros')
        return 1

    hoje = date.today()
    agora = datetime.now(timezone.utc).isoformat(timespec='seconds')
    proxima = (hoje + timedelta(days=args.validade_dias)).isoformat()
    quem = _s(os.getenv('CGT_OPERADOR') or os.getenv('USERNAME') or 'importacao')

    print(f'\n{"=" * 72}')
    print(f'importar_dimensoes  ·  rede={rede}  ·  layout={contexto.LAYOUT}'
          f'{"  ·  DRY-RUN" if args.dry_run else ""}')
    print(f'planilha: {args.planilha}   ·   destino: {contexto.caminho("dimensoes", rede)}')
    print(f'fonte:    {args.fonte or "(nao informada)"}')
    print('=' * 72)

    col = contexto.col('dimensoes', rede)
    novos = atualizados = iguais = ignorados = 0
    avisos = []

    for n, linha in enumerate(linhas, start=2):        # 2 = primeira linha de dado
        ind_id = _s(linha.get('id'))
        if not ind_id or ind_id.startswith('#'):
            continue
        if ind_id.startswith('_'):
            avisos.append(f'linha {n}: id "{ind_id}" comeca com "_" (reservado ao sistema)')
            ignorados += 1
            continue

        # A dimensao vem antes da checagem de catalogo de proposito: linha com
        # dim invalida e descartada, e nao adianta avisar duas vezes sobre ela.
        dim = _int(linha.get('dim'))
        if not 1 <= dim <= 7:
            avisos.append(f'linha {n}: dim={linha.get("dim")!r} fora de 1..7 — a tela ignora '
                          'o documento; linha descartada')
            ignorados += 1
            continue

        derivavel = ind_id in DERIVAVEIS
        if not (derivavel or ind_id in IMPORTAVEIS):
            avisos.append(f'linha {n}: "{ind_id}" nao esta no catalogo — importado assim mesmo, '
                          'mas confira o id (id errado cria indicador fantasma)')

        meta = _num(linha.get('meta'))
        valor = _num(linha.get('valor'))

        snap = col.document(ind_id).get()
        atual = (snap.to_dict() or {}) if snap.exists else {}
        meta_atual = _num(atual.get('meta'))

        if meta is None and not (meta_atual and meta_atual > 0):
            avisos.append(f'linha {n}: "{ind_id}" sem meta e sem meta no banco — descartada. '
                          'Valor sem meta faz a dimensao ir a 100%.')
            ignorados += 1
            continue

        novo = {
            'dim': dim,
            'nome': _s(linha.get('nome')) or (DERIVAVEIS.get(ind_id) or IMPORTAVEIS.get(ind_id)
                                              or {}).get('nome', ind_id),
            'unidade': _s(linha.get('unidade')),
            'tipo': 'auto',            # nao ha mais cadastro manual: a tela nao edita 'auto'
            'ordem': _int(linha.get('ordem')),
        }
        if _s(linha.get('periodo_referencia')):
            novo['periodo_referencia'] = _s(linha.get('periodo_referencia'))

        # ── meta ──
        if meta is not None:
            travada = bool(atual.get('meta_definida_por')) and not args.forcar
            if travada and meta_atual != meta:
                avisos.append(
                    f'linha {n}: meta de "{ind_id}" preservada em {meta_atual} — foi definida '
                    f'por {atual.get("meta_definida_por_nome") or atual.get("meta_definida_por")} '
                    'pela callable. Use --forcar para sobrescrever.')
            elif not travada:
                novo['meta'] = meta

        if derivavel:
            # O valor e do calculador. Aceitar o da planilha criaria duas
            # respostas para a mesma pergunta, e a proxima execucao apagaria
            # esta — pior do que recusar.
            if valor is not None and _s(linha.get('valor')) != '(calculado)':
                avisos.append(f'linha {n}: coluna `valor` de "{ind_id}" ignorada — esse '
                              'indicador e calculado por dimensoes_calcular.py')
            if not snap.exists:
                # Cria o esqueleto com a meta; o calculador preenche o valor no
                # proximo ciclo (ou rode-o agora).
                novo['origem'] = 'calculado'
                novo['fonte_auto'] = 'Calculado de ' + ', '.join(DERIVAVEIS[ind_id]['fontes'])
                novo['formula'] = DERIVAVEIS[ind_id]['formula']
                novo['valor'] = None
        else:
            if valor is None:
                avisos.append(f'linha {n}: "{ind_id}" e importado e veio sem valor; so a meta '
                              'foi gravada')
            else:
                novo['valor'] = valor
                novo['atualizado_em'] = hoje.isoformat()
            novo['origem'] = 'importado'
            novo['fonte'] = args.fonte
            novo['fonte_auto'] = f'Importado: {args.fonte or "origem nao informada"}'
            novo['importado_em'] = agora
            novo['importado_por'] = quem
            novo['importado_de'] = os.path.basename(args.planilha)
            # Dado importado envelhece. `proxima` diz ate quando ele vale — hoje
            # a tela so enfileira pendencia de tipo 'manual', entao quem cobra a
            # reimportacao e o relatorio, nao a tela.
            novo['proxima'] = proxima
            if ind_id in IMPORTAVEIS:
                novo['motivo_nao_derivavel'] = IMPORTAVEIS[ind_id]['motivo']

        if _s(linha.get('observacao')):
            novo['observacao'] = _s(linha.get('observacao'))

        mudou = {k: v for k, v in novo.items() if atual.get(k) != v}
        acao = 'criar   ' if not snap.exists else ('atualizar' if mudou else 'igual   ')

        if mudou and not args.dry_run:
            col.document(ind_id).set(mudou, merge=True)

        if not snap.exists:
            novos += 1
        elif mudou:
            atualizados += 1
        else:
            iguais += 1

        marca = 'calc' if derivavel else 'imp '
        mostra = novo.get('valor', atual.get('valor'))
        print(f'  {acao} {marca} D{dim} {ind_id:<12} meta={novo.get("meta", meta_atual)!s:<10} '
              f'valor={mostra!s:<12} {novo["nome"][:38]}')

    print(f'\n{"-" * 72}')
    print(f'{novos} novo(s) · {atualizados} atualizado(s) · {iguais} sem mudanca · '
          f'{ignorados} descartado(s)')
    for a in avisos:
        print(f'  [!] {a}')
    if args.dry_run:
        print('\n[dry-run] nada foi gravado')

    if not args.dry_run:
        contexto.col('dimensoes', rede).document('_importacao').set({
            'quando': agora,
            'arquivo': os.path.basename(args.planilha),
            'fonte': args.fonte,
            'por': quem,
            'novos': novos,
            'atualizados': atualizados,
            'descartados': ignorados,
            'avisos': avisos[:40],
            'validade_ate': proxima,
        }, merge=True)

    print('\nProximo passo: python dimensoes_calcular.py'
          f'{" --rede " + rede if args.rede else ""}\n')
    return 1 if ignorados else 0


if __name__ == '__main__':
    try:
        sys.stdout.reconfigure(encoding='utf-8')
    except (AttributeError, OSError):
        pass
    sys.exit(main())
