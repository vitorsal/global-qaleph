# -*- coding: utf-8 -*-
"""
ppgs_urls.py — as URLs das paginas de PPG entram por aqui.

O `ppgs_sucupira.py` traz codigo, nome, IES e conceito dos dados abertos da
CAPES, mas nao traz endereco de site — nao existe fonte publica com isso. E o
`ppgs_traducao.py` nao funciona sem `link_original`.

Tres caminhos, do mais confiavel ao menos:

  --exportar   gera o CSV com os PPGs da rede para o CA preencher a coluna URL
  --importar   le o CSV preenchido e grava `link_original`
  --descobrir  usa a RECEITA do dominio para propor candidatos, e grava em
               `link_original_candidatos` — NUNCA em `link_original`

A descoberta so propoe. URL errada aqui nao e um campo torto: e indicador de
edital apontando para a pagina errada.

Dominio sem receita nao e erro: entra em `plataforma_fila_receitas/{dominio}`
com o esqueleto pronto, para a plataforma escrever a receita uma vez e
atender todos os PPGs daquele dominio — em todas as redes.

Uso:
    python ppgs_urls.py --exportar ppgs.csv
    python ppgs_urls.py --importar ppgs.csv
    python ppgs_urls.py --descobrir
"""

import csv
import io
import os
import re
import sys
import unicodedata
from datetime import datetime, timezone

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from _lib.coletor import Coletor  # noqa: E402
from _lib import contexto         # noqa: E402
from _lib import receitas         # noqa: E402
from _lib import web              # noqa: E402

CAMPOS_CSV = ['codigo_sucupira', 'ies', 'ppg', 'nota', 'link_original', 'observacao']

# Score minimo para um candidato ser levado a serio.
CORTE = 0.34

IGNORAR = ('programa', 'pos', 'graduacao', 'stricto', 'sensu', 'mestrado', 'doutorado')


def slug(texto):
    s = unicodedata.normalize('NFD', str(texto or '')).encode('ascii', 'ignore').decode()
    return re.sub(r'[^a-zA-Z0-9]+', '-', s).strip('-').lower()


def palavras(texto):
    s = unicodedata.normalize('NFD', str(texto or '')).encode('ascii', 'ignore').decode().lower()
    return {p for p in re.split(r'[^a-z0-9]+', s) if len(p) > 3 and p not in IGNORAR}


def titulo_da_pagina(html):
    m = re.search(r'<title[^>]*>(.*?)</title>', html or '', re.I | re.S)
    return re.sub(r'\s+', ' ', m.group(1)).strip() if m else ''


def pontua(nome_ppg, texto, url):
    """Quanto o texto/URL parece com o PPG procurado. 0 a 1."""
    alvo = palavras(nome_ppg)
    if not alvo:
        return 0.0
    achadas = palavras(texto) | palavras(url)
    return len(alvo & achadas) / len(alvo)


def pontua_html(nome_ppg, html, url):
    """Idem, olhando <title> e <h1> — onde o nome do programa costuma estar."""
    texto = titulo_da_pagina(html)
    for m in re.finditer(r'<h1[^>]*>(.*?)</h1>', html or '', re.I | re.S):
        texto += ' ' + re.sub(r'<[^>]+>', ' ', m.group(1))
    return pontua(nome_ppg, texto, url)


# ══════════════════════════════════════════════════════════════════════════

def exportar(c, caminho):
    linhas = []
    for d in c.docs('comunicacao_ppgs'):
        x = d.to_dict() or {}
        linhas.append({
            'codigo_sucupira': x.get('codigo_sucupira') or d.id,
            'ies': x.get('ies', ''),
            'ppg': x.get('ppg', ''),
            'nota': x.get('nota', ''),
            'link_original': x.get('link_original', ''),
            'observacao': '',
        })
    if not linhas:
        print()
        print('  Nenhum PPG cadastrado ainda.')
        print('  Rode antes: python ppgs_sucupira.py --url <CSV da CAPES>')
        print()
        return 2

    linhas.sort(key=lambda r: (r['ies'], r['ppg']))
    with io.open(caminho, 'w', encoding='utf-8-sig', newline='') as fh:
        w = csv.DictWriter(fh, fieldnames=CAMPOS_CSV, delimiter=';')
        w.writeheader()
        w.writerows(linhas)

    faltando = sum(1 for r in linhas if not r['link_original'])
    print()
    print(f'  {len(linhas)} PPG(s) -> {caminho}')
    print(f'  {faltando} sem URL. Preencha a coluna `link_original` e rode:')
    print(f'      python ppgs_urls.py --importar {caminho}')
    print()
    return 0


def importar(c, caminho):
    if not os.path.exists(caminho):
        print(f'\n[ERRO] nao encontrei {caminho}\n')
        return 2

    with io.open(caminho, encoding='utf-8-sig', newline='') as fh:
        amostra = fh.read(4000)
        fh.seek(0)
        sep = ';' if amostra.count(';') > amostra.count(',') else ','
        linhas = list(csv.DictReader(fh, delimiter=sep))

    if not linhas or 'codigo_sucupira' not in (linhas[0] or {}):
        print('\n[ERRO] CSV sem a coluna `codigo_sucupira`.')
        print('       Use o arquivo gerado por --exportar.\n')
        return 2

    for l in linhas:
        cod = (l.get('codigo_sucupira') or '').strip()
        url = (l.get('link_original') or '').strip()
        if not cod or not url:
            continue
        if not url.startswith(('http://', 'https://')):
            c.aviso(f'{cod}: URL sem http(s), ignorada: {url[:52]}')
            continue

        c.lidos += 1
        ref = c.col('comunicacao_ppgs').document(cod)
        if not ref.get().exists:
            c.aviso(f'{cod}: PPG nao existe na colecao — pulado')
            continue

        mudou = c.gravar(ref, {'link_original': url, 'dominio': web.dominio_de(url)},
                         ['link_original', 'dominio'])
        print(f'  {"+" if mudou else "="} {cod:<14} {web.dominio_de(url):<18} '
              f'{(l.get("ppg") or "")[:44]}')
    return 0


