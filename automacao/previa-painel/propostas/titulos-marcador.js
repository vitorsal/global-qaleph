/* titulos-marcador.js: proposta E, "Marca-texto", dos títulos dos cartões
   do orçamento (10/10/2026), só na prévia local. Companheiro de
   titulos-marcador.css, onde está todo o desenho.

   A proposta de menor intervenção, para medir o ganho de um traço só: o
   título cresce (26px; 21px no celular) e ganha, por baixo das letras, um
   traço de marca-texto no acento, translúcido, que acompanha cada linha
   quando o título quebra. A pílula da etiqueta fica, um pouco maior; a
   medida sobe um ponto, a 13,5px. O h2 da seção, o corpo dos cartões e os
   painéis da Rede em números não mudam.

   O único toque no DOM: o texto de cada h3 ganha um <span> em volta, para o
   traço ser pintado linha a linha. O h3 é item de flex (o cabeçalho é
   display: flex), e item de flex vira bloco: num bloco o traço seria uma
   barra só, sob o retângulo inteiro, e não sob as letras de cada linha. O
   texto do h3 não muda em nada: o span não acrescenta nem tira um
   caractere, e o nome acessível do cartão segue sendo o título.
   Idempotente: um h3 já envolvido é deixado como está.

   Para os três painéis da Rede em números: o mesmo span nos h3 deles e o
   mesmo CSS, com o escopo trocado para #abertura .ab-painel-cab; lá o
   título ficaria a 20px (hoje 17px), e o traço, a pílula e a medida iguais
   aos daqui. */
(function () {
  window.CGT_ORC_TITULOS_EXTRA = window.CGT_ORC_TITULOS_EXTRA || {};
  window.CGT_ORC_TITULOS_EXTRA.marcador = {
    nome: 'Marca-texto',
    aplicar: function (raiz) {
      raiz.querySelectorAll('.ab-painel-cab > .ab-painel-titulo').forEach(function (h3) {
        if (h3.querySelector('.orc-mt-traco')) return;
        var traco = document.createElement('span');
        traco.className = 'orc-mt-traco';
        while (h3.firstChild) traco.appendChild(h3.firstChild);
        h3.appendChild(traco);
      });
    }
  };
})();
