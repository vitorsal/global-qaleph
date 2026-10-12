/* hero-poster.js: proposta D, "Cartaz", para a ENTRADA do site (prévia
   local, 11/10/2026). Companheiro de hero-poster.css; hero.js chama
   aplicar() quando o widget montou e o nome da rede já está no hero.

   A composição de cartaz: o globo cresce (até 860px, centrado na metade
   esquerda) e o nome "Rede GAIA" fica grande, encostado na borda direita do
   globo e avançando um pouco sobre ela; abaixo, o nome por extenso no ciano
   e a marca CAPES Global pequena, ao lado da folha. Os dois parágrafos vão
   a uma caixa própria: no canto inferior direito quando a janela tem
   altura (840px ou mais), no fluxo abaixo da marca quando não tem. Quase
   tudo é CSS: aqui só nasce o envoltório dos parágrafos
   (.hgo-cartaz-paragrafos, hgo-extra) e o globo é avisado do novo tamanho.

   Para produção: o CSS entra na constante CSS do widget (hero-widget.js),
   sob uma classe na raiz (hgo-cartaz) ligada por opção do mount; o
   envoltório dos parágrafos passa a nascer no buildHTML, e o resize() do
   globo é chamado no fim de rede(), que é quando o nome entra e o layout
   muda. abertura.js não muda: segue chamando rede() como hoje. */
(function () {
  window.CGT_HERO_EXTRA = window.CGT_HERO_EXTRA || {};
  window.CGT_HERO_EXTRA.poster = {
    nome: 'Cartaz',
    aplicar: function (hero) {
      var texto = hero.querySelector('.hgo-text');
      if (!texto) return;

      // Os dois parágrafos num só envoltório, para irem juntos ao canto
      // inferior direito (posição absoluta no CSS a partir de 1281px e
      // 840px de altura); nas outras telas o envoltório é só mais uma linha
      // da grade do bloco de texto. Chamado de novo, reaproveita o
      // envoltório que já existe e só move o que ainda está fora dele; e
      // volta a pô-lo por último, porque rede() reinsere o nome antes da
      // marca e a ordem do DOM é a da grade.
      var caixa = texto.querySelector('.hgo-cartaz-paragrafos');
      if (!caixa) {
        caixa = document.createElement('div');
        caixa.className = 'hgo-extra hgo-cartaz-paragrafos';
      }
      var paragrafos = texto.querySelectorAll('.hgo-tagline');
      for (var i = 0; i < paragrafos.length; i++) {
        if (paragrafos[i].parentNode !== caixa) caixa.appendChild(paragrafos[i]);
      }
      texto.appendChild(caixa);

      // O canvas mudou de tamanho por CSS, mas o renderizador do widget só
      // o mede no resize da janela: sem este aviso o globo de 640px seria
      // esticado até 860px e ficaria borrado. Duas vezes: já, e no quadro
      // seguinte, depois de o layout assentar.
      var avisar = function () { window.dispatchEvent(new Event('resize')); };
      avisar();
      window.requestAnimationFrame(avisar);
    }
  };
})();
