/* icones-duotone.js: proposta E, "Desenho próprio em dois tons", para os
   ícones das faixas dos cartões do orçamento (11/10/2026), só na prévia
   local. Companheiro de icones-duotone.css; o mecanismo é o de icones.js
   (?titulos=bloco&icones=duotone), aplicado sobre a B "Faixa de capítulo".

   Em vez de um glifo da fonte Uicons, quatro desenhos próprios em SVG em
   linha (viewBox 0 0 24 24), em dois tons: uma forma cheia na tinta da
   faixa a 35%, por trás dos traços na tinta cheia (stroke 1,75, pontas e
   cantos redondos). Um desenho por pergunta: a cédula, com o corpo cheio e
   o medalhão ao centro (orçamento); o gráfico de pizza com a fatia de um
   quarto puxada para fora e cheia (distribuição por tema); o calendário
   com a cabeça cheia e uma barra de período dentro (cronograma); o prédio
   de frontão cheio sobre quatro colunas (instituição). A pilha de moedas
   foi desenhada antes e descartada: três discos com os lados contínuos
   viram o ícone de banco de dados; e o círculo cortado em quatro pelos
   dois diâmetros vira uma mira, por isso a pizza tem a fatia solta e
   nenhum raio interno. O ícone, de 26px, senta num selo quadrado de 44px
   com cantos de 10px, no fundo da tinta a 14%, no lugar do disco redondo
   da B: o span.orc-cab-disco ganha a classe orc-cab-selo e o <i> dá lugar
   ao svg. Qual desenho vai em cada cartão decide-se pelo glifo de produção
   que estava ali (coins, sitemap, calendar, building) e, na falta dele,
   pelo id do cartão. Idempotente: um selo que já tem o svg fica como está;
   um cabeçalho sem disco (sem a B) fica intocado, sem buraco.

   Em produção, os quatro desenhos entrariam em icone() de
   abertura-orcamento.js, que hoje devolve '<i class="fi ...">': a função
   passaria a devolver o svg pelo nome, e a troca feita aqui deixaria de
   existir; as regras do selo e do svg (icones-duotone.css) iriam para
   abertura-orcamento.css, e em abertura.css a regra dos 13px da etiqueta
   (hoje só para o i e para a .ab-tag-roda) passaria a valer também para o
   svg, para o desenho ter tamanho onde a faixa da B não estiver. Nos
   três painéis "A Rede em números" o selo entraria pelo mesmo
   JS da B (que já leva o ícone da etiqueta para o disco) e cada painel
   ganharia o seu desenho: a roda dos ODS, que já é um svg no lugar do <i>,
   ganha o segundo tom (um disco a 35% por trás dos 17 raios) e passa a
   26px; Políticas públicas (fi-rr-bank) e Bolsas (fi-rr-graduation-cap)
   pedem dois desenhos a mais no mesmo traço, um documento com selo e um
   capelo, para o prédio de colunas não se repetir entre o banco e a
   instituição. */
