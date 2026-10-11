/* icones-inverso.js: proposta D, "Disco invertido", para os ícones das
   faixas dos cartões do orçamento (11/10/2026), só na prévia local.
   Companheiro de icones-inverso.css; o mecanismo é o de icones.js
   (?titulos=bloco&icones=inverso), aplicado SOBRE a B "Faixa de capítulo".

   O que muda é só a caixa do ícone, e muda só em CSS: o disco translúcido
   de 40px da B vira um disco sólido de 44px na tinta da faixa (branco no
   claro, #1a1a1a no escuro), com o ícone a 20px na cor da própria faixa
   (verde no claro, #96BE98 no escuro) e um anel de 1px na tinta a 35% por
   fora; o vão até o texto sobe para 16px (no celular fica nos 12px da B, e
   a faixa cede 2px de cada lado, para a coluna de texto medir o mesmo que
   na B e os títulos quebrarem nas mesmas larguras). Os glifos são os de produção
   (coins, sitemap, calendar e building, no regular-rounded que o site já
   carrega): a inversão dá ao traço fino o peso que o disco translúcido não
   dava, sem trocar de variante. Por isso `aplicar` não mexe no DOM: a B já
   deixou o ícone (com aria-hidden) dentro de .orc-cab-disco, e a classe
   orc-icones-inverso que icones.js põe na raiz é tudo o que o CSS precisa.
   Idempotente por construção: nada é criado, nada é movido.

   Nos três painéis "A Rede em números" ao redor do mapa a proposta
   entraria com a B, sem JS próprio: o disco de cada faixa recebe as mesmas
   regras (44px, tinta cheia, anel de 1px) e o ícone herda do disco a cor
   da faixa, o que vale igual para o <i> dos dois painéis com glifo e para o
   svg da roda dos ODS, que já pinta com currentColor e passa a 20px pela
   regra de `svg` que acompanha a de `i`. Em produção custa só CSS: as
   regras deste arquivo, sem as duas classes de escopo, fundidas na regra
   do disco da B em abertura-orcamento.css (e na dos painéis, em
   abertura.css), mais a variável do anel ao lado das três da faixa; nenhum
   JS, nenhum <link> novo (é a mesma fonte regular-rounded que o site já
   carrega) e nenhum glifo trocado em abertura-orcamento.js. */
(function () {
  window.CGT_ORC_ICONES_EXTRA = window.CGT_ORC_ICONES_EXTRA || {};
  window.CGT_ORC_ICONES_EXTRA.inverso = {
    nome: 'Disco invertido',
    /* Proposta só de CSS: o DOM da B fica como está. A função existe
       porque icones.js a exige antes de marcar data-icones-ok. */
    aplicar: function () {}
  };
})();
