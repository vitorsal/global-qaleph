/**
 * callables.js — Rotinas de servidor executadas pela API Python local.
 *
 * Substitui os httpsCallable do Firebase Functions por chamadas REST diretas
 * em `/api/functions/${nome}`, enviando o JWT no cabeçalho Authorization: Bearer.
 */
(function () {
  'use strict';

  const TRADUCAO = {
    '401': 'Sessão expirada. Entre de novo para continuar.',
    '403': 'Você não tem permissão para realizar esta operação nesta rede. Verifique seu perfil com o coordenador.',
    '404': 'Recurso não encontrado nesta rede. Verifique se o item ainda está ativo.',
    '400': 'Dados inconsistentes ou incompletos. Revise os campos obrigatórios e tente novamente.',
    '500': 'Não foi possível concluir esta operação no momento. Por favor, revise os dados informados e tente novamente — se o problema persistir, acione a coordenação da rede.',
  };

  function traduzir(e) {
    const cod = String((e && (e.status || e.code)) || '');
    if (e && e.detail && typeof e.detail === 'string' && !/internal server error|rotina falhou/i.test(e.detail)) {
      return e.detail;
    }
    if (TRADUCAO[cod]) return TRADUCAO[cod];
    if (e && e.detail) return e.detail;
    if (e && e.message) return e.message;
    return 'Não foi possível concluir a requisição. Tente novamente em alguns instantes.';
  }

  async function chamar(nome, dados) {
    try {
      const token = localStorage.getItem('cgt_token') || '';
      const res = await fetch(`/api/functions/${nome}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': token ? `Bearer ${token}` : '',
        },
        body: JSON.stringify(dados || {})
      });

      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        const mensagem = (err.detail && typeof err.detail === 'string' && !/internal server error|rotina falhou/i.test(err.detail))
          ? err.detail
          : traduzir({ status: res.status, detail: err.detail });
        return {
          ok: false,
          erro: mensagem,
          codigo: String(res.status)
        };
      }

      const r = await res.json();
      return { ok: true, dados: r.dados !== undefined ? r.dados : r };
    } catch (e) {
      console.warn('[CGT] ' + nome + ':', e);
      return { ok: false, erro: 'Falha de conexão com o servidor. Verifique sua rede e tente novamente.', codigo: 'network-error' };
    }
  }

  window.CGT_CALL = {
    criarRede: p => chamar('criarRede', p),
    minhasRedes: () => fetch('/api/auth/minhas-redes', {
      headers: { 'Authorization': `Bearer ${localStorage.getItem('cgt_token') || ''}` }
    }).then(r => r.json()).then(d => ({
      ok: true,
      dados: {
        redes: ((d && d.redes) || []).map(x => ({ ...x, slug: x.slug || x.id }))
      }
    })),
    reenviarConvite: p => chamar('reenviarConvite', p),
    definirVigencia: p => chamar('definirVigencia', p),
    cadastrarMembro: p => chamar('cadastrarMembro', p),
    alterarMembro: p => chamar('alterarMembro', p),
    desativarMembro: p => chamar('desativarMembro', p),
    solicitarComiteGestor: p => chamar('solicitarComiteGestor', p),
    descartarSolicitacaoComiteGestor: p => chamar('descartarSolicitacaoComiteGestor', p),
    salvarDiagnostico: p => chamar('salvarDiagnostico', p),
    registrarOrcamento: p => chamar('registrarOrcamento', p),
    registrarRepasse: p => chamar('registrarRepasse', p),
    registrarDespesa: p => chamar('registrarDespesa', p),
    gerarCronogramaRelatorios: p => chamar('gerarCronogramaRelatorios', p),
    definirMetaDimensao: p => chamar('definirMetaDimensao', p),
    hashCpf: p => chamar('hashCpf', p),
    chamar,
  };
})();