(function () {
  window.CGT_ORC_ICONES_EXTRA = window.CGT_ORC_ICONES_EXTRA || {};

  /* A caixa comum dos quatro: o traço herda a tinta da faixa pelo
     currentColor; fill="none" na raiz para o traço não fechar as formas. */
  var CAIXA = 'viewBox="0 0 24 24" aria-hidden="true" focusable="false" fill="none"'
    + ' stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"';
  /* O segundo tom: a forma cheia, na tinta a 35%, sem traço, desenhada
     antes dos traços para ficar por trás deles. */
  var TOM = 'class="orc-icone-tom" fill="currentColor" fill-opacity="0.35" stroke="none"';

  var DESENHOS = {
    /* A cédula: o corpo é a forma cheia; por cima, o contorno, o medalhão
       ao centro e as duas marcas de valor nas pontas. */
    cedula: '<rect ' + TOM + ' x="2.5" y="6" width="19" height="12" rx="2.25"/>'
      + '<rect x="2.5" y="6" width="19" height="12" rx="2.25"/>'
      + '<circle cx="12" cy="12" r="3"/>'
      + '<path d="M6.5 10.5v3M17.5 10.5v3"/>',
    /* A pizza: o corpo de três quartos e, solta para cima e para a direita,
       a fatia de um quarto, que é a forma cheia: uma parte do todo. O
       conjunto fica centrado na caixa (o corpo um pouco à esquerda e
       abaixo, a fatia à direita e acima). */
    fatias: '<path ' + TOM + ' d="M12.85 11.15V3.15A8 8 0 0 1 20.85 11.15Z"/>'
      + '<path d="M11.1 12.9V4.9A8 8 0 1 0 19.1 12.9Z"/>'
      + '<path d="M12.85 11.15V3.15A8 8 0 0 1 20.85 11.15Z"/>',
    /* O calendário: a cabeça (entre o topo e a linha dos dias) é a forma
       cheia; dentro, uma barra de período, mais gorda que o traço, que é o
       cronograma. As duas argolas atravessam o topo. */
    calendario: '<path ' + TOM + ' d="M3.5 10V8a2.5 2.5 0 0 1 2.5-2.5h12A2.5 2.5 0 0 1 20.5 8v2z"/>'
      + '<rect x="3.5" y="5.5" width="17" height="15" rx="2.5"/>'
      + '<path d="M3.5 10h17M8 3.5v4M16 3.5v4"/>'
      + '<path d="M8 15.25h5.5" stroke-width="3.5"/>',
    /* O prédio de instituição: o frontão é a forma cheia; quatro colunas,
       com ar entre elas, descem dele até a base. */
    predio: '<path ' + TOM + ' d="M3.5 10.5L12 4l8.5 6.5z"/>'
      + '<path d="M3.5 10.5L12 4l8.5 6.5H3.5z"/>'
      + '<path d="M5 10.5v10M9.67 10.5v10M14.33 10.5v10M19 10.5v10M3 20.5h18"/>'
  };

  /* O desenho de cada cartão: pelo glifo de produção que a B levou para o
     disco e, se ele não estiver lá, pelo id do cartão. */
  var POR_GLIFO = { 'fi-rr-coins': 'cedula', 'fi-rr-sitemap': 'fatias', 'fi-rr-calendar': 'calendario', 'fi-rr-building': 'predio' };
  var POR_CARTAO = { 'orc-quanto': 'cedula', 'orc-quem': 'fatias', 'orc-quando': 'calendario', 'orc-comite': 'predio' };

  function svg(nome) {
    return '<svg class="orc-icone-duotone" data-desenho="' + nome + '" ' + CAIXA + '>' + DESENHOS[nome] + '</svg>';
  }

  /* O disco da B vira selo e o <i> dá lugar ao svg. Sem disco, nada muda
     (a B não foi aplicada): o glifo de produção fica onde está. */
  function trocar(cartao) {
    var disco = cartao.querySelector('.ab-painel-cab .orc-cab-disco');
    if (!disco) return;
    disco.classList.add('orc-cab-selo');
    if (disco.querySelector('svg.orc-icone-duotone')) return;
    var glifo = disco.querySelector('i');
    var nome = null;
    if (glifo) {
      Object.keys(POR_GLIFO).forEach(function (classe) {
        if (glifo.classList.contains(classe)) nome = POR_GLIFO[classe];
      });
    }
    if (!nome) nome = POR_CARTAO[cartao.id] || null;
    if (!nome) return;
    if (glifo) glifo.parentNode.removeChild(glifo);
    disco.insertAdjacentHTML('beforeend', svg(nome));
  }

  window.CGT_ORC_ICONES_EXTRA.duotone = {
    nome: 'Desenho próprio em dois tons',
    aplicar: function (raiz) {
      raiz.querySelectorAll('article.ab-painel').forEach(trocar);
    }
  };
})();
