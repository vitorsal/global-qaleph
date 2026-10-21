# Prévia da abertura pública e dos blocos visuais do painel

Mostra, com dado real, sem Firebase e sem login:

- **a abertura pública da rede**, `http://localhost:8788/gaia/`: a porta de
  entrada de verdade (`public/redes/index.html` + `/redes/abertura.js`), com o
  documento `publico/resumo` de `gaia-proposta.json` injetado em
  `window.CGT_ABERTURA_PREVIA` no lugar da leitura do Firestore. É a página que
  quem ainda não entrou vê: globo com as logos da rede, mapa das instituições
  com três painéis explicativos ao redor (ODS à esquerda, políticas públicas
  à direita, bolsas com filtro por tema ou Comitê Gestor abaixo; cada um com
  pergunta, medida, gráfico, número de destaque e fonte, de
  `publico/resumo.analises`) e o orçamento aprovado em quatro cartões
  (`/redes/abertura-orcamento.js`). Sem menu lateral: ele é do sistema, atrás
  do login;
- **os blocos de `/redes/painel/painel-visuais.js`**, `/gaia/previa.html`, como
  ficam dentro do sistema, com a moldura (barra superior e lateral);
- **as propostas de BASE para o mapa**, `/gaia/propostas.html` (02/10/2026,
  madrugada). Quatro vetoriais (Atlas, Relevo, Verde institucional e
  Azul-noite: oceano, países vizinhos do `world.json` do globo, coordenadas,
  cor dos estados e da costa) e quatro RASTER (Satélite, Relevo natural,
  Relevo suave, Relevo cinza: imagem de domínio público reprojetada por
  `reprojetar.py` para a projeção do mapa, vendorada em
  `public/redes/painel/data/base-*.jpg` com as fontes em `FONTES.md`, por
  baixo do vetor, com véu de foco fora do Brasil e estados transparentes).
  Em todas, marcas, rótulos e raios são os do estilo padrão, herdados.
  **O Relevo suave foi o escolhido (02/10/2026) e é a base de produção**
  (`BASE_RASTER` em abertura.js, trocável por `mapa_base` no resumo público);
  a base cinza de antes ficou como a variante `vetor`. Os ganchos novos que elas usam:
  `preparar(ctx)` (assíncrono, antes de desenhar) e `fundo(ctx)` (o que vai
  por baixo dos estados), com `ctx.proj` e `ctx.caminho` para projetar. Cada
  proposta é um estilo registrado em `propostas/estilos.js` (+ `estilos.css`),
  desenhado pelo próprio `abertura.js` através dos ganchos de estilo
  (`ESTILOS`, `?estilo=chave`), nos dois temas, lado a lado. `/gaia/mapa.html`
  é a página de UM mapa, usada nos quadros. Nada disso vai para produção: o
  estilo escolhido migra para `abertura.js` e `abertura.css`, e os arquivos de
  `propostas/` ficam como registro;
- **os modelos para os painéis de ODS e de políticas públicas**,
  `/gaia/propostas-paineis.html` (escolhidos em 02/10/2026 e já em produção:
  a Roda para ODS e os Blocos para políticas, os dois com a mesma caixa de
  informação, `ligarCaixaInfo` em abertura.js, que abre ao passar ou tocar
  num item, fixa com clique e fecha com clique, Esc, toque fora ou o ×):
  quatro gráficos diferentes para cada painel
  (`propostas/paineis.js` + `paineis.css`), registrados em
  `window.CGT_ABERTURA_VARIANTES_EXTRA` e escolhidos por `?ods=nome` e
  `?politicas=nome`; `/gaia/painel.html?mostrar=ods&ods=nome` é a página de UM
  painel, usada nos quadros. A API que as variantes usam é a dos painéis de
  produção (`window.CGT_ABERTURA_API`).

Existe porque não havia como olhar um bloco antes de publicar: os emuladores
do Firebase não sobem nesta máquina (dependem de Java) e o painel só abre
atrás da sessão. Sem prévia, a única forma de ver como algo ficou era subir
para produção, que é caro e tarde.

