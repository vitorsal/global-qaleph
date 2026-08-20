#!/usr/bin/env python3
"""gerar-docs-schema.py — as planilhas de `docs/`, saindo do SCHEMA.md.

O gerador original ficou no repositorio de origem e nao veio na separacao do
produto. Sem ele a planilha so' se atualizava a mao, e a mao ela envelheceu: na
conferencia de 2026-08-20 declarava 38 colecoes e 732 campos contra 48 e 816 do
SCHEMA.md, ignorava sete campos que o formulario de `pedidos` grava, e listava
em `config_coleta` quatro campos que nao existem em lugar nenhum do codigo
(`padroes_ppg` e `rotas_idioma` sao da receita, nao da IES; `respeitar_robots` e
`intervalo_ms` nunca existiram). Este arquivo repoe a direcao que
`ler-schema-md.js` ja' declarava: a planilha SAI do .md, e nunca o contrario.

    public/redes/SCHEMA.md  ──>  docs/capes-global-teste-schema.xlsx
    public/redes/RELATORIOS.md ─┘

CUIDADO COM O ELO SEGUINTE. `public/redes/assets/cadastro-campos.js` se declara
gerado desta planilha cruzada com `capes-global-origem-dados.xlsx`, por um
`scratchpad/gerar-campos.py` que TAMBEM nao veio. A cadeia inteira e'
SCHEMA.md -> planilha -> cadastro-campos.js, e este script cobre so' o primeiro
salto. Regerar a planilha nao mexe em `cadastro-campos.js`: quem for refazer o
segundo salto precisa escrever o gerador que falta, e ate' la' campo novo no
SCHEMA.md aparece na planilha mas nao no formulario.

POR QUE PYTHON, se as outras ferramentas de `automacao/ferramentas/` sao .js.
Escrever .xlsx e' zipar um punhado de XML, e nao ha' biblioteca para isso no
`node_modules` deste repositorio; `openpyxl` ja' e' dependencia da automacao
(`importar_diagnostico.py` a usa, com o mesmo import tardio e a mesma mensagem
de erro). Trazer um pacote npm novo para desenhar planilha custaria mais que
consumir, daqui, o JSON que os leitores em Node ja' emitem no stdout.

A COLUNA "obrigatorio" nao sai do .md sozinha. O texto do SCHEMA.md marca
`**Obrigatorio**` em parte dos campos, mas quem de fato recusa o cadastro e'
`obrigatorios: [...]` de `dimensoes-taxonomia.js`. Onde os dois discordam vale
o codigo, e a celula diz "sim (form)" para que quem ler saiba de onde veio a
resposta — planilha que afirma obrigatoriedade sem dizer quem a impoe manda a
rede preencher campo que ninguem cobra, ou deixa de preencher o que trava.

Uso:
    python automacao/ferramentas/gerar-docs-schema.py
    python automacao/ferramentas/gerar-docs-schema.py --conferir
    DATA_GERACAO=2026-08-20 python automacao/ferramentas/gerar-docs-schema.py
"""

import json
import os
import re
import subprocess
import sys
import datetime

RAIZ = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
FERR = os.path.join(RAIZ, 'automacao', 'ferramentas')
SAIDA = os.path.join(RAIZ, 'docs', 'capes-global-teste-schema.xlsx')

VERDE = '2E7D32'
BRANCO = 'FFFFFF'
CINZA = '777777'
GRAFITE = '555555'
ZEBRA = 'F1F1F1'
AZUL = '1565C0'

# As seis colecoes que moram fora de `redes/{rede}/`. A planilha precisa
# distingui-las: quem le' "38 colecoes da rede" e encontra `receitas_scraping`
# na lista conclui que cada cliente tem a sua, e ela e' uma so' da plataforma.
DE_RAIZ = {'redes', 'ies', 'ods', 'politicas_publicas',
           'receitas_scraping', 'plataforma_fila_receitas'}


def _openpyxl():
    """Import tardio, com a mesma mensagem de `importar_diagnostico.py`."""
    try:
        import openpyxl  # noqa: F401
        return openpyxl
    except ImportError:
        raise SystemExit('[ERRO] escrever .xlsx exige openpyxl '
                         '(pip install openpyxl).')


def _node(script):
    """Roda um leitor em Node e devolve o JSON que ele escreve no stdout."""
    caminho = os.path.join(FERR, script)
    if not os.path.exists(caminho):
        raise SystemExit('[ERRO] falta %s — sem ele nao ha' % script
                         + ' o que desenhar.')
    r = subprocess.run([_node_bin(), caminho], capture_output=True)
    if r.returncode != 0:
        raise SystemExit('[ERRO] %s falhou:\n%s'
                         % (script, r.stderr.decode('utf-8', 'replace')))
    return json.loads(r.stdout.decode('utf-8'))


