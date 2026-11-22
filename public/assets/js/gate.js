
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
        '<div class="cgt-gate-carregando" style="font-size: var(--fs-body);">Carregando botão do Google…</div>' +
      '</div>' +
      '<p class="cgt-gate-nota" style="text-align: center; font-size: var(--fs-body); color: #64748b; margin-top: 14px;">' +
        'Acesso restrito aos membros autorizados da rede ' + (REDE ? '<strong>' + esc(REDE) + '</strong>' : '') + '.' +
      '</p>'
    );
  }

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
  let _adminLoginHabilitado = true;
  let _cfgCarregado = false;
  async function obterAuthConfig() {
    if (_cfgCarregado) {
      return {
        google_client_id: _clientId || window.GOOGLE_CLIENT_ID || '',
        admin_login_habilitado: _adminLoginHabilitado,
      };
    }
    try {
      const res = await fetch('/api/auth/config', { credentials: 'same-origin' });
      if (res.ok) {
        const data = await res.json();
        _clientId = data.google_client_id || window.GOOGLE_CLIENT_ID || '';
        _adminLoginHabilitado = data.admin_login_habilitado !== false;
        _cfgCarregado = true;
        return { google_client_id: _clientId, admin_login_habilitado: _adminLoginHabilitado };
      }
    } catch (e) {
      console.warn('[CGT] Não foi possível obter configurações de auth da API:', e);
    }
    return {
      google_client_id: window.GOOGLE_CLIENT_ID || '',
      admin_login_habilitado: true,
    };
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
        credentials: 'same-origin',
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
      localStorage.removeItem('cgt_token');
      localStorage.setItem('cgt_sessao_ativa', '1');
      localStorage.setItem('cgt_usuario', JSON.stringify(data.usuario));

      processarSessao(data.sessao);
    } catch (e) {
      console.error('[CGT] Erro no login Google:', e);
      abrirLogin(e.message || 'Erro ao processar autenticação.');
    }
  }

  function renderFallbackAdmin(wrapper, semClientId) {
    if (!wrapper) return;
    const docHtml = semClientId ? `
      <div class="cgt-gate-aviso-config" style="background: rgba(234, 179, 8, 0.08); border: 1px solid rgba(202, 138, 4, 0.35); border-radius: 8px; padding: 12px 14px; margin-bottom: 16px; text-align: left; font-size: var(--fs-sm); color: var(--color-text, #1e293b); line-height: 1.45;">
        <div style="display: flex; align-items: center; gap: 8px; margin-bottom: 6px; font-weight: 600; color: #b45309;">
          <i class="fi fi-rr-info" aria-hidden="true"></i> Autenticação Google OAuth não configurada
        </div>
        <p style="margin: 0 0 6px 0;">
          A variável de ambiente <code>GOOGLE_CLIENT_ID</code> não está definida no backend (<code>.env</code>). Para habilitar o login nativo do Google, crie uma credencial OAuth no Google Cloud Console e configure-a no arquivo <code>.env</code>.
        </p>
        <p style="margin: 0; font-size: var(--fs-sm); color: #64748b;">
          <strong>Ambiente de Avaliação / Demonstração:</strong> informe suas credenciais administrativas configuradas no servidor.
        </p>
      </div>
    ` : '';

    wrapper.innerHTML = `
      <div style="width: 100%; max-width: 320px; margin: 0 auto;">
        ${docHtml}
        <form id="cgt-gate-admin-form" class="cgt-gate-form">
          <div id="cgt-gate-admin-erro" class="cgt-gate-erro" style="display: none;"></div>
          <label for="cgt-gate-admin-user">Usuário / E-mail</label>
          <input type="text" id="cgt-gate-admin-user" value="" required autocomplete="username" placeholder="usuario@instituicao.br">
          <label for="cgt-gate-admin-pass">Senha</label>
          <input type="password" id="cgt-gate-admin-pass" value="" required autocomplete="current-password" placeholder="••••••••">
          <button type="submit" class="cgt-gate-btn cgt-gate-btn-primario" style="margin-top: 6px; width: 100%;">
            Entrar como Administrador
          </button>
        </form>
      </div>
    `;

    const form = wrapper.querySelector('#cgt-gate-admin-form');
    if (form) {
      form.addEventListener('submit', async (ev) => {
        ev.preventDefault();
        const errDiv = form.querySelector('#cgt-gate-admin-erro');
        const btn = form.querySelector('button[type="submit"]');
        const usuario = (form.querySelector('#cgt-gate-admin-user').value || '').trim();
        const senha = form.querySelector('#cgt-gate-admin-pass').value || '';

        if (errDiv) errDiv.style.display = 'none';
        if (btn) { btn.disabled = true; btn.textContent = 'Autenticando…'; }

        try {
          const res = await fetch('/api/auth/login-admin', {
            method: 'POST',
            credentials: 'same-origin',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ usuario, senha, rede: REDE || null }),
          });
          if (!res.ok) {
            const errData = await res.json().catch(() => ({}));
            throw new Error(errData.detail || 'Usuário ou senha inválidos.');
          }
          const data = await res.json();
          localStorage.removeItem('cgt_token');
          localStorage.setItem('cgt_sessao_ativa', '1');
          localStorage.setItem('cgt_usuario', JSON.stringify(data.usuario));
          processarSessao(data.sessao);
        } catch (e) {
          if (errDiv) {
            errDiv.textContent = e.message || 'Falha ao autenticar.';
            errDiv.style.display = 'block';
          }
        } finally {
          if (btn) { btn.disabled = false; btn.textContent = 'Entrar como Administrador'; }
        }
      });
    }
  }

  async function abrirLogin(erro) {
    telaLogin(erro);
    const wrapper = document.getElementById('cgt-gate-google-wrapper');
    let adminHabilitado = true;
    try {
      const cfg = await obterAuthConfig();
      const clientId = cfg.google_client_id;
      adminHabilitado = cfg.admin_login_habilitado !== false;
      if (!clientId) {
        if (adminHabilitado) {
          renderFallbackAdmin(wrapper, true);
        } else if (wrapper) {
          wrapper.innerHTML = '<p style="font-size:var(--fs-body);color:#b91c1c;">Login Google OAuth não configurado neste ambiente de produção.</p>';
        }
        return;
      }
      await carregarGSI();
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

        if (adminHabilitado) {
          const altDiv = document.createElement('div');
          altDiv.style.marginTop = '12px';
          altDiv.innerHTML = `
            <details style="font-size: var(--fs-sm); color: #64748b; text-align: left; margin-top: 10px;">
              <summary style="cursor: pointer; text-align: center; color: #475569;">Acesso alternativo (administração / testes)</summary>
              <div id="cgt-gate-admin-alt-wrapper" style="margin-top: 10px;"></div>
            </details>
          `;
          wrapper.parentNode.appendChild(altDiv);
          renderFallbackAdmin(altDiv.querySelector('#cgt-gate-admin-alt-wrapper'), false);
        }
      }

      window.google.accounts.id.prompt();
    } catch (e) {
      console.warn('[CGT] Não foi possível inicializar GIS:', e);
      if (adminHabilitado) renderFallbackAdmin(wrapper, true);
    }
  }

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

  async function sair() {
    localStorage.removeItem('cgt_token');
    localStorage.removeItem('cgt_sessao_ativa');
    localStorage.removeItem('cgt_usuario');
    localStorage.removeItem('cgt_sessao');
    try {
      await fetch('/api/auth/logout', { method: 'POST', credentials: 'same-origin' });
    } catch (_) {}
    try {
      if (window.google && window.google.accounts && window.google.accounts.id) {
        window.google.accounts.id.disableAutoSelect();
      }
    } catch (_) {}
    const porta = REDE ? (window.CGT_ROTAS ? window.CGT_ROTAS.base() : `/${REDE}/painel`) : '/';
    window.location.replace(porta);
  }

  let resolverPronta;
  const pronta = new Promise(r => { resolverPronta = r; });
  let pedidoDeLogin = false;

  async function iniciar() {
    window.CGT_GATE.entrar = () => {
      pedidoDeLogin = true;
      abrirLogin();
    };
    window.CGT_GATE.sair = sair;

    if (window.__CGT_DESLOGANDO) {
      try { await window.__CGT_DESLOGANDO; } catch (_) {}
    }

    if (REDE) {
      try {
        const r = await fetch('/api/redes/' + encodeURIComponent(REDE), { credentials: 'same-origin' });
        if (r.status === 404) {
          aviso('Rede não encontrada',
            'A rede <strong>' + esc(REDE) + '</strong> não existe nesta plataforma. '
            + 'Confira o endereço ou peça à administração da plataforma para criá-la.',
            '<a class="cgt-gate-btn" href="/">Voltar ao início</a>');
          resolverPronta(null);
          return;
        }
      } catch (_) {}
    }

    if (!MANUAL) carregando('Verificando sessão…');
    try {
      const redeAlvo = REDE || (window.CGT_ROTAS ? window.CGT_ROTAS.rede() : '');
      const url = `/api/auth/me?rede=${encodeURIComponent(redeAlvo || '')}`;
      const res = await fetch(url, { credentials: 'same-origin' });

      if (res.ok) {
        const data = await res.json();
        localStorage.removeItem('cgt_token');
        localStorage.setItem('cgt_sessao_ativa', '1');
        processarSessao(data.sessao);
        return;
      } else {
        localStorage.removeItem('cgt_token');
        localStorage.removeItem('cgt_sessao_ativa');
        localStorage.removeItem('cgt_usuario');
      }
    } catch (e) {
      console.warn('[CGT] Erro ao validar sessão com a API:', e);
    }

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