```
python automacao/previa-painel/gerar.py
python automacao/previa-painel/servir.py
```

Abre `http://localhost:8788/gaia/` (a abertura). O painel fica em
`/gaia/previa.html` e, no tema escuro, em `/gaia/previa-escuro.html`. Na
abertura o tema é o de `theme.js`: gravar `localStorage['daf-theme'] = 'dark'`
e recarregar.

`/gaia/propostas-orcamento.html` compara a **seção do orçamento** de
produção com as **oito propostas de visualização** que não foram escolhidas,
nos dois temas e em largura de desktop ou de celular. A de produção é a
versão final, escolhida entre 05 e 07/10/2026: quatro cartões desenhados por
`public/redes/abertura-orcamento.js`, com o CSS em
`public/assets/css/abertura-orcamento.css`, que `/gaia/orcamento.html`
mostra sem parâmetro. Cada proposta é um par de arquivos,
`propostas/orcamento-<chave>.js` e `.css`, que registra
`window.CGT_ABERTURA_VARIANTES_EXTRA.orcamento[chave]`,
uma função `(r, api, raiz)` que desenha tudo num contêiner só, no lugar da
raiz da seção de produção; `?orcamento=chave` escolhe (em `/gaia/`, na
página inteira, ou em `/gaia/orcamento.html`, só a seção). Chaves:
`executivo` (painel executivo), `fluxo` (diagrama de fluxo com seletor de
exercício), `mosaico` (treemap dos 54 PPGs por tema), `relatorio` (quatro
cartões no idioma dos painéis), `linha`, `radial`, `matriz` e
`instituicoes`. A `api` é a `window.CGT_ABERTURA_API`, a mesma que a seção
de produção recebe, com `linhaRubrica`, `corNota`, `COR_RUBRICA`, `el` e
`abrirPopupPpg`. Em produção nenhuma proposta é carregada.