def descobrir(c):
    """
    Propoe URLs pela RECEITA do dominio — nao por um padrao global.

    A unidade e o dominio: os 31 PPGs da UFG compartilham CMS e rota de
    traducao, entao uma receita atende os 31. E como a mesma IES aparece em
    mais de uma rede, a receita ja serve o proximo cliente.
    """
    db = contexto.db()

    ies_dominio = {}
    for d in c.docs('config_coleta'):
        x = d.to_dict() or {}
        if x.get('dominio'):
            ies_dominio[d.id.upper()] = x['dominio']
    if not ies_dominio:
        print('\n[ERRO] nenhuma IES em config_coleta/.')
        print('       Cadastre { ies, dominio } por instituicao antes.\n')
        return 2

    todas = receitas.carregar_todas(db)
    print(f'  IES: {", ".join(sorted(ies_dominio))}')
    print(f'  receitas: {", ".join(sorted(todas)) or "(nenhuma)"}')
    print()

    porta = {}
    for d in c.docs('comunicacao_ppgs'):
        x = d.to_dict() or {}
        if x.get('link_original') and not c.forcar:
            c.inalterados += 1
            continue
        dom = ies_dominio.get((x.get('ies') or '').upper())
        if dom and x.get('ppg'):
            porta.setdefault(dom, []).append((d, x))

    sem_receita = {}

    for dom, itens in sorted(porta.items()):
        r = todas.get(dom)
        if not r or not r.get('ativa'):
            sem_receita[dom] = len(itens)
            print(f'  {dom:<20} {len(itens):>3} PPG(s)  SEM RECEITA -> fila da plataforma')
            continue

        estrategia = r.get('estrategia', 'manual')
        print(f'  {dom:<20} {len(itens):>3} PPG(s)  estrategia={estrategia}')

        catalogo = []
        if estrategia == 'catalogo':
            cat = web.buscar(r.get('catalogo_url') or '')
            if not cat['ok']:
                c.aviso(f'{dom}: catalogo nao respondeu ({cat["motivo"]})')
                sem_receita[dom] = len(itens)
                continue
            catalogo = receitas.links_do_catalogo(cat['html'], cat['url_final'], r)
            print(f'      catalogo: {len(catalogo)} link(s)')

        for doc, x in itens:
            nome = x['ppg']
            achados = []

            if estrategia == 'catalogo':
                for url, texto in catalogo:
                    p = round(pontua(nome, texto, url), 2)
                    if p >= CORTE:
                        achados.append({'url': url, 'score': p, 'titulo': texto[:120]})

            elif estrategia == 'padrao':
                sl = slug(nome)
                variantes = {sl, '-'.join(sl.split('-')[:2]), ''.join(sl.split('-')[:2])}
                for url in receitas.urls_por_padrao(r, variantes):
                    res = web.buscar(url)
                    if not res['ok'] or not res['html']:
                        continue
                    p = round(pontua_html(nome, res['html'], res['url_final']), 2)
                    if p >= CORTE:
                        achados.append({'url': res['url_final'], 'score': p,
                                        'titulo': titulo_da_pagina(res['html'])[:120]})

            if not achados:
                c.aviso(f'{dom} - {nome[:40]}: nenhum candidato')
                continue

            achados.sort(key=lambda a: -a['score'])
            c.gravar(doc.reference,
                     {'link_original_candidatos': achados[:5], 'dominio': dom},
                     ['link_original_candidatos', 'dominio'], atual=x)
            print(f'      ? {nome[:36]:<36} {achados[0]["score"]:.2f}  '
                  f'{achados[0]["url"][:52]}')

    if sem_receita and not c.dry:
        agora = datetime.now(timezone.utc).isoformat(timespec='seconds')
        for dom, n in sem_receita.items():
            db.collection('plataforma_fila_receitas').document(dom).set({
                'dominio': dom,
                'ppgs_aguardando': n,
                'rede': c.rede,
                'detectado_em': agora,
                'status': 'pendente',
                'esqueleto': receitas.receita_vazia(dom),
            }, merge=True)
        print()
        print(f'  {len(sem_receita)} dominio(s) na fila da plataforma:')
        for dom, n in sem_receita.items():
            print(f'     {dom} — {n} PPG(s) esperando receita')

    print()
    print('  Candidatos em `link_original_candidatos`. Confirme e promova para')
    print('  `link_original` — a maquina nao decide isto.')
    print()
    return 0


def main():
    c = Coletor('ppgs_urls',
                'Exporta, importa e descobre as URLs das paginas de PPG',
                extra_args=[
                    ('--exportar', {'metavar': 'CSV', 'help': 'gera o CSV para preencher'}),
                    ('--importar', {'metavar': 'CSV', 'help': 'le o CSV preenchido'}),
                    ('--descobrir', {'action': 'store_true',
                                     'help': 'propoe URLs pela receita do dominio'}),
                ])

    if c.args.exportar:
        return exportar(c, c.args.exportar)
    if c.args.importar:
        return importar(c, c.args.importar) or c.encerrar()
    if c.args.descobrir:
        return descobrir(c) or c.encerrar()

    print('\n  Escolha: --exportar CSV | --importar CSV | --descobrir\n')
    return 2


if __name__ == '__main__':
    sys.exit(main())