def _node_bin():
    return 'node.exe' if os.name == 'nt' else 'node'


# ---------------------------------------------------------------- obrigatorios

def obrigatorios_do_codigo():
    """`obrigatorios: [...]` de `dimensoes-taxonomia.js`, por colecao.

    Regex e nao parser: o arquivo e' JS com funcoes e constantes no meio, e
    avalia-lo aqui exigiria um interpretador. O bloco procurado e' literal e
    estavel — `colecao: 'x'` seguido, mais abaixo, de `obrigatorios: [ ... ]`.
    Se a forma mudar, a coluna esvazia e a planilha diz "" em vez de mentir.
    """
    arq = os.path.join(RAIZ, 'public', 'redes', 'assets', 'dimensoes-taxonomia.js')
    if not os.path.exists(arq):
        return {}
    src = open(arq, encoding='utf-8').read()
    fora = {}
    for m in re.finditer(r"colecao:\s*'([\w_]+)'", src):
        col = m.group(1)
        trecho = src[m.end():m.end() + 4000]
        # Para no proximo `colecao:` para nao herdar a lista da seguinte.
        prox = re.search(r"colecao:\s*'[\w_]+'", trecho)
        if prox:
            trecho = trecho[:prox.start()]
        o = re.search(r'obrigatorios:\s*\[([^\]]*)\]', trecho)
        if o:
            nomes = re.findall(r"'([\w_]+)'", o.group(1))
            fora.setdefault(col, set()).update(nomes)
    return fora


MARCA_OBRIG = re.compile(r'\*\*Obrigat[óo]rio')
MARCA_OPC = re.compile(r'\*\*Opcional')
MARCA_REC = re.compile(r'\*\(recomendado\)\*')


def obrigatoriedade(colecao, campo, conteudo, do_codigo):
    """Uma palavra, e a procedencia dela entre parenteses."""
    if campo in do_codigo.get(colecao, ()):
        return 'sim (form)'
    if MARCA_OBRIG.search(conteudo):
        return 'sim (norma)'
    if MARCA_OPC.search(conteudo):
        return 'opcional'
    if MARCA_REC.search(conteudo):
        return 'recomendado'
    return ''


# --------------------------------------------------------------- RELATORIOS.md

def tabela_md(linhas, i):
    """Le uma tabela markdown a partir da linha do cabecalho. Devolve (cab, corpo, fim)."""
    def celulas(l):
        l = l.strip()
        if l.startswith('|'):
            l = l[1:]
        if l.endswith('|'):
            l = l[:-1]
        # `\|` escapado dentro do texto nao separa coluna.
        return [c.replace('\x00', '\\|').strip()
                for c in l.replace('\\|', '\x00').split('|')]

    cab = celulas(linhas[i])
    j = i + 2  # pula a linha de tracos
    corpo = []
    while j < len(linhas) and linhas[j].lstrip().startswith('|'):
        corpo.append(celulas(linhas[j]))
        j += 1
    return cab, corpo, j


def ler_relatorios():
    """As oito pecas e, por peca, de que colecao cada secao vive."""
    arq = os.path.join(RAIZ, 'public', 'redes', 'RELATORIOS.md')
    if not os.path.exists(arq):
        return [], []
    linhas = [l.rstrip('\r') for l in open(arq, encoding='utf-8').read().split('\n')]

    pecas, campos = [], []
    peca_atual = None
    i = 0
    while i < len(linhas):
        l = linhas[i]
        m = re.match(r'^## `([\w_]+)` — (.+)$', l)
        if m:
            peca_atual = m.group(1)
        if l.startswith('| id |') and not pecas:
            _, corpo, i = tabela_md(linhas, i)
            for r in corpo:
                pecas.append({
                    'id': r[0].strip('`'), 'peca': r[1], 'nivel': r[2],
                    'quando': r[3], 'base': r[4] if len(r) > 4 else '',
                })
            continue
        if l.startswith('| seção |') and peca_atual:
            _, corpo, i = tabela_md(linhas, i)
            for r in corpo:
                campos.append({
                    'peca': peca_atual, 'secao': r[0],
                    'colecao': r[1].strip('`'),
                    'campos': r[2], 'para_que': r[3] if len(r) > 3 else '',
                })
            continue
        i += 1
    return pecas, campos


