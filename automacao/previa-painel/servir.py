# -*- coding: utf-8 -*-
"""
servir.py: serve a previa dos blocos visuais do painel.

A raiz servida e `public/`, e nao a do repositorio: e assim que o Hosting
serve, e e' o que faz `/redes/painel/data/bra.topo.json` e
`/assets/dados/estados.json` serem achados pelos MESMOS caminhos absolutos que
valem no ar. Previa com caminho diferente do de producao e previa que esconde
justamente o erro de caminho.

As duas paginas geradas (`previa.html` e `previa-escuro.html`) moram em
`automacao/` e nao em `public/` (nao sao site, sao ferramenta), entao elas
sao servidas a parte, por nome.

Uso:
    python automacao/previa-painel/gerar.py
    python automacao/previa-painel/servir.py
"""
import functools
import http.server
import mimetypes
import os
import webbrowser

AQUI = os.path.dirname(os.path.abspath(__file__))
RAIZ = os.path.abspath(os.path.join(AQUI, '..', '..'))
PUBLICO = os.path.join(RAIZ, 'public')
PORTA = 8788

mimetypes.add_type('text/javascript', '.js')
mimetypes.add_type('application/json', '.json')


CARGA = os.path.join(RAIZ, 'automacao', 'carga-proposta', 'gaia-proposta.json')
PORTA_DE_ENTRADA = os.path.join(PUBLICO, 'redes', 'index.html')


def resumo_publico():
    """O `publico/resumo` que a carga gerou, para a abertura nao ir ao Firestore."""
    import json
    pac = json.load(open(CARGA, encoding='utf-8'))
    for c in pac['colecoes']:
        if c['colecao'] == 'publico':
            return c['docs'][0]['dados']
    return None


# O que o doc `redes/gaia` tem de nome (nome e nome_completo), para o hero
# da previa; em producao abertura.js le o doc.
REDE_PREVIA = {'nome': 'GAIA',
               'nome_completo': 'Rede Global para Ações Integradas em Sustentabilidade e Equidade Social'}

PROPOSTAS = os.path.join(AQUI, 'propostas')
# O que a previa injeta na porta de entrada para os estilos propostos
# existirem la' tambem (em producao nada disto e' carregado).
PROPOSTAS_HEAD = ('<link rel="stylesheet" href="/gaia/propostas/estilos.css">\n'
                  '<script src="/gaia/propostas/estilos.js"></script>\n'
                  '<link rel="stylesheet" href="/gaia/propostas/paineis.css">\n'
                  '<script src="/gaia/propostas/paineis.js"></script>\n'
                  # As propostas de visualizacao do orcamento que nao foram
                  # escolhidas, um arquivo por proposta; `?orcamento=chave` troca
                  # a secao de producao por uma delas. A escolhida, a versao
                  # final, foi para producao em 07/10/2026
                  # (public/redes/abertura-orcamento.js e
                  # public/assets/css/abertura-orcamento.css).
                  + ''.join(f'<link rel="stylesheet" href="/gaia/propostas/orcamento-{k}.css">\n'
                            f'<script src="/gaia/propostas/orcamento-{k}.js"></script>\n'
                            for k in ('executivo', 'fluxo', 'mosaico', 'relatorio',
                                      'linha', 'radial', 'matriz', 'instituicoes'))
                  # As propostas de tratamento dos TITULOS dos cartoes do orcamento
                  # (10/10/2026): `?titulos=chave` aplica uma delas SOBRE a secao de
                  # producao, sem trocar o desenho. titulos.js espera a secao ser
                  # desenhada e aplica; cada proposta e' um par titulos-<chave>.{js,css}.
                  + '<script src="/gaia/propostas/titulos.js"></script>\n'
                  + ''.join(f'<link rel="stylesheet" href="/gaia/propostas/titulos-{k}.css">\n'
                            f'<script src="/gaia/propostas/titulos-{k}.js"></script>\n'
                            for k in ('numero', 'bloco', 'editorial', 'selo', 'marcador')
                            # So' as que existem: enquanto uma esta' sendo feita,
                            # as outras nao viram 404 no console.
                            if os.path.isfile(os.path.join(PROPOSTAS, f'titulos-{k}.js')))
                  # As propostas de ICONES dos cartoes (11/10/2026), aplicadas depois da
                  # de titulos: `?icones=chave`. icones.js vem depois de titulos.js de
                  # proposito (espera o data-titulos-ok da raiz).
                  + '<script src="/gaia/propostas/icones.js"></script>\n'
                  + ''.join(f'<link rel="stylesheet" href="/gaia/propostas/icones-{k}.css">\n'
                            f'<script src="/gaia/propostas/icones-{k}.js"></script>\n'
                            for k in ('glifos', 'solidos', 'marca', 'inverso', 'duotone')
                            if os.path.isfile(os.path.join(PROPOSTAS, f'icones-{k}.js')))
                  # As propostas para a ENTRADA do site (o hero), 11/10/2026:
                  # `?hero=chave` aplica uma sobre o hero de producao, depois do
                  # nome da rede; hero.js espera e aplica.
                  + '<script src="/gaia/propostas/hero.js"></script>\n'
                  + ''.join(f'<link rel="stylesheet" href="/gaia/propostas/hero-{k}.css">\n'
                            f'<script src="/gaia/propostas/hero-{k}.js"></script>\n'
                            for k in ('manchete', 'numeros', 'instituicoes', 'poster', 'temas', 'combinada')
                            if os.path.isfile(os.path.join(PROPOSTAS, f'hero-{k}.js')))
                  # As propostas de visualizacao do PAINEL DAS BOLSAS
                  # (20/10/2026): `?bolsas=chave` troca o desenho do painel
                  # "Para onde vao as bolsas?" por uma das seis propostas,
                  # para escolha (abertura.js le o parametro, montarBolsas).
                  # Cada proposta e um par bolsas-<chave>.{js,css}.
                  + ''.join(f'<link rel="stylesheet" href="/gaia/propostas/bolsas-{k}.css">\n'
                            f'<script src="/gaia/propostas/bolsas-{k}.js"></script>\n'
                            for k in ('multiplos', 'matriz', 'mosaico', 'fluxo', 'unidades', 'balanca')
                            if os.path.isfile(os.path.join(PROPOSTAS, f'bolsas-{k}.js'))))


