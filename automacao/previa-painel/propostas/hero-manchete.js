/* hero-manchete.js: proposta A, "Nome-manchete", para a ENTRADA do site (o
   hero com o globo), 11/10/2026, só na prévia local. Companheiro de
   hero-manchete.css; o mecanismo é o de hero.js (?hero=manchete).

   O impacto vem da escala tipográfica, sem acrescentar nada: "Rede GAIA"
   em escala de manchete (clamp(56px, 5vw, 112px), Inter 800), o nome por
   extenso como abertura, no ciano; a marca CAPES Global abaixo, como
   assinatura do programa; os dois parágrafos a 17-18px em duas colunas,
   numa coluna de texto que cresce de 520px para até 860px. A folha vai
   para o lado do nome (um lockup: folha, nome e nome por extenso), para
   ganhar altura. O conteúdo é o mesmo, no mesmo DOM.

   O JS faz três coisas. (1) Leva a folha (.hgo-project-logo) para dentro
   de .hgo-rede, antes do h1, para o CSS montar o lockup numa grade de duas
   colunas. (2) Envolve os dois parágrafos num .hgo-manchete-corpo, que o
   CSS abre em duas colunas (só um invólucro de leiaute, sem texto: não é
   bloco acrescentado, logo não leva hgo-extra). (3) Avisa o widget de que
   o canvas mudou de tamanho: ele só redimensiona o globo no resize da
   janela, e a proposta muda as colunas da grade depois do mount; sem o
   aviso o globo sairia esticado. Idempotente.

   Em produção: o CSS entraria na constante CSS do widget, nas regras de
   .hgo-com-rede (a classe que já diz "o hero tem nome de rede"); os dois
   movimentos de DOM entrariam em rede(), no widget, que é quem monta o
   bloco do nome (assim a folha sobrevive a uma segunda chamada, que
   refaz o bloco), e o aviso de resize ficaria no fim de rede(). abertura.js
   (nomeNoHero) não muda. */
(function () {
  window.CGT_HERO_EXTRA = window.CGT_HERO_EXTRA || {};

  /* O widget escuta só o resize da janela. Três avisos: agora, no meio e
     no fim da transição de 0,6s que o widget põe no teto do canvas e no
     gap da grade, para o último pegar as medidas finais. */
  function avisarResize() {
    [0, 350, 700].forEach(function (ms) {
      setTimeout(function () { window.dispatchEvent(new Event('resize')); }, ms);
    });
  }

  window.CGT_HERO_EXTRA.manchete = {
    nome: 'Nome-manchete',
    aplicar: function (hero) {
      var texto = hero.querySelector('.hgo-text');
      var rede = hero.querySelector('.hgo-rede');
      var nome = hero.querySelector('.hgo-rede-nome');
      if (!texto || !rede || !nome) return;

      /* (1) A folha ao lado do nome: entra no bloco do nome, antes do h1. */
      var folha = hero.querySelector('.hgo-project-logo');
      if (folha && folha.parentNode !== rede) rede.insertBefore(folha, nome);

      /* (2) Os dois parágrafos num invólucro, que o CSS abre em colunas. */
      if (!texto.querySelector('.hgo-manchete-corpo')) {
        var paragrafos = Array.prototype.slice.call(texto.querySelectorAll(':scope > .hgo-tagline'));
        if (paragrafos.length) {
          var corpo = document.createElement('div');
          corpo.className = 'hgo-manchete-corpo';
          texto.insertBefore(corpo, paragrafos[0]);
          paragrafos.forEach(function (p) { corpo.appendChild(p); });
        }
      }

      /* (3) O globo acompanha a nova largura da coluna. */
      avisarResize();
    }
  };
})();
