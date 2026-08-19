/**
 * i18n.js — o idioma da interface: português, inglês, espanhol.
 *
 * Carregado no `<head>` SEM `defer`, no mesmo lugar e pelo mesmo motivo que o
 * `theme.js` e o `acessibilidade.js`: precisa valer antes da primeira pintura.
 * Aqui vale para `<html lang>`, que é por onde o leitor de tela escolhe a voz —
 * declarar `pt-BR` numa página em inglês faz o leitor pronunciar inglês com
 * fonética portuguesa, que é pior do que não traduzir.
 *
 * TRÊS DECISÕES, DAS QUAIS O RESTO DECORRE
 *
 * 1. O PORTUGUÊS MORA NO CÓDIGO. Não existe `pt-BR.js`. O dicionário só tem
 *    `en` e `es`, e `t()` recebe a frase em português como argumento:
 *
 *        t('Riscos abertos')
 *
 *    Isso corta metade do trabalho de tradução, mantém o código legível como
 *    prosa — que é como este projeto escreve —, e faz a falta de uma chave
 *    degradar para o português correto, nunca para uma chave crua na tela. É o
 *    mesmo princípio do `|| k` do `papelLabel` em `db.js`.
 *
 * 2. TROCAR DE IDIOMA RECARREGA A PÁGINA. O sistema não tem roteamento no
 *    cliente: cada item da barra lateral é um link de verdade, e quem navega já
 *    recarrega. Com o reload, `t()` é síncrona e pura, os trinta mapas
 *    `const *_LABEL` não precisam virar funções, e nenhuma das 199 atribuições
 *    de `innerHTML` precisa ser refeita ao trocar. Sem ele, metade da tela
 *    ficaria num idioma e metade no outro até o próximo render.
 *
 * 3. O IDIOMA VIVE EM `?lang=`, NÃO EM `/en/`. O primeiro segmento da URL é o
 *    slug da rede — `global.qaleph.com/{rede}/{modulo}` —, e `rotas.js` aceita
 *    `en` como nome de rede válido. Um prefixo de caminho seria lido como
 *    inquilino chamado "en". A query atravessa todos os rewrites do Hosting,
 *    não colide com o `?rede=` que `rotas.js` já lê, e serve de destino para o
 *    `hreflang`.
 *
 * O CUSTO PARA QUEM LÊ EM PORTUGUÊS É ZERO: nenhum dicionário é buscado,
 * nenhum nó é escondido, nenhuma varredura acontece. Só o caminho traduzido
 * paga alguma coisa.
 */