def pagina_do_orcamento(tema):
    """So' a secao do orcamento da porta de entrada (#secao-orcamento),
    recortada do index.html. Sem `?orcamento=`, e' a de producao: os quatro
    cartoes que /redes/abertura-orcamento.js desenha (a versao final,
    aprovada em 07/10/2026). Com `?orcamento=chave` (abertura.js le), a raiz
    da secao da' lugar a uma das propostas que nao foram escolhidas, para
    comparar."""
    import json
    html = open(PORTA_DE_ENTRADA, encoding='utf-8').read()
    secao = recortar(html, 'secao-orcamento')
    resumo = json.dumps(resumo_publico(), ensure_ascii=False)
    return f"""<!doctype html>
<html lang="pt-BR" class="{tema}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Orcamento da abertura</title>
<link rel="stylesheet" href="/assets/css/style-global.css">
<link rel="stylesheet" href="/assets/css/capes-global.css">
<link rel="stylesheet" href="https://cdn-uicons.flaticon.com/2.6.0/uicons-regular-rounded/css/uicons-regular-rounded.css">
<link rel="stylesheet" href="/assets/css/abertura.css">
<link rel="stylesheet" href="/assets/css/abertura-orcamento.css">
{PROPOSTAS_HEAD}<script>window.CGT_ABERTURA_PREVIA = {resumo};</script>
<script src="/redes/assets/rotas.js"></script>
<script defer src="/redes/abertura-orcamento.js"></script>
<script defer src="/redes/abertura.js"></script>
<style>
  html, body {{ margin: 0; background: var(--color-bg); }}
  #abertura {{ padding: 8px 0 24px; min-height: 0; }}
</style>
</head>
<body>
<div id="abertura" class="cg-main" hidden>
{secao}
</div>
</body>
</html>
"""


