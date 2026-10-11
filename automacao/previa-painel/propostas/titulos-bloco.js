/* titulos-bloco.js: proposta B, "Faixa de capítulo", para os títulos dos
   cartões do orçamento (10/10/2026), só na prévia local. Companheiro de
   titulos-bloco.css; o mecanismo é o de titulos.js (?titulos=bloco).

   O cabeçalho vira uma faixa cheia no acento, de borda a borda do cartão:
   o ícone da etiqueta num disco translúcido à esquerda e, à direita, a
   etiqueta sobre o título. A linha de medida fica abaixo da faixa, no
   papel. O JS faz duas coisas. (1) Mede em cada cartão o padding e o raio
   de cima e os grava em variáveis do próprio cartão (--orc-faixa-sangria-*
   e --orc-faixa-raio), que o CSS usa como margem negativa e raio da faixa:
   o cartão de produção tem padding 0 e raio 0 (abertura-orcamento.css, "Os
   cartões sem moldura nem sombra"), então hoje as margens valem 0 e a faixa
   simplesmente toma a largura dele. (2) Envolve etiqueta e título na faixa
   e leva o ícone (já aria-hidden) para o disco. O h3 segue sendo o h3, com
   o mesmo texto; a etiqueta e a medida seguem no DOM, legíveis.
   Idempotente: um cabeçalho que já tem .orc-cab-faixa fica como está. (O
   nome: .orc-faixa já é, em produção, a faixa das rubricas do cartão 1.)

   Nos três painéis "A Rede em números" a proposta entraria com este mesmo
   JS: medindo o padding de cada painel (16px 18px 12px no das bolsas, 4px 0
   0 nos dois sem moldura ao lado do mapa) e o raio (12px no das bolsas, 0
   nos outros dois), a faixa sangraria até a borda de cada um, com o mesmo
   disco (o da roda dos ODS leva o svg), etiqueta e título. */
(function () {
  window.CGT_ORC_TITULOS_EXTRA = window.CGT_ORC_TITULOS_EXTRA || {};

  /* O padding e o raio de cima de cada cartão, nas variáveis que o CSS lê. */
  function medir(raiz) {
    raiz.querySelectorAll('article.ab-painel').forEach(function (cartao) {
      var cs = getComputedStyle(cartao);
      cartao.style.setProperty('--orc-faixa-sangria-topo', cs.paddingTop);
      cartao.style.setProperty('--orc-faixa-sangria-dir', cs.paddingRight);
      cartao.style.setProperty('--orc-faixa-sangria-esq', cs.paddingLeft);
      cartao.style.setProperty('--orc-faixa-raio', cs.borderTopLeftRadius);
    });
  }

  /* Etiqueta e título entram na faixa; o ícone da etiqueta vai para o disco
     (sem ícone, sem disco: um disco vazio seria só uma mancha). */
  function envolver(cab) {
    if (cab.querySelector('.orc-cab-faixa')) return;
    var tag = cab.querySelector('.ab-painel-tag');
    var h3 = cab.querySelector('.ab-painel-titulo');
    if (!h3) return;
    var faixa = document.createElement('div');
    faixa.className = 'orc-cab-faixa';
    var icone = tag ? tag.querySelector('i, svg') : null;
    if (icone) {
      var disco = document.createElement('span');
      disco.className = 'orc-cab-disco';
      disco.setAttribute('aria-hidden', 'true');
      disco.appendChild(icone);
      faixa.appendChild(disco);
    }
    var texto = document.createElement('div');
    texto.className = 'orc-cab-texto';
    if (tag) texto.appendChild(tag);
    texto.appendChild(h3);
    faixa.appendChild(texto);
    cab.insertBefore(faixa, cab.firstChild);
  }

  window.CGT_ORC_TITULOS_EXTRA.bloco = {
    nome: 'Faixa de capítulo',
    aplicar: function (raiz) {
      medir(raiz);
      raiz.querySelectorAll('.ab-painel-cab').forEach(envolver);
      /* O padding do cartão poderia mudar com a largura (hoje não muda: é 0
         em todas): uma medição a cada redimensionamento, registrada uma vez. */
      if (!raiz.orcFaixaMedir) {
        raiz.orcFaixaMedir = function () { medir(raiz); };
        window.addEventListener('resize', raiz.orcFaixaMedir);
      }
    }
  };
})();
