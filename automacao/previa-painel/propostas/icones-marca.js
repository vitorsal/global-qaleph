/* icones-marca.js: proposta C, "Marca d'água", para os ícones das faixas dos
   cartões do orçamento (11/10/2026), só na prévia local. Companheiro de
   icones-marca.css; o mecanismo é o de icones.js (?icones=marca), aplicado
   sobre a proposta de títulos escolhida, a B "Faixa de capítulo"
   (?titulos=bloco).

   Sem disco. O glifo de produção (os mesmos quatro: coins, sitemap,
   calendar, building, na variante regular-rounded que o site já carrega;
   nenhum <link> a mais) sai do disco de 40px e vira marca d'água: grande
   (56px nos cartões de 900 e 792px; 44px nos de 340 e 366), ancorada na
   ponta direita da faixa, centrada na vertical, na tinta da faixa a 22% no
   claro e a 18% no escuro, recortada pela própria faixa (overflow hidden).
   O bloco de texto segue à esquerda; sem o disco, o padding esquerdo cai
   para 16px, e o direito reserva a largura da marca mais o ar dos dois
   lados dela, para o texto não passar por cima em largura nenhuma. O JS faz
   uma coisa só: em cada cabeçalho já envolvido pela B, tira o ícone do
   disco, põe-no num span .orc-cab-marca (aria-hidden, no fim da faixa) e
   remove o disco vazio. O resto é CSS. Idempotente: um cabeçalho que já
   tem .orc-cab-marca fica como está; um que a B ainda não envolveu fica
   como está também (icones.js só chama aplicar() depois de a raiz ganhar
   data-titulos-ok="bloco", então todo cabeçalho chega aqui já com a faixa).

   Nos três painéis "A Rede em números" a proposta entraria com este mesmo
   JS e o mesmo CSS, trocando só o escopo do seletor: a faixa que a B põe em
   cada painel ganharia a marca d'água na ponta direita, com o <i> das
   bolsas e das políticas e, na roda dos ODS, o svg no lugar do <i> (o CSS
   já o dimensiona com a mesma variável e ele pinta por herança, stroke em
   currentColor). Nos dois painéis estreitos ao lado do mapa valeria a
   medida do celular, 44px, porque a faixa deles tem pouco mais de 300px.

   Em produção não haveria este passo à parte: o envolver() da B, levado
   para abertura-orcamento.js, criaria o span .orc-cab-marca no lugar do
   disco (as quatro linhas de marcar(), abaixo), e as regras de
   icones-marca.css (trinta e poucas declarações, com as variáveis) entrariam
   em abertura-orcamento.css ao lado das da faixa. Nenhuma fonte nova, nenhum
   <link>, nenhum pedido a mais: é a variante regular-rounded que a página já
   carrega, e o que muda é só a caixa do glifo. */
(function () {
  window.CGT_ORC_ICONES_EXTRA = window.CGT_ORC_ICONES_EXTRA || {};

  /* O ícone sai do disco da B e vai para a marca d'água, no fim da faixa. */
  function marcar(cab) {
    if (cab.querySelector('.orc-cab-marca')) return;
    var faixa = cab.querySelector('.orc-cab-faixa');
    if (!faixa) return;
    var disco = faixa.querySelector('.orc-cab-disco');
    var icone = disco ? disco.querySelector('i, svg') : null;
    if (!icone) return;
    var marca = document.createElement('span');
    marca.className = 'orc-cab-marca';
    marca.setAttribute('aria-hidden', 'true');
    marca.appendChild(icone);
    faixa.appendChild(marca);
    disco.remove();
  }

  window.CGT_ORC_ICONES_EXTRA.marca = {
    nome: "Marca d'água",
    aplicar: function (raiz) {
      raiz.querySelectorAll('.ab-painel-cab').forEach(marcar);
    }
  };
})();
