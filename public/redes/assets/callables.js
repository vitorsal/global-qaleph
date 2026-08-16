/**
 * callables.js — as rotinas de servidor que as telas de cadastro chamam.
 *
 * Criar rede e cadastrar membro não são escritas comuns: exigem validar
 * hierarquia, exigir o documento comprobatório, gravar histórico e disparar o
 * convite — tudo atomicamente. Regra do Firestore não faz nada disso, e por
 * isso `redes/{rede}/membros` tem `allow write: if false`: a única porta é o
 * servidor.
 *
 * O erro que volta daqui é traduzido. `permission-denied` cru manda a pessoa
 * depurar a regra errada; o que ela precisa ler é "só o Comitê Administrativo
 * desta rede cadastra".
 */
(function () {
  'use strict';

  const REGIAO = 'us-central1';

  async function sdk() {
    const [{ app }, fns] = await Promise.all([
      import('/assets/js/firebase-config.js'),
      import('https://www.gstatic.com/firebasejs/10.7.1/firebase-functions.js'),
    ]);
    return { fns: fns.getFunctions(app, REGIAO), httpsCallable: fns.httpsCallable };
  }

  const TRADUCAO = {
    'unauthenticated': 'Sessão expirada. Entre de novo.',
    'permission-denied': 'Você não tem permissão para isso nesta rede. '
      + 'Cadastro de membro é do Comitê Administrativo; criar rede é da plataforma.',
    // `already-exists` NAO entra aqui de proposito: a mensagem do servidor
    // diz QUEM ja existe e com que papel, e trocar isso por um texto fixo
    // deixa quem cadastra sem saber o que fazer a seguir.
    'already-exists': null,
    'not-found': 'Não encontrado nesta rede.',
    'failed-precondition': null,   // a mensagem do servidor já é específica
    'invalid-argument': null,
    'internal': 'A rotina falhou no servidor. Se persistir, veja os logs da função.',
    'unavailable': 'A rotina não respondeu. Ela pode ainda não estar publicada.',
    'not-implemented': 'Esta rotina ainda não foi publicada no projeto.',
  };

  function traduzir(e) {
    const codigo = String((e && e.code) || '').replace(/^functions\//, '');
    const daTabela = TRADUCAO[codigo];
    if (daTabela) return daTabela;
    // 'internal' com mensagem própria do servidor é mais útil que a genérica.
    if (e && e.message && !/^INTERNAL$/i.test(e.message)) return e.message;
    return 'Falha (' + (codigo || 'desconhecida') + ').';
  }

  async function chamar(nome, dados) {
    const { fns, httpsCallable } = await sdk();
    try {
      const r = await httpsCallable(fns, nome)(dados || {});
      return { ok: true, dados: r.data };
    } catch (e) {
      console.warn('[CGT] ' + nome + ':', e && e.code ? e.code : e);
      return { ok: false, erro: traduzir(e), codigo: (e && e.code) || '' };
    }
  }

  window.CGT_CALL = {
    criarRede: p => chamar('criarRede', p),
    // A porta de entrada em `/` nao sabe de que rede se trata: quem responde
    // isso e' o servidor, porque a regra do Firestore nao deixa o navegador
    // varrer os vinculos de todas as redes. Ver functions/src/minhasRedes.ts.
    minhasRedes: () => chamar('minhasRedes'),
    reenviarConvite: p => chamar('reenviarConvite', p),
    // Vigência do edital: mora no doc da rede, que a regra fecha para todos
    // menos a plataforma. Ver functions/src/definirVigencia.ts.
    definirVigencia: p => chamar('definirVigencia', p),
    cadastrarMembro: p => chamar('cadastrarMembro', p),
    alterarMembro: p => chamar('alterarMembro', p),
    desativarMembro: p => chamar('desativarMembro', p),
    chamar,
  };
})();