(function () {
  'use strict';

  var PADRAO = 'pt-BR';
  var DISPONIVEIS = ['pt-BR', 'en', 'es'];
  var NOME = { 'pt-BR': 'Português', en: 'English', es: 'Español' };
  var SIGLA = { 'pt-BR': 'PT', en: 'EN', es: 'ES' };

  /**
   * As bandeiras, desenhadas aqui.
   *
   * SVG embutido, e não emoji: o Windows não tem bandeira. O Segoe UI Emoji
   * omite de propósito os pares de indicador regional, então `🇧🇷` sai como as
   * letras "BR" — e a maior parte de quem usa este sistema está no Windows.
   * Também não é imagem: seriam três requisições e um caminho a manter, para
   * três desenhos que cabem em uma linha cada.
   *
   * O `viewBox` recorta sozinho o que passa da borda — é por isso que as
   * diagonais da bandeira do Reino Unido podem ser traçadas de canto a canto
   * sem `clipPath`, que precisaria de `id` e colidiria entre o botão e o menu,
   * onde a mesma bandeira aparece duas vezes.
   *
   * INGLÊS = REINO UNIDO. É escolha, e discutível: boa parte das parcerias do
   * CAPES-Global é com universidade dos Estados Unidos. Trocar é substituir uma
   * linha por `<rect>` listrado e o cantão azul.
   *
   * E a bandeira NÃO carrega o significado sozinha — vai sempre com a sigla ao
   * lado e com `aria-hidden`, porque bandeira é país e o que se escolhe aqui é
   * idioma: o espanhol é de vinte países, e um argentino não se reconhece na
   * bandeira da Espanha.
   */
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
  };

  // Chave própria, e não um campo dentro de `qg-acessibilidade` ou de
  // `daf-theme`: idioma, contraste e tema são três estados diferentes, e o
  // `acessibilidade.js` já documenta por que não os junta.
  var CHAVE = 'cgt-idioma';

  // Sobe quando uma tradução é corrigida. Os dicionários moram em
  // `/redes/assets/`, que o Hosting serve sem cache; se um dia mudarem para
  // `/assets/dados/**` — que tem 1h de cache e 7 dias de revalidação preguiçosa
  // —, é este número que faz a correção chegar hoje em vez de na semana que vem.
  var VERSAO = '1';

  /* ---------- Resolução do idioma ---------- */

  /** 'pt-br', 'en-US', 'es-419' -> 'pt-BR' | 'en' | 'es' | null. */
  function normalizar(v) {
    var p = String(v || '').toLowerCase().split('-')[0];
    if (p === 'pt') return 'pt-BR';   // pt-PT cai aqui. O texto é pt-BR, e
    if (p === 'en') return 'en';      // fingir o contrário seria pior.
    if (p === 'es') return 'es';
    return null;
  }

  /**
   * Qual idioma, e por quê.
   *
   * A ordem não é arbitrária:
   *   `?lang=`     vence sempre — sem isso link compartilhado não funciona, e
   *                um buscador não tem localStorage para consultar;
   *   guardado     é DECISÃO de quem usa, e decisão vence palpite;
   *   navegador    é palpite, e palpite NÃO se persiste (ver `trocar`);
   *   pt-BR        é o texto que já está escrito no HTML.
   */
  function resolver() {
    try {
      var q = normalizar(new URLSearchParams(location.search).get('lang'));
      if (q) return { lang: q, fonte: 'url' };
    } catch (_) { /* URL exótica: segue para o guardado */ }

    try {
      var g = normalizar(localStorage.getItem(CHAVE));
      if (g) return { lang: g, fonte: 'guardado' };
    } catch (_) { /* modo privado: segue para o palpite */ }

    var navs = navigator.languages || [navigator.language || ''];
    for (var i = 0; i < navs.length; i++) {
      var n = normalizar(navs[i]);
      if (n) return { lang: n, fonte: 'navegador' };
    }
    return { lang: PADRAO, fonte: 'padrao' };
  }

  var escolhido = resolver();
  var LANG = escolhido.lang;

  // A primeira coisa que acontece, antes de qualquer dicionário: o atributo que
  // decide a voz do leitor de tela.
  document.documentElement.lang = LANG;

  /**
   * O dicionário entra por `document.write`, e isso é deliberado.
   *
   * `t()` precisa ser síncrona: ela é chamada de dentro de funções de render
   * que montam `innerHTML`, e torná-la assíncrona contaminaria todas elas. Um
   * `<script>` escrito durante o parse do `<head>` é a única forma de carregar
   * um arquivo de forma síncrona e ordenada sem travar a thread com XHR.
   *
   * As objeções conhecidas ao `document.write` não se aplicam aqui: ele só
   * apaga o documento se rodar DEPOIS do parse — e o `readyState` garante que
   * não —, e o bloqueio do Chrome em conexões lentas vale para script de outra
   * origem, não para o próprio site. Bloquear o parser é justamente o que se
   * quer: o texto não pode pintar em português para virar inglês depois.
   *
   * E nada disso acontece em português, que é o caminho da maioria.
   */
  if (LANG !== PADRAO && document.readyState === 'loading') {
    document.write(
      '<script src="/redes/assets/i18n/' + LANG + '.js?v=' + VERSAO + '"><\/script>'
    );
  }

  /* ---------- Tradução ---------- */

  function dicionario() {
    return (window.CGT_DIC && window.CGT_DIC[LANG]) || null;
  }

  /** `&`, `<`, `>`, `"` — para o texto poder entrar em `innerHTML`. */
  function esc(s) {
    return String(s === null || s === undefined ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;')
      .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  /** `%{nome}` -> valor. O molde é nosso; só o parâmetro é escapado. */
  function interpolar(molde, params) {
    if (!params) return molde;
    return molde.replace(/%\{(\w+)\}/g, function (todo, nome) {
      return Object.prototype.hasOwnProperty.call(params, nome)
        ? String(params[nome])
        : todo;
    });
  }

  /**
   * A frase, no idioma de agora.
   *
   * `t()` devolve texto CRU e continua indo dentro de `esc()` onde o literal
   * já ia. Escapar por dentro produziria `&amp;amp;` — o erro que o
   * `form-cadastro.js` e o `notificar.ts` já documentam ter cometido.
   */
  function t(portugues, params) {
    var dic = dicionario();
    var texto = (dic && dic.texto && dic.texto[portugues]) || portugues;
    return interpolar(texto, params);
  }

  /**
   * Singular e plural.
   *
   * Existe porque a contagem não pode ficar dentro da frase traduzida: em
   * espanhol a ordem das palavras muda, e em inglês a forma do plural também.
   * `%{n}` é substituído nos dois moldes.
   */
  t.plural = function (n, um, muitos, params) {
    var p = Object.assign({ n: n }, params || {});
    return t(Number(n) === 1 ? um : muitos, p);
  };

  /**
   * Um mapa `slug -> rótulo` traduzido, com o português por baixo.
   *
   * Substitui os trinta `const *_LABEL = { alta: 'Alta', … }` espalhados pelas
   * telas. A FORMA do valor não muda — continua um objeto simples —, então
   * nenhum dos ~90 lugares que os consomem precisa ser tocado: só a linha da
   * declaração. E o `Object.assign` sobre o português garante que um slug sem
   * tradução apareça em português, nunca vazio.
   */
  function CGT_ENUM(dominio, pt) {
    var dic = dicionario();
    var traduzido = (dic && dic.enum && dic.enum[dominio]) || null;
    var base = Object.assign(Object.create(null), pt || {});
    return traduzido ? Object.assign(base, traduzido) : base;
  }

  /* ---------- HTML estático ---------- */

  /**
   * Traduz uma subárvore já pintada, dirigida por marcador explícito.
   *
   * Vale para o HTML que é escrito uma vez e nunca recriado — os `index.html`
   * das telas. NÃO vale para o que o JavaScript repinta a cada filtro: lá o
   * texto nasce dentro de `innerHTML` e passa por `t()` na origem. Varrer o DOM
   * depois de cada render reescreveria também o DADO — um convênio chamado
   * "Ativo", um tema chamado "Mobilidade" — e há código que lê `.textContent`
   * de volta.
   *
   *   data-t                 traduz o TEXTO. A chave é o próprio texto.
   *   data-t-html            traduz o CONTEÚDO com marcação inline preservada
   *   data-t-attr="a|b"      traduz estes atributos
   *
   * `data-t` e `data-t-html` são separados de propósito. `data-t` escreve em
   * `textContent`, então o que entra nunca vira marcação — é o padrão seguro, e
   * serve para rótulo, botão e título. `data-t-html` escreve em `innerHTML` e
   * existe porque a prosa das páginas jurídicas carrega `<strong>` e `<a>` no
   * meio da frase, e quebrá-la em três chaves para preservar duas tags daria
   * um dicionário que ninguém consegue revisar. O preço é que o valor
   * traduzido É marcação e precisa ser conferido — é por isso que o conferidor
   * de acessibilidade passa a varrer os dicionários também.
   *
   * O `id` NUNCA é traduzido: `<h2 id="quem">` guarda o `id` porque ele é
   * atributo, e o sumário das jurídicas aponta para `#quem`. Traduzir a âncora
   * quebraria todos os links internos da página.
   *
   * Mesma assinatura e mesmo papel do `corrigirLinksEstaticos(raiz)` do
   * `rotas.js`: uma passada na marcação, e quem nasce depois chama de novo.
   */
  function aplicar(raiz) {
    if (LANG === PADRAO) return;          // nada a fazer, e nada a custar
    var alvo = raiz || document;

    alvo.querySelectorAll('[data-t]').forEach(function (el) {
      var chave = el.getAttribute('data-t') || normalizarEspaco(el.textContent);
      if (chave) el.textContent = t(chave);
    });

    alvo.querySelectorAll('[data-t-html]').forEach(function (el) {
      var chave = el.getAttribute('data-t-html') || normalizarEspaco(el.innerHTML);
      if (!chave) return;
      var traduzido = t(chave);
      // Sem tradução, não mexe: reescrever o `innerHTML` com o mesmo conteúdo
      // destruiria os ouvintes de evento já ligados nos filhos.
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

  /**
   * Espaço de marcação -> espaço de frase.
   *
   * O HTML é indentado: uma frase quebrada em três linhas chega aqui com
   * quebras e recuo no meio. A chave do dicionário é a frase, não o recuo com
   * que ela foi escrita — senão reindentar o HTML derrubaria a tradução.
   */
  function normalizarEspaco(s) {
    return String(s || '').replace(/\s+/g, ' ').trim();
  }

  /**
   * `<title>` e as metas, por convenção e sem marcação.
   *
   * `<title>` não tem onde carregar um `data-t` sem ambiguidade entre conteúdo
   * e atributo, e o `<head>` tem a mesma forma nas 23 páginas — convenção custa
   * menos que marcação. As chaves são o próprio texto em português, como no
   * resto.
   */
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

  /**
   * A trava das peças jurídicas.
   *
   * Privacidade e Termos são documentos com efeito legal. Traduzi-los é útil
   * para um parceiro estrangeiro, mas cria duas versões — e a versão em
   * português é a que vale: a lei é a LGPD, a autoridade é a ANPD, a
   * controladora é empresa brasileira e as contratantes são universidades
   * públicas brasileiras.
   *
   * Duas coisas acontecem aqui, e a segunda é a que mais importa.
   *
   * 1. O aviso de prevalência aparece — SÓ fora do português. Um aviso de que
   *    o português prevalece, na página em português, é ruído.
   *
   * 2. Se a data do documento não bate com a data que a tradução diz ter
   *    traduzido, a página NÃO é traduzida e o aviso muda de tom. Tradução
   *    desatualizada de política de privacidade é pior do que tradução
   *    nenhuma: ela afirma, em inglês e com cara de oficial, um compromisso
   *    que a empresa já mudou. Na dúvida, mostrar o português — quem lê a peça
   *    vinculante nunca é induzido a erro.
   */
  function travaJuridica() {
    var doc = document.querySelector('[data-doc-data]');
    if (!doc || LANG === PADRAO) return true;

    var aviso = document.getElementById('qg-aviso-traducao');
    var dic = dicionario();
    // `_base` é um mapa por documento, e não uma data só: as três peças têm
    // datas próprias e são revisadas em separado. A página se identifica pelo
    // `data-doc`, que é o nome do arquivo sem extensão.
    var qual = doc.getAttribute('data-doc') || '';
    var base = dic && dic._base && dic._base[qual];
    var atual = doc.getAttribute('data-doc-data');

    function dizer(frase) {
      if (!aviso) return;
      aviso.hidden = false;
      aviso.setAttribute('lang', LANG);
      aviso.textContent = frase;
    }

    // ESTADO 1 — não há tradução declarada para este documento.
    //
    // O `_base` é a declaração de que alguém traduziu esta peça e contra qual
    // data. Sem entrada, ninguém traduziu: a página está marcada com `data-t`,
    // mas o dicionário não tem as chaves e tudo cai no português.
    //
    // Aqui não se diz NADA, e essa é a correção. Antes, a ausência caía no
    // ramo de sucesso e a página aparecia inteira em português com um aviso em
    // inglês dizendo "esta tradução é oferecida por conveniência" — afirmando
    // uma tradução que não existe, no topo de uma peça com efeito legal. Quem
    // lesse concluiria que aquele português ERA a tradução.
    if (!base) return true;

    // ESTADO 2 — há tradução, mas o português mudou depois dela.
    if (base !== atual) {
      dizer(t('Esta tradução está desatualizada em relação ao texto '
        + 'em português, que foi revisado depois dela. Por segurança, a página é '
        + 'mostrada no original.'));
      return false;                       // não traduz
    }

    // ESTADO 3 — tradução em dia. Traduz, e diz qual versão vale.
    dizer(t('Esta tradução é oferecida por conveniência. A versão em '
      + 'português é a única juridicamente vinculante; havendo divergência, '
      + 'prevalece o texto em português.'));
    return true;
  }

  /* ---------- Troca ---------- */

  /**
   * Grava a escolha e recarrega.
   *
   * Só aqui se escreve no localStorage — `resolver()` nunca grava. Persistir o
   * palpite do navegador tiraria de quem usa o direito de voltar ao padrão, e
   * num computador compartilhado transformaria chute em decisão herdada.
   */
  function trocar(novo) {
    var lang = normalizar(novo);
    if (!lang || lang === LANG) return;

    // Formulário aberto com coisa digitada não se perde em silêncio por causa
    // de uma preferência. É o único preço do reload, e é barato avisar.
    if (temTrabalhoAberto() && !window.confirm(t(
      'Trocar de idioma recarrega a página, e o que você digitou e ainda não '
      + 'salvou será perdido. Continuar?'))) return;

    try { localStorage.setItem(CHAVE, lang); } catch (_) { /* modo privado */ }

    // A leitura em voz alta continuaria falando português sobre a página nova.
    try { if (window.speechSynthesis) window.speechSynthesis.cancel(); } catch (_) {}

    // A URL manda em cima do guardado. Se ela trazia `?lang=`, ele tem de sair
    // — senão a escolha nova seria ignorada no próximo carregamento.
    try {
      var u = new URL(location.href);
      if (u.searchParams.has('lang')) {
        u.searchParams.set('lang', lang);
        location.replace(u.toString());
        return;
      }
    } catch (_) { /* cai no reload simples */ }

    location.reload();
  }

  /** Há campo preenchido em algum formulário aberto na tela? */
  function temTrabalhoAberto() {
    var campos = document.querySelectorAll(
      'form input:not([type=hidden]), form select, form textarea'
    );
    for (var i = 0; i < campos.length; i++) {
      var c = campos[i];
      if (c.offsetParent === null) continue;               // escondido não conta
      if (c.type === 'checkbox' || c.type === 'radio') {
        if (c.checked !== c.defaultChecked) return true;
      } else if (String(c.value || '').trim() && c.value !== c.defaultValue) {
        return true;
      }
    }
    return false;
  }

  /* ---------- Seletor ---------- */

  /**
   * O estilo entra por JS, e não num `.css`.
   *
   * As três páginas jurídicas carregam SÓ o `documento.css` e não enxergam
   * nenhum token do `style-global.css` — o menu nasceria transparente e sem
   * borda justamente nelas. Cada `var()` leva um valor de reserva, que é o
   * padrão que o `teste.css` já usa. Mesma solução, e mesmo motivo, do bloco
   * que o `acessibilidade.js` injeta.
   */
  function injetarEstilo() {
    if (document.getElementById('qg-i18n-css')) return;
    var st = document.createElement('style');
    st.id = 'qg-i18n-css';
    st.textContent = [
      '.qg-idioma-wrap{position:relative;display:inline-block}',
      '.qg-idioma-btn{display:inline-flex;align-items:center;justify-content:center;',
      // O espaço entre a bandeira e a sigla vale nos quatro contextos, então é
      // da regra base — cada contexto só ajusta o que lhe é próprio.
      'gap:7px;',
      'min-width:34px;height:34px;padding:0 8px;cursor:pointer;',
      'font:600 12px/1 var(--font-main,system-ui,-apple-system,sans-serif);',
      'letter-spacing:.04em;color:var(--color-primary-text,#fff);',
      // Recuo em cadeia: as páginas jurídicas não carregam o style-global.css e
      // não enxergam `--color-primary`, então o verde do sistema apareceria
      // sobre uma faixa azul-noite com acento âmbar — cor de outro lugar. Sem
      // o token global, cai no acento da própria página (#A16207 dá 4,89:1 com
      // branco, acima do mínimo de 4,5:1). Onde o token existe, ele vence.
      'background:var(--color-primary,var(--doc-selo,#2E7D32));border:1px solid transparent;',
      'border-radius:var(--radius-pill,999px)}',
      '.qg-idioma-btn:focus-visible{outline:2px solid var(--color-accent,#CCB87A);outline-offset:2px}',
      '.qg-idioma-menu{position:absolute;top:calc(100% + 8px);right:0;z-index:60;',
      'min-width:170px;padding:6px;display:none;',
      'font-family:var(--font-main,system-ui,-apple-system,sans-serif);',
      'background:var(--color-surface,#fff);border:1px solid var(--color-border,#dcdcdc);',
      'border-radius:var(--radius-md,8px);box-shadow:var(--shadow-card,0 6px 20px rgba(0,0,0,.14))}',
      '.qg-idioma-menu.show{display:block}',
      // A bandeira: 18x13 com um fio de borda, porque a faixa branca da do
      // Reino Unido e a amarela da Espanha encostariam no fundo claro do menu e
      // a bandeira pareceria recortada pela metade.
      '.qg-idioma-flag{width:18px;height:13px;flex:0 0 auto;border-radius:2px;',
      'box-shadow:0 0 0 1px rgba(0,0,0,.18);display:inline-block;vertical-align:middle}',
      '.qg-idioma-item{display:flex;align-items:center;gap:9px;width:100%;padding:8px 10px;',
      'cursor:pointer;font:400 14px/1.3 inherit;text-align:left;',
      'color:var(--color-text,#1a1a1a);',
      'background:none;border:0;border-radius:var(--radius-xs,4px)}',
      '.qg-idioma-item:hover{background:var(--color-surface-alt,#f2f2f2)}',
      '.qg-idioma-item:focus-visible{outline:2px solid var(--color-accent,#CCB87A);outline-offset:-2px}',
      '.qg-idioma-item[aria-checked="true"]{font-weight:600;color:var(--color-primary,#2E7D32)}',
      // A marca de escolhido não pode ser SÓ a cor: quem não distingue as duas
      // não veria diferença nenhuma entre os três itens. Fica no fim da linha
      // para não empurrar as três bandeiras para colunas diferentes.
      '.qg-idioma-nome{flex:1 1 auto}',
      '.qg-idioma-item[aria-checked="true"]::after{content:"\\2713";font-weight:700}',
      // Botão encostado à esquerda: o menu tem de crescer para a direita, ou
      // sairia pela borda da tela. O padrão é o contrário porque o lugar usual
      // do seletor é o canto direito da barra.
      '.qg-idioma-wrap--esquerda .qg-idioma-menu{left:0;right:auto}',
      // O menu abre para CIMA no rodapé da barra lateral: ancorado no pé da
      // janela, para baixo ele sairia da tela.
      '.qg-idioma-wrap--rodape{display:block}',
      '.qg-idioma-wrap--rodape .qg-idioma-menu{top:auto;bottom:calc(100% + 8px);left:0;right:auto}',
      '.qg-idioma-wrap--rodape .qg-idioma-btn{width:100%;border-radius:var(--radius-xs,4px)}',
      'html.darkmode .qg-idioma-menu{background:var(--color-surface,#2A2A2E);',
      'border-color:var(--color-border,#3E3E42)}',
      // Seletor impresso é lixo no papel — e as três jurídicas são feitas para
      // serem impressas.
      '@media print{.qg-idioma-wrap{display:none}}',
    ].join('');
    (document.head || document.documentElement).appendChild(st);
  }

  /**
   * Botão com menu, e não um `<select>`.
   *
   * Três razões, em ordem de peso. Num `<select>` nativo, navegar pelas setas
   * dispara `change` a cada opção — o idioma trocaria três vezes antes de a
   * pessoa decidir, o que é falha de WCAG 3.2.2. O conferidor de acessibilidade
   * do projeto tem linha de base ZERO para campo sem rótulo, e um `<select>`
   * sem `<label>` reprova a publicação na hora. E `role="menuitemradio"` com
   * `aria-checked` diz "escolha exclusiva entre três" melhor do que qualquer
   * improviso.
   *
   * Sem bandeira: espanhol não é a Espanha, inglês não é o Reino Unido. E sem
   * `<i class="fi …">`, que o conferidor exige que venha com `aria-hidden` —
   * inclusive dentro de string de JavaScript.
   */
  function montarSeletor(host, variante) {
    if (!host || host.querySelector('.qg-idioma-wrap')) return null;
    injetarEstilo();

    var wrap = document.createElement('div');
    // Qualquer variante vira modificador, e não só `rodape`: enquanto o nome
    // estava cravado aqui, pedir `esquerda` não produzia classe nenhuma — o
    // menu ficava com o `right: 0` do padrão, ancorado pela direita de um botão
    // encostado na margem ESQUERDA da tela, e abria 94px fora dela. Silencioso:
    // o seletor parecia certo até alguém clicar. A limpeza é porque o valor vem
    // de atributo no HTML e acaba dentro de `className`.
    var mod = String(variante || '').toLowerCase().replace(/[^a-z-]/g, '');
    wrap.className = 'qg-idioma-wrap' + (mod ? ' qg-idioma-wrap--' + mod : '');

    var btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'qg-idioma-btn';
    btn.id = 'qg-idioma-btn';
    btn.setAttribute('aria-haspopup', 'menu');
    btn.setAttribute('aria-expanded', 'false');
    // O nome acessível diz o idioma de AGORA e a ação. "PT" sozinho, lido em
    // voz alta, não é nem uma coisa nem outra.
    btn.setAttribute('aria-label',
      t('Idioma: %{idioma}. Escolher outro idioma', { idioma: NOME[LANG] }));
    // Bandeira e sigla são os DOIS decorativos: o nome do idioma já está no
    // `aria-label` acima, e repeti-lo aqui faria o leitor de tela dizer tudo
    // duas vezes. Por isso `innerHTML` com SVG e um `<span>` escondido, e não
    // texto que o leitor alcance.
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
      // WCAG 3.1.2: sem isto o leitor de tela diz "Español" com fonética
      // portuguesa, e o nome do idioma é justamente o que precisa ser
      // reconhecível por quem ainda não entende a página.
      it.setAttribute('lang', lang);
      // A bandeira entra como enfeite ao lado do nome, nunca no lugar dele: é
      // o NOME que diz qual idioma é, e é ele que o leitor de tela anuncia.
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

    // Escape fecha E devolve o foco ao botão — sem isso o foco fica solto no
    // corpo da página e quem navega por teclado perde o lugar. Mesmo
    // comportamento do menu da conta e do sino, no `nav.js`.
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

  /**
   * Onde a página pediu o seletor, por marcador no HTML.
   *
   * Pública, porque nem todo slot existe no `DOMContentLoaded`: a barra lateral
   * das telas internas é injetada pelo `nav.js` depois, e ele chama isto ao
   * terminar. `montarSeletor` já recusa host que tenha um seletor, então
   * chamar duas vezes não duplica nada.
   */
  function montarNosSlots() {
    document.querySelectorAll('[data-qg-idioma]').forEach(function (slot) {
      montarSeletor(slot, slot.getAttribute('data-qg-idioma') || '');
    });
  }

  /* ---------- Publicação ---------- */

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

  // Atalhos globais, no estilo do resto do projeto: as telas chamam `t(...)` e
  // `CGT_ENUM(...)` direto, sem prefixo, porque aparecem centenas de vezes.
  window.CGT_T = t;
  window.CGT_ENUM = CGT_ENUM;

  /**
   * A ordem importa: o seletor primeiro, a trava depois, o texto por último.
   *
   * O seletor tem de existir mesmo quando a tradução é recusada — é por ele
   * que a pessoa volta ao português, e uma página que se recusa a traduzir sem
   * oferecer como sair seria pior do que uma página traduzida errado.
   */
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
