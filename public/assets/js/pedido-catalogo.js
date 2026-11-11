
(function () {
  'use strict';

  var PORID = null;

  function indexar() {
    if (PORID) return PORID;
    PORID = Object.create(null);
    [window.CGT_PEDIDO_ITENS, window.CGT_PEDIDO_VEDADOS].forEach(function (mapa) {
      Object.keys(mapa || {}).forEach(function (rubrica) {
        (mapa[rubrica] || []).forEach(function (item) {
          if (item && item.id) PORID[item.id] = item;
        });
      });
    });
    return PORID;
  }

  function achar(rubrica, ref) {
    if (!ref) return null;
    var id = typeof ref === 'string' ? '' : String(ref.item_id || '');
    if (id) {
      var porId = indexar()[id];
      if (porId) return porId;

    }

    var titulo = typeof ref === 'string' ? ref : String(ref.item || '');
    if (!titulo) return null;

    var lista = (window.CGT_PEDIDO_ITENS || {})[rubrica] || [];
    for (var i = 0; i < lista.length; i++) {
      if (lista[i] && lista[i].item === titulo) return lista[i];
    }
    return null;
  }

  function acharPorId(id) {
    return (id && indexar()[String(id)]) || null;
  }

  window.CGT_PEDIDO_CATALOGO = {
    achar: achar,
    acharPorId: acharPorId,
  };
})();
