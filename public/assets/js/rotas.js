/**
 * rotas.js — Que rede e' esta, a partir do endereco.
 *
 * O endereco de cada cliente e' o primeiro segmento do caminho:
 *
 *     global.qaleph.com/riuds/painel
 *     global.qaleph.com/gaia/convenios
 *
 * Nao ha prefixo. O que se ganha e' a URL que o cliente ve em proposta e em
 * material impresso; o que se paga e' que o primeiro segmento passa a ser um
 * namespace COMPARTILHADO entre nome de cliente e rota do sistema. Dai a lista
 * de reservadas abaixo — ela e a de `criarRede.ts` sao a mesma lista, e
 * precisam continuar sendo: um slug aceito la e reservado aqui nasceria uma
 * rede que ninguem consegue abrir.
 *
 * Este arquivo carrega ANTES de nav.js, gate.js e db.js, que consomem
 * `window.CGT_ROTAS` em vez de cada um reimplementar a expressao — que era como
 * estava, com tres copias que podiam divergir.
 */
(function () {
  'use strict';

  var RESERVADAS = [
    // Rotas do proprio sistema.
    'plataforma', 'assets', 'redes', '__',

    // Os modulos. Eles sao o SEGUNDO segmento (`/riuds/painel`), entao aparecer
    // no primeiro significa que o endereco veio sem a rede — alguem copiou pela
    // metade, ou um link antigo perdeu o prefixo. Tratar 'painel' como nome de
    // cliente so' adiaria o erro para a consulta ao Firestore, que voltaria
    // vazia sem dizer por que. Reservado, a pagina de entrada explica na hora.
    'painel', 'meus-dados', 'dimensoes', 'dimensao', 'diagnostico', 'plano-acao',
    'convenios', 'mobilidade', 'curriculo-internacional', 'producao-cientifica',
    'beneficiarios', 'comunicacao', 'riscos', 'capes-pedidos',
    'relatorios', 'orcamento', 'instrumentos', 'estrutura', 'configuracoes', 'comite-gestor',

    // As paginas juridicas e tutoriais publicos (`/privacidade`, `/termos`, `/tutorial-assinatura-externa`, `/acessibilidade`).
    // Sao arquivos estaticos em /institucional/ atendidos transparentemente pelo Nginx.
    'privacidade', 'termos', 'ajuda', 'tutorial-assinatura-externa', 'acessibilidade', 'institucional'
  ];

  /** Mesmo formato de sempre: minusculas, 2 a 39 caracteres, sem acento. */
  var FORMATO = /^[a-z0-9][a-z0-9-]{1,38}$/;

  function reservada(s) {
    return RESERVADAS.indexOf(String(s || '').toLowerCase()) !== -1;
  }

  function valida(s) {
    return !!s && FORMATO.test(s) && !reservada(s);
  }

  /**
   * Domínios próprios de clientes (white-label): mapeia o host diretamente para a rede correspondente.
   * Em global.qaleph.com, a resolução ocorre dinamicamente pelo primeiro segmento da rota (ex: /{rede}/painel).
   */
  var DOMINIOS = window.QALEPH_DOMINIOS || {};
  var DOMINIO = DOMINIOS[String(window.location.hostname || '').toLowerCase()] || null;
  var FIXA = DOMINIO ? DOMINIO.rede : null;

  /**
   * Titulo da aba no dominio proprio: o da rede, sem o nome do produto. Na
   * entrada e' o titulo completo; nos modulos, o sufixo "· teste" da marcacao
   * vira o nome da rede. Feito aqui, no carregamento, para a aba nunca
   * mostrar "Global.Qaleph" nesse host.
   */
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
    } catch (_) { /* sem title ainda: fica o da pagina */ }
  }

  /**
   * Tres caminhos, na ordem: o dominio proprio, o endereco de verdade e, depois,
   * `?rede=` — que existe para o servidor local, onde nao ha rewrite do Hosting
   * e todo modulo abriria sem rede nenhuma.
   */
  function salvarRedeAtiva(r) {
    if (!valida(r)) return;
    try { sessionStorage.setItem('cgt_rede_ativa', r); } catch (_) {}
  }

  function resolver() {
    if (FIXA) return FIXA;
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
      // Se veio de uma rota com rede no mesmo host (ex: clicou em link /redes/... estando em /gaia/painel/)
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
      // Rede navegada nesta aba
      try {
        var ativa = sessionStorage.getItem('cgt_rede_ativa');
        if (valida(ativa)) return ativa;
      } catch (_) {}
      // Fallback para a rede salva na sessão ativa
      var sessaoStr = localStorage.getItem('cgt_sessao');
      if (sessaoStr) {
        var s = JSON.parse(sessaoStr);
        if (s && s.rede && valida(s.rede)) return s.rede;
      }
    } catch (_) { /* endereco estranho: segue sem rede */ }
    return null;
  }

  var REDE = resolver();

  /**
   * Icone da aba: a folha do CAPES-Global.edu, a mesma do hero. Nenhuma pagina
   * trazia favicon, e o navegador mostrava o icone generico. So' entra se a
   * pagina nao declarar o seu.
   */
  try {
    if (!document.querySelector('link[rel~="icon"]')) {
      var ico = document.createElement('link');
      ico.rel = 'icon'; ico.type = 'image/svg+xml'; ico.href = '/assets/img/capes-global.svg';
      (document.head || document.documentElement).appendChild(ico);
    }
  } catch (_) { /* sem head ainda: fica o icone generico */ }

  /** Prefixo dos arquivos, que NAO e' o endereco de navegacao. */
  var DIR = '/redes/';

  /** Subpastas de /redes/ que sao arquivo mesmo, e nao modulo. */
  var NAO_E_MODULO = ['hero-globo', 'plataforma'];

  // Se o usuário entrou diretamente por /redes/<modulo>/ (ex: /redes/painel/)
  // mas temos uma rede ativa resolvida (via localStorage ou rota anterior),
  // normaliza a URL para a rota multi-tenant correspondente (ex: /gaia/painel/).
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

  /**
   * Conserta link estatico que aponta para o caminho de ARQUIVO do modulo.
   *
   * Marcacao antiga tem `href="/redes/convenios/"`, que era o endereco real
   * antes da multi-rede. Hoje esse caminho ainda RESPONDE — o arquivo existe, e
   * arquivo estatico vence rewrite no Hosting —, so' que sem inquilino: o
   * primeiro segmento vira `redes`, que e' reservado, `rede()` devolve null, e
   * a partir dali a pessoa fica fora da propria rede. A tela abre vazia,
   * indistinguivel de uma rede sem cadastro, e a barra lateral que o nav.js
   * monta a seguir leva o problema para todos os cliques seguintes.
   *
   * Roda uma vez sobre a marcacao que veio no HTML. O que e' gerado em runtime
   * deve montar o endereco com `base()` — nao ha' varredura continua aqui, e
   * uma nao substitui a outra.
   */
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

  // Garante que cliques em links gerados dinamicamente com prefixo /redes/ tambem respeitem a rede ativa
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
    /** Copia: quem consome nao mexe na lista de quem decide. */
    RESERVADAS: RESERVADAS.slice(),
    reservada: reservada,
    valida: valida,
    /** Slug da rede corrente, ou null fora de uma. */
    rede: function () { return REDE || resolver(); },
    /** Dominio proprio de cliente: a rede vem do host, e os modulos ficam na raiz. */
    fixa: function () { return !!FIXA; },
    /** Prefixo para montar link interno. Fora de uma rede, cai em /redes/. */
    base: function () { var r = REDE || resolver(); return FIXA ? '/' : (r ? '/' + r + '/' : '/redes/'); }
  };
})();