`/gaia/propostas-titulos.html` compara os **tratamentos do cabeçalho dos
quatro cartões** do orçamento (etiqueta, título e linha de medida), pedidos
em 10/10/2026 junto com os títulos novos ("Orçamento da Rede", "Distribuição
por tema", "Cronograma orçamentário" e "Distribuição por instituição"). O
mecanismo é outro: a proposta não troca o desenho da seção, ela se aplica
SOBRE a seção de produção. `propostas/titulos.js` lê `?titulos=chave`,
espera `abertura-orcamento.js` desenhar, põe `orc-titulos-<chave>` na raiz
`#orcamento-rede` e chama `aplicar(raiz, { api, r, chave })` da proposta,
registrada em `window.CGT_ORC_TITULOS_EXTRA[chave]` por
`propostas/titulos-<chave>.js` (CSS em `titulos-<chave>.css`, escopado na
classe). O `h3` continua com o texto do título, que é o nome acessível do
cartão; decoração vai fora dele. `servir.py` injeta só os pares que existem.
Chaves: `numero`, `bloco`, `editorial`, `selo`, `marcador`. O gestor da rede
escolheu a `bloco` (a faixa de capítulo) em 11/10/2026.

`/gaia/propostas-icones.html` compara, por cima da faixa escolhida, cinco
tratamentos do **ícone** de cada cartão: `?titulos=bloco&icones=chave`.
`propostas/icones.js` é o irmão de `titulos.js`: espera `data-titulos-ok`
na raiz (a proposta de títulos pode mover o ícone) e só então aplica
`window.CGT_ORC_ICONES_EXTRA[chave]`, de `propostas/icones-<chave>.js`
(CSS em `icones-<chave>.css`, escopado em `orc-icones-<chave>`). Chaves:
`glifos`, `solidos`, `marca`, `inverso`, `duotone`. O gestor escolheu a
`glifos` (bolsa com cifrão, pizza, pilha de calendários, cúpula).

`/gaia/propostas-hero.html` compara propostas para a **entrada do site** (o
hero com o globo): `?hero=chave` em `/gaia/`. `propostas/hero.js` espera o
widget montar e o nome da rede entrar (`.hgo-rede-nome`), põe
`hgo-prop-<chave>` na raiz `#hero` e chama `aplicar(hero, { r, rede, chave })`
de `propostas/hero-<chave>.js` (CSS em `hero-<chave>.css`). Chaves:
`manchete`, `numeros`, `instituicoes`, `poster`, `temas` e `combinada` (a B
com o lockup da A), 11/10/2026. O gestor escolheu a `combinada`, que está em
produção desde o mesmo dia (`rede()` e `fatos()` no widget, `fatosNoHero` em
abertura.js); as propostas se aplicam por cima dela, para o registro.

`/gaia/propostas-bolsas.html` compara o **painel das bolsas** ("Para onde
vão as bolsas?", o painel largo abaixo do mapa) de produção com as **seis
propostas de visualização** de 20/10/2026, nos dois temas e em largura de
desktop ou de celular. **A `multiplos` (pequenos múltiplos) foi a escolhida,
no mesmo dia, e é a produção**: `public/redes/abertura-bolsas.js` +
`public/assets/css/abertura-bolsas.css` (registra
`window.CGT_ABERTURA_BOLSAS`, que `montarBolsas` em abertura.js chama; o
desenho de antes, barras por modalidade com filtro de recorte, ficou no
histórico do git). A pedido do gestor, o destaque abre com o total (497
cotas) no número grande, como nos demais painéis. O mecanismo das propostas
é o do orçamento: cada uma é um par `propostas/bolsas-<chave>.{js,css}` que
registra `window.CGT_ABERTURA_VARIANTES_EXTRA.bolsas[chave]`, uma função
`(r, api, raiz)` que desenha o painel inteiro em `#analises-base` e liga os
próprios eventos; `?bolsas=chave` escolhe (em `/gaia/`, na página inteira,
ou em `/gaia/bolsas.html`, só o painel). Chaves: `multiplos` (a escolhida,
na pasta como registro), `matriz` (modalidade x recorte com número e
intensidade), `mosaico` (treemap da verba), `fluxo` (das instâncias às
modalidades), `unidades` (um quadradinho por cota) e `balanca` (parte das
cotas x parte da verba, com o valor médio por cota). A `api` ganhou
`slotInfo` e `ligarCaixaInfo` (a caixa de informação dos painéis) para as
propostas usarem. Nas propostas e na produção nova a cor segue a CHAVE da
modalidade (antes ela seguia o índice e mudava entre recortes; o azul é
#4D96E0 no lugar do #85B7EB, que falha o piso de croma do validador de
paleta). Em produção nenhuma proposta é carregada.

Desde 11/10/2026 a faixa (B) e os glifos (A) estão na produção
(`envolverCabecalhos` em abertura-orcamento.js). As propostas de títulos e de
ícones ficam na pasta para o registro: julgadas sobre a produção de antes
da faixa, hoje elas se aplicam POR CIMA dela (a `bloco` é idempotente e não
muda nada; as outras se empilham), e as páginas de comparação já não mostram
o que os juízes viram. O histórico do git tem o estado da comparação.

Desde 03/10/2026 o mapa vem solto na página: o mesmo desenho, com o relevo
se dissolvendo no papel em vez da caixa retangular (`ESTILOS.integrado` em
abertura.js, uma máscara de borda suave sobre o fundo, unida ao contorno do
país; testado a pedido e aprovado no mesmo dia). `/gaia/?estilo=padrao`
mostra a versão com a caixa, para comparar.

As telas públicas da rede abrem pelo mesmo endereço que o Hosting usa:
`/gaia/comite-gestor` entrega `public/redes/comite-gestor/index.html`, como o
rewrite `/*/comite-gestor{,/**}` do `firebase.json` (vale para qualquer
`public/redes/<modulo>/index.html`). Essa tela lê `redes/gaia` do Firestore
de produção (leitura pública), então mostra o nome e as logos reais da rede;
as telas atrás do login continuam parando no gate.

**A referência é `pos-ufg.com/gaia`.** A abertura usa a mesma marcação e o
mesmo CSS (`capes-global.css`) daquela página, e foi medida contra ela a 1440px
nos dois temas: mesmo `viewBox` do mapa (700 x 580), mesma caixa (900 x 746),
mesmas tintas de estado (`cor + '20'` no claro, `'35'` no escuro), mesmas cores
por instituição, mesmos cartões. O mapa do painel usa as mesmas medidas, pelo
módulo `/redes/assets/mapa-brasil.js` que os dois compartilham.

**Sob `/gaia/` de propósito.** É do primeiro segmento do caminho que o
`rotas.js` lê o nome da rede, e é com ele que o `nav.js` monta a barra
superior e a lateral. Servida na raiz, a prévia abriria sem moldura nenhuma,
e moldura é justamente o que a abertura precisa escapar.

## Como ela não mente

- **As seções são recortadas do próprio `public/redes/painel/index.html`**, por
  id, na hora de gerar. Mudou a marcação lá, a prévia muda junto: não há
  cópia para envelhecer.
- **O CSS e o JS são os arquivos de verdade**, e a moldura também: `rotas.js` e
  `nav.js` montam a barra superior e a lateral como em produção.
- **A raiz servida é `public/`**, como o Hosting serve. É o que faz
  `/redes/painel/data/bra.topo.json` e `/assets/dados/estados.json` serem
  achados pelos mesmos caminhos absolutos que valem no ar. Prévia com caminho
  diferente do de produção esconde justamente o erro de caminho.
- **O tema escuro é marcado com `class="darkmode"` no `<html>`**, que é como
  `theme.js` o marca. (O cabeçalho de `theme.js` ainda fala em
  `filter: invert(90%)`; não é o que acontece: `style-global.css` redefine os
  tokens de cor sob `html.darkmode`. O comentário envelheceu.)

Só duas coisas são simuladas, e as duas devolvem o que está em
`automacao/carga-proposta/gaia-proposta.json`: `window.CGT` no painel, que no
sistema lê o Firestore; e `window.CGT_ABERTURA_PREVIA` na abertura, que no ar é
a leitura de `publico/resumo`.

## O que ela já pegou

Três defeitos que teriam ido para produção:

1. **O mapa nascia em branco.** `topojson.feature()` devolve uma *Feature*,
   cujo `type` é `'Feature'`; quem tem `'Polygon'` e as coordenadas é a
   `geometry` dentro dela. Passando a Feature, o desenho saía vazio sem erro
   nenhum: 27 estados com `d=""`, indistinguível de um mapa que não carregou.
2. **Os rótulos se montavam.** UFG e IF Goiano caem as duas em Goiás, UFRRJ e
   UNIFESP a um palmo uma da outra: o texto de uma passava por cima da outra.
   Daí o desvio de colisão em `renderMapa`.
3. **A detecção de tema estava errada.** Procurava `data-theme`, que este
   sistema não usa. Em produção, quem alternasse para o escuro veria o mapa
   com as cores do tema claro.

4. **O botão de fechar caía em cima da assinatura** do widget, no canto
   inferior direito. Foi para o esquerdo.
5. **CSS do painel não vencia o do widget.** O `hero-widget.js` injeta a folha
   dele em tempo de execução, depois das `<link>` da página: com a mesma
   especificidade, quem chega por último ganha. Sobrescrever qualquer coisa
   dele exige `.hgo-root` no seletor. Uma tentativa de alinhar as logos não
   moveu um pixel, e sem medir eu teria jurado que tinha movido. (A
   sobrescrita foi depois retirada: a referência é a página pública, e o hero
   fica exatamente como o widget o desenha.)

## O que NÃO é defeito

A barra de logos e o bloco de texto do hero são **pixel a pixel iguais** aos de
`pos-ufg.com/gaia`, medidos a 1440, 1920, 2521 e 2560px de largura: mesmas
posições, mesmas alturas, mesmo `text-align`. Antes de ajustar qualquer coisa
ali no olho, meça os dois lados: `comparar.js` na sessão que fez isto media as
caixas de cada logo e o estilo computado do texto nas duas páginas.

Vale a regra geral: **olhe a captura nos dois temas**. Nenhum dos quatro é
pego por `npm run acessibilidade`, por `node --check` nem pelas provas.
