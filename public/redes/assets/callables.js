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
    // `null` de propósito: quem sabe QUAL permissão faltou é o servidor, e cada
    // rotina desta frente já responde nomeando a instância certa — "só o Comitê
    // Administrativo da UFG, que coordena", "trocar a IES de um vínculo é da
    // plataforma". A frase fixa que morava aqui ("Cadastro de membro é do
    // Comitê Administrativo; criar rede é da plataforma") apagava as três, e
    // ainda falava de cadastro de membro para quem tentou salvar uma data.
    // `traduzir()` devolve `e.message`, e só cai no genérico se vier vazio.
    'permission-denied': null,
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

  // Rede de segurança: o que dizer quando o servidor não disse nada. Não
  // substitui a mensagem dele — só cobre o caso de ela vir vazia, que sem isto
  // viraria "Falha (permission-denied)" na cara de quem usa o sistema.
  const GENERICO = {
    'permission-denied': 'Você não tem permissão para isso nesta rede.',
  };

  function traduzir(e) {
    const codigo = String((e && e.code) || '').replace(/^functions\//, '');
    const daTabela = TRADUCAO[codigo];
    if (daTabela) return daTabela;
    // 'internal' com mensagem própria do servidor é mais útil que a genérica.
    if (e && e.message && !/^INTERNAL$/i.test(e.message)) return e.message;
    return GENERICO[codigo] || 'Falha (' + (codigo || 'desconhecida') + ').';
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
    // Formulario publico de indicacao do Comite Gestor (sem login) e a fila
    // que o Comite Administrativo usa para descartar o que ja' processou.
    // Ver functions/src/solicitarComiteGestor.ts.
    solicitarComiteGestor: p => chamar('solicitarComiteGestor', p),
    descartarSolicitacaoComiteGestor: p => chamar('descartarSolicitacaoComiteGestor', p),
    // Diagnostico: a rotina existe e valida no servidor desde sempre — 33
    // campos com dominio, minimo e maximo, historico de mudanca campo a campo,
    // e o CA de associada preso a' propria IES. O que nunca existiu foi ESTA
    // linha: o navegador nao tinha como chama-la, entao `base` e `atual` — a
    // nota 0-100 de cada IES em cada dimensao — nao tinham por onde ser
    // preenchidos, e o radar do painel so' sabia mostrar travessao.
    //
    // Ver functions/src/diagnostico.ts.
    salvarDiagnostico: p => chamar('salvarDiagnostico', p),
    // Linha de orcamento. A tela de Configuracoes escrevia direto na colecao,
    // com `addDoc` — id sorteado. `registrarDespesa` procura a linha pelo id
    // DERIVADO da chave (exercicio, fonte, nivel, rubrica, escopo, nome, ies),
    // entao gasto contra linha nascida ali morria em "Nao existe linha
    // orcamentaria" com a linha visivel na tela ao lado.
    //
    // Pela rotina o id sai da chave, a validacao e a mesma do resto da
    // execucao financeira, e `executado` continua sendo do trigger — o valor
    // que a prestacao de contas usa nunca vira numero digitado.
    // Ver functions/src/execucaoFinanceira.ts.
    registrarOrcamento: p => chamar('registrarOrcamento', p),
    chamar,
  };
})();
