
(function () {
  'use strict';

  var RESERVADAS = [

    'plataforma', 'assets', 'redes', '__',

    'painel', 'meus-dados', 'dimensoes', 'dimensao', 'diagnostico', 'plano-acao',
    'convenios', 'mobilidade', 'curriculo-internacional', 'producao-cientifica',
    'beneficiarios', 'comunicacao', 'riscos', 'capes-pedidos',
    'relatorios', 'orcamento', 'instrumentos', 'estrutura', 'configuracoes', 'cadastro',

    'privacidade', 'termos', 'ajuda', 'tutorial-assinatura-externa', 'acessibilidade', 'institucional'
  ];

  var FORMATO = /^[a-z0-9][a-z0-9-]{1,38}$/;

  function reservada(s) {
    return RESERVADAS.indexOf(String(s || '').toLowerCase()) !== -1;
  }

  function valida(s) {
    return !!s && FORMATO.test(s) && !reservada(s);
  }

  var DOMINIOS = window.QALEPH_DOMINIOS || {};
  var DOMINIO = DOMINIOS[String(window.location.hostname || '').toLowerCase()] || null;
  var FIXA = DOMINIO ? DOMINIO.rede : null;

  if (DOMINIO) {
    try {
      var t = String(document.title || '');
      if (!t || /^Global\.Qaleph/.test(t)) {
        document.title = DOMINIO.titulo;
      } else if (/ \u00b7 teste$/.test(t)) {
        document.title = t.replace(/ \u00b7 teste$/, ' \u00b7 ' + DOMINIO.nome);
      } else if (/ [\u2014\u00b7-] (Global\.Qaleph|Qaleph Global)$/.test(t)) {
        document.title = t.replace(/ [\u2014\u00b7-] (Global\.Qaleph|Qaleph Global)$/, ' \u00b7 ' + DOMINIO.nome);
      }
    } catch (_) {  }
  }

  function salvarRedeAtiva(r) {
    if (!valida(r)) return;
    try { sessionStorage.setItem('cgt_rede_ativa', r); } catch (_) {}
  }

  function resolver() {
    if (FIXA) return FIXA;
    // A entrada (landing) não pertence a nenhuma rede: não herdar rede
    // guardada de navegação anterior (sessionStorage/referrer/sessão).
    if (/^\/(redes(\/(index\.html)?)?)?$/.test(window.location.pathname)) {
      try { sessionStorage.removeItem('cgt_rede_ativa'); } catch (_) {}
      return null;
    }
    try {
      var m = window.location.pathname.match(/^\/([a-z0-9][a-z0-9-]{1,38})(?:\/|$)/);
      if (m && valida(m[1])) {
        salvarRedeAtiva(m[1]);
        return m[1];
      }
      var q = new URLSearchParams(window.location.search).get('rede');
      if (valida(q)) {
        salvarRedeAtiva(q);
        return q;
      }

      if (document.referrer) {
        try {
          var refUrl = new URL(document.referrer);
          if (refUrl.origin === window.location.origin) {
            var rm = refUrl.pathname.match(/^\/([a-z0-9][a-z0-9-]{1,38})(?:\/|$)/);
            if (rm && valida(rm[1])) {
              salvarRedeAtiva(rm[1]);
              return rm[1];
            }
          }
        } catch (_) {}
      }

      try {
        var ativa = sessionStorage.getItem('cgt_rede_ativa');
        if (valida(ativa)) return ativa;
      } catch (_) {}

      var sessaoStr = localStorage.getItem('cgt_sessao');
      if (sessaoStr) {
        var s = JSON.parse(sessaoStr);
        if (s && s.rede && valida(s.rede)) return s.rede;
      }
    } catch (_) {  }
    return null;
  }

  var REDE = resolver();

  try {
    if (!document.querySelector('link[rel~="icon"]')) {
      var ico = document.createElement('link');
      ico.rel = 'icon'; ico.type = 'image/svg+xml'; ico.href = '/assets/img/capes-global.svg';
      (document.head || document.documentElement).appendChild(ico);
    }
  } catch (_) {  }

  var DIR = '/redes/';

  var NAO_E_MODULO = ['hero-globo', 'plataforma', 'cadastro', 'cadastro.html'];

  try {
    var p = window.location.pathname;
    if (p.startsWith(DIR)) {
      var resto = p.slice(DIR.length);
      var mod = resto.split('/')[0];
      if (mod && mod !== 'index.html' && NAO_E_MODULO.indexOf(mod) === -1) {
        var r = REDE || resolver();
        if (r && valida(r) && r !== 'redes') {
          var novoCaminho = (FIXA ? '/' : '/' + r + '/') + resto + window.location.search + window.location.hash;
          window.location.replace(novoCaminho);
        }
      }
    }
  } catch (_) {}

  function corrigirLinksEstaticos(raiz) {
    if (!REDE) return;
    var links = (raiz || document).querySelectorAll('a[href^="' + DIR + '"]');
    for (var i = 0; i < links.length; i++) {
      var resto = links[i].getAttribute('href').slice(DIR.length);
      var primeiro = resto.split('/')[0];
      if (!primeiro || NAO_E_MODULO.indexOf(primeiro) !== -1) continue;
      links[i].setAttribute('href', (FIXA ? '/' : '/' + REDE + '/') + resto);
    }
  }

  function aplicarEstilosDinamicos(raiz) {
    var escopo = raiz && raiz.querySelectorAll ? raiz : document;
    var aplicarEm = function (el) {
      if (!el || !el.getAttribute) return;
      var w = el.getAttribute('data-style-w');
      if (w !== null) el.style.width = w;
      var h = el.getAttribute('data-style-h');
      if (h !== null) el.style.height = h;
      var l = el.getAttribute('data-style-left');
      if (l !== null) el.style.left = l;
      var r = el.getAttribute('data-style-right');
      if (r !== null) el.style.right = r;
      var bg = el.getAttribute('data-style-bg');
      if (bg !== null) el.style.background = bg;
      var col = el.getAttribute('data-style-color');
      if (col !== null) el.style.color = col;
      var flx = el.getAttribute('data-style-flex');
      if (flx !== null) el.style.flex = flx;
      var grw = el.getAttribute('data-style-grow');
      if (grw !== null) el.style.flexGrow = grw;
      var gtc = el.getAttribute('data-style-grid-cols');
      if (gtc !== null) el.style.gridTemplateColumns = gtc;
      var cssVar = el.getAttribute('data-style-var');
      if (cssVar) {
        var idx = cssVar.indexOf(':');
        if (idx > 0) el.style.setProperty(cssVar.slice(0, idx).trim(), cssVar.slice(idx + 1).trim());
      }
    };
    if (raiz && raiz.nodeType === 1) aplicarEm(raiz);
    var lista = escopo.querySelectorAll(
      '[data-style-w],[data-style-h],[data-style-left],[data-style-right],[data-style-bg],[data-style-color],[data-style-flex],[data-style-grow],[data-style-grid-cols],[data-style-var]'
    );
    for (var i = 0; i < lista.length; i++) aplicarEm(lista[i]);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function () {
      corrigirLinksEstaticos();
      aplicarEstilosDinamicos();
    });
  } else {
    corrigirLinksEstaticos();
    aplicarEstilosDinamicos();
  }

  if (typeof MutationObserver === 'function') {
    try {
      var obsEstilos = new MutationObserver(function (muts) {
        for (var i = 0; i < muts.length; i++) {
          var add = muts[i].addedNodes;
          for (var j = 0; j < add.length; j++) {
            if (add[j].nodeType === 1) aplicarEstilosDinamicos(add[j]);
          }
        }
      });
      obsEstilos.observe(document.documentElement, { childList: true, subtree: true });
    } catch (_) {}
  }

  document.addEventListener('click', function (ev) {
    if (!REDE || !ev.target || typeof ev.target.closest !== 'function') return;
    var a = ev.target.closest('a[href^="' + DIR + '"]');
    if (!a) return;
    var href = a.getAttribute('href') || '';
    var resto = href.slice(DIR.length);
    var primeiro = resto.split('/')[0];
    if (!primeiro || NAO_E_MODULO.indexOf(primeiro) !== -1) return;
    a.setAttribute('href', (FIXA ? '/' : '/' + REDE + '/') + resto);
  }, true);

  window.CGT_APLICAR_ESTILOS = aplicarEstilosDinamicos;

  window.CGT_ROTAS = {
    corrigirLinksEstaticos: corrigirLinksEstaticos,

    RESERVADAS: RESERVADAS.slice(),
    reservada: reservada,
    valida: valida,

    rede: function () { return REDE || resolver(); },

    fixa: function () { return !!FIXA; },

    base: function () { var r = REDE || resolver(); return FIXA ? '/' : (r ? '/' + r + '/' : '/redes/'); }
  };
})();
