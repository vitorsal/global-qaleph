/* titulos-numero.js: proposta A, "Capítulos numerados", dos títulos dos
   cartões do orçamento (10/10/2026), só na prévia local. Companheiro de
   titulos-numero.css; registra-se em CGT_ORC_TITULOS_EXTRA e titulos.js
   chama aplicar(raiz) depois que a seção de produção é desenhada. Em
   produção nada disto é carregado.

   Cada cabeçalho vira a abertura de um capítulo: a etiqueta sobe como
   linha-olho, um numeral grande ("01" a "04", na ordem do DOM) entra à
   esquerda do h3, fora dele e aria-hidden, e o CSS fecha o bloco com um fio
   no acento. O h3 segue intacto, com o texto exato: é o nome acessível do
   cartão. Idempotente: um cabeçalho que já tem a linha do numeral com o seu
   h3 dentro não é tocado de novo.

   Nos três painéis "A Rede em números", ao redor do mapa, a receita se
   estenderia pelo mesmo .ab-painel-cab (linha-olho, título maior e fio),
   mas sem numeral: eles não formam uma sequência de leitura, e a numeração
   ficaria só com os quatro capítulos do orçamento. */
(function () {
  window.CGT_ORC_TITULOS_EXTRA = window.CGT_ORC_TITULOS_EXTRA || {};
  window.CGT_ORC_TITULOS_EXTRA.numero = {
    nome: 'Capítulos numerados',
    aplicar: function (raiz) {
      var cabs = raiz.querySelectorAll('article.ab-painel > .ab-painel-cab');
      Array.prototype.forEach.call(cabs, function (cab, i) {
        var h3 = cab.querySelector('.ab-painel-titulo');
        if (!h3) return;
        var linha = cab.querySelector('.orc-num-linha');
        if (linha && linha.contains(h3)) return;
        linha = document.createElement('div');
        linha.className = 'orc-num-linha';
        var numeral = document.createElement('span');
        numeral.className = 'orc-num';
        numeral.setAttribute('aria-hidden', 'true');
        numeral.textContent = (i + 1 < 10 ? '0' : '') + (i + 1);
        cab.insertBefore(linha, h3);
        linha.appendChild(numeral);
        linha.appendChild(h3);
      });
    }
  };
})();
