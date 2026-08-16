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
    'beneficiarios', 'comunicacao', 'riscos', 'usuarios', 'capes-pedidos',
    'relatorios', 'orcamento', 'instrumentos', 'configuracoes'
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
   * Dois caminhos, na ordem: o endereco de verdade e, depois, `?rede=` — que
   * existe para o servidor local, onde nao ha rewrite do Hosting e todo modulo
   * abriria sem rede nenhuma.
   */
  function resolver() {
    try {
      var m = window.location.pathname.match(/^\/([a-z0-9][a-z0-9-]{1,38})(?:\/|$)/);
      if (m && valida(m[1])) return m[1];
      var q = new URLSearchParams(window.location.search).get('rede');
      if (valida(q)) return q;
    } catch (_) { /* endereco estranho: segue sem rede */ }
    return null;
  }

  var REDE = resolver();

  window.CGT_ROTAS = {
    /** Copia: quem consome nao mexe na lista de quem decide. */
    RESERVADAS: RESERVADAS.slice(),
    reservada: reservada,
    valida: valida,
    /** Slug da rede corrente, ou null fora de uma. */
    rede: function () { return REDE; },
    /** Prefixo para montar link interno. Fora de uma rede, cai em /redes/. */
    base: function () { return REDE ? '/' + REDE + '/' : '/redes/'; }
  };
})();
