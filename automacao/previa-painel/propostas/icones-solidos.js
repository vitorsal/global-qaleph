/* icones-solidos.js: proposta B, "Sólidos", para os ícones dos cartões do
   orçamento (11/10/2026), só na prévia local. Companheiro de
   icones-solidos.css; o mecanismo é o de icones.js
   (?titulos=bloco&icones=solidos), por cima da faixa de capítulo escolhida
   (titulos-bloco.js). Em produção nada disto é carregado.

   Os mesmos quatro glifos de produção, na variante SÓLIDA da mesma
   biblioteca (uicons-solid-rounded 2.6.0, classes fi-sr-*): moedas,
   organograma, calendário e prédio, em massa cheia em vez de traço, a 20px
   no disco de 40px da faixa (o organograma com um fio de contorno, a
   compensação óptica explicada no CSS). Os quatro gêmeos existem no CSS do
   sólido (conferido por grep na cópia local: coins e44d, sitemap ee08,
   calendar e2a1, building e27c; os mesmos códigos de glifo nas duas
   variantes). A tabela SOLIDOS diz, para cada glifo de produção, qual
   sólido entra; um glifo fora dela troca só o prefixo.

   O JS faz duas coisas. (1) Põe no document.head o <link> da folha do
   sólido, que o site não carrega. Em produção a linha entraria em
   public/redes/index.html, logo abaixo da do regular-rounded (linha 49):
     <link rel="stylesheet" href="https://cdn-uicons.flaticon.com/2.6.0/uicons-solid-rounded/css/uicons-solid-rounded.css">
   (2) Em cada disco, troca a classe fi-rr-<nome> do <i> por fi-sr-<nome>,
   guardando a original em data-orc-glifo. A troca só acontece quando a
   fonte sólida está carregada (document.fonts.load, assim que a folha
   chega): até lá o glifo de traço da B segue no disco, em vez de um
   quadrado vazio na primeira pintura; e se a folha não vier (CDN fora do
   ar, rede bloqueada), os quatro ficam em traço e o console avisa, em vez
   de os ícones sumirem (um <i> de classe sem CSS mede 0x0). O <i> segue
   aria-hidden dentro do disco aria-hidden; a etiqueta e o h3 não mudam.
   Idempotente: um <i> já trocado fica como está, o <link> entra uma vez só
   e a promessa da fonte é uma para todas as aplicações (um redesenho dos
   cabeçalhos passa de novo por aplicar e troca só os <i> novos).

   Nos três painéis "A Rede em números" a proposta entraria pela mesma
   troca de classe: o das bolsas (fi-rr-graduation-cap) e o das políticas
   públicas (fi-rr-bank) têm gêmeos sólidos, conferidos no mesmo CSS. O dos
   ODS leva um svg no lugar do <i> (a roda de 17 segmentos em traço, sem
   versão sólida na biblioteca): a mesma roda com os 17 segmentos virando
   setores cheios (path em vez de line, fill currentColor), no mesmo
   viewBox 0 0 16 16, para pesar como os sólidos ao lado. O custo em
   produção: uma segunda folha de ícones (255 KB sem compressão, o mesmo
   tamanho da regular que já entra) e a fonte woff2 dela, para seis glifos;
   um subconjunto da fonte ou os seis desenhos em svg em linha seriam a
   versão barata. */
(function () {
  window.CGT_ORC_ICONES_EXTRA = window.CGT_ORC_ICONES_EXTRA || {};

  var FOLHA = 'https://cdn-uicons.flaticon.com/2.6.0/uicons-solid-rounded/css/uicons-solid-rounded.css';
  var FOLHA_ID = 'orc-icones-solidos-folha';
  var FONTE = '20px "uicons-solid-rounded"';
  /* Glifo de produção (sem o prefixo) e o gêmeo sólido que entra no lugar. */
  var SOLIDOS = { coins: 'coins', sitemap: 'sitemap', calendar: 'calendar', building: 'building' };
  /* A promessa da fonte sólida: true quando ela está carregada, false se a
     folha ou a fonte não vierem. Uma só, para todas as aplicações. */
  var fontePronta = null;

  /* A folha do sólido, uma vez só; a fonte carregada assim que a folha chega. */
  function carregarFolha() {
    if (fontePronta) return fontePronta;
    fontePronta = new Promise(function (resolver) {
      var link = document.getElementById(FOLHA_ID);
      if (!link) {
        link = document.createElement('link');
        link.id = FOLHA_ID;
        link.rel = 'stylesheet';
        link.href = FOLHA;
        document.head.appendChild(link);
      }
      function aquecer() {
        if (!document.fonts || !document.fonts.load) { resolver(true); return; }
        document.fonts.load(FONTE).then(function (fontes) { resolver(fontes.length > 0); }, function () { resolver(false); });
      }
      /* link.sheet já existe se a folha estava na página antes (o caso de
         produção, com a linha no index.html): aí o load não vem mais. */
      if (link.sheet) aquecer();
      else link.addEventListener('load', aquecer);
      link.addEventListener('error', function () { resolver(false); });
    });
    return fontePronta;
  }

  /* fi-rr-<nome> vira fi-sr-<gêmeo>; a classe original fica em data-orc-glifo. */
  function solidificar(icone) {
    if (icone.getAttribute('data-orc-glifo')) return;
    var m = /(^|\s)(fi-rr-([\w-]+))(\s|$)/.exec(icone.className);
    if (!m) return;
    icone.setAttribute('data-orc-glifo', m[2]);
    icone.classList.remove(m[2]);
    icone.classList.add('fi-sr-' + (SOLIDOS[m[3]] || m[3]));
  }

  window.CGT_ORC_ICONES_EXTRA.solidos = {
    nome: 'Sólidos',
    aplicar: function (raiz) {
      carregarFolha().then(function (pronta) {
        if (!pronta) {
          console.warn('[CGT] icones (solidos): a folha do sólido não carregou; os glifos ficam em traço');
          return;
        }
        /* O ícone está no disco da faixa (B aplicada); sem a B, na etiqueta. */
        raiz.querySelectorAll('.ab-painel-cab .orc-cab-disco i.fi, .ab-painel-cab .ab-painel-tag i.fi').forEach(solidificar);
      });
    }
  };
})();
