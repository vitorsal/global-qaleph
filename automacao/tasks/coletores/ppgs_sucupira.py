# -*- coding: utf-8 -*-
"""
ppgs_sucupira.py — carga dos PPGs das IES da rede pelos dados abertos da CAPES.

Uso:
    python -m automacao.tasks.coletores.ppgs_sucupira --dry-run
"""

import csv
import io
import os
import sys

from automacao.tasks.lib.coletor import Coletor, sessao, sem_acento

URL = os.getenv('CGT_URL_CURSOS_CAPES', '').strip()

COLUNAS = {
    'codigo': ['CD_PROGRAMA_IES', 'CD_PROGRAMA', 'CODIGO_PPG'],
    'programa': ['NM_PROGRAMA_IES', 'NM_PROGRAMA', 'NOME_PROGRAMA'],
    'ies': ['SG_ENTIDADE_ENSINO', 'SG_IES', 'SIGLA_IES'],
    'area': ['NM_AREA_CONHECIMENTO', 'NM_AREA_AVALIACAO', 'AREA_AVALIACAO'],
    'nota': ['CD_CONCEITO_PROGRAMA', 'CONCEITO', 'NT_CONCEITO'],
    'uf': ['SG_UF_PROGRAMA', 'SG_UF', 'UF'],
    'municipio': ['NM_MUNICIPIO_PROGRAMA_IES', 'NM_MUNICIPIO', 'MUNICIPIO'],
}

CAMPOS_GERIDOS = ['codigo_sucupira', 'ppg', 'ies', 'area', 'nota',
                  'nota_ciclo', 'uf', 'municipio']


def _acha(cab, chaves):
    norm = {sem_acento(c).upper().strip(): c for c in cab}
    for k in chaves:
        if k in norm:
            return norm[k]
    return None


def main():
    c = Coletor('ppgs_sucupira',
                'Carga dos PPGs das IES da rede pelos dados abertos da CAPES',
                extra_args=[('--url', {'help': 'URL do CSV (sobrescreve o .env)'}),
                            ('--ciclo', {'default': '2021-2024',
                                         'help': 'quadrienio do conceito'})])

    url = c.args.url or URL
    if not url:
        print('\n[ERRO] falta a URL do conjunto de cursos da CAPES.')
        print('       Defina CGT_URL_CURSOS_CAPES no automacao/.env ou passe --url.')
        print('       Conjunto: "Cursos da Pos-Graduacao stricto sensu"')
        print('       em https://dadosabertos.capes.gov.br\n')
        return 2

    cfg = {}
    try:
        snap = c.col('painel').document('config').get()
        cfg = (snap.to_dict() or {}) if snap.exists else {}
    except Exception:
        pass
    siglas = {s.upper() for s in (cfg.get('ordemInst') or [])}
    if not siglas:
        siglas = {(d.to_dict() or {}).get('sigla', '').upper()
                  for d in c.col('diagnostico').stream()}
        siglas.discard('')
    if not siglas:
        print('[ERRO] nao sei quais sao as IES da rede.')
        print('       Popule cgt_diagnostico (campo `sigla`) ou config.ordemInst antes.')
        return 2
    print(f'  IES da rede: {", ".join(sorted(siglas))}')

    print(f'  baixando {url[:80]}…')
    try:
        r = sessao().get(url, timeout=180)
        r.raise_for_status()
    except Exception as e:
        c.erro(f'download falhou: {e}')
        return c.encerrar()

    texto = r.content.decode('utf-8-sig', errors='replace')
    dialeto = ';' if texto[:2000].count(';') > texto[:2000].count(',') else ','
    leitor = csv.DictReader(io.StringIO(texto), delimiter=dialeto)
    cab = leitor.fieldnames or []

    mapa = {k: _acha(cab, v) for k, v in COLUNAS.items()}
    faltando = [k for k in ('codigo', 'programa', 'ies') if not mapa[k]]
    if faltando:
        c.erro(f'layout do CSV mudou — nao achei: {", ".join(faltando)}')
        print(f'  colunas disponiveis: {", ".join(cab[:22])}')
        return c.encerrar()

    vistos = set()
    for linha in leitor:
        sigla = (linha.get(mapa['ies']) or '').strip().upper()
        if sigla not in siglas:
            continue
        cod = (linha.get(mapa['codigo']) or '').strip()
        if not cod or cod in vistos:
            continue
        vistos.add(cod)
        c.lidos += 1

        dados = {
            'codigo_sucupira': cod,
            'ppg': (linha.get(mapa['programa']) or '').strip(),
            'ies': sigla,
            'nota_ciclo': c.args.ciclo,
        }
        for k in ('area', 'nota', 'uf', 'municipio'):
            if mapa[k]:
                v = (linha.get(mapa[k]) or '').strip()
                if v:
                    dados[k] = int(v) if k == 'nota' and v.isdigit() else v

        c.gravar(c.col('comunicacao_ppgs').document(cod), dados, CAMPOS_GERIDOS)

    print(f'  {len(vistos)} PPG(s) das IES da rede')
    return c.encerrar()


if __name__ == '__main__':
    sys.exit(main())
