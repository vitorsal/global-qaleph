
(function () {
  'use strict';

  var PADRAO = 'pt-BR';
  var DISPONIVEIS = ['pt-BR', 'en', 'es', 'fr', 'zh'];
  var NOME = {
    'pt-BR': 'Português',
    en: 'English',
    es: 'Español',
    fr: 'Français',
    zh: '中文 (简体)',
  };
  var SIGLA = { 'pt-BR': 'PT', en: 'EN', es: 'ES', fr: 'FR', zh: '中文' };

  var BANDEIRA = {
    'pt-BR':
      '<svg class="qg-idioma-flag" viewBox="0 0 28 20" aria-hidden="true" focusable="false">'
      + '<rect width="28" height="20" fill="#009B3A"/>'
      + '<path d="M14 2.4 25.6 10 14 17.6 2.4 10Z" fill="#FEDF00"/>'
      + '<circle cx="14" cy="10" r="4.3" fill="#002776"/></svg>',
    en:
      '<svg class="qg-idioma-flag" viewBox="0 0 28 20" aria-hidden="true" focusable="false">'
      + '<rect width="28" height="20" fill="#012169"/>'
      + '<path d="M0 0 28 20M28 0 0 20" stroke="#fff" stroke-width="4.2"/>'
      + '<path d="M0 0 28 20M28 0 0 20" stroke="#C8102E" stroke-width="2.2"/>'
      + '<path d="M14 0v20M0 10h28" stroke="#fff" stroke-width="6.6"/>'
      + '<path d="M14 0v20M0 10h28" stroke="#C8102E" stroke-width="3.8"/></svg>',
    es:
      '<svg class="qg-idioma-flag" viewBox="0 0 28 20" aria-hidden="true" focusable="false">'
      + '<rect width="28" height="20" fill="#AA151B"/>'
      + '<rect y="5" width="28" height="10" fill="#F1BF00"/></svg>',
    fr:
      '<svg class="qg-idioma-flag" viewBox="0 0 28 20" aria-hidden="true" focusable="false">'
      + '<rect width="9.33" height="20" fill="#002395"/>'
      + '<rect x="9.33" width="9.34" height="20" fill="#fff"/>'
      + '<rect x="18.67" width="9.33" height="20" fill="#ED2939"/></svg>',
    zh:
      '<svg class="qg-idioma-flag" viewBox="0 0 28 20" aria-hidden="true" focusable="false">'
      + '<rect width="28" height="20" fill="#DE2910"/>'
      + '<path d="M5.5 3.2 6.3 5.7 8.9 5.7 6.8 7.2 7.6 9.7 5.5 8.2 3.4 9.7 4.2 7.2 2.1 5.7 4.7 5.7Z" fill="#FFDE00"/>'
      + '<circle cx="10.8" cy="2.6" r="0.85" fill="#FFDE00"/>'
      + '<circle cx="12.5" cy="4.4" r="0.85" fill="#FFDE00"/>'
      + '<circle cx="12.5" cy="7.0" r="0.85" fill="#FFDE00"/>'
      + '<circle cx="10.8" cy="8.8" r="0.85" fill="#FFDE00"/></svg>',
  };

  var CHAVE = 'cgt-idioma';

  var VERSAO = '2';

  function normalizar(v) {
    var p = String(v || '').toLowerCase().split(/[-_]/)[0];
    if (p === 'pt') return 'pt-BR';
    if (p === 'en') return 'en';
    if (p === 'es') return 'es';
    if (p === 'fr') return 'fr';
    if (p === 'zh' || p === 'cmn') return 'zh';
    return null;
  }

  function resolver() {
    try {
      var q = normalizar(new URLSearchParams(location.search).get('lang'));
      if (q) return { lang: q, fonte: 'url' };
    } catch (_) {  }

    try {
      var g = normalizar(localStorage.getItem(CHAVE));
      if (g) return { lang: g, fonte: 'guardado' };
    } catch (_) {  }

    var navs = navigator.languages || [navigator.language || ''];
    for (var i = 0; i < navs.length; i++) {
      var n = normalizar(navs[i]);
      if (n) return { lang: n, fonte: 'navegador' };
    }
    return { lang: PADRAO, fonte: 'padrao' };
  }

  var escolhido = resolver();
  var LANG = escolhido.lang;

  document.documentElement.lang = LANG;

  if (LANG !== PADRAO && document.readyState === 'loading') {
    document.write(
      '<script src="/assets/js/i18n/' + LANG + '.js?v=' + VERSAO + '"><\/script>'
    );
  }

  function dicionario() {
    return (window.CGT_DIC && window.CGT_DIC[LANG]) || null;
  }

  function esc(s) {
    return String(s === null || s === undefined ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;')
      .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function interpolar(molde, params) {
    if (!params) return molde;
    return molde.replace(/%\{(\w+)\}/g, function (todo, nome) {
      return Object.prototype.hasOwnProperty.call(params, nome)
        ? String(params[nome])
        : todo;
    });
  }

  function t(portugues, params) {
    var dic = dicionario();
    var texto = (dic && dic.texto && dic.texto[portugues]) || portugues;
    return interpolar(texto, params);
  }

  t.plural = function (n, um, muitos, params) {
    var p = Object.assign({ n: n }, params || {});
    return t(Number(n) === 1 ? um : muitos, p);
  };

  function CGT_ENUM(dominio, pt) {
    var dic = dicionario();
    var traduzido = (dic && dic.enum && dic.enum[dominio]) || null;
    var base = Object.assign(Object.create(null), pt || {});
    return traduzido ? Object.assign(base, traduzido) : base;
  }

  function aplicar(raiz) {
    if (LANG === PADRAO) return;
    var alvo = raiz || document;

    alvo.querySelectorAll('[data-t]').forEach(function (el) {
      var chave = el.getAttribute('data-t') || normalizarEspaco(el.textContent);
      if (chave) el.textContent = t(chave);
    });

    alvo.querySelectorAll('[data-t-html]').forEach(function (el) {
      var chave = el.getAttribute('data-t-html') || normalizarEspaco(el.innerHTML);
      if (!chave) return;
      var traduzido = t(chave);

      if (traduzido !== chave) el.innerHTML = traduzido;
    });

    alvo.querySelectorAll('[data-t-attr]').forEach(function (el) {
      (el.getAttribute('data-t-attr') || '').split('|').forEach(function (attr) {
        var nome = attr.trim();
        var atual = nome && el.getAttribute(nome);
        if (atual) el.setAttribute(nome, t(atual));
      });
    });
  }

  function normalizarEspaco(s) {
    return String(s || '').replace(/\s+/g, ' ').trim();
  }

  function traduzirCabecalho() {
    if (LANG === PADRAO) return;
    if (document.title) document.title = t(normalizarEspaco(document.title));
    [
      ['meta[name="description"]', 'content'],
      ['meta[property="og:title"]', 'content'],
      ['meta[property="og:description"]', 'content'],
    ].forEach(function (par) {
      var el = document.querySelector(par[0]);
      var v = el && el.getAttribute(par[1]);
      if (v) el.setAttribute(par[1], t(normalizarEspaco(v)));
    });
  }

  function travaJuridica() {
    var doc = document.querySelector('[data-doc-data]');
    if (!doc || LANG === PADRAO) return true;

    var aviso = document.getElementById('qg-aviso-traducao');
    var dic = dicionario();

    var qual = doc.getAttribute('data-doc') || '';
    var base = dic && dic._base && dic._base[qual];
    var atual = doc.getAttribute('data-doc-data');

    function dizer(frase) {
      if (!aviso) return;
      aviso.hidden = false;
      aviso.setAttribute('lang', LANG);
      aviso.textContent = frase;
    }

    if (!base) return true;

    if (base !== atual) {
      dizer(t('Esta tradução está desatualizada em relação ao texto '
        + 'em português, que foi revisado depois dela. Por segurança, a página é '
        + 'mostrada no original.'));
      return false;
    }

    dizer(t('Esta tradução é oferecida por conveniência. A versão em '
      + 'português é a única juridicamente vinculante; havendo divergência, '
      + 'prevalece o texto em português.'));
    return true;
  }

  function trocar(novo) {
    var lang = normalizar(novo);
    if (!lang || lang === LANG) return;

    if (temTrabalhoAberto() && !window.confirm(t(
      'Trocar de idioma recarrega a página, e o que você digitou e ainda não '
      + 'salvou será perdido. Continuar?'))) return;

    try { localStorage.setItem(CHAVE, lang); } catch (_) {  }

    try { if (window.speechSynthesis) window.speechSynthesis.cancel(); } catch (_) {}

    try {
      var u = new URL(location.href);
      if (u.searchParams.has('lang')) {
        u.searchParams.set('lang', lang);
        location.replace(u.toString());
        return;
      }
    } catch (_) {  }

    location.reload();
  }

  function temTrabalhoAberto() {
    var campos = document.querySelectorAll(
      'form input:not([type=hidden]), form select, form textarea'
    );
    for (var i = 0; i < campos.length; i++) {
      var c = campos[i];
      if (c.offsetParent === null) continue;
      if (c.type === 'checkbox' || c.type === 'radio') {
        if (c.checked !== c.defaultChecked) return true;
      } else if (String(c.value || '').trim() && c.value !== c.defaultValue) {
        return true;
      }
    }
    return false;
  }

  function injetarEstilo() {
    if (document.getElementById('qg-i18n-css')) return;
    var st = document.createElement('style');
    st.id = 'qg-i18n-css';
    st.textContent = [
      '.qg-idioma-wrap{position:relative;display:inline-block}',
      '.qg-idioma-btn{display:inline-flex;align-items:center;justify-content:center;',

      'gap:7px;',
      'min-width:34px;height:34px;padding:0 8px;cursor:pointer;',
      'font-family:var(--font-main);font-weight:600;font-size:var(--fs-sm);line-height:1;',
      'letter-spacing:.04em;color:var(--color-primary-text,#fff);',

      'background:var(--color-primary,var(--doc-selo,#2E7D32));border:1px solid transparent;',
      'border-radius:var(--radius-pill,999px)}',
      '.qg-idioma-btn:focus-visible{outline:2px solid var(--color-accent,#CCB87A);outline-offset:2px}',
      '.qg-idioma-menu{position:absolute;top:calc(100% + 8px);right:0;z-index:60;',
      'min-width:170px;padding:6px;display:none;',
      'font-family:var(--font-main);',
      'background:var(--color-surface,#fff);border:1px solid var(--color-border,#dcdcdc);',
      'border-radius:var(--radius-md,8px);box-shadow:var(--shadow-card,0 6px 20px rgba(0,0,0,.14))}',
      '.qg-idioma-menu.show{display:block}',

      '.qg-idioma-flag{width:18px;height:13px;flex:0 0 auto;border-radius:2px;',
      'box-shadow:0 0 0 1px rgba(0,0,0,.18);display:inline-block;vertical-align:middle}',
      '.qg-idioma-item{display:flex;align-items:center;gap:9px;width:100%;padding:8px 10px;',
      'cursor:pointer;font-family:inherit;font-weight:400;font-size:var(--fs-body);line-height:1.3;text-align:left;',
      'color:var(--color-text,#1a1a1a);',
      'background:none;border:0;border-radius:var(--radius-xs,4px)}',
      '.qg-idioma-item:hover{background:var(--color-surface-alt,#f2f2f2)}',
      '.qg-idioma-item:focus-visible{outline:2px solid var(--color-accent,#CCB87A);outline-offset:-2px}',
      '.qg-idioma-item[aria-checked="true"]{font-weight:600;color:var(--color-primary,#2E7D32)}',

      '.qg-idioma-nome{flex:1 1 auto}',
      '.qg-idioma-item[aria-checked="true"]::after{content:"\\2713";font-weight:700}',

      '.qg-idioma-wrap--esquerda .qg-idioma-menu{left:0;right:auto}',

      '.qg-idioma-wrap--rodape{display:block}',
      '.qg-idioma-wrap--rodape .qg-idioma-menu{top:auto;bottom:calc(100% + 8px);left:0;right:auto}',
      '.qg-idioma-wrap--rodape .qg-idioma-btn{width:100%;border-radius:var(--radius-xs,4px)}',
      'html.darkmode .qg-idioma-menu{background:var(--color-surface,#2A2A2E);',
      'border-color:var(--color-border,#3E3E42)}',

      '@media print{.qg-idioma-wrap{display:none}}',
    ].join('');
    (document.head || document.documentElement).appendChild(st);
  }

  function montarSeletor(host, variante) {
    if (!host || host.querySelector('.qg-idioma-wrap')) return null;
    injetarEstilo();

    var wrap = document.createElement('div');

    var mod = String(variante || '').toLowerCase().replace(/[^a-z-]/g, '');
    wrap.className = 'qg-idioma-wrap' + (mod ? ' qg-idioma-wrap--' + mod : '');

    var btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'qg-idioma-btn';
    btn.id = 'qg-idioma-btn';
    btn.setAttribute('aria-haspopup', 'menu');
    btn.setAttribute('aria-expanded', 'false');

    btn.setAttribute('aria-label',
      t('Idioma: %{idioma}. Escolher outro idioma', { idioma: NOME[LANG] }));

    btn.innerHTML = BANDEIRA[LANG]
      + '<span class="qg-idioma-sigla" aria-hidden="true">' + SIGLA[LANG] + '</span>';

    var menu = document.createElement('div');
    menu.className = 'qg-idioma-menu';
    menu.setAttribute('role', 'menu');
    menu.setAttribute('aria-label', t('Idioma da interface'));

    var itens = DISPONIVEIS.map(function (lang) {
      var it = document.createElement('button');
      it.type = 'button';
      it.className = 'qg-idioma-item';
      it.setAttribute('role', 'menuitemradio');
      it.setAttribute('aria-checked', lang === LANG ? 'true' : 'false');
      it.setAttribute('data-lang', lang);

      it.setAttribute('lang', lang);

      it.innerHTML = BANDEIRA[lang]
        + '<span class="qg-idioma-nome">' + esc(NOME[lang]) + '</span>';
      it.addEventListener('click', function () { trocar(lang); });
      menu.appendChild(it);
      return it;
    });

    function abrir(sim) {
      menu.classList.toggle('show', sim);
      btn.setAttribute('aria-expanded', sim ? 'true' : 'false');
      if (sim) (itens.find(function (i) {
        return i.getAttribute('aria-checked') === 'true';
      }) || itens[0]).focus();
    }

    btn.addEventListener('click', function (ev) {
      ev.stopPropagation();
      abrir(!menu.classList.contains('show'));
    });

    wrap.addEventListener('keydown', function (ev) {
      if (ev.key === 'Escape') { abrir(false); btn.focus(); return; }
      if (ev.key !== 'ArrowDown' && ev.key !== 'ArrowUp') return;
      var i = itens.indexOf(document.activeElement);
      if (i === -1) return;
      ev.preventDefault();
      itens[(i + (ev.key === 'ArrowDown' ? 1 : itens.length - 1)) % itens.length].focus();
    });

    document.addEventListener('click', function () { abrir(false); });
    menu.addEventListener('click', function (ev) { ev.stopPropagation(); });

    wrap.appendChild(btn);
    wrap.appendChild(menu);
    host.appendChild(wrap);
    return wrap;
  }

  function montarNosSlots() {
    document.querySelectorAll('[data-qg-idioma]').forEach(function (slot) {
      montarSeletor(slot, slot.getAttribute('data-qg-idioma') || '');
    });
  }

  window.CGT_I18N = {
    idioma: function () { return LANG; },
    fonte: escolhido.fonte,
    padrao: PADRAO,
    disponiveis: DISPONIVEIS.slice(),
    nome: NOME,
    t: t,
    esc: esc,
    trocar: trocar,
    aplicar: aplicar,
    montarSeletor: montarSeletor,
    montarNosSlots: montarNosSlots,
  };

  window.CGT_T = t;
  window.CGT_ENUM = CGT_ENUM;

  function iniciar() {
    montarNosSlots();
    if (!travaJuridica()) return;
    traduzirCabecalho();
    aplicar(document);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', iniciar);
  } else {
    iniciar();
  }
})();
