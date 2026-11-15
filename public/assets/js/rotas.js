
(function () {
  'use strict';

  var RESERVADAS = [

    'plataforma', 'assets', 'redes', '__',

    'painel', 'meus-dados', 'dimensoes', 'dimensao', 'diagnostico', 'plano-acao',
    'convenios', 'mobilidade', 'curriculo-internacional', 'producao-cientifica',
    'beneficiarios', 'comunicacao', 'riscos', 'capes-pedidos',
    'relatorios', 'orcamento', 'instrumentos', 'estrutura', 'configuracoes', 'comite-gestor', 'cadastro',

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

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function () { corrigirLinksEstaticos(); });
  } else {
    corrigirLinksEstaticos();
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
