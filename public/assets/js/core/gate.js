
(function () {
  'use strict';
  // Propaga o contexto ativo (perfil escolhido) em toda chamada à API da própria origem.
  const CHAVE_CONTEXTO = 'cgt_contexto_ativo';
  if (!window.__cgtContextoFetch) {
    window.__cgtContextoFetch = true;
    const fetchOriginal = window.fetch.bind(window);
    window.fetch = function (entrada, opcoes) {
      try {
        const url = typeof entrada === 'string' ? entrada : (entrada && entrada.url) || '';
        const ctx = sessionStorage.getItem(CHAVE_CONTEXTO);
        if (ctx && /^\/api\//.test(url.replace(location.origin, ''))) {
          const cab = new Headers((opcoes && opcoes.headers) || (entrada && entrada.headers) || {});
          if (!cab.has('X-Contexto-Ativo')) cab.set('X-Contexto-Ativo', ctx);
          opcoes = Object.assign({}, opcoes, { headers: cab });
        }
      } catch (e) { /* segue sem o cabeçalho */ }
      return fetchOriginal(entrada, opcoes);
    };
  }


  const MANUAL = !!window.CGT_GATE_MANUAL;
  const REDE = window.CGT_ROTAS ? window.CGT_ROTAS.rede() : '';
  const t = window.CGT_T || function (s) { return s; };

  let loaderAtivo = false;
  let loaderFinalizando = false;
  let loaderFase = 'idle';
  let pctAlvo = 0;
  let pctExibido = 0;
  let reqTotal = 0;
  let reqConcluidas = 0;
  let reqAtivas = 0;
  let rafId = null;
  let settleTimer = null;
  let graceTimer = null;
  let failsafeTimer = null;
  let fadeTimer = null;
  let ultimoTickMs = 0;
  let ultimoDesenhoMs = 0;
  let fetchOriginal = null;

  const esc = (s) => (window.CGT_I18N ? window.CGT_I18N.esc(s) : String(s || ''));

  function overlay() {
    let el = document.getElementById('cgt-gate');
    if (!el) {
      el = document.createElement('div');
      el.id = 'cgt-gate';
      el.setAttribute('role', 'dialog');
      el.setAttribute('aria-modal', 'true');
      el.setAttribute('aria-label', t('Entrar na rede'));
      document.body.appendChild(el);
    }
    return el;
  }

  const HOLO_COLS = 16;
  const HOLO_ROWS = 11;
  const HOLO_FAISCAS = Array.from({ length: 12 }, (_, idx) => ({
    linha: idx % HOLO_ROWS,
    col: (idx * 3) % HOLO_COLS,
    t: (idx * 0.19) % 1,
    dir: idx % 2 === 0 ? 1 : -1,
    vel: 0.28 + (idx % 4) * 0.08,
    diag: idx % 3 === 0 ? 1 : 0,
  }));
  let holoTempo = 0;

  function renderRedeHoloCanvas() {
    return '' +
      '<div class="cgt-loader-holo" aria-hidden="true">' +
        '<canvas class="cgt-loader-canvas" id="cgt-loader-canvas" width="230" height="180"></canvas>' +
      '</div>';
  }

  function desenharRedeHolograma(dtMs) {
    const canvas = document.getElementById('cgt-loader-canvas');
    if (!canvas || typeof canvas.getContext !== 'function') return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const reduzido = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    if (!reduzido) holoTempo += (dtMs || 16) * 0.001;
    const tAnim = reduzido ? 0.45 : holoTempo;

    const W = 230;
    const H = 180;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    if (canvas.width !== Math.round(W * dpr) || canvas.height !== Math.round(H * dpr)) {
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);

    const escuro = document.documentElement.classList.contains('darkmode');
    const rgbFio = escuro ? '210, 218, 228' : '64, 64, 60';
    const rgbNo = escuro ? '248, 250, 252' : '28, 28, 26';
    const rgbBrilho = escuro ? '255, 255, 255' : '115, 115, 108';

    // Câmera frontal fixa com leve inclinação vertical para dar profundidade às ondas (sem girar a rede)
    const tiltX = -0.16;
    const cx = Math.cos(tiltX), sx = Math.sin(tiltX);

    function projetar(x, y, z) {
      const y2 = y * cx - z * sx;
      const z2 = y * sx + z * cx;
      const camZ = 3.35;
      const persp = camZ / (camZ - z2);
      const prof = Math.max(0.18, Math.min(1, (z2 + 1.0) / 1.85));
      return {
        x: W * 0.5 + x * 84 * persp,
        y: H * 0.47 + y2 * 76 * persp,
        prof: prof,
        scale: persp,
      };
    }

    // Malha paramétrica inspirada na rede suspensa da imagem (topo em catenária, bojo curvo à esquerda-centro e ponta à direita)
    const grade = new Array(HOLO_ROWS + 1);
    for (let j = 0; j <= HOLO_ROWS; j++) {
      const v = j / HOLO_ROWS;
      grade[j] = new Array(HOLO_COLS + 1);
      for (let i = 0; i <= HOLO_COLS; i++) {
        const u = i / HOLO_COLS;

        const xt = -1.00 + 2.02 * u;
        const yt = -0.84 * (1 - u) + (-0.98) * u + 0.62 * Math.sin(Math.PI * u);

        const xb = -0.92 + 1.94 * Math.pow(u, 1.08);
        const curvaBase = Math.pow(1 - u, 0.72);
        const yb = 0.84 * curvaBase + (-0.98) * (1 - curvaBase) + 0.36 * Math.sin(Math.PI * u);

        // Pinça suave na ponta direita e ancoragem leve no topo; o corpo da rede balança em ondas contínuas
        const xBase = xt * (1 - v) + xb * v;
        const yBase = yt * (1 - v) + yb * v;
        const bojoZ = 0.32 * Math.sin(Math.PI * u) * Math.sin(Math.PI * (0.14 + 0.86 * v));

        const fatorPonta = 1 - 0.88 * Math.pow(u, 2.4);
        const pesoCorpo = (0.16 + 0.84 * v + 0.20 * (1 - v) * Math.sin(Math.PI * u)) * fatorPonta;
        const faseOnda1 = u * 4.6 - tAnim * 2.1 + v * 1.15;
        const faseOnda2 = u * 2.8 + v * 3.2 - tAnim * 1.45;

        const x = xBase + (0.055 * Math.sin(faseOnda1 - 0.9) + 0.032 * Math.sin(v * 3.6 - tAnim * 1.8)) * pesoCorpo;
        const y = yBase + (0.095 * Math.sin(faseOnda1) + 0.040 * Math.cos(faseOnda2)) * pesoCorpo;
        const z = bojoZ + (0.28 * Math.sin(faseOnda1 + 0.35) + 0.11 * Math.cos(faseOnda2)) * pesoCorpo;

        grade[j][i] = projetar(x, y, z);
      }
    }

    // Varredura sutil de holograma ao longo da altura
    const scanY = H * 0.15 + ((tAnim * 48) % (H * 0.78));

    function traco(p1, p2, largura, alphaBase) {
      const pm = 0.5 * (p1.prof + p2.prof);
      const ym = 0.5 * (p1.y + p2.y);
      const scan = Math.exp(-Math.pow((ym - scanY) / 26, 2)) * 0.24;
      const a = Math.min(0.95, alphaBase * (0.35 + 0.65 * pm) + scan);
      ctx.strokeStyle = 'rgba(' + rgbFio + ', ' + a.toFixed(3) + ')';
      ctx.lineWidth = largura * (0.72 + 0.28 * pm);
      ctx.beginPath();
      ctx.moveTo(p1.x, p1.y);
      ctx.lineTo(p2.x, p2.y);
      ctx.stroke();
    }

    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    // Fios losangulares da rede
    for (let j = 0; j < HOLO_ROWS; j++) {
      for (let i = 0; i < HOLO_COLS; i++) {
        traco(grade[j][i], grade[j + 1][i + 1], 0.85, 0.42);
        traco(grade[j + 1][i], grade[j][i + 1], 0.85, 0.42);
      }
    }

    // Cordas de borda (trança superior, borda esquerda e curva inferior)
    for (let i = 0; i < HOLO_COLS; i++) {
      traco(grade[0][i], grade[0][i + 1], 1.75, 0.78);
      traco(grade[HOLO_ROWS][i], grade[HOLO_ROWS][i + 1], 1.45, 0.68);
    }
    for (let j = 0; j < HOLO_ROWS; j++) {
      traco(grade[j][0], grade[j + 1][0], 1.45, 0.68);
    }

    // Nós nos cruzamentos + 4 anéis/pesos na borda esquerda (como na imagem)
    for (let j = 0; j <= HOLO_ROWS; j++) {
      for (let i = 0; i <= HOLO_COLS; i++) {
        if ((i + j) % 2 !== 0 && j !== 0 && j !== HOLO_ROWS && i !== 0) continue;
        const p = grade[j][i];
        const scan = Math.exp(-Math.pow((p.y - scanY) / 22, 2)) * 0.35;
        const alpha = Math.min(0.95, (0.2 + 0.48 * p.prof) + scan);
        const raio = (j === 0 || i === 0 || j === HOLO_ROWS ? 1.35 : 0.95) * (0.78 + 0.28 * p.prof);
        ctx.fillStyle = 'rgba(' + rgbNo + ', ' + alpha.toFixed(3) + ')';
        ctx.beginPath();
        ctx.arc(p.x, p.y, raio, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    [2, 5, 8, 10].forEach(rowIdx => {
      if (rowIdx > HOLO_ROWS) return;
      const p = grade[rowIdx][0];
      const rx = p.x - 4.5 * p.scale;
      const ry = p.y + 1.5;
      ctx.strokeStyle = 'rgba(' + rgbNo + ', ' + (0.45 + 0.35 * p.prof).toFixed(3) + ')';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.ellipse(rx, ry, 2.7 * p.scale, 1.8 * p.scale, -0.25, 0, Math.PI * 2);
      ctx.stroke();
    });

    // Faíscas holográficas viajando pelos fios da rede (estilo globo hero)
    if (!reduzido) {
      const dtS = (dtMs || 16) * 0.001;
      for (let k = 0; k < HOLO_FAISCAS.length; k++) {
        const f = HOLO_FAISCAS[k];
        f.t += f.dir * f.vel * dtS;
        if (f.t > 1) { f.t = 0; f.col = (f.col + 1) % HOLO_COLS; }
        else if (f.t < 0) { f.t = 1; f.col = (f.col + HOLO_COLS - 1) % HOLO_COLS; }

        const j = f.linha;
        const i = f.col;
        const a = f.diag ? grade[j + 1][i] : grade[j][i];
        const b = f.diag ? grade[j][i + 1] : grade[j + 1][i + 1];
        const px = a.x + (b.x - a.x) * f.t;
        const py = a.y + (b.y - a.y) * f.t;
        const pm = 0.5 * (a.prof + b.prof);

        ctx.fillStyle = 'rgba(' + rgbBrilho + ', ' + (0.25 * pm).toFixed(3) + ')';
        ctx.beginPath();
        ctx.arc(px, py, 3.8, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = 'rgba(' + rgbNo + ', ' + (0.55 + 0.4 * pm).toFixed(3) + ')';
        ctx.beginPath();
        ctx.arc(px, py, 1.4, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  function atualizarUIProgresso(pct) {
    const val = Math.max(0, Math.min(100, Math.round(pct)));
    const barra = document.getElementById('cgt-loader-barra');
    const trilho = document.getElementById('cgt-loader-trilho');
    const pctEl = document.getElementById('cgt-loader-pct');
    if (barra) barra.style.width = val + '%';
    if (trilho) trilho.setAttribute('aria-valuenow', String(val));
    if (pctEl) pctEl.textContent = val + '%';
  }

  function ehRequisicaoRastreada(input) {
    const raw = typeof input === 'string'
      ? input
      : (input && typeof input.url === 'string' ? input.url : '');
    if (!raw) return false;
    try {
      const u = new URL(raw, window.location.origin);
      if (u.origin !== window.location.origin) return false;
      if (!u.pathname.startsWith('/api/')) return false;
      if (u.pathname.startsWith('/api/auth/')) return false;
      if (u.pathname === '/api/__global__/chamados') return false;
      return true;
    } catch (_) {
      return false;
    }
  }

  function restaurarFetch() {
    if (fetchOriginal) {
      window.fetch = fetchOriginal;
      fetchOriginal = null;
    }
  }

  function limparTimersLoader() {
    if (rafId !== null) { cancelAnimationFrame(rafId); rafId = null; }
    if (settleTimer !== null) { clearTimeout(settleTimer); settleTimer = null; }
    if (graceTimer !== null) { clearTimeout(graceTimer); graceTimer = null; }
    if (failsafeTimer !== null) { clearTimeout(failsafeTimer); failsafeTimer = null; }
    if (fadeTimer !== null) { clearTimeout(fadeTimer); fadeTimer = null; }
  }

  function pararLoader() {
    limparTimersLoader();
    restaurarFetch();
    loaderAtivo = false;
    loaderFinalizando = false;
    loaderFase = 'idle';
    const el = document.getElementById('cgt-gate');
    if (el) el.classList.remove('cgt-gate-saindo');
  }

  function paginaOcupada() {
    const main = document.getElementById('conteudo');
    return !!(main && main.getAttribute('aria-busy') === 'true');
  }

  function concluirLoader(forcar) {
    if (!loaderAtivo && !forcar) return;
    if (loaderFinalizando) return;
    loaderFinalizando = true;
    loaderFase = 'concluindo';
    limparTimersLoader();
    restaurarFetch();

    pctAlvo = 100;
    pctExibido = 100;
    atualizarUIProgresso(100);
    desenharRedeHolograma(0);

    fadeTimer = setTimeout(() => {
      const el = document.getElementById('cgt-gate');
      if (el) el.classList.add('cgt-gate-saindo');
      fadeTimer = setTimeout(() => {
        loaderAtivo = false;
        loaderFinalizando = false;
        loaderFase = 'idle';
        fechar();
      }, 150);
    }, 30);
  }

  function agendarConclusao() {
    if (!loaderAtivo || loaderFase !== 'dados' || loaderFinalizando) return;
    if (settleTimer !== null) clearTimeout(settleTimer);
    settleTimer = setTimeout(() => {
      settleTimer = null;
      if (!loaderAtivo || loaderFase !== 'dados' || loaderFinalizando) return;
      if (reqAtivas > 0) return;
      if (paginaOcupada()) {
        agendarConclusao();
        return;
      }
      concluirLoader();
    }, 80);
  }

  function recalcularAlvoDados() {
    if (loaderFase !== 'dados') return;
    if (reqTotal > 0) {
      const prop = Math.min(1, reqConcluidas / reqTotal);
      const calculado = 22 + Math.round(74 * prop);
      pctAlvo = Math.max(pctAlvo, calculado);
    }
  }

  function registrarInicioReq() {
    reqTotal++;
    reqAtivas++;
    if (graceTimer !== null) { clearTimeout(graceTimer); graceTimer = null; }
    if (settleTimer !== null) { clearTimeout(settleTimer); settleTimer = null; }
    recalcularAlvoDados();
  }

  function registrarFimReq() {
    reqConcluidas++;
    reqAtivas = Math.max(0, reqAtivas - 1);
    recalcularAlvoDados();
    if (reqAtivas === 0) agendarConclusao();
  }

  function instalarRastreadorFetch() {
    if (fetchOriginal || typeof window.fetch !== 'function') return;
    fetchOriginal = window.fetch.bind(window);
    window.fetch = function (input, init) {
      const prom = fetchOriginal(input, init);
      if (loaderAtivo && loaderFase === 'dados' && ehRequisicaoRastreada(input)) {
        registrarInicioReq();
        prom.then(registrarFimReq, registrarFimReq);
      }
      return prom;
    };
  }

  function tickProgresso(agora) {
    if (!loaderAtivo || loaderFinalizando) return;
    const dt = ultimoTickMs ? Math.min(80, agora - ultimoTickMs) : 16;
    ultimoTickMs = agora;

    let teto = pctAlvo;
    if (loaderFase === 'dados' && reqTotal > 0 && reqAtivas > 0) {
      teto = Math.max(pctAlvo, Math.min(92, pctAlvo + 8));
    }

    if (pctExibido < pctAlvo) {
      const passo = Math.max(0.4, (pctAlvo - pctExibido) * 0.2);
      pctExibido = Math.min(pctAlvo, pctExibido + passo);
    } else if (pctExibido < teto) {
      pctExibido = Math.min(teto, pctExibido + (dt * 0.0022));
    }

    atualizarUIProgresso(pctExibido);
    if (!ultimoDesenhoMs || (agora - ultimoDesenhoMs) >= 50) {
      const dtDesenho = ultimoDesenhoMs ? Math.min(120, agora - ultimoDesenhoMs) : dt;
      ultimoDesenhoMs = agora;
      desenharRedeHolograma(dtDesenho);
    }
    rafId = requestAnimationFrame(tickProgresso);
  }

  function iniciarTelaLoader() {
    limparTimersLoader();
    loaderAtivo = true;
    loaderFinalizando = false;
    loaderFase = 'sessao';
    pctAlvo = 8;
    pctExibido = 2;
    reqTotal = 0;
    reqConcluidas = 0;
    reqAtivas = 0;
    ultimoTickMs = 0;
    ultimoDesenhoMs = 0;
    holoTempo = 0;

    instalarRastreadorFetch();

    document.body.classList.add('cgt-gate-aberto');
    const el = overlay();
    el.classList.remove('cgt-gate-saindo');
    el.setAttribute('aria-label', t('Carregando'));
    el.innerHTML =
      '<div class="cgt-loader-palco">' +
        renderRedeHoloCanvas() +
        '<div class="cgt-loader-progresso">' +
          '<div class="cgt-loader-trilho" id="cgt-loader-trilho" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="2" aria-label="' + esc(t('Carregando')) + '">' +
            '<div class="cgt-loader-barra" id="cgt-loader-barra"></div>' +
          '</div>' +
          '<span class="cgt-loader-pct" id="cgt-loader-pct">2%</span>' +
        '</div>' +
      '</div>';
    atualizarUIProgresso(pctExibido);
    desenharRedeHolograma(16);

    rafId = requestAnimationFrame(tickProgresso);
    failsafeTimer = setTimeout(() => concluirLoader(true), 22000);
  }

  function avancarFaseDados() {
    if (!loaderAtivo) iniciarTelaLoader();
    loaderFase = 'dados';
    reqTotal = 0;
    reqConcluidas = 0;
    reqAtivas = 0;
    pctAlvo = Math.max(pctAlvo, 22);
    if (graceTimer !== null) clearTimeout(graceTimer);
    graceTimer = setTimeout(() => {
      graceTimer = null;
      if (reqTotal === 0 && reqAtivas === 0) agendarConclusao();
    }, 180);
  }

  function fechar() {
    pararLoader();
    const el = document.getElementById('cgt-gate');
    if (el) el.remove();
    document.body.classList.remove('cgt-gate-aberto');
  }

  function pintar(html) {
    pararLoader();
    document.body.classList.add('cgt-gate-aberto');
    const el = overlay();
    el.setAttribute('aria-label', t('Entrar na rede'));
    el.innerHTML = '<div class="cgt-gate-caixa">' + html + '</div>';
  }

  function carregando(texto) {
    if (!MANUAL && loaderAtivo) return;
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
      '<div id="cgt-gate-google-wrapper" class="cgt-gate-google-wrapper">' +
        '<div class="cgt-gate-carregando">' + esc(t('Carregando opções de login…')) + '</div>' +
      '</div>' +
      '<div id="cgt-gate-microsoft-wrapper" class="cgt-gate-google-wrapper" hidden></div>' +
      '<p class="cgt-gate-nota">' +
        (REDE
          ? t('Acesso restrito aos membros autorizados da rede <strong>%{rede}</strong>.', { rede: esc(REDE) })
          : t('Acesso restrito aos membros autorizados da rede.')) +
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
      script.onerror = () => reject(new Error(t('Falha ao carregar o Google Identity Services.')));
      document.head.appendChild(script);
    });
    return _gsiPromise;
  }

  let _msClientId = '';
  let _msTenant = 'common';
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
        _msClientId = data.microsoft_client_id || '';
        _msTenant = data.microsoft_tenant_id || 'common';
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
      abrirLogin(t('Credencial do Google não recebida.'));
      return;
    }

    carregando(t('Autenticando com o servidor…'));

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
        throw new Error(errData.detail || t('Falha ao autenticar no servidor.'));
      }

      const data = await res.json();
      localStorage.removeItem('cgt_token');
      localStorage.setItem('cgt_sessao_ativa', '1');
      localStorage.setItem('cgt_usuario', JSON.stringify(data.usuario));

      processarSessao(data.sessao);
    } catch (e) {
      console.error('[CGT] Erro no login Google:', e);
      abrirLogin(e.message || t('Erro ao processar autenticação.'));
    }
  }

  function renderFallbackAdmin(wrapper, semClientId) {
    if (!wrapper) return;
    const docHtml = semClientId ? `
      <div class="cgt-gate-aviso-config">
        <div class="cgt-gate-aviso-tit">
          <i class="fi fi-rr-info" aria-hidden="true"></i> ${esc(t('Autenticação Google OAuth não configurada'))}
        </div>
        <p class="cgt-gate-aviso-txt">
          ${t('A variável de ambiente <code>GOOGLE_CLIENT_ID</code> não está definida no backend (<code>.env</code>). Para habilitar o login nativo do Google, crie uma credencial OAuth no Google Cloud Console e configure-a no arquivo <code>.env</code>.')}
        </p>
        <p class="cgt-gate-aviso-sub">
          ${t('<strong>Ambiente de Avaliação / Demonstração:</strong> informe suas credenciais administrativas configuradas no servidor.')}
        </p>
      </div>
    ` : '';

    wrapper.innerHTML = `
      <div class="cgt-gate-form-wrap">
        ${docHtml}
        <form id="cgt-gate-admin-form" class="cgt-gate-form">
          <input type="hidden" name="csrf_token" id="cgt-gate-csrf-token" value="">
          <div id="cgt-gate-admin-erro" class="cgt-gate-erro is-hidden"></div>
          <label for="cgt-gate-admin-user">${esc(t('Usuário / E-mail'))}</label>
          <input type="text" id="cgt-gate-admin-user" value="" required autocomplete="username" placeholder="${esc(t('usuario@instituicao.br'))}">
          <label for="cgt-gate-admin-pass">${esc(t('Senha'))}</label>
          <input type="password" id="cgt-gate-admin-pass" value="" required autocomplete="current-password" placeholder="••••••••">
          <button type="submit" class="cgt-gate-btn cgt-gate-btn-primario cgt-gate-btn-full">
            ${esc(t('Entrar como Administrador'))}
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

        if (errDiv) errDiv.classList.add('is-hidden');
        if (btn) { btn.disabled = true; btn.textContent = t('Autenticando…'); }

        try {
          let csrfToken = '';
          try {
            const rCsrf = await fetch('/api/auth/csrf-token', { credentials: 'same-origin' });
            if (rCsrf.ok) {
              const dCsrf = await rCsrf.json();
              csrfToken = (dCsrf && dCsrf.csrf_token) || '';
              const csrfInput = form.querySelector('#cgt-gate-csrf-token');
              if (csrfInput) csrfInput.value = csrfToken;
            }
          } catch (_) {}

          const headers = { 'Content-Type': 'application/json' };
          if (csrfToken) headers['X-CSRF-Token'] = csrfToken;

          const res = await fetch('/api/auth/login-admin', {
            method: 'POST',
            credentials: 'same-origin',
            headers,
            body: JSON.stringify({ usuario, senha, rede: REDE || null }),
          });
          if (!res.ok) {
            const errData = await res.json().catch(() => ({}));
            throw new Error(errData.detail || t('Usuário ou senha inválidos.'));
          }
          const data = await res.json();
          localStorage.removeItem('cgt_token');
          localStorage.setItem('cgt_sessao_ativa', '1');
          localStorage.setItem('cgt_usuario', JSON.stringify(data.usuario));
          processarSessao(data.sessao);
        } catch (e) {
          if (errDiv) {
            errDiv.textContent = e.message || t('Falha ao autenticar.');
            errDiv.classList.remove('is-hidden');
          }
        } finally {
          if (btn) { btn.disabled = false; btn.textContent = t('Entrar como Administrador'); }
        }
      });
    }
  }

  let _msalPromise = null;
  function carregarMSAL() {
    if (window.msal) return Promise.resolve();
    if (_msalPromise) return _msalPromise;
    _msalPromise = new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = '/assets/js/vendor/msal-browser-2.38.3.min.js';
      script.onload = resolve;
      script.onerror = () => reject(new Error(t('Falha ao carregar o login Microsoft.')));
      document.head.appendChild(script);
    });
    return _msalPromise;
  }

  async function entrarComMicrosoft() {
    try {
      await carregarMSAL();
      const app = new window.msal.PublicClientApplication({
        auth: {
          clientId: _msClientId,
          authority: 'https://login.microsoftonline.com/' + encodeURIComponent(_msTenant),
          redirectUri: window.location.origin + '/',
        },
        cache: { cacheLocation: 'sessionStorage' },
      });
      if (app.initialize) await app.initialize();
      const r = await app.loginPopup({ scopes: ['openid', 'profile', 'email'], prompt: 'select_account' });
      if (!r || !r.idToken) throw new Error(t('Credencial da Microsoft não recebida.'));
      carregando(t('Autenticando com o servidor…'));
      const res = await fetch('/api/auth/microsoft', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ credential: r.idToken, rede: REDE || null }),
      });
      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.detail || t('Falha ao autenticar no servidor.'));
      }
      const data = await res.json();
      localStorage.removeItem('cgt_token');
      localStorage.setItem('cgt_sessao_ativa', '1');
      localStorage.setItem('cgt_usuario', JSON.stringify(data.usuario));
      processarSessao(data.sessao);
    } catch (e) {
      if (e && e.errorCode === 'user_cancelled') { abrirLogin(); return; }
      console.error('[CGT] Erro no login Microsoft:', e);
      abrirLogin((e && e.message) || t('Erro ao processar autenticação.'));
    }
  }

  function montarBotaoMicrosoft() {
    const host = document.getElementById('cgt-gate-microsoft-wrapper');
    if (!host || !_msClientId) return;
    host.innerHTML = '';
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'cgt-gate-btn-microsoft';
    btn.textContent = t('Entrar com Microsoft');
    btn.addEventListener('click', entrarComMicrosoft);
    host.appendChild(btn);
    host.hidden = false;
  }

  function anexarAcessoAlternativoAdmin(ancora) {
    if (!ancora || !ancora.parentNode) return;
    const altDiv = document.createElement('div');
    altDiv.className = 'mt-3';
    altDiv.innerHTML = `
      <details class="cgt-gate-alt-details">
        <summary class="cgt-gate-alt-summary">${esc(t('Acesso alternativo (administração / testes)'))}</summary>
        <div id="cgt-gate-admin-alt-wrapper" class="mt-10"></div>
      </details>
    `;
    ancora.parentNode.appendChild(altDiv);
    renderFallbackAdmin(altDiv.querySelector('#cgt-gate-admin-alt-wrapper'), false);
  }

  async function abrirLogin(erro) {
    telaLogin(erro);
    const wrapper = document.getElementById('cgt-gate-google-wrapper');
    const msWrapper = document.getElementById('cgt-gate-microsoft-wrapper');
    let adminHabilitado = true;
    let temMicrosoft = false;
    try {
      const cfg = await obterAuthConfig();
      const clientId = cfg.google_client_id;
      temMicrosoft = !!_msClientId;
      adminHabilitado = cfg.admin_login_habilitado !== false;
      montarBotaoMicrosoft();
      if (!clientId) {
        if (temMicrosoft) {
          if (wrapper) {
            wrapper.innerHTML = '';
            wrapper.hidden = true;
          }
          if (adminHabilitado) anexarAcessoAlternativoAdmin(msWrapper || wrapper);
        } else if (adminHabilitado) {
          renderFallbackAdmin(wrapper, true);
        } else if (wrapper) {
          wrapper.innerHTML = '<p class="cgt-gate-oauth-err">' + esc(t('Login OAuth não configurado neste ambiente de produção.')) + '</p>';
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
        const idiomaGsi = (window.CGT_I18N && window.CGT_I18N.idioma()) || 'pt-BR';
        window.google.accounts.id.renderButton(wrapper, {
          type: 'standard',
          theme: 'filled_blue',
          size: 'large',
          text: 'signin_with',
          shape: 'rectangular',
          logo_alignment: 'left',
          width: 280,
          locale: idiomaGsi,
        });

        if (adminHabilitado) {
          anexarAcessoAlternativoAdmin(msWrapper || wrapper);
        }
      }

      window.google.accounts.id.prompt();
    } catch (e) {
      console.warn('[CGT] Não foi possível inicializar GIS:', e);
      if (temMicrosoft) {
        if (wrapper) {
          wrapper.innerHTML = '';
          wrapper.hidden = true;
        }
        if (adminHabilitado) anexarAcessoAlternativoAdmin(msWrapper || wrapper);
      } else if (adminHabilitado) {
        renderFallbackAdmin(wrapper, true);
      } else if (wrapper) {
        wrapper.innerHTML = '<p class="cgt-gate-oauth-err">' + esc(t('Não foi possível carregar o login Google OAuth.')) + '</p>';
      }
    }
  }

  function contratoVencido(fim) {
    if (!fim) return false;
    const data = fim.toDate ? fim.toDate() : new Date(fim);
    if (isNaN(data)) return false;
    return Date.now() > data.getTime() + 86400000;
  }

  function botaoSair() {
    return '<button type="button" class="cgt-gate-btn" id="cgt-gate-sair">' + esc(t('Sair e entrar com outra conta')) + '</button>';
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

  function concluirSessao(sessao, comAutenticado) {
    window.CGT_GATE.sessao = sessao;
    window.CGT_GATE.sair = sair;
    if (MANUAL) {
      fechar();
    } else {
      avancarFaseDados();
    }
    resolverPronta(sessao);
    if (comAutenticado) {
      document.dispatchEvent(new CustomEvent('cgt-autenticado', {
        detail: { email: sessao.email, nome: sessao.nome },
      }));
    }
    document.dispatchEvent(new CustomEvent('cgt-sessao', { detail: sessao }));
  }

  function processarSessao(sessao) {
    if (!sessao) {
      abrirLogin();
      resolverPronta(null);
      return;
    }

    const redeAlvo = REDE || (window.CGT_ROTAS ? window.CGT_ROTAS.rede() : '');

    if (!redeAlvo) {
      concluirSessao(sessao, true);
      return;
    }

    if (sessao.plataforma) {
      sessao.papel = sessao.papel || 'plataforma';
      sessao.ativo = true;
      concluirSessao(sessao, false);
      return;
    }

    if (!sessao.papel) {
      if (mandarParaPortaDeEntrada('sem-vinculo')) return;

      aviso(t('Sem vínculo com esta rede'),
        t('A conta <strong>%{email}</strong> entrou, mas não está '
        + 'cadastrada na rede <strong>%{rede}</strong>. '
        + 'Quem cadastra é o Comitê Administrativo da rede.', { email: esc(sessao.email), rede: esc(redeAlvo) }),
        botaoSair());
      ligarBotaoSair();
      resolverPronta(null);
      return;
    }

    if (contratoVencido(sessao.contrato_fim)) {
      aviso(t('Acesso suspenso'),
        t('O contrato desta rede venceu e o acesso está suspenso. '
        + '<strong>Nada foi apagado</strong>: os dados da rede continuam '
        + 'inteiros e voltam exatamente como estavam assim que o contrato '
        + 'for renovado.<br><br>Para renovar, fale com '
        + '<a href="mailto:contato@qaleph.com">contato@qaleph.com</a>.'),
        botaoSair());
      ligarBotaoSair();
      resolverPronta(null);
      return;
    }

    if (!sessao.ativo) {
      aviso(t('Vínculo desativado'),
        t('O seu vínculo com a rede <strong>%{rede}</strong> está desativado. '
        + 'Se isso não deveria ter acontecido, procure o Comitê Administrativo.', { rede: esc(redeAlvo) }),
        botaoSair());
      ligarBotaoSair();
      resolverPronta(null);
      return;
    }

    concluirSessao(sessao, false);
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

    if (!MANUAL) iniciarTelaLoader();

    if (window.__CGT_DESLOGANDO) {
      try { await window.__CGT_DESLOGANDO; } catch (_) {}
    }

    if (REDE) {
      try {
        // Onda 1.1 (T-01): a configuracao da rede exige sessao e pertencimento.
        // A checagem de existencia antes do login usa a allowlist publica
        // {id, nome, ativa}, que nao expoe dados de execucao.
        const r = await fetch('/api/redes/' + encodeURIComponent(REDE) + '/publica', { credentials: 'same-origin' });
        if (loaderAtivo) pctAlvo = Math.max(pctAlvo, 14);
        if (r.status === 404) {
          aviso(t('Rede não encontrada'),
            t('A rede <strong>%{rede}</strong> não existe nesta plataforma. '
            + 'Confira o endereço ou peça à administração da plataforma para criá-la.', { rede: esc(REDE) }),
            '<a class="cgt-gate-btn" href="/">' + esc(t('Voltar ao início')) + '</a>');
          resolverPronta(null);
          return;
        }
      } catch (_) {}
    }

    const temIndicioSessao = !MANUAL || pedidoDeLogin || localStorage.getItem('cgt_sessao_ativa') === '1' || Boolean(localStorage.getItem('cgt_token'));
    if (temIndicioSessao) {
      try {
        const redeAlvo = REDE || (window.CGT_ROTAS ? window.CGT_ROTAS.rede() : '');
        const url = `/api/auth/me?rede=${encodeURIComponent(redeAlvo || '')}`;
        const res = await fetch(url, { credentials: 'same-origin' });
        if (loaderAtivo) pctAlvo = Math.max(pctAlvo, 22);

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

  window.CGT_LOADER = {
    iniciar: iniciarTelaLoader,
    avancar: (pct) => {
      if (loaderAtivo) pctAlvo = Math.max(pctAlvo, Math.min(98, Number(pct) || 0));
    },
    registrarPromessa: (prom) => {
      if (!loaderAtivo || loaderFase !== 'dados' || !prom || typeof prom.then !== 'function') return prom;
      registrarInicioReq();
      return prom.then(
        (v) => { registrarFimReq(); return v; },
        (e) => { registrarFimReq(); throw e; }
      );
    },
    finalizar: () => concluirLoader(false),
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', iniciar);
  } else {
    iniciar();
  }
})();
