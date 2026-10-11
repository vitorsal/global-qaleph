/* titulos-editorial.js: proposta C, "Tipografia pura", para os títulos dos
   cartões do orçamento (10/10/2026), só na prévia local. Companheiro de
   titulos-editorial.css, que faz todo o trabalho: nenhuma pílula, nenhum
   fundo; a etiqueta vira linha-olho no acento, com o ícone à frente e um
   fio de 1px abaixo, na largura do cartão; o título sobe a 34px em peso
   800 (26px no celular); a medida vira parágrafo de abertura a 14,5px, com
   largura máxima de 62ch.

   O DOM do cabeçalho fica como abertura.js o monta: a etiqueta (com o
   ícone dentro), o h3 com o texto exato do título e a medida, nesta ordem,
   que é a ordem de leitura da proposta. Por isso aplicar() não mexe em
   nada e é idempotente por construção: só confere que cada cabeçalho tem
   as três peças que o CSS veste e avisa no console se alguma faltar.

   Nos três painéis da Rede em números seria o mesmo cabeçalho, trocando o
   escopo do CSS por #abertura .ab-painel-cab, com o título a 26px nas duas
   colunas ao lado do mapa (300 a 380px) e a 30px no painel largo das bolsas;
   só o filtro de recorte das bolsas, que vem depois da medida, precisaria
   de margem própria, porque o cabeçalho deixa de espaçar por gap. */
(function () {
  window.CGT_ORC_TITULOS_EXTRA = window.CGT_ORC_TITULOS_EXTRA || {};
  window.CGT_ORC_TITULOS_EXTRA.editorial = {
    nome: 'Tipografia pura',
    aplicar: function (raiz) {
      var pecas = ['.ab-painel-tag', '.ab-painel-titulo', '.ab-painel-medida'];
      raiz.querySelectorAll('.ab-painel-cab').forEach(function (cab) {
        pecas.forEach(function (sel) {
          if (!cab.querySelector(sel)) console.warn('[CGT] titulos (editorial): cabeçalho sem ' + sel);
        });
      });
    }
  };
})();
