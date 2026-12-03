
(function () {
  'use strict';
  const CHAVE_CONTEXTO = 'cgt_contexto_ativo';

  // CSS fora da dobra (ex.: modais) entra com media="print" para não bloquear a renderização;
  // aqui (script defer) passa a valer. A fonte de ícones (438 KB) espera o conteúdo principal
  // ficar pronto para não disputar banda no LCP em conexões lentas (tarefa 75).
  document.querySelectorAll('link[data-css-tardio][media="print"]').forEach((l) => {
    if (l.href && l.href.indexOf('uicons-regular-rounded') !== -1) return;
    l.media = 'all';
  });
  (function ativarIconesSemDisputarLcp() {
    const iconLinks = Array.from(document.querySelectorAll('link[data-css-tardio][media="print"]'))
      .filter((l) => l.href && l.href.indexOf('uicons-regular-rounded') !== -1);
    if (!iconLinks.length) return;
    let feito = false;
    const ativar = () => {
      if (feito) return;
      feito = true;
      iconLinks.forEach((l) => { l.media = 'all'; });
    };
    document.addEventListener('cgt-pagina-pronta', () => setTimeout(ativar, 50), { once: true });
    if (document.readyState === 'complete') setTimeout(ativar, 2500);
    else window.addEventListener('load', () => setTimeout(ativar, 2500), { once: true });
  })();


  const BASE = window.CGT_ROTAS.base();

  const REDE = window.CGT_ROTAS.rede() || '';

  const t = window.CGT_T || function (s) { return s; };

  const PAGINAS = {
    'painel':                     { titleId: 'pn-titulo', title: 'Painel de Acompanhamento' },
    'dimensoes/governanca':       { titleId: 'dm-titulo', title: 'Governança e compromisso institucional' },
    'dimensoes/cooperacao':       { titleId: 'dm-titulo', title: 'Cooperação e visibilidade internacional' },
    'dimensoes/curriculo':        { titleId: 'dm-titulo', title: 'Internacionalização do currículo' },
    'dimensoes/casa':             { titleId: 'dm-titulo', title: 'Internacionalização em casa' },
    'dimensoes/mobilidade':       { titleId: 'dm-titulo', title: 'Mobilidade acadêmica internacional' },
    'dimensoes/producao':         { titleId: 'dm-titulo', title: 'Produção intelectual internacionalizada' },
    'dimensoes/setor-nao-academico': { titleId: 'dm-titulo', title: 'Ações com setor não acadêmico' },
    'dimensao/governanca':        { titleId: 'dm-titulo', title: 'Governança e compromisso institucional' },
    'dimensao/cooperacao':        { titleId: 'dm-titulo', title: 'Cooperação e visibilidade internacional' },
    'dimensao/curriculo':         { titleId: 'dm-titulo', title: 'Internacionalização do currículo' },
    'dimensao/casa':              { titleId: 'dm-titulo', title: 'Internacionalização em casa' },
    'dimensao/mobilidade':        { titleId: 'dm-titulo', title: 'Mobilidade acadêmica internacional' },
    'dimensao/producao':          { titleId: 'dm-titulo', title: 'Produção intelectual internacionalizada' },
    'dimensao/setor-nao-academico': { titleId: 'dm-titulo', title: 'Ações com setor não acadêmico' },
    'plano-acao':                 { titleId: 'pa-titulo', title: 'Plano de Ação' },
    'orcamento':                  { titleId: 'or-titulo', title: 'Orçamento e execução' },
    'capes-pedidos':              { titleId: 'cp-titulo', title: 'Pedidos' },
    'relatorios':                 { titleId: 'rl-titulo', title: 'Relatórios' },

    'instrumentos':               { titleId: 'in-titulo', title: 'Termos e comprovação' },
    'estrutura':                  { titleId: 'cf-titulo', title: 'Estrutura da Rede' },
    'configuracoes':              { titleId: 'cf-titulo', title: 'Estrutura da Rede' },
    'cadastro':                   { titleId: 'cd-titulo', title: 'Cadastro de Documento' },

    'diagnostico':             { titleId: 'dg-titulo', title: 'Diagnóstico' },
    'comunicacao':             { titleId: 'cm-titulo', title: 'Comunicação' },
    'riscos':                  { titleId: 'rk-titulo', title: 'Gestão de riscos' },
    'beneficiarios':           { titleId: 'bn-titulo', title: 'Beneficiários' },

  };

  const SO_REDE = ['comite_administrativo', 'comite_gestor', 'coord_tema'];

  const OPERACIONAL_IES = ['comite_administrativo', 'comite_gestor', 'coord_tema', 'representante_programa'];

  const QUEM_PRESTA_CONTAS = ['comite_administrativo', 'comite_gestor'];

  const QUEM_GERE_ESTRUTURA = ['comite_administrativo', 'comite_gestor'];

  const QUEM_PLANO_ACAO = ['comite_administrativo', 'comite_gestor', 'coord_tema', 'responsavel_plano_acao'];

  const QUEM_PEDE = ['comite_gestor', 'comite_administrativo', 'coord_tema', 'representante_programa', 'beneficiario'];

  const QUEM_ORCAMENTO = OPERACIONAL_IES.concat(['responsavel_plano_acao']);

  const QUEM_BAIXA_RELATORIO =
    QUEM_PRESTA_CONTAS.concat(QUEM_PEDE.filter(p => QUEM_PRESTA_CONTAS.indexOf(p) < 0), ['responsavel_plano_acao']);

  const GRUPOS = [
    { id: 'operacao', itens: [
      { key: 'orcamento',     icon: 'fi-rr-money-check-edit', label: 'Orçamento',
        papeis: QUEM_ORCAMENTO },
      { key: 'plano-acao',    icon: 'fi-rr-checkbox',       label: 'Plano de Ação',
        papeis: QUEM_PLANO_ACAO },
    ] },

    { id: 'dimensoes', itens: [
      { key: 'dimensoes/governanca',           icon: 'fi-rr-bank',        label: 'Governança',
        papeis: QUEM_PRESTA_CONTAS },
      { key: 'dimensoes/cooperacao',           icon: 'fi-rr-globe',       label: 'Cooperação',
        papeis: OPERACIONAL_IES },
      { key: 'dimensoes/curriculo',            icon: 'fi-rr-book-alt',    label: 'Currículo internacional',
        papeis: OPERACIONAL_IES },
      { key: 'dimensoes/casa',                 icon: 'fi-rr-home',        label: 'Internacionalização em casa',
        papeis: OPERACIONAL_IES },
      { key: 'dimensoes/mobilidade',           icon: 'fi-rr-plane',       label: 'Mobilidade',
        papeis: OPERACIONAL_IES },
      { key: 'dimensoes/producao',             icon: 'fi-rr-document',    label: 'Produção intelectual',
        papeis: OPERACIONAL_IES },
      { key: 'dimensoes/setor-nao-academico',  icon: 'fi-rr-handshake',   label: 'Setor não acadêmico',
        papeis: OPERACIONAL_IES },
    ] },

    { id: 'gestao', itens: [
      { key: 'relatorios',   icon: 'fi-rr-file-invoice', label: 'Relatórios',
        papeis: QUEM_BAIXA_RELATORIO },
      { key: 'estrutura',    icon: 'fi-rr-sitemap',      label: 'Estrutura da Rede',
        papeis: QUEM_GERE_ESTRUTURA },
    ] },
  ];

  const path = window.location.pathname;
  const currentKey = Object.keys(PAGINAS)
    .filter(k => path.indexOf(BASE + k) === 0)
    .sort((a, b) => b.length - a.length)[0];

  function topbarHTML(cfg) {
    return '' +
      '<header class="top-navbar" role="banner">' +
        '<div class="navbar-left">' +

          (REDE
            ? '<span class="cgt-rede-id" id="cgt-rede-id">' +
                '<span class="cgt-rede-sigla">' + REDE + '</span>' +
              '</span>'
            : '') +
          contextoHTML() +
          escopoHTML() +
          (cfg
            ? (REDE ? '<span class="nav-sep"></span>' : '') +
              '<h1 class="cg-topbar-title" id="' + cfg.titleId + '" data-t>' + t(cfg.title) + '</h1>'
            : '') +
        '</div>' +
        '<div class="cgt-topbar-acoes">' +
          '<div class="cgt-idioma" data-qg-idioma="menu"></div>' +
          sinoHTML() +
          avatarHTML() +
        '</div>' +
      '</header>';
  }

  function devPerfilHTML() {
    if (!REDE) return '';
    return '' +
      '<div class="cgt-avatar-dev-perfil" id="cgt-dev-perfil" hidden>' +
        '<label class="cgt-avatar-dev-perfil-label" for="cgt-dev-perfil-sel">' +
          '<i class="fi fi-rr-user-gear" aria-hidden="true"></i>' +
          '<span>' + t('Simular perfil') + '</span>' +
        '</label>' +
        '<select class="cgt-avatar-dev-perfil-sel" id="cgt-dev-perfil-sel"' +
          ' aria-label="' + t('Simular perfil de acesso (desenvolvimento)') + '">' +
          '<option value="plataforma">' + t('Admin do Sistema (Plataforma)') + '</option>' +
          '<option value="comite_administrativo">' + t('Comitê Administrativo') + '</option>' +
          '<option value="comite_gestor">' + t('Comitê Gestor') + '</option>' +
          '<option value="coord_tema">' + t('Coordenação de Tema') + '</option>' +
          '<option value="representante_programa">' + t('Representante de Programa') + '</option>' +
          '<option value="responsavel_plano_acao">' + t('Responsável pelo Plano de Ação') + '</option>' +
          '<option value="beneficiario">' + t('Beneficiário') + '</option>' +
        '</select>' +
      '</div>';
  }

  function contextoHTML() {
    if (!REDE) return '';
    return '' +
      '<div class="cgt-escopo cgt-contexto" id="cgt-contexto" hidden>' +
        '<i class="fi fi-rr-users" aria-hidden="true"></i>' +
        '<select class="cgt-escopo-sel" id="cgt-contexto-sel"' +
          ' aria-label="' + t('Perfil ativo') + '"></select>' +
      '</div>';
  }

  function escopoHTML() {
    if (!REDE) return '';
    return '' +
      '<div class="cgt-escopo" id="cgt-escopo" hidden>' +
        '<i class="fi fi-rr-eye" aria-hidden="true"></i>' +
        '<select class="cgt-escopo-sel" id="cgt-escopo-sel"' +
          ' aria-label="' + t('Escopo dos dados') + '"></select>' +
      '</div>';
  }

  function sinoHTML() {
    return '' +
      '<div class="cgt-sino-wrap cgt-acao-pendente" id="cgt-sino-wrap">' +
        '<button type="button" class="cgt-sino" id="cgt-sino"' +
          ' aria-haspopup="true" aria-expanded="false" aria-label="' + t('Avisos') + '">' +
          '<i class="fi fi-rr-bell" aria-hidden="true"></i>' +
          '<span class="cgt-sino-contador" id="cgt-sino-contador" hidden></span>' +
        '</button>' +
        '<div class="cgt-sino-painel" id="cgt-sino-painel" hidden role="dialog"' +
          ' aria-label="' + t('Avisos') + '">' +
          '<div class="cgt-sino-topo">' + t('Avisos') + '</div>' +
          '<div class="cgt-sino-lista" id="cgt-sino-lista"></div>' +
        '</div>' +
      '</div>';
  }

  function avatarHTML() {
    return '' +
      '<div class="navbar-avatar-wrap cgt-avatar-wrap cgt-acao-pendente" id="cgt-avatar-wrap">' +
        '<button type="button" class="navbar-avatar" id="cgt-avatar"' +
          ' aria-haspopup="true" aria-expanded="false" aria-label="' + t('Menu da conta') + '">' +
          '<span class="cgt-avatar-iniciais" id="cgt-avatar-iniciais"></span>' +
        '</button>' +
        '<div class="navbar-avatar-menu" id="cgt-avatar-menu">' +
          '<div class="navbar-avatar-menu-info">' +
            '<div class="nome" id="cgt-avatar-nome"></div>' +
            '<div class="email" id="cgt-avatar-email"></div>' +
          '</div>' +
          (REDE
            ? '<a class="navbar-avatar-menu-item" href="' + BASE + 'meus-dados">' +
                '<i class="fi fi-rr-user" aria-hidden="true"></i> ' + t('Meus dados') +
              '</a>'
            : '') +
          (REDE
            ? '<a class="navbar-avatar-menu-item" href="' + BASE + 'minhas-bolsas">' +
                '<i class="fi fi-rr-graduation-cap" aria-hidden="true"></i> ' + t('Minhas bolsas') +
              '</a>'
            : '') +
          '<hr class="navbar-avatar-menu-sep">' +
          '<a class="navbar-avatar-menu-item" href="/requisitos/" target="_blank" rel="noopener noreferrer">' +
            '<i class="fi fi-rr-document" aria-hidden="true"></i> ' + t('Requisitos do Sistema') +
          '</a>' +
          devPerfilHTML() +
          '<button type="button" class="navbar-avatar-menu-item" id="cgt-avatar-sair">' +
            '<i class="fi fi-rr-sign-out-alt" aria-hidden="true"></i> ' + t('Sair') +
          '</button>' +
        '</div>' +
      '</div>';
  }

  const sidebarHTML =
    '<aside class="cg-nav" aria-label="' + t('Navegação CAPES Global') + '">' +
      '<div class="cg-nav-head">' +
        '<a href="' + BASE + 'painel/" class="cg-nav-brand' + (currentKey === 'painel' ? ' active' : '') + '"' +
          (currentKey === 'painel' ? ' aria-current="page"' : '') + ' aria-label="' + t('Ir para o painel') + '">' +
          '<i class="fi fi-rr-dashboard" aria-hidden="true"></i>' +
          '<span data-t>' + t('Painel') + '</span>' +
        '</a>' +
        '<button type="button" class="cg-nav-toggle" id="cg-nav-toggle" aria-label="' + t('Recolher ou expandir a barra lateral') + '" title="' + t('Recolher / expandir') + '">' +
          '<i class="fi fi-rr-angle-double-small-left" aria-hidden="true"></i>' +
        '</button>' +
      '</div>' +
      '<nav class="cg-nav-list">' +
        GRUPOS.map(g => {
          const links = g.itens.map(i =>
            '<a href="' + BASE + i.key + '/" class="cg-nav-link' + (i.key === currentKey ? ' active' : '') + '"' +
            ' data-nav-key="' + i.key + '"' +
            ' title="' + t(i.label) + '"' +
            (i.key === currentKey ? ' aria-current="page"' : '') + '>' +
              '<i class="fi ' + i.icon + '" aria-hidden="true"></i>' +
              '<span data-t>' + t(i.label) + '</span>' +
            '</a>'
          ).join('');

          return '<hr class="cg-nav-sep" data-grupo-sep="' + g.id + '">' + links;
        }).join('') +
      '</nav>' +

      '<div class="cg-nav-rodape">' +
        '<hr class="cg-nav-sep">' +
        '<a href="/manual/" class="cg-nav-link cg-nav-tema" id="cgt-manual"' +
          ' target="_blank" rel="noopener noreferrer"' +
          ' title="' + t('Manual do sistema') + '">' +
          '<i class="fi fi-rr-book-open-cover" aria-hidden="true"></i>' +
          '<span>' + t('Manual') + '</span>' +
        '</a>' +
        // Nasce invisível mas ocupando espaço (cg-suporte-pendente): com `hidden`, a sidebar crescia
        // quando o suporte.js o mostrava e empurrava o <main> no mobile (layout shift, tarefa 64).
        '<button type="button" class="cg-nav-link cg-nav-tema cg-suporte-pendente" id="cgt-suporte"' +
          ' aria-hidden="true" tabindex="-1"' +
          ' aria-expanded="false" aria-controls="sp-painel">' +
          '<i class="fi fi-rr-comment" aria-hidden="true"></i>' +
          '<span>' + t('Suporte') + '</span>' +
        '</button>' +
        '<button type="button" class="cg-nav-link cg-nav-tema" id="cgt-tema">' +
          '<i class="fi fi-rr-moon" aria-hidden="true"></i>' +
          '<span>' + t('Modo escuro') + '</span>' +
        '</button>' +

        '<div class="cg-nav-assinatura">' +
          '<span>Qaleph Tecnologia</span>' +
          '<a href="mailto:global@qaleph.com">global@qaleph.com</a>' +
        '</div>' +
      '</div>' +
    '</aside>';

  const STORAGE_KEY = 'cg-sidebar-collapsed';

  function wireToggle() {
    const btn = document.getElementById('cg-nav-toggle');
    if (!btn) return;
    btn.addEventListener('click', () => {
      const colapsada = document.body.classList.toggle('cg-sidebar-collapsed');
      document.documentElement.classList.toggle('cg-sidebar-collapsed', colapsada);
      try { localStorage.setItem(STORAGE_KEY, colapsada ? '1' : '0'); } catch (_) {}
      btn.setAttribute('aria-expanded', colapsada ? 'false' : 'true');
    });
    btn.setAttribute('aria-expanded',
      document.body.classList.contains('cg-sidebar-collapsed') ? 'false' : 'true');
  }

  function filtrarPorPapel() {
    let aplicado = false;
    const aplicar = (sessao) => {
      if (aplicado || !sessao) return;
      aplicado = true;
      aplicarPapel(sessao);
    };
    document.addEventListener('cgt-sessao', ev => aplicar(ev.detail));
    if (window.CGT_GATE) {
      if (window.CGT_GATE.sessao) aplicar(window.CGT_GATE.sessao);
      else if (window.CGT_GATE.pronta) {
        window.CGT_GATE.pronta.then(aplicar).catch(() => {  });
      }
    }
  }

  function aplicarPapel(sessao) {
    const papeisAtivos = sessao.plataforma
      ? ['plataforma']
      : Array.from(new Set([].concat(
        Array.isArray(sessao.papeis) ? sessao.papeis : [],
        sessao.papel ? [sessao.papel] : []
      ).filter(Boolean)));
    GRUPOS.forEach(g => g.itens.forEach(i => {
      if (!i.papeis || sessao.plataforma || papeisAtivos.some(p => i.papeis.indexOf(p) >= 0)) return;
      document.querySelectorAll('.cg-nav-link[data-nav-key="' + i.key + '"]')
        .forEach(el => el.remove());
    }));
    const temPainel = sessao.plataforma
      || papeisAtivos.some(p => p !== 'beneficiario' && p !== 'responsavel_plano_acao');
    if (!temPainel) {
      if (papeisAtivos.indexOf('responsavel_plano_acao') >= 0) casaDoResponsavelPlano();
      else if (papeisAtivos.indexOf('beneficiario') >= 0) casaDoBeneficiario();
    }
    montarEscopo(sessao);
    montarSeletorDevPerfil(sessao);
    montarSeletorContexto(sessao);

    GRUPOS.forEach(g => {
      const temItem = g.itens.some(i =>
        document.querySelector('.cg-nav-link[data-nav-key="' + i.key + '"]')
      );
      if (!temItem) {
        document.querySelectorAll('.cg-nav-sep[data-grupo-sep="' + g.id + '"]')
          .forEach(el => el.remove());
      }
    });
  }

  function montarSeletorDevPerfil(sessao) {
    const host = document.getElementById('cgt-dev-perfil');
    const sel = document.getElementById('cgt-dev-perfil-sel');
    if (!host || !sel || !sessao || !sessao.simulacao_disponivel) return;

    const atual = sessao.plataforma ? 'plataforma' : (sessao.papel || 'plataforma');
    sel.value = atual;
    host.classList.toggle('simulando', Boolean(sessao.simulacao_ativa));
    host.title = sessao.simulacao_ativa
      ? t('Simulando o perfil "%{perfil}" em modo de desenvolvimento', { perfil: atual })
      : t('Alternar perfil de acesso para testes em desenvolvimento');
    host.hidden = false;

    if (sel.dataset.ligado === '1') return;
    sel.dataset.ligado = '1';
    sel.addEventListener('change', async () => {
      const alvo = sel.value;
      sel.disabled = true;
      try {
        const res = await fetch('/api/auth/dev-simular-papel', {
          method: 'POST',
          credentials: 'same-origin',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ papel: alvo, rede: REDE || 'demo' }),
        });
        if (!res.ok) {
          const err = await res.json().catch(() => ({}));
          throw new Error(err.detail || t('Falha ao alternar perfil.'));
        }
        const data = await res.json();
        localStorage.removeItem('cgt_token');
        localStorage.setItem('cgt_sessao_ativa', '1');
        localStorage.setItem('cgt_usuario', JSON.stringify(data.usuario));
        window.location.reload();
      } catch (e) {
        alert(e.message || t('Não foi possível alternar o perfil.'));
        sel.value = atual;
        sel.disabled = false;
      }
    });
  }

  const ROTULO_PAPEL = {
    comite_administrativo: 'Comitê Administrativo',
    comite_gestor: 'Comitê Gestor',
    coord_tema: 'Coordenação de Tema',
    representante_programa: 'Representante de Programa',
    responsavel_plano_acao: 'Responsável pelo Plano de Ação',
    beneficiario: 'Beneficiário',
  };

  // Seletor de contexto ativo (2.3): só aparece para quem acumula perfis na rede.
  async function montarSeletorContexto(sessao) {
    const host = document.getElementById('cgt-contexto');
    const sel = document.getElementById('cgt-contexto-sel');
    if (!host || !sel || !REDE || !sessao || sessao.plataforma) return;
    try {
      let ctxs = Array.isArray(sessao.contextos) ? sessao.contextos : null;
      let ativo = sessao.contexto_id || '';
      if (!ctxs) {
        const res = await fetch('/api/membros/' + encodeURIComponent(REDE) + '/contextos', {
          credentials: 'same-origin',
        });
        if (!res.ok) return;
        const dados = await res.json();
        ctxs = (dados && dados.contextos) || [];
        ativo = (dados && dados.ativo) || '';
      }
      if (ctxs.length < 2) {
        sessionStorage.removeItem(CHAVE_CONTEXTO);
        host.hidden = true;
        return;
      }
      sel.innerHTML = ctxs.map(c => {
        const extra = c.ies_origem ? ' · ' + c.ies_origem : '';
        return '<option value="' + esc(c.id) + '">' +
          esc(t(ROTULO_PAPEL[c.papel] || c.papel) + extra) + '</option>';
      }).join('');
      const guardado = sessionStorage.getItem(CHAVE_CONTEXTO);
      sel.value = (ativo && ctxs.some(c => c.id === ativo)) ? ativo : ctxs[0].id;
      if (guardado && guardado !== sel.value && ctxs.some(c => c.id === guardado)) {
        sel.value = guardado;
      }
      host.hidden = false;
      if (sel.dataset.ligado !== '1') {
        sel.dataset.ligado = '1';
        sel.addEventListener('change', () => {
          sessionStorage.setItem(CHAVE_CONTEXTO, sel.value);
          window.location.reload();
        });
      }
    } catch (e) {
      console.warn('[CGT] contexto ativo indisponível:', e);
    }
  }

  function montarEscopo(sessao) {
    const host = document.getElementById('cgt-escopo');
    const sel = document.getElementById('cgt-escopo-sel');
    if (!host || !sel) return;

    if (!window.CGT || !window.CGT.podeEscolherEscopo) {
      console.warn('[CGT] escopo: db.js ainda não carregou — seletor não montado.');
      return;
    }
    if (!window.CGT.podeEscolherEscopo(sessao)) return;

    const sigla = String(sessao.ies_origem || '').toUpperCase();

    sel.innerHTML =
      '<option value="ies">' + esc(t('Somente %{sigla}', { sigla: sigla })) + '</option>' +
      '<option value="rede">' + esc(t('Toda a rede')) + '</option>';
    sel.value = window.CGT.escopoLeitura();

    host.title = t('Recorte dos dados nesta tela. O contexto comum da rede — '
      + 'painel, plano de ação, temas e projetos — aparece inteiro nos dois.');

    sel.addEventListener('change', () => {
      window.CGT.definirEscopoLeitura(sel.value);
      window.location.reload();
    });
    host.hidden = false;
  }

  function casaDoBeneficiario() {
    const brand = document.querySelector('.cg-nav-brand');
    if (brand) {
      brand.setAttribute('href', BASE + 'meus-dados/');
      brand.setAttribute('aria-label', t('Ir para Meus dados'));
      const rotulo = brand.querySelector('span');
      const icone = brand.querySelector('i');
      if (rotulo) rotulo.textContent = t('Meus dados');
      if (icone) icone.className = 'fi fi-rr-user';
    }
    if (currentKey === 'painel') window.location.replace(BASE + 'meus-dados/');
  }

  function casaDoResponsavelPlano() {
    const brand = document.querySelector('.cg-nav-brand');
    if (brand) {
      brand.setAttribute('href', BASE + 'plano-acao/');
      brand.setAttribute('aria-label', t('Ir para Plano de Ação'));
      const rotulo = brand.querySelector('span');
      const icone = brand.querySelector('i');
      if (rotulo) rotulo.textContent = t('Plano de Ação');
      if (icone) icone.className = 'fi fi-rr-checkbox';
      brand.classList.toggle('active', currentKey === 'plano-acao');
    }
    if (currentKey === 'painel') window.location.replace(BASE + 'plano-acao/');
  }

  function identificarRede() {
    const host = document.getElementById('cgt-rede-id');
    if (!host || !window.CGT || !window.CGT.configRede) return;
    window.CGT.configRede().then(rede => {
      if (!rede) return;
      const sigla = rede.sigla || REDE;
      const nome = rede.nome && rede.nome !== sigla ? rede.nome : '';
      host.innerHTML = '<span class="cgt-rede-sigla">' + esc(sigla) + '</span>' +
        (nome ? '<span class="cgt-rede-nome">' + esc(nome) + '</span>' : '');

      if (/ · teste$/.test(document.title)) document.title = document.title.replace(/ · teste$/, ' · ' + (nome || sigla));
    }).catch(() => {  });
  }

  const esc = (v) => (window.CGT_I18N ? window.CGT_I18N.esc(v) : String(v || ''));

  function atualizarTema() {
    const btn = document.getElementById('cgt-tema');
    if (!btn) return;
    const escuro = document.documentElement.classList.contains('darkmode');
    const icone = btn.querySelector('i');
    const rotulo = btn.querySelector('span');
    if (icone) icone.className = 'fi ' + (escuro ? 'fi-rr-sun' : 'fi-rr-moon');
    if (rotulo) rotulo.textContent = escuro ? t('Modo claro') : t('Modo escuro');
    btn.title = escuro ? t('Mudar para o tema claro') : t('Mudar para o tema escuro');
    btn.removeAttribute('aria-label');
  }

  function wireTema() {
    const btn = document.getElementById('cgt-tema');
    if (!btn) return;
    atualizarTema();
    btn.addEventListener('click', () => {
      if (typeof window.toggleTheme === 'function') window.toggleTheme();
      else document.documentElement.classList.toggle('darkmode');
      atualizarTema();
    });
  }

  function iniciaisDe(nome) {
    if (!nome) return '?';
    const partes = String(nome).split(/[\s._@-]+/).filter(Boolean);
    return partes.slice(0, 2).map(s => (s[0] || '').toUpperCase()).join('') || '?';
  }

  function pintarAvatar(sessao) {
    const wrap = document.getElementById('cgt-avatar-wrap');
    if (!wrap || !sessao) return;

    const nome = sessao.nome || sessao.email || '';
    const btn = document.getElementById('cgt-avatar');
    const iniciais = document.getElementById('cgt-avatar-iniciais');
    const elNome = document.getElementById('cgt-avatar-nome');
    const elEmail = document.getElementById('cgt-avatar-email');

    if (iniciais) iniciais.textContent = iniciaisDe(nome);
    if (btn) btn.title = nome;
    if (elNome) elNome.textContent = nome;
    if (elEmail) elEmail.textContent = sessao.email || '';

    if (sessao.foto && btn && !btn.querySelector('img')) {
      const img = document.createElement('img');
      img.className = 'cgt-avatar-img';
      img.alt = '';
      img.referrerPolicy = 'no-referrer';
      img.addEventListener('error', () => img.remove());
      img.src = sessao.foto;
      btn.appendChild(img);
    }

    wrap.hidden = false;
    wrap.classList.remove('cgt-acao-pendente');
  }

  function wireAvatar() {
    const btn = document.getElementById('cgt-avatar');
    const menu = document.getElementById('cgt-avatar-menu');
    if (!btn || !menu) return;

    function fechar() {
      menu.classList.remove('show');
      btn.setAttribute('aria-expanded', 'false');
    }

    btn.addEventListener('click', (ev) => {
      ev.stopPropagation();
      const aberto = menu.classList.toggle('show');
      btn.setAttribute('aria-expanded', aberto ? 'true' : 'false');
    });
    document.addEventListener('click', (ev) => {
      if (menu.classList.contains('show') && !ev.target.closest('.cgt-avatar-wrap')) fechar();
    });
    document.addEventListener('keydown', (ev) => {
      if (ev.key === 'Escape' && menu.classList.contains('show')) { fechar(); btn.focus(); }
    });

    const sair = document.getElementById('cgt-avatar-sair');
    if (sair) {
      sair.addEventListener('click', () => {
        if (window.CGT_GATE && typeof window.CGT_GATE.sair === 'function') window.CGT_GATE.sair();
      });
    }

    document.addEventListener('cgt-sessao', ev => pintarAvatar(ev.detail));
    if (window.CGT_GATE) {
      if (window.CGT_GATE.sessao) pintarAvatar(window.CGT_GATE.sessao);
      else if (window.CGT_GATE.pronta) {
        window.CGT_GATE.pronta.then(s => pintarAvatar(s)).catch(() => {  });
      }
    }
  }

  const SINO_LIMITE = 20;

  let sinoAvisos = [];
  let sinoAberto = false;

  async function carregarAvisos(uid) {
    try {
      const res = await fetch(
        `/api/membros/${encodeURIComponent(REDE)}/notificacoes?uid=${encodeURIComponent(uid || '')}&limite=${SINO_LIMITE}`,
        { credentials: 'same-origin' }
      );
      if (!res.ok) return [];
      const dados = await res.json();
      return Array.isArray(dados) ? dados : [];
    } catch (e) {
      console.warn('[sino] falha ao buscar avisos da API:', e);
      return [];
    }
  }

  async function marcarLido(uid, id) {
    try {
      await fetch(
        `/api/membros/${encodeURIComponent(REDE)}/notificacoes/${encodeURIComponent(id)}/lida?uid=${encodeURIComponent(uid || '')}`,
        {
          method: 'PUT',
          credentials: 'same-origin',
        }
      );
    } catch (e) {
      console.warn('[sino] falha ao marcar aviso como lido:', e);
    }
  }

  function quandoTexto(ts) {
    if (!ts) return '';
    const d = ts.toDate ? ts.toDate() : new Date(ts);
    if (isNaN(d)) return '';
    const min = Math.floor((Date.now() - d.getTime()) / 60000);
    if (min < 1) return t('agora');
    if (min < 60) return t('há %{n} min', { n: min });
    if (min < 1440) return t('há %{n} h', { n: Math.floor(min / 60) });
    if (min < 10080) return t('há %{n} d', { n: Math.floor(min / 1440) });
    const idiomaAtivo = (window.CGT_I18N && window.CGT_I18N.idioma()) || 'pt-BR';
    return d.toLocaleDateString(idiomaAtivo);
  }

  function pintarSino() {
    const sn = window.CGT_SINO;
    if (sn && !sn.pronto) return;
    if (sn && (sn.etapa() === 1 || sn.etapa() === 2)) return;
    const naoLidos = sinoAvisos.filter(a => !a.lida).length;
    const cont = document.getElementById('cgt-sino-contador');
    if (cont) {
      cont.textContent = naoLidos > 9 ? '9+' : String(naoLidos);
      cont.hidden = naoLidos === 0;
    }
    const lista = document.getElementById('cgt-sino-lista');
    if (!lista) return;

    if (!sinoAvisos.length) {

      lista.innerHTML = '<p class="cgt-sino-vazio">' + esc(t('Nenhum aviso por aqui.')) + '</p>';
      return;
    }

    lista.innerHTML = sinoAvisos.map(a =>
      '<a class="cgt-sino-item' + (a.lida ? '' : ' nao-lido') + '"' +
        ' href="' + esc(a.link || '#') + '" data-id="' + esc(a.id) + '">' +
        '<span class="cgt-sino-titulo">' + esc(a.titulo || t('Aviso')) + '</span>' +
        '<span class="cgt-sino-msg">' + esc(a.mensagem || '') + '</span>' +
        '<span class="cgt-sino-quando">' + esc(quandoTexto(a.created_at)) + '</span>' +
      '</a>').join('');
  }

  function wireSino(sessao) {
    if (!sessao || !sessao.uid || !REDE) return;
    const wrap = document.getElementById('cgt-sino-wrap');
    const btn = document.getElementById('cgt-sino');
    const painel = document.getElementById('cgt-sino-painel');
    if (!wrap || !btn || !painel) return;

    wrap.hidden = false;
    wrap.classList.remove('cgt-acao-pendente');

    function fechar() {
      sinoAberto = false;
      painel.hidden = true;
      btn.setAttribute('aria-expanded', 'false');
    }

    btn.addEventListener('click', async (ev) => {
      ev.stopPropagation();
      const sn = window.CGT_SINO;
      if (sn && sn.pronto && (sn.etapa() === 1 || sn.etapa() === 2)) {
        fechar();
        sn.abrir();
        return;
      }
      if (sn && !sn.pronto) return;
      sinoAberto = !sinoAberto;
      painel.hidden = !sinoAberto;
      btn.setAttribute('aria-expanded', sinoAberto ? 'true' : 'false');
      if (!sinoAberto) return;

      try {
        sinoAvisos = await carregarAvisos(sessao.uid);
      } catch (e) {
        console.warn('[sino] nao foi possivel carregar os avisos', e);
        const lista = document.getElementById('cgt-sino-lista');
        if (lista) {
          lista.innerHTML = '<p class="cgt-sino-vazio">' + esc(t('Não foi possível carregar '
            + 'os avisos agora.')) + '</p>';
        }
        return;
      }
      pintarSino();
    });

    painel.addEventListener('click', (ev) => {
      const item = ev.target.closest('.cgt-sino-item');
      if (!item) return;
      const id = item.getAttribute('data-id');
      const aviso = sinoAvisos.find(a => a.id === id);
      if (aviso && !aviso.lida) {
        aviso.lida = true;
        item.classList.remove('nao-lido');
        marcarLido(sessao.uid, id).catch(e =>
          console.warn('[sino] nao foi possivel marcar como lido', e));
        pintarSino();
      }
    });

    document.addEventListener('click', (ev) => {
      if (sinoAberto && !wrap.contains(ev.target)) fechar();
    });
    document.addEventListener('keydown', (ev) => {
      if (ev.key === 'Escape' && sinoAberto) { fechar(); btn.focus(); }
    });

    document.addEventListener('cgt-sino-etapa', () => {
      if (window.CGT_SINO.etapa() === 3) pintarSino();
    });

    carregarAvisos(sessao.uid)
      .then(a => { sinoAvisos = a; pintarSino(); })
      .catch(e => console.warn('[sino] carga inicial falhou', e));
  }

  function insert() {
    document.body.classList.add('has-cg-sidebar');
    try {
      if (localStorage.getItem(STORAGE_KEY) === '1') {
        document.body.classList.add('cg-sidebar-collapsed');
      }
    } catch (_) {}

    document.body.insertAdjacentHTML('afterbegin', sidebarHTML);
    document.body.insertAdjacentHTML('afterbegin', topbarHTML(PAGINAS[currentKey]));
    // O <main> só aparece no DOMContentLoaded, que dispara depois de todos os scripts `defer`:
    // assim os controllers já injetaram abas e botões na topbar (que no mobile está no fluxo)
    // e o navegador não pinta um layout intermediário (tarefa 64). `load` é a rede de segurança.
    const revelar = () => document.body.classList.add('cg-nav-montada');
    document.addEventListener('DOMContentLoaded', revelar, { once: true });
    window.addEventListener('load', revelar, { once: true });
    if (document.readyState === 'complete') revelar();
    wireToggle();
    wireTema();
    wireAvatar();
    filtrarPorPapel();
    identificarRede();

    if (window.CGT_I18N) window.CGT_I18N.montarNosSlots();

    window.CGT_SINO = window.CGT_SINO || { pronto: false, etapa: function () { return 0; } };
    const carregarSino = () => {
      if (document.querySelector('script[src^="/assets/js/ui/sino-rede.js?v=f8bf2758"]')) return;
      const sc = document.createElement('script');
      sc.src = '/assets/js/ui/sino-rede.js?v=f8bf2758';
      sc.defer = true;
      sc.onerror = function () { window.CGT_SINO.pronto = true; window.CGT_SINO.etapa = function () { return 3; }; };
      document.head.appendChild(sc);
    };
    const ehPainel = currentKey === 'painel';
    const agendarSino = () => {
      if (ehPainel) { carregarSino(); return; }
      let disparado = false;
      const disparar = () => {
        if (disparado) return;
        disparado = true;
        if (typeof window.requestIdleCallback === 'function') {
          window.requestIdleCallback(carregarSino, { timeout: 2500 });
        } else {
          setTimeout(carregarSino, 100);
        }
      };
      document.addEventListener('cgt-pagina-pronta', disparar, { once: true });
      setTimeout(disparar, 4500);
    };
    if (document.readyState === 'complete') agendarSino();
    else window.addEventListener('load', agendarSino, { once: true });

    if (window.CGT_GATE && window.CGT_GATE.sessao) wireSino(window.CGT_GATE.sessao);
    else document.addEventListener('cgt-sessao', ev => wireSino(ev.detail), { once: true });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', insert);
  } else {
    insert();
  }
})();
