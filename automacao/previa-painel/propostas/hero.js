/* hero.js: as propostas para a ENTRADA do site (o hero com o globo), de
   11/10/2026, só na prévia local. Em produção nada disto é carregado.

   `?hero=chave` (em /gaia/) aplica uma proposta SOBRE o hero de produção,
   depois que o widget montou (#hero vira .hgo-root) e que abertura.js pôs o
   nome da rede nele (.hgo-rede-nome): a raiz ganha hgo-prop-<chave> (todo o
   CSS da proposta é escopado nela) e aplicar(hero, ctx) corre, com ctx =
   { r: o resumo público, rede: { nome, nome_completo }, chave }. Cada
   proposta é um par hero-<chave>.js + hero-<chave>.css e registra
     window.CGT_HERO_EXTRA[chave] = { nome, aplicar: function (hero, ctx) {} }
   A marca "já aplicado" fica no bloco de texto (.hgo-text), e a raiz ganha
   data-hero-ok quando termina: é o que a conferência espera. */
(function () {
  window.CGT_HERO_EXTRA = window.CGT_HERO_EXTRA || {};
  var chave = new URLSearchParams(location.search).get('hero');
  if (!chave) return;

  function aplicar() {
    var hero = document.getElementById('hero');
    if (!hero || !hero.classList.contains('hgo-root')) return;
    var texto = hero.querySelector('.hgo-text');
    if (!texto || !hero.querySelector('.hgo-rede-nome')) return;
    if (texto.getAttribute('data-hero') === chave) return;
    var prop = window.CGT_HERO_EXTRA[chave];
    if (!prop || typeof prop.aplicar !== 'function') {
      console.warn('[CGT] hero: a proposta "' + chave + '" não está registrada');
      return;
    }
    texto.setAttribute('data-hero', chave);
    hero.classList.add('hgo-prop', 'hgo-prop-' + chave);
    try {
      prop.aplicar(hero, { r: window.CGT_ABERTURA_PREVIA || null, rede: window.CGT_ABERTURA_PREVIA_REDE || null, chave: chave });
      hero.setAttribute('data-hero-ok', chave);
    } catch (e) {
      console.error('[CGT] hero (' + chave + '):', e);
    }
  }

  var obs = new MutationObserver(aplicar);
  obs.observe(document.documentElement, { childList: true, subtree: true });
  document.addEventListener('DOMContentLoaded', aplicar);
  window.addEventListener('load', aplicar);
  window.CGT_HERO_APLICAR = aplicar;
})();
