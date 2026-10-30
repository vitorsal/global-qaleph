/**
 * gate.js — Quem está olhando, e com que vínculo.
 *
 * Autenticação com Google OAuth Nativo (Google Identity Services) e sessão JWT
 * gerenciada pelo backend FastAPI / PostgreSQL.
 *
 * Removeu completamente o Firebase Auth:
 * - O botão oficial do Google Identity Services captura o ID Token ("credential").
 * - O frontend envia para /api/auth/google.
 * - O backend valida o token, sincroniza na tabela `usuarios` e emite um JWT próprio.
 * - O token JWT é armazenado em localStorage ('cgt_token') e enviado em Authorization: Bearer.
 */
(function () {
  'use strict';

  const MANUAL = !!window.CGT_GATE_MANUAL;
  const REDE = window.CGT_ROTAS ? window.CGT_ROTAS.rede() : '';

  function esc(s) {
    if (s === null || s === undefined) return '';
    return String(s).replace(/[&<>"']/g, c => (
      { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]
    ));
  }

  // ── Camada visual ────────────────────────────────────────────────────
  function overlay() {
    let el = document.getElementById('cgt-gate');
    if (!el) {
      el = document.createElement('div');
      el.id = 'cgt-gate';
      el.setAttribute('role', 'dialog');
      el.setAttribute('aria-modal', 'true');
      el.setAttribute('aria-label', 'Entrar na rede');
      document.body.appendChild(el);
    }
    return el;
  }

  function fechar() {
    const el = document.getElementById('cgt-gate');
    if (el) el.remove();
    document.body.classList.remove('cgt-gate-aberto');
  }

  function pintar(html) {
    document.body.classList.add('cgt-gate-aberto');
    overlay().innerHTML = '<div class="cgt-gate-caixa">' + html + '</div>';
  }

  function carregando(texto) {
    pintar('<div class="cgt-gate-carregando">' + esc(texto) + '</div>');
  }

  function aviso(titulo, corpo, acao) {
    pintar(
      '<i class="fi fi-rr-lock cgt-gate-icone" aria-hidden="true"></i>' +
      '<h2>' + esc(titulo) + '</h2>' +
      '<p>' + corpo + '</p>' +
      (acao || '')
    );
  }

  function recadoDeInatividade() {
    const texto = window.CGT_INATIVIDADE ? window.CGT_INATIVIDADE.recado() : '';
    return texto ? '<div class="cgt-gate-recado">' + esc(texto) + '</div>' : '';
  }

  function telaLogin(erro) {
    pintar(
      '<i class="fi fi-rr-sign-in-alt cgt-gate-icone" aria-hidden="true"></i>' +
      recadoDeInatividade() +
      (erro ? '<div class="cgt-gate-erro">' + esc(erro) + '</div>' : '') +
      '<div id="cgt-gate-google-wrapper" style="min-height: 48px; display: flex; justify-content: center; margin: 16px 0;">' +
        '<div class="cgt-gate-carregando" style="font-size: 13px;">Carregando botão do Google…</div>' +
      '</div>' +
      '<p class="cgt-gate-nota" style="text-align: center; font-size: 13px; color: #64748b; margin-top: 14px;">' +
        'Acesso restrito aos membros autorizados da rede ' + (REDE ? '<strong>' + esc(REDE) + '</strong>' : '') + '.' +
      '</p>'
    );
  }

  // ── Google Identity Services (GIS) ───────────────────────────────────
  let _gsiPromise = null;
  function carregarGSI() {
    if (window.google && window.google.accounts && window.google.accounts.id) {
      return Promise.resolve();
    }
    if (_gsiPromise) return _gsiPromise;

    _gsiPromise = new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = 'https://accounts.google.com/gsi/client';
      script.async = true;
      script.defer = true;
      script.onload = () => resolve();
      script.onerror = () => reject(new Error('Falha ao carregar o Google Identity Services.'));
      document.head.appendChild(script);
    });
    return _gsiPromise;
  }

  let _clientId = null;
  async function obterClientId() {
    if (_clientId) return _clientId;
    if (window.GOOGLE_CLIENT_ID) {
      _clientId = window.GOOGLE_CLIENT_ID;
      return _clientId;
    }
    try {
      const res = await fetch('/api/auth/config');
      if (res.ok) {
        const data = await res.json();
        _clientId = data.google_client_id;
        return _clientId;
      }
    } catch (e) {
      console.warn('[CGT] Não foi possível obter GOOGLE_CLIENT_ID da API:', e);
    }
    return '';
  }

  async function tratarRespostaGoogle(response) {
    if (!response || !response.credential) {
      abrirLogin('Credencial do Google não recebida.');
      return;
    }

    carregando('Autenticando com o servidor…');

    try {
      const res = await fetch('/api/auth/google', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          credential: response.credential,
          rede: REDE || null,
        }),
      });

      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.detail || 'Falha ao autenticar no servidor.');
      }

      const data = await res.json();
      localStorage.setItem('cgt_token', data.token);
      localStorage.setItem('cgt_usuario', JSON.stringify(data.usuario));

      processarSessao(data.sessao);
    } catch (e) {
      console.error('[CGT] Erro no login Google:', e);
      abrirLogin(e.message || 'Erro ao processar autenticação.');
    }
  }

  async function abrirLogin(erro) {
    telaLogin(erro);
    try {
      await carregarGSI();
      const clientId = await obterClientId();
      const wrapper = document.getElementById('cgt-gate-google-wrapper');

      if (!clientId) {
        if (wrapper) {
          wrapper.innerHTML = '<div class="cgt-gate-erro">GOOGLE_CLIENT_ID não configurado no servidor.</div>';
        }
        return;
      }

      window.google.accounts.id.initialize({
        client_id: clientId,
        callback: tratarRespostaGoogle,
        auto_select: false,
        cancel_on_tap_outside: true,
      });

      if (wrapper) {
        wrapper.innerHTML = '';
        window.google.accounts.id.renderButton(wrapper, {
          type: 'standard',
          theme: 'filled_blue',
          size: 'large',
          text: 'signin_with',
          shape: 'rectangular',
          logo_alignment: 'left',
          width: 280,
          locale: 'pt-BR',
        });
      }

      // Dispara One Tap se disponível
      window.google.accounts.id.prompt();
    } catch (e) {
      console.error('[CGT] Erro ao inicializar GIS:', e);
      const wrapper = document.getElementById('cgt-gate-google-wrapper');
      if (wrapper) {
        wrapper.innerHTML = '<div class="cgt-gate-erro">Falha ao carregar botão do Google.</div>';
      }
    }
  }

  // ── Validação e Processamento de Vínculo ───────────────────────────────
  function contratoVencido(fim) {
    if (!fim) return false;
    const data = fim.toDate ? fim.toDate() : new Date(fim);
    if (isNaN(data)) return false;
    return Date.now() > data.getTime() + 86400000;
  }

  function botaoSair() {
    return '<button type="button" class="cgt-gate-btn" id="cgt-gate-sair">Sair e entrar com outra conta</button>';
  }

  function ligarBotaoSair() {
    const b = document.getElementById('cgt-gate-sair');
    if (b) b.addEventListener('click', sair);
  }

  function mandarParaPortaDeEntrada(motivo) {
    const CHAVE_REPIQUE = 'cgt-ja-voltou-de';
    try {
      if (sessionStorage.getItem(CHAVE_REPIQUE) === REDE) return false;
      sessionStorage.setItem(CHAVE_REPIQUE, REDE);
      sessionStorage.setItem('cgt-endereco-recusado', JSON.stringify({
        slug: REDE, motivo: motivo,
      }));
    } catch (_) {}
    window.location.replace('/');
    return true;
  }

  function processarSessao(sessao) {
    if (!sessao) {
      abrirLogin();
      resolverPronta(null);
      return;
    }

    const redeAlvo = REDE || (window.CGT_ROTAS ? window.CGT_ROTAS.rede() : '');

    if (!redeAlvo) {
      // Entrada em / ou rota sem rede resolvida
      window.CGT_GATE.sessao = sessao;
      window.CGT_GATE.sair = sair;
      fechar();
      resolverPronta(sessao);
      document.dispatchEvent(new CustomEvent('cgt-autenticado', {
        detail: { email: sessao.email, nome: sessao.nome },
      }));
      document.dispatchEvent(new CustomEvent('cgt-sessao', { detail: sessao }));
      return;
    }

    // Administrador da plataforma tem acesso irrestrito a qualquer rede do sistema
    if (sessao.plataforma) {
      sessao.papel = sessao.papel || 'plataforma';
      sessao.ativo = true;
      window.CGT_GATE.sessao = sessao;
      window.CGT_GATE.sair = sair;
      fechar();
      resolverPronta(sessao);
      document.dispatchEvent(new CustomEvent('cgt-sessao', { detail: sessao }));
      return;
    }

    if (!sessao.papel) {
      if (mandarParaPortaDeEntrada('sem-vinculo')) return;

      aviso('Sem vínculo com esta rede',
        'A conta <strong>' + esc(sessao.email) + '</strong> entrou, mas não está '
        + 'cadastrada na rede <strong>' + esc(redeAlvo) + '</strong>. '
        + 'Quem cadastra é o Comitê Administrativo da rede.',
        botaoSair());
      ligarBotaoSair();
      resolverPronta(null);
      return;
    }

    if (contratoVencido(sessao.contrato_fim)) {
      aviso('Acesso suspenso',
        'O contrato desta rede venceu e o acesso está suspenso. '
        + '<strong>Nada foi apagado</strong>: os dados da rede continuam '
        + 'inteiros e voltam exatamente como estavam assim que o contrato '
        + 'for renovado.<br><br>Para renovar, fale com '
        + '<a href="mailto:contato@qaleph.com">contato@qaleph.com</a>.',
        botaoSair());
      ligarBotaoSair();
      resolverPronta(null);
      return;
    }

    if (!sessao.ativo) {
      aviso('Vínculo desativado',
        'O seu vínculo com a rede <strong>' + esc(redeAlvo) + '</strong> está desativado. '
        + 'Se isso não deveria ter acontecido, procure o Comitê Administrativo.',
        botaoSair());
      ligarBotaoSair();
      resolverPronta(null);
      return;
    }

    window.CGT_GATE.sessao = sessao;
    window.CGT_GATE.sair = sair;
    fechar();
    resolverPronta(sessao);
    document.dispatchEvent(new CustomEvent('cgt-sessao', { detail: sessao }));
  }

  function sair() {
    localStorage.removeItem('cgt_token');
    localStorage.removeItem('cgt_usuario');
    try {
      if (window.google && window.google.accounts && window.google.accounts.id) {
        window.google.accounts.id.disableAutoSelect();
      }
    } catch (_) {}
    const porta = REDE ? (window.CGT_ROTAS ? window.CGT_ROTAS.base() : `/${REDE}/painel`) : '/';
    window.location.replace(porta);
  }

  // ── Ciclo de Inicialização ───────────────────────────────────────────
  let resolverPronta;
  const pronta = new Promise(r => { resolverPronta = r; });
  let pedidoDeLogin = false;

  async function iniciar() {
    window.CGT_GATE.entrar = () => {
      pedidoDeLogin = true;
      abrirLogin();
    };
    window.CGT_GATE.sair = sair;

    const token = localStorage.getItem('cgt_token');
    if (token) {
      if (!MANUAL) carregando('Verificando sessão…');
      try {
        const redeAlvo = REDE || (window.CGT_ROTAS ? window.CGT_ROTAS.rede() : '');
        const url = `/api/auth/me?rede=${encodeURIComponent(redeAlvo || '')}`;
        const res = await fetch(url, {
          headers: { 'Authorization': `Bearer ${token}` },
        });

        if (res.ok) {
          const data = await res.json();
          processarSessao(data.sessao);
          return;
        } else {
          // Token expirou ou assinatura inválida
          localStorage.removeItem('cgt_token');
          localStorage.removeItem('cgt_usuario');
        }
      } catch (e) {
        console.warn('[CGT] Erro ao validar token com a API:', e);
      }
    }

    // Sem sessão ativa
    if (!MANUAL || pedidoDeLogin) {
      abrirLogin();
    } else {
      fechar();
    }
    resolverPronta(null);
  }

  window.CGT_GATE = {
    pronta,
    sessao: null,
    sair,
    REDE,
    entrar: () => { pedidoDeLogin = true; abrirLogin(); },
    aviso,
    carregando,
    fechar,
    botaoSair,
    pintar,
    esc,
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', iniciar);
  } else {
    iniciar();
  }
})();