def pagina_do_painel(tema, mostrar):
    """So' os paineis de ODS e politicas (sem mapa), para a comparacao de
    modelos. `mostrar` = 'ods' ou 'politicas'; o modelo vem de ?ods= / ?politicas=
    na mesma URL, que o abertura.js le."""
    import json
    resumo = json.dumps(resumo_publico(), ensure_ascii=False)
    esconde = '#analises-dir' if mostrar == 'ods' else '#analises-esq'
    return f"""<!doctype html>
<html lang="pt-BR" class="{tema}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Painel da abertura</title>
<link rel="stylesheet" href="/assets/css/style-global.css">
<link rel="stylesheet" href="/assets/css/capes-global.css">
<link rel="stylesheet" href="https://cdn-uicons.flaticon.com/2.6.0/uicons-regular-rounded/css/uicons-regular-rounded.css">
<link rel="stylesheet" href="/assets/css/abertura.css">
<link rel="stylesheet" href="/assets/css/abertura-bolsas.css">
{PROPOSTAS_HEAD}<script>window.CGT_ABERTURA_PREVIA = {resumo};</script>
<script src="/redes/assets/rotas.js"></script>
<script defer src="/redes/abertura-bolsas.js"></script>
<script defer src="/redes/abertura.js"></script>
<style>
  html, body {{ margin: 0; background: var(--color-bg); }}
  #abertura {{ padding: 12px; }}
  #abertura .ab-mapa-grade {{ display: block; }}
  #abertura .ab-analises {{ display: block; }}
  #abertura {esconde}, #analises-base-wrap {{ display: none !important; }}
</style>
</head>
<body>
<div id="abertura" class="cg-main" hidden>
  <div class="ab-mapa-grade">
    <aside class="ab-analises ab-analises-esq" id="analises-esq"></aside>
    <div class="ab-mapa-centro"></div>
    <aside class="ab-analises ab-analises-dir" id="analises-dir"></aside>
  </div>
  <div class="ab-analises-base-wrap" id="analises-base-wrap" hidden><div class="ab-analises-base" id="analises-base"></div></div>
</div>
</body>
</html>
"""


def pagina_das_bolsas(tema):
    """So' o painel das bolsas (#analises-base), para a pagina de comparacao
    por de lado as propostas sem montar o mapa. Sem `?bolsas=`, e' o painel de
    producao (as barras por modalidade com o filtro de recorte); com
    `?bolsas=chave` (abertura.js le, montarBolsas), uma das seis propostas de
    20/10/2026. O esqueleto traz os tres contentores porque renderAnalises
    exige os tres; os dois laterais ficam escondidos."""
    import json
    resumo = json.dumps(resumo_publico(), ensure_ascii=False)
    return f"""<!doctype html>
<html lang="pt-BR" class="{tema}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Painel das bolsas</title>
<link rel="stylesheet" href="/assets/css/style-global.css">
<link rel="stylesheet" href="/assets/css/capes-global.css">
<link rel="stylesheet" href="https://cdn-uicons.flaticon.com/2.6.0/uicons-regular-rounded/css/uicons-regular-rounded.css">
<link rel="stylesheet" href="/assets/css/abertura.css">
<link rel="stylesheet" href="/assets/css/abertura-bolsas.css">
{PROPOSTAS_HEAD}<script>window.CGT_ABERTURA_PREVIA = {resumo};</script>
<script src="/redes/assets/rotas.js"></script>
<script defer src="/redes/abertura-bolsas.js"></script>
<script defer src="/redes/abertura.js"></script>
<style>
  html, body {{ margin: 0; background: var(--color-bg); }}
  #abertura {{ padding: 16px 12px 24px; min-height: 0; }}
  #abertura .ab-analises {{ display: none !important; }}
  #abertura .ab-analises-base-wrap {{ max-width: 1160px; margin: 0 auto; }}
</style>
</head>
<body>
<div id="abertura" class="cg-main" hidden>
  <div class="ab-mapa-grade" style="display:block">
    <aside class="ab-analises ab-analises-esq" id="analises-esq"></aside>
    <div class="ab-mapa-centro"></div>
    <aside class="ab-analises ab-analises-dir" id="analises-dir"></aside>
  </div>
  <div class="ab-analises-base-wrap" id="analises-base-wrap" hidden><div class="ab-analises-base" id="analises-base"></div></div>
</div>
</body>
</html>
"""


def recortar(html, ident):
    """O <section> de um id, do '<section' ate o '</section>' que o fecha."""
    import re
    i = html.find('id="' + ident + '"')
    if i < 0:
        raise SystemExit(f'nao achei a secao {ident}')
    ini = html.rfind('<section', 0, i)
    pos, nivel = ini, 0
    while True:
        m = re.compile(r'</?section\b').search(html, pos)
        if not m:
            raise SystemExit(f'secao {ident} nao fecha')
        nivel += 1 if html[m.start():m.start() + 8] == '<section' else -1
        pos = m.end()
        if nivel == 0:
            return html[ini:html.find('>', pos) + 1]


