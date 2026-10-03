# -*- coding: utf-8 -*-
"""
gerar.py: monta uma previa do painel com os blocos visuais, dado real e sem
Firebase.

Por que existe: os emuladores do Firebase nao sobem nesta maquina (dependem de
Java) e o painel so' abre atras do login. Sem uma previa, a unica forma de ver
como um bloco ficou e' publicar e olhar em producao, o que e' caro e tarde.

Como nao mente:

  - as SECOES sao recortadas do proprio `public/redes/painel/index.html`, pelos
    ids, na hora de gerar. Mudou a marcacao la, a previa muda junto;
  - o CSS e o JS sao os arquivos de verdade;
  - a MOLDURA e' a de verdade: `rotas.js` e `nav.js` montam a barra superior e
    a lateral como em producao. Por isso a pagina e' servida sob `/gaia/`, que
    e' de onde `rotas.js` le o nome da rede. Julgar a abertura sem a moldura
    seria julgar outra tela;
  - a raiz servida e' `public/`, como o Hosting serve, para os caminhos
    absolutos (`/redes/painel/data/bra.topo.json`) serem os mesmos do ar.

O que e' simulado, e so' isto: `window.CGT`, que no sistema le o Firestore e
aqui devolve o que esta em `gaia-proposta.json` (a carga da proposta aprovada).

Uso:
    python automacao/previa-painel/gerar.py
    python automacao/previa-painel/servir.py
    # abre http://localhost:8788/gaia/previa.html  (e /gaia/previa-escuro.html)
    # a abertura publica da rede fica em http://localhost:8788/gaia/
"""
import io
import json
import os
import re

AQUI = os.path.dirname(os.path.abspath(__file__))
RAIZ = os.path.abspath(os.path.join(AQUI, '..', '..'))
PAINEL = os.path.join(RAIZ, 'public', 'redes', 'painel', 'index.html')
CARGA = os.path.join(RAIZ, 'automacao', 'carga-proposta', 'gaia-proposta.json')

# Os quatro blocos visuais do painel. (O globo saiu do painel: e' a abertura
# publica da rede, em /{rede}, que o servidor desta previa tambem serve.)
NO_CORPO = ['pn-vis-kpis-secao', 'pn-vis-mapa-secao',
            'pn-vis-comite-secao', 'pn-vis-tema-ano-secao']

# O que a rede declara para a abertura. No sistema isto vem de
# `painel/config`; aqui entra a mao, que e' o unico jeito de ver como fica
# antes de alguem gravar.
CONFIG_PREVIA = {
    'hero_logos': ['gov', 'capes', 'ufg', 'prpg', 'sri'],
}


def recortar(html, ident):
    """O <section> de um id, do '<section' ate o '</section>' que o fecha."""
    i = html.find('id="' + ident + '"')
    if i < 0:
        raise SystemExit(f'nao achei a secao {ident} em {PAINEL}')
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


def estado_da_carga():
    """O `estado` que `painel.js` monta, com o que a carga tem."""
    pac = json.load(io.open(CARGA, encoding='utf-8'))
    por = {c['colecao']: [dict(d['dados'], id=d['id']) for d in c['docs']]
           for c in pac['colecoes']}
    return {
        'orcamento': por.get('orcamento', []),
        'ies': por.get('diagnostico', []),
        'temas': por.get('plano_acao', []),
        'config': CONFIG_PREVIA,
    }


MOLDE = """<!doctype html>
<html lang="pt-BR" class="__TEMA__">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Previa do painel</title>
<link rel="stylesheet" href="/assets/css/style-global.css">
<link rel="stylesheet" href="/assets/css/capes-global.css">
<link rel="stylesheet" href="https://cdn-uicons.flaticon.com/2.6.0/uicons-regular-rounded/css/uicons-regular-rounded.css">
<link rel="stylesheet" href="/assets/css/painel.css">
<link rel="stylesheet" href="/assets/css/painel-visuais.css">
<link rel="stylesheet" href="/redes/assets/teste.css">
<script src="/redes/assets/rotas.js"></script>
<style>
  .previa-aviso {
    position: fixed; bottom: 0; left: 0; right: 0; z-index: 9999;
    margin: 0; padding: 6px 16px; font: 12px/1.3 system-ui, sans-serif;
    background: #7c2d12; color: #fff; text-align: center;
  }
</style>
</head>
<body>

<main id="conteudo" class="pn-main">
<div id="pn-body">
__SECOES__
</div>
</main>

<p class="previa-aviso">
  Previa local: secoes recortadas de public/redes/painel/index.html, dados de
  automacao/carga-proposta/gaia-proposta.json. Sem Firebase.
</p>

<script>
/* O que os blocos e o nav consomem de window.CGT. Nada vai ao Firestore. */
window.CGT = {
  REDE: 'gaia',
  esc: function (s) {
    if (s === null || s === undefined) return '';
    return String(s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  },
  fmtMoeda: function (v) {
    var n = Number(v) || 0;
    return 'R$ ' + n.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  },
  sessao: function () { return { papel: 'comite_administrativo', ies_origem: 'UFG' }; },
  podeEscolherEscopo: function () { return false; },
};
window.CGT_PREVIA_ESTADO = __ESTADO__;
</script>
<script src="/redes/assets/nav.js"></script>
<script src="/redes/assets/mapa-brasil.js"></script>
<script src="/redes/painel/painel-visuais.js"></script>
<script>
  window.CGT_PAINEL_VISUAIS.render(window.CGT_PREVIA_ESTADO);
</script>
</body>
</html>
"""


def main():
    html = io.open(PAINEL, encoding='utf-8').read()
    secoes = '\n'.join(recortar(html, s) for s in NO_CORPO)
    estado = json.dumps(estado_da_carga(), ensure_ascii=False)
    # A marca do tema escuro e' a CLASSE `darkmode` no <html>, como `theme.js`
    # a poe. Previa com outra marca testaria um tema que nao existe.
    for tema in ('', 'darkmode'):
        saida = os.path.join(AQUI, f'previa{"" if tema == "" else "-escuro"}.html')
        io.open(saida, 'w', encoding='utf-8').write(
            MOLDE.replace('__TEMA__', tema)
                 .replace('__SECOES__', secoes)
                 .replace('__ESTADO__', estado))
        print(os.path.relpath(saida, RAIZ))


if __name__ == '__main__':
    main()