# ------------------------------------------------------------------- desenho

def tipo_da_colecao(descricao):
    d = (descricao or '').lower()
    if 'documento único' in d or 'documento unico' in d:
        return 'documento único'
    if 'polimórfica' in d or 'polimorfica' in d:
        return 'lista (polimórfica)'
    return 'lista'


def limpar(txt):
    """Markdown vira texto: a planilha nao renderiza `**` nem crases."""
    t = re.sub(r'\*\*(.+?)\*\*', r'\1', txt or '')
    t = re.sub(r'\*(.+?)\*', r'\1', t)
    t = t.replace('`', '').replace('\\|', '|')
    return re.sub(r'\s+', ' ', t).strip()


def escrever(colecoes, pecas, rel_campos, data, destino):
    op = _openpyxl()
    from openpyxl.styles import Font, PatternFill, Alignment
    from openpyxl.utils import get_column_letter

    cab_fonte = Font(bold=True, size=10, color=BRANCO)
    cab_fundo = PatternFill('solid', fgColor=VERDE)
    zebra = PatternFill('solid', fgColor=ZEBRA)
    topo = Alignment(vertical='top', wrap_text=True)

    wb = op.Workbook()
    wb.remove(wb.active)

    def cabecalho(ws, titulo, sub, nota, colunas, larguras, linha_cab):
        ws['A1'] = titulo
        ws['A1'].font = Font(bold=True, size=14 if linha_cab == 4 else 13, color=VERDE)
        ws['A2'] = sub
        ws['A2'].font = Font(size=9, color=CINZA)
        if nota:
            ws['A3'] = nota
            ws['A3'].font = Font(size=9, color=GRAFITE)
            ws['A3'].alignment = topo
        for k, (nome, larg) in enumerate(zip(colunas, larguras), start=1):
            c = ws.cell(row=linha_cab, column=k, value=nome)
            c.font, c.fill = cab_fonte, cab_fundo
            c.alignment = Alignment(vertical='center')
            ws.column_dimensions[get_column_letter(k)].width = larg
        ws.freeze_panes = 'A%d' % (linha_cab + 1)

    # ---- Índice
    ws = wb.create_sheet('Índice')
    cabecalho(
        ws, 'CAPES Global — schema das coleções',
        'Gerado de public/redes/SCHEMA.md por automacao/ferramentas/'
        'gerar-docs-schema.py em %s. Edite o .md e rode o script de novo — '
        'esta planilha nao e\' fonte de nada.' % data,
        None, ['#', 'coleção', 'seção', 'onde mora', 'tipo', 'campos'],
        [5, 30, 26, 22, 20, 10], 4)
    total = 0
    for n, col in enumerate(colecoes, start=1):
        linha = 4 + n
        campos = len(col['campos'])
        total += campos
        vals = [n, col['colecao'], col.get('secao', ''),
                'raiz' if col['colecao'] in DE_RAIZ else 'redes/{rede}/',
                tipo_da_colecao(col.get('descricao')), campos]
        for k, v in enumerate(vals, start=1):
            c = ws.cell(row=linha, column=k, value=v)
            if n % 2 == 0:
                c.fill = zebra
            if k == 2:
                c.font = Font(size=10, color=AZUL)
    linha = 5 + len(colecoes)
    ws.cell(row=linha, column=2, value='TOTAL').font = Font(bold=True)
    ws.cell(row=linha, column=6, value=total).font = Font(bold=True)

    # ---- uma aba por coleção
    do_codigo = obrigatorios_do_codigo()
    for col in colecoes:
        nome = col['colecao'][:31]
        ws = wb.create_sheet(nome)
        cabecalho(
            ws, col['colecao'], tipo_da_colecao(col.get('descricao')),
            limpar(col.get('descricao')),
            ['campo', 'tipo', 'obrigatório', 'explicação'],
            [26, 14, 14, 96], 5)
        for n, campo in enumerate(col['campos'], start=1):
            linha = 5 + n
            vals = [
                campo['nome'], campo.get('tipo', ''),
                obrigatoriedade(col['colecao'], campo['nome'],
                                campo.get('conteudo', ''), do_codigo),
                limpar(campo.get('conteudo', '')),
            ]
            for k, v in enumerate(vals, start=1):
                c = ws.cell(row=linha, column=k, value=v)
                c.alignment = topo
                if n % 2 == 0:
                    c.fill = zebra
        if not col['campos']:
            ws.cell(row=6, column=4,
                    value='Sem campos descritos — o verbete do SCHEMA.md '
                          'registra o que existe de codigo vivo por tras.'
                    ).alignment = topo

    # ---- Relatórios
    if pecas:
        ws = wb.create_sheet('Relatórios')
        cabecalho(
            ws, 'Peças de prestação de contas — o que a rede entrega',
            'Gerado de public/redes/RELATORIOS.md em %s.' % data, None,
            ['id', 'peça', 'nível', 'quando', 'base legal',
             'linhas', 'campos distintos'],
            [26, 40, 22, 34, 34, 9, 15], 4)
        for n, p in enumerate(pecas, start=1):
            do = [c for c in rel_campos if c['peca'] == p['id']]
            distintos = set()
            for c in do:
                distintos.update(x.strip().strip('`')
                                 for x in c['campos'].split(',') if x.strip())
            vals = [p['id'], p['peca'], p['nivel'], p['quando'], p['base'],
                    len(do), len(distintos)]
            for k, v in enumerate(vals, start=1):
                c = ws.cell(row=4 + n, column=k, value=v)
                c.alignment = topo
                if n % 2 == 0:
                    c.fill = zebra

    if rel_campos:
        ws = wb.create_sheet('Relatórios – campos')
        cabecalho(
            ws, 'De que coleção vive cada seção de cada peça',
            'Gerado de public/redes/RELATORIOS.md em %s.' % data, None,
            ['peça', 'seção', 'coleção', 'campos', 'para quê'],
            [26, 28, 24, 76, 40], 4)
        for n, c0 in enumerate(rel_campos, start=1):
            vals = [c0['peca'], c0['secao'], c0['colecao'],
                    limpar(c0['campos']), limpar(c0['para_que'])]
            for k, v in enumerate(vals, start=1):
                c = ws.cell(row=4 + n, column=k, value=v)
                c.alignment = topo
                if n % 2 == 0:
                    c.fill = zebra

    os.makedirs(os.path.dirname(destino), exist_ok=True)
    wb.save(destino)
    return total