def pagina_do_mapa(tema):
    """Uma pagina com SO' a secao do mapa da porta de entrada, no tema pedido.

    A secao e' recortada do proprio index.html na hora: mudou a marcacao la',
    muda aqui. O CSS e o JS sao os de verdade; os estilos propostos entram
    por cima, e o estilo escolhido vem de `?estilo=` na URL (abertura.js le).
    """
    import json
    secao = recortar(open(PORTA_DE_ENTRADA, encoding='utf-8').read(), 'secao-mapa')
    resumo = json.dumps(resumo_publico(), ensure_ascii=False)
    return f"""<!doctype html>
<html lang="pt-BR" class="{tema}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Mapa da abertura</title>
<link rel="stylesheet" href="/assets/css/style-global.css">
<link rel="stylesheet" href="/assets/css/capes-global.css">
<link rel="stylesheet" href="/assets/css/abertura.css">
{PROPOSTAS_HEAD}<script>window.CGT_ABERTURA_PREVIA = {resumo};</script>
<script src="/redes/assets/rotas.js"></script>
<script defer src="/redes/assets/mapa-brasil.js"></script>
<script defer src="/redes/abertura.js"></script>
<style>
  html, body {{ margin: 0; background: var(--color-bg); }}
  #abertura {{ padding: 12px 0 8px; }}
  /* So' o mapa: os graficos da Rede em numeros ficam de fora dos quadros. */
  #abertura .ab-analises, #abertura .ab-analises-base-wrap {{ display: none !important; }}
</style>
</head>
<body>
<div id="abertura" class="cg-main" hidden>
{secao}
</div>
</body>
</html>
"""


