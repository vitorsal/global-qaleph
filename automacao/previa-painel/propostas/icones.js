/* icones.js: as propostas de ÍCONES dos cartões do orçamento (11/10/2026),
   só na prévia local. Em produção nada disto é carregado.

   Companheiro de titulos.js: `?icones=chave` aplica uma proposta de ícone
   SOBRE a seção, depois da proposta de títulos (`?titulos=chave`), se
   houver: espera data-titulos-ok na raiz antes de agir, porque a proposta
   de títulos pode mover o ícone (a B o leva para o disco da faixa). Cada
   proposta é um par icones-<chave>.js + icones-<chave>.css e registra
     window.CGT_ORC_ICONES_EXTRA[chave] = { nome, aplicar: function (raiz, ctx) {} }
   com ctx = { api, r, chave, titulos }. A raiz ganha orc-icones-<chave>
   (todo o CSS da proposta é escopado nela) e, ao fim, data-icones-ok. A
   marca "já aplicado" fica nos cabeçalhos, que um redesenho substitui. */
(function () {
  window.CGT_ORC_ICONES_EXTRA = window.CGT_ORC_ICONES_EXTRA || {};
  var q = new URLSearchParams(location.search);
  var chave = q.get('icones');
  if (!chave) return;
  var titulos = q.get('titulos');

  function aplicar() {
    var raiz = document.getElementById('orcamento-rede');
    if (!raiz || !raiz.classList.contains('orc-rede')) return;
    if (titulos && raiz.getAttribute('data-titulos-ok') !== titulos) return;
    var cabs = raiz.querySelectorAll('.ab-painel-cab');
    if (!cabs.length) return;
    if (raiz.querySelector('.ab-painel-cab[data-icones="' + chave + '"]')) return;
    var prop = window.CGT_ORC_ICONES_EXTRA[chave];
    if (!prop || typeof prop.aplicar !== 'function') {
      console.warn('[CGT] icones: a proposta "' + chave + '" não está registrada');
      return;
    }
    cabs.forEach(function (c) { c.setAttribute('data-icones', chave); });
    raiz.classList.add('orc-icones', 'orc-icones-' + chave);
    try {
      prop.aplicar(raiz, { api: window.CGT_ABERTURA_API, r: window.CGT_ABERTURA_PREVIA, chave: chave, titulos: titulos });
      raiz.setAttribute('data-icones-ok', chave);
    } catch (e) {
      console.error('[CGT] icones (' + chave + '):', e);
    }
  }

  var obs = new MutationObserver(aplicar);
  obs.observe(document.documentElement, { childList: true, subtree: true, attributes: true, attributeFilter: ['data-titulos-ok'] });
  document.addEventListener('DOMContentLoaded', aplicar);
  window.addEventListener('load', aplicar);
  window.CGT_ORC_ICONES_APLICAR = aplicar;
})();
