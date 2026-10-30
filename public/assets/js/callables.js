/**
 * callables.js — Rotinas de servidor executadas pela API Python local.
 *
 * Substitui os httpsCallable do Firebase Functions por chamadas REST diretas
 * em `/api/functions/${nome}`, enviando o JWT no cabeçalho Authorization: Bearer.
 */
(function () {
  'use strict';

  const TRADUCAO = {
    '401': 'Sessão expirada. Entre de novo.',
    '403': 'Você não tem permissão para isso nesta rede.',
    '404': 'Não encontrado nesta rede.',
    '400': null,
    '500': 'A rotina falhou no servidor. Veja os logs do backend.',
  };

  function traduzir(e) {
    const cod = String((e && (e.status || e.code)) || '');
    if (TRADUCAO[cod]) return TRADUCAO[cod];
    if (e && e.detail) return e.detail;
    if (e && e.message) return e.message;
    return 'Falha na requisição (' + (cod || 'desconhecida') + ').';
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
        return {
          ok: false,
          erro: err.detail || traduzir({ status: res.status }),
          codigo: String(res.status)
        };
      }

      const r = await res.json();
      return { ok: true, dados: r.dados !== undefined ? r.dados : r };
    } catch (e) {
      console.warn('[CGT] ' + nome + ':', e);
      return { ok: false, erro: 'Falha de comunicação com o servidor.', codigo: 'network-error' };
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