class Previa(http.server.SimpleHTTPRequestHandler):
    """`public/` na raiz, mais as duas paginas de previa por nome, mais a
    abertura publica da rede em /gaia/ (a porta de entrada REAL, com o
    documento publico injetado para nao depender da regra do Firestore)."""

    def responder_html(self, html):
        corpo = html.encode('utf-8')
        self.send_response(200)
        self.send_header('Content-Type', 'text/html; charset=utf-8')
        self.send_header('Content-Length', str(len(corpo)))
        self.end_headers()
        self.wfile.write(corpo)

    def do_GET(self):
        import json
        from urllib.parse import parse_qs, urlsplit
        partes = urlsplit(self.path)
        caminho = partes.path
        query = parse_qs(partes.query)
        if caminho in ('/gaia', '/gaia/', '/gaia/index.html'):
            html = open(PORTA_DE_ENTRADA, encoding='utf-8').read()
            resumo = resumo_publico()
            # O nome da rede no hero vem do doc `redes/gaia` em producao
            # (abertura.js, lerRede); aqui, para a previa nao ir ao Firestore,
            # entra pronto.
            injecao = ('<script>window.CGT_ABERTURA_PREVIA = '
                       + json.dumps(resumo, ensure_ascii=False) + ';</script>\n'
                       + '<script>window.CGT_ABERTURA_PREVIA_REDE = '
                       + json.dumps(REDE_PREVIA, ensure_ascii=False) + ';</script>\n'
                       + PROPOSTAS_HEAD + '</head>')
            return self.responder_html(html.replace('</head>', injecao, 1))
        if caminho == '/gaia/mapa.html':
            # So' a secao do mapa, para a pagina de comparacao por de lado
            # varios estilos, nos dois temas, sem subir quatro globos WebGL.
            tema = 'darkmode' if query.get('tema', [''])[0] == 'escuro' else ''
            return self.responder_html(pagina_do_mapa(tema))
        if caminho == '/gaia/propostas.html':
            return self.responder_html(open(os.path.join(PROPOSTAS, 'propostas.html'), encoding='utf-8').read())
        if caminho == '/gaia/propostas-paineis.html':
            return self.responder_html(open(os.path.join(PROPOSTAS, 'propostas-paineis.html'), encoding='utf-8').read())
        if caminho == '/gaia/painel.html':
            tema = 'darkmode' if query.get('tema', [''])[0] == 'escuro' else ''
            return self.responder_html(pagina_do_painel(tema, query.get('mostrar', ['ods'])[0]))
        if caminho == '/gaia/orcamento.html':
            tema = 'darkmode' if query.get('tema', [''])[0] == 'escuro' else ''
            return self.responder_html(pagina_do_orcamento(tema))
        if caminho == '/gaia/propostas-orcamento.html':
            return self.responder_html(open(os.path.join(PROPOSTAS, 'propostas-orcamento.html'), encoding='utf-8').read())
        if caminho == '/gaia/propostas-titulos.html':
            return self.responder_html(open(os.path.join(PROPOSTAS, 'propostas-titulos.html'), encoding='utf-8').read())
        if caminho == '/gaia/propostas-icones.html':
            return self.responder_html(open(os.path.join(PROPOSTAS, 'propostas-icones.html'), encoding='utf-8').read())
        if caminho == '/gaia/propostas-hero.html':
            return self.responder_html(open(os.path.join(PROPOSTAS, 'propostas-hero.html'), encoding='utf-8').read())
        if caminho == '/gaia/bolsas.html':
            tema = 'darkmode' if query.get('tema', [''])[0] == 'escuro' else ''
            return self.responder_html(pagina_das_bolsas(tema))
        if caminho == '/gaia/propostas-bolsas.html':
            return self.responder_html(open(os.path.join(PROPOSTAS, 'propostas-bolsas.html'), encoding='utf-8').read())
        return super().do_GET()

    def translate_path(self, path):
        nome = path.split('?', 1)[0].split('#', 1)[0].lstrip('/')
        # Sob `/gaia/` de proposito: e' do primeiro segmento do caminho que
        # `rotas.js` le o nome da rede, e sem ele o `nav.js` monta a moldura
        # sem rede, justamente o estado que esconde os defeitos de layout.
        if nome.startswith('gaia/'):
            nome = nome[len('gaia/'):]
        if nome in ('previa.html', 'previa-escuro.html'):
            return os.path.join(AQUI, nome)
        # As telas da rede, como o Hosting as entrega: `/gaia/comite-gestor`
        # e' o rewrite `/*/comite-gestor{,/**}` -> `redes/comite-gestor/
        # index.html` do firebase.json. So' o endereco do modulo (com ou sem
        # barra); os arquivos dele sao referenciados por caminho absoluto.
        modulo = nome.rstrip('/')
        tela = os.path.join(PUBLICO, 'redes', modulo, 'index.html')
        if modulo and '/' not in modulo and os.path.isfile(tela):
            return tela
        # As propostas (mapa, paineis, orcamento): so' a previa as carrega, e
        # qualquer arquivo da pasta `propostas/` sai dela, nao de `public/`.
        if nome.startswith('propostas/') and os.path.isfile(os.path.join(PROPOSTAS, nome.split('/', 1)[1])):
            return os.path.join(PROPOSTAS, nome.split('/', 1)[1])
        return super().translate_path(path)

    def end_headers(self):
        self.send_header('Cache-Control', 'no-store')
        super().end_headers()

    def log_message(self, fmt, *args):
        pass


if __name__ == '__main__':
    handler = functools.partial(Previa, directory=PUBLICO)
    # Abre na abertura publica da rede, que e' a pagina de entrada do sistema;
    # a previa do painel (atras do login, no ar) fica em /gaia/previa.html.
    url = f'http://localhost:{PORTA}/gaia/'
    try:
        servidor = http.server.ThreadingHTTPServer(('127.0.0.1', PORTA), handler)
    except OSError:
        # Ja ha um servidor nesta porta, quase sempre o desta mesma pasta,
        # aberto numa janela anterior. Nao e erro: abre a pagina e pronto.
        print(f'A porta {PORTA} ja esta em uso: deve haver uma previa no ar.')
        print(f'Abrindo {url}')
        try:
            webbrowser.open(url)
        except Exception:
            pass
        raise SystemExit(0)
    print(f'Servindo {PUBLICO} na raiz')
    print(f'Abertura publica da rede: {url}')
    print(f'Painel (atras do login): http://localhost:{PORTA}/gaia/previa.html'
          '   (tema escuro: /gaia/previa-escuro.html)')
    print('Ctrl+C para parar.')
    try:
        webbrowser.open(url)
    except Exception:
        pass
    try:
        servidor.serve_forever()
    except KeyboardInterrupt:
        pass