# ------------------------------------------------------------------ conferir

def conferir(colecoes, destino):
    """Compara a planilha em disco com o SCHEMA.md. Nao escreve nada.

    Existe para o `npm run docs`: uma planilha que envelhece em silencio e' o
    defeito que este script foi escrito para consertar, e conserto que so'
    funciona quando alguem lembra de rodar volta a envelhecer.
    """
    op = _openpyxl()
    if not os.path.exists(destino):
        print('[DESATUALIZADA] %s nao existe.' % os.path.basename(destino))
        return 1
    wb = op.load_workbook(destino, data_only=True)
    abas = set(wb.sheetnames)
    problemas = []
    for col in colecoes:
        nome = col['colecao'][:31]
        if nome not in abas:
            problemas.append('sem aba: %s (%d campos)'
                             % (col['colecao'], len(col['campos'])))
            continue
        ws = wb[nome]
        na_planilha = set()
        for r in ws.iter_rows(min_row=6, values_only=True):
            if r and r[0]:
                na_planilha.add(str(r[0]).strip())
        no_md = set(c['nome'] for c in col['campos'])
        faltam = no_md - na_planilha
        sobram = na_planilha - no_md
        if faltam:
            problemas.append('%s: %d campo(s) so no SCHEMA.md — %s'
                             % (col['colecao'], len(faltam),
                                ', '.join(sorted(faltam))))
        if sobram:
            problemas.append('%s: %d campo(s) so na planilha — %s'
                             % (col['colecao'], len(sobram),
                                ', '.join(sorted(sobram))))
    conhecidas = set(c['colecao'][:31] for c in colecoes)
    for a in abas:
        if a in conhecidas or a.startswith('Relat') or 'ndice' in a:
            continue
        problemas.append('aba sem verbete no SCHEMA.md: %s' % a)

    if not problemas:
        print('Planilha em dia: as %d colecoes do SCHEMA.md batem com '
              '%s.' % (len(colecoes), os.path.basename(destino)))
        return 0
    print('[DESATUALIZADA] %s' % os.path.basename(destino))
    for p in problemas:
        print('  - ' + p)
    print('\nRode: python automacao/ferramentas/gerar-docs-schema.py')
    return 1



# ------------------------------------------------------- planilhas de julgamento

