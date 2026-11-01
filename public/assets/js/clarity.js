/**
 * clarity.js — Utilitário de Observabilidade e Heatmaps com Microsoft Clarity.
 *
 * Injeta o snippet oficial de rastreamento do Microsoft Clarity estritamente
 * em ambiente de PRODUÇÃO, evitando poluir métricas e heatmaps durante
 * desenvolvimento local, testes automatizados e homologação em localhost.
 *
 * Integra-se aos eventos de sessão do QAleph Global ('cgt-sessao') para enriquecer
 * os metadados de telemetria com a sigla da Rede e o Papel do usuário.
 */
(function () {
  'use strict';

  // ID do Projeto no Microsoft Clarity (pode ser sobrescrito via window.CLARITY_PROJECT_ID)
  const CLARITY_ID = window.CLARITY_PROJECT_ID || 'qaleph_global_prod';

  /**
   * Avalia se a aplicação está rodando em ambiente de produção.
   */
  function isProduction() {
    if (window.CLARITY_FORCE_ENABLE === true) return true;
    if (window.CLARITY_DISABLE === true) return false;

    const host = window.location.hostname.toLowerCase();

    // Bloqueia em localhost, IPs locais e domínios de desenvolvimento
    if (
      host === 'localhost' ||
      host === '127.0.0.1' ||
      host === '0.0.0.0' ||
      host.endsWith('.local') ||
      host.includes('dev') ||
      host.includes('staging') ||
      host.includes('test')
    ) {
      return false;
    }

    // Ativa em domínios de produção do QAleph Global
    return host.endsWith('qaleph.com') || host.endsWith('qaleph.io') || host.endsWith('gov.br');
  }

  /**
   * Injeta o script do Microsoft Clarity no DOM.
   */
  function carregarClarity(projectId) {
    if (window.clarity) return;

    (function (c, l, a, r, i, t, y) {
      c[a] = c[a] || function () { (c[a].q = c[a].q || []).push(arguments); };
      t = l.createElement(r);
      t.async = 1;
      t.src = 'https://www.clarity.ms/tag/' + i;
      y = l.getElementsByTagName(r)[0];
      y.parentNode.insertBefore(t, y);
    })(window, document, 'clarity', 'script', projectId);

    console.info('[Clarity] Telemetria e observabilidade de UI iniciadas (Produção).');
  }

  /**
   * Sincroniza metadados contextuais do usuário no Clarity ao autenticar.
   */
  function registrarTagsSessao(sessao) {
    if (!window.clarity || !sessao) return;
    try {
      if (sessao.rede) {
        window.clarity('set', 'rede', sessao.rede);
      }
      if (sessao.papel) {
        window.clarity('set', 'papel', sessao.papel);
      }
      if (sessao.ies) {
        window.clarity('set', 'ies_origem', sessao.ies);
      }
      if (sessao.uid) {
        window.clarity('identify', sessao.uid);
      }
    } catch (e) {
      console.warn('[Clarity] Falha ao registrar tags de sessão:', e);
    }
  }

  // ── Inicialização ─────────────────────────────────────────────────────────
  if (isProduction()) {
    carregarClarity(CLARITY_ID);

    // Ouve evento disparado pelo gate.js quando o usuário autentica
    document.addEventListener('cgt-sessao', function (e) {
      registrarTagsSessao(e.detail);
    });

    // Se já havia sessão em localStorage ao carregar
    try {
      const sessaoSalva = localStorage.getItem('cgt_usuario');
      if (sessaoSalva) {
        registrarTagsSessao(JSON.parse(sessaoSalva));
      }
    } catch (_) {}
  } else {
    // Cria mock seguro para evitar erros se scripts tentarem invocar window.clarity
    window.clarity = window.clarity || function () {
      if (window.CLARITY_DEBUG) {
        console.debug('[Clarity Debug (Dev Mode)]', ...arguments);
      }
    };
    console.debug('[Clarity] Ambiente de desenvolvimento/testes detectado. Script desativado.');
  }
})();

