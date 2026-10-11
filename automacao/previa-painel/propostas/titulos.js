/* titulos.js: as propostas de tratamento dos TÍTULOS dos cartões do orçamento
   (10/10/2026), só na prévia local. Em produção nada disto é carregado.

   Cada proposta é um par titulos-<chave>.js + titulos-<chave>.css e registra
     window.CGT_ORC_TITULOS_EXTRA[chave] = { nome, aplicar: function (raiz, ctx) {} }
   `?titulos=chave` (em /gaia/ ou em /gaia/orcamento.html) escolhe. Este
   arquivo espera a seção de produção ser desenhada por abertura-orcamento.js,
   põe na raiz a classe orc-titulos-<chave> (todo o CSS da proposta é escopado
   nela) e chama aplicar(raiz, ctx), com ctx = { api, r, chave }. Se a seção
   for redesenhada (innerHTML de novo), aplica de novo: a marca que diz "já
   aplicado" fica nos cabeçalhos, que o redesenho substitui, e não na raiz.
   Quando termina, a raiz ganha data-titulos-ok="chave": é o que a conferência
   espera antes de medir. */
(function () {
  window.CGT_ORC_TITULOS_EXTRA = window.CGT_ORC_TITULOS_EXTRA || {};
  var chave = new URLSearchParams(location.search).get('titulos');
  if (!chave) return;

  function aplicar() {
    var raiz = document.getElementById('orcamento-rede');
    if (!raiz || !raiz.classList.contains('orc-rede')) return;
    var cabs = raiz.querySelectorAll('.ab-painel-cab');
    if (!cabs.length) return;
    if (raiz.querySelector('.ab-painel-cab[data-titulos="' + chave + '"]')) return;
    var prop = window.CGT_ORC_TITULOS_EXTRA[chave];
    if (!prop || typeof prop.aplicar !== 'function') {
      console.warn('[CGT] titulos: a proposta "' + chave + '" não está registrada');
      return;
    }
    cabs.forEach(function (c) { c.setAttribute('data-titulos', chave); });
    raiz.classList.add('orc-titulos', 'orc-titulos-' + chave);
    try {
      prop.aplicar(raiz, { api: window.CGT_ABERTURA_API, r: window.CGT_ABERTURA_PREVIA, chave: chave });
      raiz.setAttribute('data-titulos-ok', chave);
    } catch (e) {
      console.error('[CGT] titulos (' + chave + '):', e);
    }
  }

  var obs = new MutationObserver(aplicar);
  obs.observe(document.documentElement, { childList: true, subtree: true });
  document.addEventListener('DOMContentLoaded', aplicar);
  window.addEventListener('load', aplicar);
  window.CGT_ORC_TITULOS_APLICAR = aplicar;
})();