# As outras duas planilhas de `docs/` NAO podem sair do SCHEMA.md, e e' preciso
# dizer por que para ninguem tentar: `capes-global-origem-dados.xlsx` classifica
# cada campo como automatizavel, manual ou derivado, e
# `capes-global-lacunas-edital.xlsx` cruza o schema com o que o edital obriga a
# guardar. As duas sao julgamento humano lido de norma — nenhum gerador extrai
# isso do .md. O que da' para fazer, e o que se faz aqui, e' medir a COBERTURA:
# quantos campos de hoje ficaram de fora do levantamento. Planilha de analise
# que envelhece em silencio e' pior que a ausencia dela, porque a linha faltando
# se le como "nao ha' lacuna", e nao como "ninguem olhou".

# A METRICA E' DIFERENTE NAS DUAS, e usar a mesma nos dois casos daria alarme
# falso justo na que menos pode dar. `origem-dados` classifica TODO campo, entao
# campo sem linha e' campo sem classificacao — a conta e' de campos.
# `lacunas-edital` lista so' o que o edital OBRIGA a guardar (293 linhas, nao
# 800): medir campo a campo ali acusaria centenas de "lacunas" que nunca foram
# exigencia de norma nenhuma. O que se pode afirmar dela e' mais fraco e mais
# util: quais colecoes nunca foram cruzadas com o edital — aba ausente quer
# dizer "ninguem olhou", e nao "nao ha' o que cobrar".
JULGAMENTO = [
    ('capes-global-origem-dados.xlsx', 'origem de cada campo', 'campos'),
    ('capes-global-lacunas-edital.xlsx', 'lacunas em relacao ao edital', 'abas'),
]


def cobertura(colecoes, pasta):
    op = _openpyxl()
    atual = {c['colecao']: set(f['nome'] for f in c['campos']) for c in colecoes}
    total = sum(len(v) for v in atual.values())
    avisos = []
    for arq, oque, metrica in JULGAMENTO:
        caminho = os.path.join(pasta, arq)
        if not os.path.exists(caminho):
            avisos.append('%s: nao existe (%s)' % (arq, oque))
            continue
        wb = op.load_workbook(caminho, data_only=True)
        cobertos, sem_aba = 0, []
        for col, campos in atual.items():
            if col not in wb.sheetnames:
                if campos:
                    sem_aba.append(col)
                continue
            ws, hdr, achados = wb[col], None, set()
            for r in ws.iter_rows(values_only=True):
                v = [('' if x is None else str(x).strip()) for x in r]
                if hdr is None:
                    if 'campo' in [x.lower() for x in v]:
                        hdr = [x.lower() for x in v].index('campo')
                    continue
                if hdr < len(v) and v[hdr]:
                    achados.add(v[hdr])
            cobertos += len(campos & achados)

        if metrica == 'campos':
            falta = total - cobertos
            if falta or sem_aba:
                avisos.append(
                    '%s: %d de %d campos sem classificacao de %s%s'
                    % (arq, falta, total, oque,
                       ('; %d colecao(oes) sem aba: %s'
                        % (len(sem_aba), ', '.join(sorted(sem_aba))))
                       if sem_aba else ''))
        elif sem_aba:
            avisos.append(
                '%s: %d colecao(oes) nunca cruzadas com o edital — %s'
                % (arq, len(sem_aba), ', '.join(sorted(sem_aba))))
    return avisos


def main():
    args = sys.argv[1:]
    data = os.environ.get('DATA_GERACAO') or datetime.date.today().isoformat()
    destino = SAIDA
    if '--saida' in args:
        destino = args[args.index('--saida') + 1]

    colecoes = _node('ler-schema-md.js')['colecoes']

    vistas = set()
    for c in colecoes:
        if c['colecao'] in vistas:
            raise SystemExit(
                '[ERRO] `%s` aparece duas vezes no SCHEMA.md. Duas versoes do '
                'mesmo verbete discordam entre si e a planilha ficaria com a '
                'ultima lida — resolva o .md antes de gerar.' % c['colecao'])
        vistas.add(c['colecao'])

    if '--conferir' in args:
        codigo = conferir(colecoes, destino)
        avisos = cobertura(colecoes, os.path.dirname(destino))
        if avisos:
            print('\n' + '[ATENCAO] as planilhas de analise nao acompanharam o '
                  'schema. Elas sao julgamento humano e nao se regeneram '
                  'daqui — precisam de quem leia a norma:')
            for a in avisos:
                print('  - ' + a)
        sys.exit(codigo)

    pecas, rel_campos = ler_relatorios()
    total = escrever(colecoes, pecas, rel_campos, data, destino)
    print('%s: %d colecoes, %d campos, %d pecas de relatorio'
          % (os.path.relpath(destino, RAIZ).replace('\\', '/'),
             len(colecoes), total, len(pecas)))


if __name__ == '__main__':
    main()
