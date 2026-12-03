(function () {
  'use strict';

  const CGT = () => window.CGT;
  const tr = (s, p) => (window.CGT_T ? window.CGT_T(s, p) : s);
  const esc = s => window.CGT.esc(s);
  const REDE = (window.CGT_ROTAS && window.CGT_ROTAS.rede()) || '';
  const BASE = (window.CGT_ROTAS && window.CGT_ROTAS.base()) || '/redes/';
  const NO_PAINEL = location.pathname.indexOf(BASE + 'painel') === 0;

  const PEND_REUSA = { convenios: 'convenios', riscos: 'riscos', producao_cientifica: 'pubs' };
  const DIM_FIXAS = ['mobilidade', 'curriculo_internacional', 'comunicacao'];

  const estado = { pronto: false, falhou: false, passos: [], pend: [], incertas: [], totalDims: 0 };

  function emitir() {
    document.dispatchEvent(new CustomEvent('cgt-sino-etapa', { detail: API.etapa() }));
  }

  function carregarScript(src) {
    return new Promise(res => {
      const s = document.createElement('script');
      s.src = src; s.onload = () => res(true); s.onerror = () => res(false);
      document.head.appendChild(s);
    });
  }
  function carregarCss(href) {
    if (document.querySelector('link[href^="' + href + '"]')) return;
    const l = document.createElement('link');
    l.rel = 'stylesheet'; l.href = href; document.head.appendChild(l);
  }

  async function dependencias() {
    for (let i = 0; i < 100 && !(window.CGT && window.CGT.carregar); i++) {
      await new Promise(r => setTimeout(r, 100));
    }
    if (!(window.CGT && window.CGT.carregar)) throw new Error('db.js indisponível');
    if (!window.CGT_DIMENSOES) await carregarScript('/assets/js/dados/dimensoes-taxonomia.js?v=f8bf2758');
    if (!window.CGT_DIMENSOES) throw new Error('taxonomia indisponível');
  }

  const dimensoes = () => window.CGT_DIMENSOES || [];

  async function buscar() {
    const { carregar } = CGT();
    const seguro = c => carregar(c).catch(() => []);
    const colecoes = [...new Set(dimensoes().flatMap(d => (d.blocos || []).map(b => b.colecao)))]
      .filter(c => !PEND_REUSA[c] && !DIM_FIXAS.includes(c));

    const [orcamento, temas, planos, convenios, resumo, ies, riscos, termos, reunioes,
      mobilidade, curriculo, comunicacao, listasDim] = await Promise.all([
      seguro('orcamento'), seguro('temas'), seguro('planos'), seguro('convenios'),
      fetch('/api/producoes/' + encodeURIComponent(REDE) + '/resumo-painel', {
        credentials: 'same-origin',
      }).then(r => (r.ok ? r.json() : null)).catch(() => null),
      seguro('diagnostico'), seguro('riscos'), seguro('termos'), seguro('reunioes'),
      seguro('mobilidade'), seguro('curriculo_internacional'), seguro('comunicacao'),
      Promise.all(colecoes.map(seguro)),
    ]);

    const pubs = resumo && resumo.detectadas !== undefined
      ? (resumo.detectadas > 0 ? [{ id: 'resumo' }] : [])
      : (Array.isArray(resumo) ? resumo : []);

    const porTema = {};
    (planos || []).forEach(a => { if (a && a.tema) (porTema[a.tema] = porTema[a.tema] || []).push(a); });
    (temas || []).forEach(t => { if (t) t.planos = porTema[t.nome] || []; });

    const base = { convenios, riscos, pubs };
    const dimDocs = {};
    colecoes.forEach((c, i) => { dimDocs[c] = listasDim[i] || []; });
    Object.keys(PEND_REUSA).forEach(c => { dimDocs[c] = base[PEND_REUSA[c]] || []; });
    dimDocs.mobilidade = mobilidade;
    dimDocs.curriculo_internacional = curriculo;
    dimDocs.comunicacao = comunicacao;

    return { orcamento, temas, ies, termos, reunioes, dimDocs };
  }

  const CAMPOS_PLANO_GOV = [
    'organograma_deliberativo', 'politica_distribuicao_recursos', 'contrapartidas_institucionais',
    'diretrizes_inclusao_assimetrias', 'plano_comunicacao_difusao', 'gestao_riscos_mitigacao',
    'compartilhamento_conhecimento_sociedade', 'compartilhamento_praticas_gestao',
    'justificativa_composicao_rede', 'responsabilidades_comite_gestor',
    'responsabilidades_comite_administrativo', 'responsabilidades_coordenadores_tema',
    'controle_monitoramento', 'arquivo_id',
  ];

  function filtrarRegistrosValidos(colecao, docs) {
    const lista = Array.isArray(docs) ? docs : [];
    if (colecao === 'governanca' || colecao === 'plano_governanca_rede') {
      return lista.filter(x => x && CAMPOS_PLANO_GOV.some(k => {
        const v = x[k];
        return v != null && String(v).trim() !== '';
      }));
    }
    if (colecao === 'comunicacao_ppgs') {
      return lista.filter(x => x && (
        x.traduzido === true
        || Boolean(x.link && String(x.link).trim())
        || (Array.isArray(x.idiomas) && x.idiomas.length > 0)
        || (x.situacao_pagina && !['nao_possui', 'sem_versao_estrangeira', 'pendente'].includes(String(x.situacao_pagina).toLowerCase()))
      ));
    }
    return lista;
  }

  function passosDe(d) {
    const temTermo = (d.termos || []).some(
      t => t && (
        t.tipo === 'outorga_rede'
        || t.tipo === 'outorga_comite_gestor'
        || String(t.tipo || '').indexOf('adesao_coordenadora') === 0
      ) && t.data_assinatura);
    const ata = (d.reunioes || []).find(
      r => r && (r.primeira_reuniao || (
        (!r.tipo_reuniao || r.tipo_reuniao === 'ordinaria' || r.tipo_reuniao === 'extraordinaria')
        && (!r.instancia || r.instancia === 'comite_gestor')
      )));
    const comPlano = (d.temas || []).filter(t => t && (t.planos || []).length).length;
    return [
      { rot: tr('Registrar o Termo de Outorga da Rede assinado'),
        feito: temTermo, href: BASE + 'estrutura/?aba=3' },
      { rot: tr('Enviar a ata da primeira reunião do Comitê Gestor'),
        feito: !!(ata && (ata.data_envio_capes || ata.arquivo_ata || ata.arquivo_id || ata.data || (Array.isArray(ata.anexos) && ata.anexos.length > 0))), href: BASE + 'estrutura/?aba=3' },
      { rot: tr('Cadastrar as IES participantes'),
        feito: (d.ies || []).length > 0, href: BASE + 'estrutura/' },
      { rot: tr('Cadastrar os temas estratégicos'),
        feito: (d.temas || []).length > 0, href: BASE + 'estrutura/' },
      { rot: tr('Lançar as linhas orçamentárias'),
        feito: (d.orcamento || []).length > 0, href: BASE + 'orcamento/' },
      { rot: tr('Escrever as ações dos temas'),
        feito: (d.temas || []).length > 0 && comPlano === (d.temas || []).length,
        href: BASE + 'plano-acao/' },
    ];
  }

  function pendenciasDe(d) {
    return dimensoes().map(dim => {
      const blocos = (dim.blocos || []).map(b => {
        const todos = filtrarRegistrosValidos(b.colecao, d.dimDocs[b.colecao] || []);
        const docs = b.filtro && window.CGT_BLOCO_CASA
          ? todos.filter(x => window.CGT_BLOCO_CASA(x, b.filtro)) : todos;
        return { titulo: tr(b.titulo || b.colecao), vazio: docs.length === 0,
                 incerto: !!(CGT().motivoDe && CGT().motivoDe(b.colecao)) };
      });
      const faltando = blocos.filter(b => b.vazio && !b.incerto);
      return { dim, total: blocos.length, faltando,
               incertos: blocos.filter(b => b.incerto).length,
               inteira: blocos.length > 0 && faltando.length === blocos.length };
    });
  }

  /* ---------- modais ---------- */
  function garantirDialogos() {
    if (document.getElementById('pn-roteiro')) return;
    carregarCss('/assets/css/sino-rede.css?v=f8bf2758');
    document.body.insertAdjacentHTML('beforeend',
      '<dialog class="pn-roteiro" id="pn-roteiro" aria-labelledby="pn-rot-tit">' +
        '<div class="pn-rot-head"><div>' +
          '<h2 class="pn-rot-tit" id="pn-rot-tit">' + esc(tr('Primeiros passos da Rede')) + '</h2>' +
          '<p class="pn-rot-sub" id="pn-rot-sub"></p></div>' +
          '<button type="button" class="pn-pend-modal-close" data-rot-fechar aria-label="' + esc(tr('Fechar')) + '"><i class="fi fi-rr-cross" aria-hidden="true"></i></button></div>' +
        '<ol class="pn-rot-passos" id="pn-rot-passos"></ol>' +
        '<div class="pn-rot-foot">' +
          '<button type="button" class="pn-rot-sair" id="pn-rot-sair">' + esc(tr('Não mostrar novamente')) + '</button>' +
          '<button type="button" class="pn-pend-modal-btn" data-rot-fechar>' + esc(tr('Fechar')) + '</button></div>' +
      '</dialog>' +
      '<dialog class="pn-pend-modal" id="pn-pend-modal" aria-labelledby="pn-pend-modal-tit">' +
        '<div class="pn-pend-modal-head"><div class="pn-pend-modal-tit-wrap">' +
          '<h2 id="pn-pend-modal-tit">' + esc(tr('Pendências de cadastro')) + '</h2>' +
          '<span class="pn-pend-modal-sub" id="pn-pend-resumo"></span></div>' +
          '<button type="button" class="pn-pend-modal-close" data-pend-fechar aria-label="' + esc(tr('Fechar modal')) + '"><i class="fi fi-rr-cross" aria-hidden="true"></i></button></div>' +
        '<div class="pn-pend-modal-body" id="pn-pendencias"></div>' +
        '<div class="pn-pend-modal-foot"><button type="button" class="pn-pend-modal-btn" data-pend-fechar>' + esc(tr('Fechar')) + '</button></div>' +
      '</dialog>');

    const rot = document.getElementById('pn-roteiro');
    const pend = document.getElementById('pn-pend-modal');
    rot.querySelectorAll('[data-rot-fechar]').forEach(b => b.addEventListener('click', () => fechar(rot)));
    pend.querySelectorAll('[data-pend-fechar]').forEach(b => b.addEventListener('click', () => fechar(pend)));
    [rot, pend].forEach(dl => window.CGT.ligarFechamentoDialog(dl, fechar));
    document.getElementById('pn-rot-sair').addEventListener('click', () => {
      dispensar(true); fechar(rot);
    });
    rot.addEventListener('close', () => { pintarRoteiro(); });
  }

  function abrir(dl) {
    if (!dl || dl.open) return;
    window.CGT.abrirDialog(dl);
  }
  function fechar(dl) {
    if (!dl || !dl.open) return;
    window.CGT.fecharDialog(dl);
  }

  const chaveDisp = () => 'cgt-roteiro-fora:' + REDE;
  function dispensado() { try { return localStorage.getItem(chaveDisp()) === '1'; } catch (e) { return false; } }
  function dispensar(v) {
    try { v ? localStorage.setItem(chaveDisp(), '1') : localStorage.removeItem(chaveDisp()); } catch (e) {}
  }

  function pintarRoteiro() {
    const lista = document.getElementById('pn-rot-passos');
    const sub = document.getElementById('pn-rot-sub');
    if (!lista || !sub) return;
    const passos = estado.passos;
    const feitos = passos.filter(p => p.feito).length;
    sub.textContent = tr('%{feitos} de %{total} passos concluídos', { feitos: feitos, total: passos.length });
    let jaMarcou = false;
    lista.innerHTML = passos.map((p, i) => {
      let classe = 'pn-rot-passo';
      let marca = esc(String(i + 1));
      if (p.feito) { classe += ' pn-rot-feito'; marca = '<i class="fi fi-rr-check" aria-hidden="true"></i>'; }
      else if (!jaMarcou) { classe += ' pn-rot-agora'; jaMarcou = true; }
      return '<li class="' + classe + '"><span class="pn-rot-marca" aria-hidden="true">' + marca + '</span>' +
        '<span class="pn-rot-rot">' + (p.feito ? '<span class="sr-only">' + esc(tr('Concluído:')) + ' </span>' : '') + esc(p.rot) + '</span>' +
        (p.feito ? '<span></span>' : '<a class="pn-rot-ir" href="' + esc(p.href) + '">' + esc(tr('Ir')) + '</a>') + '</li>';
    }).join('');
  }

  function pintarPendencias() {
    const host = document.getElementById('pn-pendencias');
    const resumo = document.getElementById('pn-pend-resumo');
    if (!host) return;
    const pend = estado.pend, inc = estado.incertas, total = estado.totalDims;
    const dimsStr = inc.map(p => 'D' + esc(String(p.dim.num))).join(', ');
    const aviso = inc.length
      ? '<p class="pn-pend-ok pn-pend-erro"><i class="fi fi-rr-info" aria-hidden="true"></i>' +
        (inc.length === 1
          ? tr('A dimensão %{dims} tem bloco que não pôde ser lido — pode ser o alcance do seu papel ou a conexão. Pode haver mais cadastro faltando do que o que está acima.', { dims: dimsStr })
          : tr('As dimensões %{dims} têm blocos que não puderam ser lidos — pode ser o alcance do seu papel ou a conexão. Pode haver mais cadastro faltando do que o que está acima.', { dims: dimsStr })) +
        '</p>'
      : '';
    if (resumo) resumo.textContent = pend.length
      ? tr('%{n} de %{total} dimensões com cadastro pendente', { n: pend.length, total: total })
      : tr('as %{total} dimensões têm registro', { total: total });
    if (!pend.length) {
      host.innerHTML = '<p class="pn-pend-ok"><i class="fi fi-rr-check-circle" aria-hidden="true"></i>' +
        esc(tr('Nenhuma pendência de cadastro entre as dimensões.')) + '</p>' + aviso;
      return;
    }
    host.innerHTML = '<div class="pn-pend-grid">' + pend.map(p =>
      '<a class="pn-pend-card' + (p.inteira ? ' pn-pend-inteira' : '') + '" href="' + esc(BASE) +
        'dimensoes/' + esc(p.dim.slug) + '/"><div class="pn-pend-card-head">' +
        '<span class="pn-pend-num">D' + esc(String(p.dim.num)) + '</span>' +
        '<span class="pn-pend-nome">' + esc(tr(p.dim.nome)) + '</span>' +
        '<span class="pn-pend-frac">' + p.faltando.length + '/' + p.total + '</span></div>' +
        '<ul class="pn-pend-itens">' + p.faltando.map(b => '<li>' + esc(b.titulo) + '</li>').join('') + '</ul>' +
        '<span class="pn-pend-ir">' + esc(p.inteira ? tr('Sem registros nesta dimensão') : tr('Cadastrar itens pendentes')) +
        ' →</span></a>').join('') + '</div>' + aviso;
  }

  /* ---------- API ---------- */
  const API = {
    pronto: false,
    // 0 = ainda calculando/indisponível (nav usa só os avisos), 1, 2 ou 3
    etapa() {
      if (!estado.pronto || estado.falhou) return estado.falhou ? 3 : 0;
      if (estado.passos.some(p => !p.feito)) return 1;
      if (estado.pend.length) return 2;
      return 3;
    },
    contador() {
      const e = API.etapa();
      if (e === 1) return estado.passos.filter(p => !p.feito).length;
      if (e === 2) return estado.pend.length;
      return 0;
    },
    passos() { return estado.passos.slice(); },
    abrir() {
      const e = API.etapa();
      if (e === 1) { garantirDialogos(); pintarRoteiro(); abrir(document.getElementById('pn-roteiro')); return true; }
      if (e === 2) { garantirDialogos(); pintarPendencias(); abrir(document.getElementById('pn-pend-modal')); return true; }
      return false;
    },
    abrirImplantacao() {
      if (!estado.pronto) return;
      garantirDialogos(); pintarRoteiro(); abrir(document.getElementById('pn-roteiro'));
    },
  };
  window.CGT_SINO = Object.assign(window.CGT_SINO || {}, API);

  function pintarBadge() {
    const cont = document.getElementById('cgt-sino-contador');
    const btn = document.getElementById('cgt-sino');
    const e = API.etapa();
    if (e !== 1 && e !== 2) return; // estágio 3: nav.js pinta os avisos
    const n = API.contador();
    if (cont) { cont.textContent = String(n); cont.hidden = n === 0; }
    if (btn) {
      const label = e === 1
        ? (n === 1
            ? tr('Primeiros passos da Rede (%{n} passo pendente)', { n: n })
            : tr('Primeiros passos da Rede (%{n} passos pendentes)', { n: n }))
        : (n === 1
            ? tr('Pendências de cadastro (%{n} dimensão pendente)', { n: n })
            : tr('Pendências de cadastro (%{n} dimensões pendentes)', { n: n }));
      btn.title = label; btn.setAttribute('aria-label', label);
    }
  }

  async function autoAbrir() {
    if (!NO_PAINEL) return;
    // Só abre depois que o gate liberar uma sessão válida (rede existente e
    // usuário autenticado); caso contrário o modal cobriria o aviso do gate.
    try {
      if (window.CGT_GATE && window.CGT_GATE.pronta) await window.CGT_GATE.pronta;
    } catch (_) { return; }
    if (!(window.CGT_GATE && window.CGT_GATE.sessao)) return;
    const e = API.etapa();
    if (e === 1 && !dispensado() && !window.__cgtRoteiroAuto) {
      window.__cgtRoteiroAuto = true; API.abrir();
    } else if (e === 2) {
      try {
        if (sessionStorage.getItem('hasSeenPendenciasModal') === 'true') return;
        const s = window.CGT_GATE && window.CGT_GATE.sessao;
        const papel = String((s && (s.papel || s.role)) || '').toLowerCase();
        const ok = s && (s.plataforma === true || s.is_admin === true || s.admin === true ||
          ['comite_gestor', 'comite_administrativo', 'admin', 'administrador'].includes(papel));
        if (!ok) return;
        sessionStorage.setItem('hasSeenPendenciasModal', 'true');
      } catch (_) { return; }
      API.abrir();
    }
  }

  async function _atualizar() {
    try {
      if (window.CGT_GATE && window.CGT_GATE.pronta) {
        const sessao = await window.CGT_GATE.pronta;
        if (!sessao && !window.CGT_GATE.sessao) {
          estado.falhou = false;
          estado.pronto = true; API.pronto = true; window.CGT_SINO.pronto = true;
          pintarBadge();
          emitir();
          return;
        }
      }
      await dependencias();
      const d = await buscar();
      const ilegivel = ['termos', 'reunioes', 'diagnostico', 'temas', 'orcamento', 'planos']
        .some(c => CGT().motivoDe && CGT().motivoDe(c));
      if (ilegivel) throw new Error('coleção de implantação ilegível para este papel');
      estado.passos = passosDe(d);
      const todas = pendenciasDe(d);
      estado.totalDims = dimensoes().length;
      estado.pend = todas.filter(p => p.faltando.length > 0);
      estado.incertas = todas.filter(p => p.incertos > 0);
      estado.falhou = false;
    } catch (e) {
      console.warn('[sino] falha ao calcular implantação/pendências:', e);
      estado.falhou = true;
    }
    estado.pronto = true; API.pronto = true; window.CGT_SINO.pronto = true;
    if (document.getElementById('pn-roteiro')) { pintarRoteiro(); pintarPendencias(); }
    pintarBadge();
    emitir();
    autoAbrir();
  }
  // Voo único (tarefa 68): a carga inicial e o evento `cgt-sessao` disparavam duas buscas
  // completas em paralelo. Pedidos que chegam durante uma execução viram uma única repetição
  // ao final (ex.: um cadastro salvo enquanto o sino ainda calculava).
  let _emAndamento = null;
  let _repetir = false;
  function atualizar() {
    if (_emAndamento) { _repetir = true; return _emAndamento; }
    _emAndamento = (async () => {
      do { _repetir = false; await _atualizar(); } while (_repetir);
    })().finally(() => { _emAndamento = null; });
    return _emAndamento;
  }
  API.atualizar = window.CGT_SINO.atualizar = atualizar;

  // A 1ª carga (todas as coleções de todas as dimensões) disputa a rede com as chamadas de que a
  // página precisa para pintar. Fora do painel, onde o roteiro de implantação é o conteúdo
  // principal, ela espera o `load` e um momento ocioso.
  let _iniciado = false;
  function iniciar() {
    if (_iniciado) return;
    _iniciado = true;
    atualizar();
  }
  function iniciarSemDisputar() {
    if (document.getElementById('pn-roteiro')) { iniciar(); return; }
    const quandoOcioso = () => (window.requestIdleCallback
      ? window.requestIdleCallback(iniciar, { timeout: 3000 })
      : setTimeout(iniciar, 300));
    if (document.readyState === 'complete') quandoOcioso();
    else window.addEventListener('load', quandoOcioso, { once: true });
  }

  document.addEventListener('cgt-sessao', () => {
    if (window.CGT_GATE && window.CGT_GATE.sessao && _iniciado && !_emAndamento
        && estado.passos.length === 0) {
      atualizar();
    }
  });

  iniciarSemDisputar();
})();
