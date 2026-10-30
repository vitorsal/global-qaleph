/* ======================================================================
   abertura.js: a abertura pública de uma rede, em /{rede}.

   É a página de divulgação da rede, em /{rede}: o globo com
   as logos da rede, os painéis da Rede em números e o orçamento aprovado,
   para quem ainda NÃO entrou. O botão Entrar leva ao sistema, e o menu lateral só existe lá dentro.

   DE ONDE VEM O DADO. As subcoleções da rede exigem vínculo para serem lidas,
   e esta página é anônima. Então ela lê UM documento, `publico/resumo`, numa
   coleção de leitura aberta (firestore.rules, match /publico), com tudo
   pré-agregado: instituições, PPGs com nota, orçamento por ano e rubrica.
   Uma leitura por visita, e cada visita de uma página pública é anônima e
   cobrada.

   A MARCAÇÃO É A DA PÁGINA DE DIVULGAÇÃO. As classes (`cg-notas-mini`,
   `map-label-name`, `cg-mapa-legenda`, a caixa `.ppg-popup`…) são as de
   `capes-global.css`, que veio junto com o sistema e já estilizava aquela
   página. Reproduzir a marcação em vez de inventar outra é o que faz a
   identidade ser a mesma, e não parecida.

   O ORÇAMENTO É DE OUTRO ARQUIVO. Os quatro cartões do orçamento aprovado
   são desenhados por /redes/abertura-orcamento.js; aqui, montarOrcamento só
   o chama, com o resumo e as peças da CGT_ABERTURA_API (entre elas a caixa
   do PPG, que continua neste arquivo).

   Em `/` (a raiz do domínio, sem rede) este arquivo não faz nada: a abertura
   do PRODUTO é outra, e já está em /redes/index.html.
   ====================================================================== */
(function () {
  'use strict';

  const REDE = window.CGT_ROTAS ? window.CGT_ROTAS.rede() : null;
  if (!REDE) return;

  const raiz = document.getElementById('abertura');
  if (!raiz) return;

  /** As cores de nota da página de divulgação, nota por nota. */
  const NOTA_COR = {
    '7':    { bg: '#1B5E20', text: '#fff' },
    '6':    { bg: '#2E7D32', text: '#fff' },
    '5':    { bg: '#5DCAA5', text: '#1a1a1a' },
    '4':    { bg: '#EF9F27', text: '#1a1a1a' },
    '3':    { bg: '#F0997B', text: '#1a1a1a' },
    'A':    { bg: '#85B7EB', text: '#1a1a1a' },
    '4/SD': { bg: '#B4B2A9', text: '#1a1a1a' },
  };
  const ORDEM_NOTAS = ['7', '6', '5', '4', '4/SD', '3', 'A'];

  /** As cores das rubricas. Quem as usa é a seção do orçamento
      (abertura-orcamento.js) e as propostas da prévia, pela CGT_ABERTURA_API. */
  const COR_RUBRICA = {
    missoes_trabalho: '#2E7D32',
    acoes_institucionais: '#CCB87A',
    manutencao_projetos: '#8D6E63',
    bolsas: '#1976D2',
  };

  /* ---------- Utilitários ---------- */

  function el(id) { return document.getElementById(id); }

  function esc(s) {
    if (s === null || s === undefined) return '';
    return String(s).replace(/[&<>"']/g, c => (
      { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]
    ));
  }

  function num(v) {
    const n = Number(v);
    return Number.isFinite(n) ? n : 0;
  }

  function fmtMoeda(v) {
    return 'R$ ' + num(v).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }

  function fmtCompacto(v) {
    const n = num(v);
    if (n >= 1e6) return 'R$ ' + (n / 1e6).toFixed(2).replace('.', ',') + ' mi';
    if (n >= 1e3) return 'R$ ' + (n / 1e3).toFixed(0) + ' mil';
    return fmtMoeda(n);
  }

  /**
   * O tema é SÓ a classe `darkmode` no <html> (theme.js). Não se consulta
   * `prefers-color-scheme`: quem tem o sistema operacional escuro e o site
   * claro receberia as cores do tema errado em tudo o que é pintado por JS.
   */
  function escuro() {
    return document.documentElement.classList.contains('darkmode');
  }

  function corNota(n) {
    return NOTA_COR[String(n)] || { bg: '#999', text: '#fff' };
  }

  /** A linha de uma rubrica numa lista do resumo. Só a CGT_ABERTURA_API a
      usa: a seção do orçamento e as propostas da prévia. */
  function linhaRubrica(lista, nome) {
    return (lista || []).find(function (r) { return r && r.rubrica === nome; }) || null;
  }

  /* ---------- O documento público ---------- */

  /**
   * Uma leitura só. Na prévia local o documento vem injetado em
   * `window.CGT_ABERTURA_PREVIA` e nada vai ao Firestore.
   */
  async function lerResumo() {
    if (window.CGT_ABERTURA_PREVIA) return window.CGT_ABERTURA_PREVIA;
    const { db } = await import('/assets/js/firebase-config.js');
    const { doc, getDoc } =
      await import('https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js');
    const snap = await getDoc(doc(db, 'redes', REDE, 'publico', 'resumo'));
    return snap.exists() ? snap.data() : null;
  }

  /**
   * O nome da rede, para o hero: `nome` e `nome_completo` do doc da rede,
   * `redes/{rede}`, que a regra abre a GET anônimo justamente para a porta
   * de entrada mostrar nome e cores antes do login (firestore.rules). O
   * resumo público não os traz; é uma segunda leitura, de um documento só.
   * Na prévia local, `window.CGT_ABERTURA_PREVIA_REDE` faz as vezes dele.
   */
  async function lerRede() {
    if (window.CGT_ABERTURA_PREVIA_REDE) return window.CGT_ABERTURA_PREVIA_REDE;
    const { db } = await import('/assets/js/firebase-config.js');
    const { doc, getDoc } =
      await import('https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js');
    const snap = await getDoc(doc(db, 'redes', REDE));
    if (!snap.exists()) return null;
    const d = snap.data();
    return { nome: d.nome, nome_completo: d.nome_completo };
  }

  function f1(n) { return Number(n).toFixed(1); }

  /* ============================================================
   * 1. A Rede em números
   *
   * Cada painel conta uma coisa só, do jeito de um infográfico de
   * imprensa: a pergunta, a medida explicada numa linha, o gráfico, um
   * número de destaque com a leitura dele, e a fonte. Tudo vem pré-contado
   * em `publico/resumo.analises` (montar.py); a página é pública e não lê
   * coleção nenhuma. Barras em HTML, sem biblioteca.
   * ============================================================ */

  /** As cores oficiais dos 17 ODS, só para o selo numerado. */
  const ODS_COR = {
    1: '#E5243B', 2: '#DDA63A', 3: '#4C9F38', 4: '#C5192D', 5: '#FF3A21', 6: '#26BDE2',
    7: '#FCC30B', 8: '#A21942', 9: '#FD6925', 10: '#DD1367', 11: '#FD9D24', 12: '#BF8B2E',
    13: '#3F7E44', 14: '#0A97D9', 15: '#56C02B', 16: '#00689D', 17: '#19486A',
  };
  /**
   * O ícone da etiqueta "ODS": a roda dos 17 objetivos, em traço branco
   * (17 segmentos radiais), o símbolo da Agenda 2030 reduzido a um glifo.
   */
  const ICONE_RODA_ODS = (function () {
    let s = '';
    for (let k = 0; k < 17; k++) {
      const a = (k / 17) * Math.PI * 2;
      s += '<line x1="' + (8 + Math.cos(a) * 3.6).toFixed(2) + '" y1="' + (8 + Math.sin(a) * 3.6).toFixed(2)
        + '" x2="' + (8 + Math.cos(a) * 7.4).toFixed(2) + '" y2="' + (8 + Math.sin(a) * 7.4).toFixed(2) + '"></line>';
    }
    return '<svg class="ab-tag-roda" viewBox="0 0 16 16" aria-hidden="true" focusable="false">'
      + '<g stroke="currentColor" stroke-width="1.6" stroke-linecap="round">' + s + '</g></svg>';
  })();

  /** Uma cor por série, quando as categorias não têm cor própria. */
  const SERIE_COR = ['#2E7D32', '#5DCAA5', '#EF9F27', '#85B7EB', '#F0997B', '#AFA9EC', '#8D6E63', '#1976D2'];

  function fmtInt(n) { return num(n).toLocaleString('pt-BR'); }
  function plural(q, um, muitos) { return fmtInt(q) + ' ' + (num(q) === 1 ? um : muitos); }
  function maxDe(lista, campo) {
    return Math.max.apply(null, [1].concat((lista || []).map(function (x) { return num(x[campo]); })));
  }

  /** Uma linha de barra: rótulo e valor em cima, a barra embaixo. */
  function barra(rotuloHtml, valor, pct, cor, titulo) {
    const w = Math.max(0, Math.min(100, num(pct)));
    return '<li class="ab-linha"' + (titulo ? ' title="' + esc(titulo) + '"' : '') + '>'
      + '<div class="ab-linha-topo"><span class="ab-rotulo">' + rotuloHtml + '</span>'
      + '<span class="ab-valor">' + esc(valor) + '</span></div>'
      + '<div class="ab-trilho"><div class="ab-fill" style="width:' + w.toFixed(1) + '%;background:' + esc(cor || 'var(--uc-primary)') + '"></div></div>'
      + '</li>';
  }

  /**
   * Um painel: { tag, titulo, medida, corpo (html), destaque: { icone, numero,
   * unidade, texto }, fonte, classe, filtroHtml }.
   */
  function painel(o) {
    return '<article class="ab-painel' + (o.classe ? ' ' + o.classe : '') + '"' + (o.id ? ' id="' + o.id + '"' : '') + '>'
      + '<header class="ab-painel-cab">'
      + (o.tag ? '<span class="ab-painel-tag">' + (o.icone || '') + esc(o.tag) + '</span>' : '')
      + '<h3 class="ab-painel-titulo">' + esc(o.titulo) + '</h3>'
      + (o.medida ? '<p class="ab-painel-medida">' + esc(o.medida) + '</p>' : '')
      + (o.filtroHtml || '')
      + '</header>'
      + '<div class="ab-painel-corpo">'
      + '<div class="ab-painel-grafico">' + o.corpo + '</div>'
      + '<div class="ab-painel-lado">' + destaque(o.destaque) + (o.extraHtml || '') + '</div>'
      + '</div>'
      + (o.fonte ? '<footer class="ab-painel-fonte"><i class="fi fi-rr-info" aria-hidden="true"></i><span>' + esc(o.fonte) + '</span></footer>' : '')
      + '</article>';
  }

  function destaque(d) {
    if (!d) return '';
    return '<div class="ab-destaque">'
      + '<span class="ab-destaque-icone" aria-hidden="true"><i class="fi ' + esc(d.icone || 'fi-rr-stats') + '" aria-hidden="true"></i></span>'
      + '<div class="ab-destaque-txt">'
      + '<span class="ab-destaque-num">' + esc(d.numero) + (d.unidade ? '<small>' + esc(d.unidade) + '</small>' : '') + '</span>'
      + '<p class="ab-destaque-leitura">' + esc(d.texto) + '</p>'
      + '</div></div>';
  }

  /** "Fome zero (2) e Ação climática (13)": os itens de maior contagem, por nome curto. */
  function lideres(itens, campo, rotuloDe) {
    if (!itens || !itens.length) return { n: 0, texto: '' };
    const topo = num(itens[0][campo]);
    const quem = itens.filter(function (i) { return num(i[campo]) === topo; }).slice(0, 3).map(rotuloDe);
    return { n: topo, texto: quem.join(', ').replace(/, ([^,]*)$/, ' e $1') };
  }

  /**
   * O que as VARIANTES de painel (só a prévia local as carrega, de
   * propostas/paineis.js) precisam: as mesmas funções dos painéis de
   * produção. Uma variante é `function (a, r)` que devolve o HTML do painel,
   * registrada em `window.CGT_ABERTURA_VARIANTES_EXTRA[tipo][nome]`, e entra
   * por `?ods=nome` ou `?politicas=nome`. Em produção vale o padrão.
   *
   * Em produção, quem a lê é /redes/abertura-orcamento.js, que recebe esta
   * API de montarOrcamento para desenhar a seção do orçamento; na prévia,
   * também as propostas de orçamento que não foram escolhidas.
   */
  window.CGT_ABERTURA_API = {
    painel: painel, destaque: destaque, barra: barra, lideres: lideres, maxDe: maxDe,
    esc: esc, num: num, fmtInt: fmtInt, plural: plural, fmtCompacto: fmtCompacto, fmtMoeda: fmtMoeda,
    ODS_COR: ODS_COR, SERIE_COR: SERIE_COR,
    // Para a seção do orçamento (abertura-orcamento.js) e as propostas da
    // prévia: as rubricas, as cores de nota e a caixa do PPG.
    linhaRubrica: linhaRubrica, corNota: corNota, COR_RUBRICA: COR_RUBRICA, el: el,
    abrirPopupPpg: function (r, p, origem) { return abrirPopupPpg(r, p, origem); },
    // Para as propostas do painel das bolsas (prévia): a caixa de informação
    // padrão dos painéis, a mesma de ODS e políticas.
    slotInfo: slotInfo, ligarCaixaInfo: ligarCaixaInfo,
  };

  function variante(tipo, padrao) {
    let nome = null;
    try { nome = new URLSearchParams(window.location.search).get(tipo); } catch (_) { /* sem URL */ }
    const extra = (window.CGT_ABERTURA_VARIANTES_EXTRA || {})[tipo] || {};
    return (nome && typeof extra[nome] === 'function') ? extra[nome] : padrao;
  }

  /**
   * ODS: a roda dos 17 objetivos (modelo escolhido pelo cliente em 02/10/2026
   * entre quatro). Cada fatia é um ODS na cor oficial, e a altura dela é em
   * quantos dos temas o objetivo aparece; o ausente fica baixo e cinza.
   *
   * Cada fatia é focável e carrega, em atributos `data-*`, o que a caixa de
   * informação mostra (nome, quantos temas, quais). Quem liga a caixa é
   * `ligarCaixaInfo`, depois que o HTML entra no DOM.
   */
  function painelOds(a, r) {
    const ods = a.ods || { itens: [], temas: 0, ausentes: [] };
    const info = {};
    ods.itens.forEach(function (i) { info[i.num] = { num: i.num, nome: i.nome, temas: num(i.temas), lista: [] }; });
    (ods.ausentes || []).forEach(function (i) { info[i.num] = info[i.num] || { num: i.num, nome: i.nome, temas: 0, lista: [] }; });
    // Quais temas citam cada ODS: é o que a caixa de informação conta.
    ((r && r.temas) || []).slice().sort(function (x, y) { return num(x.numero) - num(y.numero); }).forEach(function (t) {
      (t.ods || []).forEach(function (n) {
        const k = num(n);
        if (info[k]) info[k].lista.push((t.numero != null ? t.numero + '. ' : '') + t.tema);
      });
    });

    const C = 140, r0 = 54, passo = 360 / 17, folga = 1.2;
    function pt(raio, ang) { const g = (ang - 90) * Math.PI / 180; return [C + raio * Math.cos(g), C + raio * Math.sin(g)]; }
    let fatias = '', rotulos = '';
    for (let n = 1; n <= 17; n++) {
      const i = info[n] || { num: n, nome: 'ODS ' + n, temas: 0, lista: [] };
      const t = i.temas;
      const r1 = t ? 66 + 14 * t : 62;
      const a0 = (n - 1) * passo + folga, a1 = n * passo - folga;
      const p0 = pt(r1, a0), p1 = pt(r1, a1), p2 = pt(r0, a1), p3 = pt(r0, a0);
      const d = 'M' + f1(p0[0]) + ',' + f1(p0[1]) + ' A' + r1 + ',' + r1 + ' 0 0 1 ' + f1(p1[0]) + ',' + f1(p1[1])
        + ' L' + f1(p2[0]) + ',' + f1(p2[1]) + ' A' + r0 + ',' + r0 + ' 0 0 0 ' + f1(p3[0]) + ',' + f1(p3[1]) + ' Z';
      const quais = i.lista.length ? ' (' + i.lista.join('; ') + ')' : '';
      const rotuloA11y = 'ODS ' + n + ', ' + i.nome + ': ' + (t ? 'em ' + plural(t, 'tema', 'temas') + quais : 'não aparece em nenhum tema');
      fatias += '<path class="ab-fatia' + (t ? '' : ' ab-fatia-ausente') + '" d="' + d + '"' + (t ? ' fill="' + (ODS_COR[n] || '#999') + '"' : '')
        + ' tabindex="0" role="button" aria-label="' + esc(rotuloA11y) + '" data-info data-selo="' + n + '" data-num="' + n + '" data-nome="' + esc(i.nome)
        + '" data-temas="' + t + '" data-lista="' + esc(i.lista.join('|')) + '" data-cor="' + (ODS_COR[n] || '#999') + '"></path>';
      const pr = pt(r1 + 9, (a0 + a1) / 2);
      rotulos += '<text class="ab-roda-num" x="' + f1(pr[0]) + '" y="' + f1(pr[1]) + '" text-anchor="middle" dominant-baseline="central" aria-hidden="true">' + n + '</text>';
    }
    const svg = '<svg class="ab-roda" viewBox="0 0 280 280" role="group" aria-label="Roda dos 17 ODS; a altura de cada fatia é o número de temas que citam o objetivo. Cada fatia abre uma caixa com os detalhes.">'
      + fatias + rotulos
      + '<text class="ab-roda-centro" x="140" y="134" text-anchor="middle" aria-hidden="true">' + ods.itens.length + '</text>'
      + '<text class="ab-roda-centro-sub" x="140" y="152" text-anchor="middle" aria-hidden="true">de 17 ODS</text>'
      + '</svg>';
    // A caixa de informação fica num espaço reservado ABAIXO da roda, no lugar
    // da dica: por cima da roda ela cobria justamente o que a pessoa olha.
    const corpo = '<div class="ab-roda-caixa" data-info-area>' + svg + '</div>'
      + slotInfo('Fatia mais alta, mais temas citam o ODS (1, 2 ou 3); cinza e baixa, não aparece. Passe o mouse ou toque numa fatia para ver o nome e os temas.');

    const lid = lideres(ods.itens, 'temas', function (i) { return i.nome.split(' e ')[0].split(',')[0] + ' (' + i.num + ')'; });
    const ausentes = (ods.ausentes || []).map(function (x) { return x.nome + ' (' + x.num + ')'; }).join(', ');
    return painel({
      id: 'painel-ods', tag: 'ODS', icone: ICONE_RODA_ODS,
      titulo: 'Quais ODS a Rede mais aborda?',
      medida: 'A roda dos ODS: cada fatia é um objetivo, e a altura dela é em quantos dos ' + ods.temas + ' temas do plano de ação ele aparece.',
      corpo: corpo,
      destaque: {
        icone: 'fi-rr-globe', numero: fmtInt(ods.itens.length), unidade: ' de 17',
        texto: 'ODS estão na proposta. '
          + (lid.n ? lid.texto + (lid.texto.indexOf(' e ') > 0 ? ' atravessam ' : ' atravessa ') + lid.n + ' dos ' + ods.temas + ' temas.' : '')
          + (ausentes ? ' Fora: ' + ausentes + '.' : ''),
      },
      fonte: 'ODS declarados em cada tema do plano de ação da proposta aprovada.',
    });
  }

  /** O espaço abaixo do gráfico: a dica, ou a caixa de informação do item. */
  function slotInfo(dica) {
    return '<div class="ab-info-slot">'
      + '<p class="ab-nota ab-info-dica">' + esc(dica) + '</p>'
      + '<div class="ab-info" role="status" aria-live="polite" hidden></div>'
      + '</div>';
  }

  /**
   * A caixa de informação dos painéis (roda dos ODS, blocos das políticas).
   *
   * Abre ao passar o mouse ou ao focar pelo teclado; um clique (ou Enter/
   * espaço, ou toque) a FIXA, e outro clique no mesmo item, um clique fora,
   * Esc ou o botão × fecham. Sem fixar, sai junto com o mouse. Fica num
   * espaço reservado abaixo do gráfico, no lugar da dica: por cima do gráfico
   * ela cobria justamente o que a pessoa olha.
   *
   * O painel marca a área com `data-info-area`, cada item com `data-info` e
   * `data-selo` (o que vai no selo), `data-nome`, `data-temas`, `data-lista`
   * (temas separados por |) e, se quiser, `data-cor`.
   */
  function ligarCaixaInfo(raizPainel) {
    const area = raizPainel && raizPainel.querySelector('[data-info-area]');
    const slot = raizPainel && raizPainel.querySelector('.ab-info-slot');
    if (!area || !slot) return;
    const info = slot.querySelector('.ab-info');
    const dica = slot.querySelector('.ab-info-dica');
    const itens = area.querySelectorAll('[data-info]');
    let fixa = null;

    function conteudo(f) {
      const selo = f.getAttribute('data-selo'), nome = f.getAttribute('data-nome');
      const t = num(f.getAttribute('data-temas'));
      const lista = (f.getAttribute('data-lista') || '').split('|').filter(Boolean);
      const cor = f.getAttribute('data-cor') || 'var(--uc-primary)';
      return '<div class="ab-info-cab"><span class="ab-info-selo" style="background:' + esc(cor) + '">' + esc(selo) + '</span>'
        + '<b>' + esc(nome) + '</b>'
        + '<button type="button" class="ab-info-fechar" aria-label="Fechar">&times;</button></div>'
        + '<p class="ab-info-linha">' + (t ? 'Em <b>' + esc(plural(t, 'tema', 'temas')) + '</b> do plano de ação:' : 'Não aparece em nenhum tema do plano de ação.') + '</p>'
        + (lista.length ? '<ul class="ab-info-lista">' + lista.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>' : '');
    }

    function mostrar(f) {
      itens.forEach(function (x) { x.classList.toggle('ab-ativa', x === f); });
      info.innerHTML = conteudo(f);
      info.style.borderLeftColor = f.getAttribute('data-cor') || '';
      info.classList.toggle('ab-fixa', fixa === f);
      info.hidden = false;
      if (dica) dica.hidden = true;
      info.querySelector('.ab-info-fechar').addEventListener('click', function (e) { e.stopPropagation(); fechar(); });
    }
    function fechar() {
      fixa = null;
      info.hidden = true;
      info.classList.remove('ab-fixa');
      if (dica) dica.hidden = false;
      itens.forEach(function (x) { x.classList.remove('ab-ativa'); });
    }
    /** Clique, toque, Enter ou espaço: fixa a caixa neste item, ou fecha se já estava fixa nele. */
    function alternar(f) {
      if (fixa === f) { fechar(); return; }
      fixa = f;
      mostrar(f);
    }

    itens.forEach(function (f) {
      f.addEventListener('mouseenter', function () { if (!fixa) mostrar(f); });
      f.addEventListener('mouseleave', function () { if (!fixa) fechar(); });
      f.addEventListener('focus', function () { if (!fixa) mostrar(f); });
      f.addEventListener('blur', function () { if (!fixa) fechar(); });
      f.addEventListener('click', function (e) { e.stopPropagation(); alternar(f); });
      // Um <button> já dispara click com Enter e espaço; elemento SVG não tem
      // nem .click(): para ele a tecla chama a mesma função do clique.
      if (f.tagName !== 'BUTTON') {
        f.addEventListener('keydown', function (e) {
          if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); alternar(f); }
        });
      }
    });
    document.addEventListener('click', function (e) { if (fixa && !area.contains(e.target) && !slot.contains(e.target)) fechar(); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !info.hidden) { fechar(); } });
  }

  /**
   * Políticas públicas: blocos por nível de transversalidade (modelo escolhido
   * pelo cliente em 02/10/2026 entre quatro). Uma faixa por número de temas
   * que citam a política, da mais transversal à de um tema só; o bloco é
   * maior quanto mais temas. Cada bloco é um botão que abre a caixa de
   * informação (nome por extenso e os temas), ver ligarCaixaInfo.
   */
  function painelPoliticas(a, r) {
    const pol = a.politicas || { itens: [], temas: 0, total: 0 };
    // Quais temas citam cada política: é o que a caixa de informação conta.
    const porSigla = {};
    ((r && r.temas) || []).slice().sort(function (x, y) { return num(x.numero) - num(y.numero); }).forEach(function (t) {
      (t.politicas || []).forEach(function (sg) {
        const k = String(sg).trim().toUpperCase();
        (porSigla[k] = porSigla[k] || []).push((t.numero != null ? t.numero + '. ' : '') + t.tema);
      });
    });
    const niveis = {};
    pol.itens.forEach(function (i) { (niveis[i.temas] = niveis[i.temas] || []).push(i); });
    const ordem = Object.keys(niveis).map(Number).sort(function (x, y) { return y - x; });
    const blocos = '<div class="ab-blocos" data-info-area>' + ordem.map(function (t) {
      const lista = niveis[t].slice().sort(function (x, y) { return String(x.sigla).localeCompare(String(y.sigla)); });
      return '<div class="ab-blocos-nivel ab-blocos-n' + Math.min(3, t) + '">'
        + '<div class="ab-blocos-cab"><b>' + esc(plural(lista.length, 'política', 'políticas')) + '</b> em ' + esc(plural(t, 'tema', 'temas')) + '</div>'
        + '<div class="ab-blocos-fila">' + lista.map(function (i) {
          const quais = porSigla[String(i.sigla).toUpperCase()] || [];
          const rotuloA11y = i.sigla + ', ' + i.nome + ': em ' + plural(t, 'tema', 'temas') + (quais.length ? ' (' + quais.join('; ') + ')' : '');
          return '<button type="button" class="ab-bloco" aria-label="' + esc(rotuloA11y) + '" data-info data-selo="' + esc(i.sigla)
            + '" data-nome="' + esc(i.nome) + '" data-temas="' + t + '" data-lista="' + esc(quais.join('|')) + '">'
            + '<b>' + esc(i.sigla) + '</b>' + (t >= 2 ? '<span>' + esc(i.nome) + '</span>' : '') + '</button>';
        }).join('') + '</div></div>';
    }).join('') + '</div>';
    const corpo = blocos + slotInfo('Quanto mais temas citam uma política, maior o bloco. Passe o mouse ou toque num bloco para ver o nome por extenso e os temas.');
    const lid = lideres(pol.itens, 'temas', function (i) { return i.sigla; });
    return painel({
      id: 'painel-politicas', tag: 'Políticas públicas', icone: '<i class="fi fi-rr-bank" aria-hidden="true"></i>',
      titulo: 'A quais políticas públicas a proposta responde?',
      medida: 'As políticas e estratégias nacionais do Anexo IV em blocos: quanto mais temas citam uma política, maior o bloco dela.',
      corpo: corpo,
      destaque: {
        icone: 'fi-rr-document', numero: fmtInt(pol.total), unidade: ' políticas',
        texto: 'citadas na proposta. ' + (lid.n ? lid.texto + (lid.texto.indexOf(' e ') > 0 ? ' estão' : ' está') + ' em ' + lid.n + ' dos ' + pol.temas + ' temas.' : ''),
      },
      fonte: 'Anexo IV do Edital CAPES-Global.edu; vínculo declarado no plano de ação de cada tema.',
    });
  }

  function renderAnalises(r) {
    const a = r.analises;
    const esq = el('analises-esq'), dir = el('analises-dir'), base = el('analises-base'), wrap = el('analises-base-wrap');
    if (!a || !esq || !dir || !base) return;
    esq.innerHTML = variante('ods', painelOds)(a, r);
    dir.innerHTML = variante('politicas', painelPoliticas)(a, r);
    // Só depois de o HTML estar no DOM: a caixa de informação de cada painel.
    ligarCaixaInfo(esq);
    ligarCaixaInfo(dir);
    montarBolsas(r, base);
    if (wrap) wrap.hidden = false;
  }

  /**
   * O painel das bolsas em #analises-base: os pequenos múltiplos, escolhidos
   * em 20/10/2026 entre seis propostas. Quem desenha é
   * /redes/abertura-bolsas.js, que o index.html carrega antes deste arquivo
   * e que registra window.CGT_ABERTURA_BOLSAS; aqui ele só é chamado, com o
   * resumo e a CGT_ABERTURA_API. Sem ele (o arquivo não carregou) ou com ele
   * falhando, o painel sai e fica o aviso no console: o mapa e os outros
   * painéis não dependem dele. Até 20/10/2026 o painel era desenhado aqui
   * (painelBolsas/desenharBolsas: as barras por modalidade com filtro de
   * recorte, no histórico do git).
   *
   * Na prévia local, `?bolsas=chave` troca o desenho por uma das propostas
   * (`window.CGT_ABERTURA_VARIANTES_EXTRA.bolsas[chave]`, uma função
   * `(r, api, raiz)` que desenha o painel inteiro na raiz e liga os próprios
   * eventos, como as do orçamento). Em produção nenhuma proposta é carregada.
   */
  function montarBolsas(r, base) {
    const proposta = variante('bolsas', null);
    if (proposta) {
      try { proposta(r, window.CGT_ABERTURA_API, base); return; }
      catch (e) { console.warn('[CGT] abertura bolsas (proposta):', e); }
    }
    try {
      if (typeof window.CGT_ABERTURA_BOLSAS !== 'function') {
        throw new Error('window.CGT_ABERTURA_BOLSAS não existe: /redes/abertura-bolsas.js não carregou');
      }
      window.CGT_ABERTURA_BOLSAS(r, window.CGT_ABERTURA_API, base);
    } catch (e) {
      console.warn('[CGT] abertura bolsas:', e);
      base.innerHTML = '';
    }
  }

  /* ============================================================
   * 2. O orçamento aprovado: quem desenha é abertura-orcamento.js
   * ============================================================ */

  /**
   * A seção do orçamento (#secao-orcamento), em quatro cartões: quanto a Rede
   * tem, para quem vai, quando e quem executa no Comitê Gestor. Quem desenha
   * é /redes/abertura-orcamento.js, que o index.html carrega antes deste
   * arquivo e que registra window.CGT_ABERTURA_ORCAMENTO; aqui ele só é
   * chamado, com o resumo e a CGT_ABERTURA_API, na raiz #orcamento-rede.
   * Sem ele (o arquivo não carregou) ou com ele falhando, a seção sai da
   * página e fica o aviso no console: o mapa, os painéis e as logos não
   * dependem dela. Até 07/10/2026 o orçamento era desenhado aqui, em três
   * seções (os números do orçamento, o Comitê Gestor por instituição e os
   * valores por tema).
   *
   * Na prévia local, `?orcamento=chave` troca o desenho por uma das
   * propostas que não foram escolhidas (montarPropostaOrcamento).
   */
  function montarOrcamento(r) {
    const proposta = variante('orcamento', null);
    if (proposta) {
      try { montarPropostaOrcamento(r, proposta); } catch (e) { console.warn('[CGT] abertura orçamento (proposta):', e); }
      return;
    }
    const secao = el('secao-orcamento');
    const alvo = el('orcamento-rede');
    if (!secao || !alvo) return;
    try {
      if (typeof window.CGT_ABERTURA_ORCAMENTO !== 'function') {
        throw new Error('window.CGT_ABERTURA_ORCAMENTO não existe: /redes/abertura-orcamento.js não carregou');
      }
      window.CGT_ABERTURA_ORCAMENTO(r, window.CGT_ABERTURA_API, alvo);
    } catch (e) {
      console.warn('[CGT] abertura orçamento:', e);
      secao.hidden = true;
    }
  }

  /**
   * Uma proposta de visualização do ORÇAMENTO (só a prévia registra alguma,
   * em `window.CGT_ABERTURA_VARIANTES_EXTRA.orcamento[nome]`, escolhida por
   * `?orcamento=nome`): ela desenha num contêiner novo, #orcamento-proposta,
   * que toma o lugar de #orcamento-rede na mesma seção. Em produção não há
   * proposta registrada e nada disto roda.
   */
  function montarPropostaOrcamento(r, fn) {
    const alvo = el('orcamento-rede');
    if (!alvo) return;
    const raiz = document.createElement('div');
    raiz.id = 'orcamento-proposta';
    alvo.replaceWith(raiz);
    fn(r, window.CGT_ABERTURA_API, raiz);
  }

  /* ============================================================
   * 3. A caixa do PPG: o orçamento de um programa
   * ============================================================ */

  /**
   * O orçamento de um PPG, na caixa da família `.ppg-popup` de
   * capes-global.css (a mesma da página de divulgação): tabela por exercício
   * e rubrica, total, as cotas de bolsa estimadas por modalidade e a
   * ressalva de que é rateio por programa, não teto. Fecha com ×, Esc ou
   * clique fora; o foco volta ao botão que abriu. Quem a abre é o nome de
   * um programa no cartão "Distribuição por tema" da seção do orçamento
   * (abertura-orcamento.js, por api.abrirPopupPpg).
   *
   * A tabela vem em duas formas, as duas no DOM, e quem escolhe a que
   * aparece é a largura da janela (abertura.css): a larga, com os exercícios
   * em colunas e os valores por extenso (659px), e, até 480px, a estreita,
   * transposta (exercícios em linhas, rubricas em colunas) e com valores
   * compactos, que cabe na caixa de 356px a 390 sem rolar de lado. Girar o
   * celular com a caixa aberta troca uma pela outra sem refazer nada. Na
   * estreita, linhas e colunas diferem do total em milhares de reais: a
   * legenda dela diz isso, e a frase dos centavos da ressalva do dado, que
   * só vale para a larga, fica num trecho que a estreita esconde.
   */
  function fecharPopupPpg() {
    const o = document.getElementById('ppg-popup-overlay');
    if (!o) return;
    const volta = o._volta;
    o.remove();
    const antes = o._overflow || ['', ''];
    document.documentElement.style.overflow = antes[0] || '';
    document.body.style.overflow = antes[1] || '';
    document.body.classList.remove('ppg-popup-aberta');
    document.removeEventListener('keydown', escPopupPpg);
    if (volta && volta.focus) volta.focus();
  }
  function escPopupPpg(e) {
    if (e.key === 'Escape') { fecharPopupPpg(); return; }
    if (e.key === 'Tab') {
      // A caixa tem um só focável (o ×): Tab e Shift+Tab ficam nele, em vez
      // de saírem para a página atrás do véu.
      const o = document.getElementById('ppg-popup-overlay');
      if (!o) return;
      e.preventDefault();
      const x = o.querySelector('.ppg-popup-close');
      if (x) x.focus();
    }
  }

  function abrirPopupPpg(r, p, origem) {
    fecharPopupPpg();
    const o = p.orcamento || {};
    const anos = o.anos || [];
    const nc = corNota(p.nota);
    const tema = Array.isArray(p.temas) ? p.temas[0] : '';
    const linha = function (rotulo, valores, total, classe) {
      return '<tr' + (classe ? ' class="' + classe + '"' : '') + '><th scope="row">' + esc(rotulo) + '</th>'
        + anos.map(function (_, i) { return '<td>' + esc(fmtMoeda(num((valores || [])[i]))) + '</td>'; }).join('')
        + '<td>' + esc(fmtMoeda(num(total))) + '</td></tr>';
    };
    const tot = o.totais || {};
    const c = o.cotas || {};
    const chips = [['DS Brasil', c.doutorado_sanduiche_brasil], ['DS Exterior', c.doutorado_sanduiche_exterior],
                   ['Capacitação', c.capacitacao], ['Prof. Vis. BR', c.prof_visitante_brasil], ['Total', c.total]];
    // A ressalva do dado, em frases: a que fala dos centavos só vale para a
    // tabela larga (abertura.css a esconde junto com ela).
    const frases = String((r.ppgs_orcamento && r.ppgs_orcamento.nota) || '').trim().split(/\.\s+/)
      .filter(Boolean).map(function (f, i, todas) { return i < todas.length - 1 ? f + '.' : f; });
    const nota = frases.filter(function (f) { return !/centavo/i.test(f); }).join(' ');
    const centavos = frases.filter(function (f) { return /centavo/i.test(f); }).join(' ');
    // A forma estreita. O valor é o fmtCompacto sem o "R$" (a legenda
    // abaixo da tabela diz a moeda), em reais inteiros abaixo de mil e sem
    // o "1000 mil" que ele daria logo abaixo de um milhão: arredondado,
    // esse milhar já é "1,00 mi".
    const compacto = function (v) {
      const n = Math.round(num(v));
      if (Math.round(n / 1e3) >= 1000) return (n / 1e6).toFixed(2).replace('.', ',') + ' mi';
      if (n >= 1e3) return Math.round(n / 1e3) + ' mil';
      return String(n);
    };
    const rubricas = [['Missões', o.missoes_trabalho, tot.missoes_trabalho],
                      ['Manutenção', o.manutencao_projetos, tot.manutencao_projetos],
                      ['Bolsas', o.bolsas, tot.bolsas],
                      ['Total', o.total, tot.total]];
    const linhaEstreita = function (rotulo, valor, classe) {
      return '<tr' + (classe ? ' class="' + classe + '"' : '') + '><th scope="row">' + esc(rotulo) + '</th>'
        + rubricas.map(function (rb) { return '<td>' + esc(compacto(valor(rb))) + '</td>'; }).join('') + '</tr>';
    };
    const estreita = '<div class="ppg-popup-estreita">'
      + '<table class="ppg-popup-table"><caption class="sr-only">Orçamento do PPG por exercício, em reais</caption>'
      + '<thead><tr><th scope="col"><span class="sr-only">Exercício</span></th>'
      + rubricas.map(function (rb) { return '<th scope="col">' + esc(rb[0]) + '</th>'; }).join('') + '</tr></thead><tbody>'
      + anos.map(function (a, i) { return linhaEstreita(a, function (rb) { return (rb[1] || [])[i]; }); }).join('')
      + linhaEstreita('Total', function (rb) { return rb[2]; }, 'ppg-popup-total')
      + '</tbody></table>'
      + '<p class="ppg-popup-legenda">Valores em reais, arredondados: as somas podem diferir em alguns milhares de reais.</p></div>';
    const overlay = document.createElement('div');
    overlay.id = 'ppg-popup-overlay';
    overlay.className = 'ppg-popup-overlay';
    // A cor da rede, como em #abertura (a caixa mora fora dele): o total da
    // tabela no escuro sai dela (abertura.css).
    overlay.style.setProperty('--uc-primary', String(r.cor_primaria || '#2E7D32'));
    overlay.innerHTML = '<div class="ppg-popup" role="dialog" aria-modal="true" aria-labelledby="ppg-popup-titulo">'
      + '<div class="ppg-popup-header"><div>'
      + (p.nota ? '<span class="tema-ppg-nota ppg-popup-nota-badge" style="background:' + nc.bg + ';color:' + nc.text + '">' + esc(p.nota) + '</span>' : '')
      + '<span class="ppg-popup-title" id="ppg-popup-titulo">' + esc(p.ppg) + '</span>'
      + '<span class="ppg-popup-subtitle">' + esc([p.ies, tema].filter(Boolean).join(' · ')) + '</span>'
      + '</div><button type="button" class="ppg-popup-close" aria-label="Fechar">✕</button></div>'
      + '<table class="ppg-popup-table"><caption class="sr-only">Orçamento do PPG por exercício, em reais</caption>'
      + '<thead><tr><th scope="col"><span class="sr-only">Rubrica</span></th>'
      + anos.map(function (a) { return '<th scope="col">' + esc(a) + '</th>'; }).join('') + '<th scope="col">Total</th></tr></thead><tbody>'
      + linha('Missões', o.missoes_trabalho, tot.missoes_trabalho)
      + linha('Manutenção', o.manutencao_projetos, tot.manutencao_projetos)
      + linha('Bolsas', o.bolsas, tot.bolsas)
      + linha('Total', o.total, tot.total, 'ppg-popup-total')
      + '</tbody></table>'
      + estreita
      + (c.total ? '<h4 class="ppg-popup-section-title" style="margin-top:16px">Bolsas estimadas (4 anos)</h4>'
        + '<div class="ppg-popup-bolsas">' + chips.map(function (x) {
          return '<span class="ppg-bolsa-item">' + esc(x[0]) + ': <strong>' + esc(num(x[1])) + '</strong></span>';
        }).join('<span class="ppg-bolsa-sep" aria-hidden="true">|</span>') + '</div>' : '')
      + (nota
        ? '<p class="ppg-popup-nota">' + esc(nota) + (centavos ? ' <span class="ppg-popup-nota-centavos">' + esc(centavos) + '</span>' : '') + '</p>'
        : centavos ? '<p class="ppg-popup-nota ppg-popup-nota-centavos">' + esc(centavos) + '</p>' : '')
      + '</div>';
    overlay._volta = origem;
    overlay.addEventListener('click', function (e) { if (e.target === overlay) fecharPopupPpg(); });
    overlay.querySelector('.ppg-popup-close').addEventListener('click', fecharPopupPpg);
    document.addEventListener('keydown', escPopupPpg);
    // A página atrás do véu não rola enquanto a caixa está aberta, e os
    // flutuantes (VLibras) saem da frente (abertura.css, body.ppg-popup-aberta).
    // Nos dois, html e body: quando o html já tem overflow-x próprio (o site
    // o usa contra rolagem lateral), o do body não sobe para a janela.
    overlay._overflow = [document.documentElement.style.overflow, document.body.style.overflow];
    document.documentElement.style.overflow = 'hidden';
    document.body.style.overflow = 'hidden';
    document.body.classList.add('ppg-popup-aberta');
    document.body.appendChild(overlay);
    overlay.querySelector('.ppg-popup-close').focus();
  }

  /* ============================================================
   * 4. As logos da rede no hero
   * ============================================================ */

  /**
   * O hero já está montado quando o resumo chega (ele sobe antes do
   * Firebase, para quem chega ver o globo e não uma tela preta). As logos
   * entram depois, pela porta que o widget abriu para isso. E, como esta
   * página não tem barra superior para o widget observar, quem esconde a
   * barra de logos quando o hero sai da tela é este observador.
   */
  function logosNoHero(r) {
    const lista = Array.isArray(r.hero_logos) ? r.hero_logos : [];
    if (!lista.length) return;
    const hero = el('hero');
    if (!hero) return;
    let tentativas = 0;
    const tentar = function () {
      const w = window.CapesHeroGlobo;
      // O mount faz do próprio #hero o .hgo-root; antes disso não há onde pôr.
      if (w && w.logos && hero.classList.contains('hgo-root')) {
        const barra = w.logos(hero, lista);
        if (barra && 'IntersectionObserver' in window) {
          new IntersectionObserver(function (ent) {
            ent.forEach(function (e) {
              barra.classList.toggle('hgo-logos-hidden', !(e.isIntersecting && e.intersectionRatio > 0.45));
            });
          }, { threshold: [0, 0.45, 0.5, 1] }).observe(hero);
        }
        return;
      }
      if (++tentativas < 40) setTimeout(tentar, 250);
    };
    tentar();
  }

  /**
   * "Rede GAIA": o nome de exibição, com "Rede" na frente quando o nome
   * da rede não o traz. Gêmea de nomeDeExibicao em comite-gestor.js.
   */
  function nomeDeExibicao(nome) {
    const limpo = String(nome || '').trim();
    if (!limpo) return '';
    return /^redes?\b/i.test(limpo) ? limpo : ('Rede ' + limpo);
  }

  /**
   * O nome da rede no hero, acima da marca CAPES Global, pela porta
   * `rede()` do widget: a mesma espera das logos, porque o hero sobe antes
   * do Firebase e o doc da rede chega depois. Sem nome, o hero fica como
   * nasceu, com a marca do programa como título.
   */
  function nomeNoHero(dados) {
    const nome = nomeDeExibicao(dados && dados.nome);
    if (!nome) return;
    const hero = el('hero');
    if (!hero) return;
    let tentativas = 0;
    const tentar = function () {
      const w = window.CapesHeroGlobo;
      if (w && w.rede && hero.classList.contains('hgo-root')) {
        w.rede(hero, { nome: nome, nome_completo: dados.nome_completo || '' });
        return;
      }
      if (++tentativas < 40) setTimeout(tentar, 250);
    };
    tentar();
  }

  /**
   * A Rede em números, no fim do bloco de texto do hero, pela porta
   * fatos() do widget: os programas, as instituições, os temas e o total
   * aprovado, com o período na cabeça. Tudo do resumo público; sem um dado,
   * o item não entra; sem nenhum, nada entra. No celular a fileira some
   * (CSS do widget). A mesma espera das logos e do nome.
   */
  function fatosNoHero(r) {
    const hero = el('hero');
    if (!hero) return;
    const quantos = function (lista) { return Array.isArray(lista) ? lista.length : 0; };
    const itens = [];
    if (quantos(r.ppgs)) itens.push({ num: String(quantos(r.ppgs)), rotulo: 'programas de pós-graduação' });
    if (quantos(r.ies)) itens.push({ num: String(quantos(r.ies)), rotulo: 'instituições' });
    if (quantos(r.temas)) itens.push({ num: String(quantos(r.temas)), rotulo: 'temas de pesquisa' });
    const total = r.resumo ? Number(r.resumo.total) : 0;
    if (total > 0) {
      itens.push({
        pre: 'R$',
        num: (total / 1e6).toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 }),
        pos: 'mi', posTitulo: 'milhões', rotulo: 'aprovados',
      });
    }
    if (!itens.length) return;
    const anos = (Array.isArray(r.anos) ? r.anos : []).map(Number).filter(isFinite);
    const de = anos.length ? Math.min.apply(null, anos) : 0;
    const ate = anos.length ? Math.max.apply(null, anos) : 0;
    const periodo = !anos.length ? '' : (de === ate ? String(de) : de + ' a ' + ate);
    const titulo = 'A Rede em números' + (periodo ? ' · ' + periodo : '');
    let tentativas = 0;
    const tentar = function () {
      const w = window.CapesHeroGlobo;
      if (w && w.fatos && hero.classList.contains('hgo-root')) {
        w.fatos(hero, { titulo: titulo, itens: itens });
        return;
      }
      if (++tentativas < 40) setTimeout(tentar, 250);
    };
    tentar();
  }

  /* ---------- Início ---------- */

  async function init() {
    // O nome da rede vem do doc da rede, não do resumo, e só quando esta
    // página tem o hero (a prévia da seção do orçamento não tem): não vale
    // uma leitura para uma página sem onde pô-lo. Corre em paralelo ao
    // resumo; a falha fica no console e o hero segue com a marca.
    if (el('hero')) {
      lerRede().then(nomeNoHero).catch(function (e) {
        console.warn('[CGT] abertura: sem o doc da rede:', e && e.code ? e.code : e);
      });
    }
    let r = null;
    try {
      r = await lerResumo();
    } catch (e) {
      // Sem a regra publicada, ou sem o documento, a abertura é só o globo,
      // que é o que esta página sempre foi. Fica o aviso no console.
      console.warn('[CGT] abertura: sem publico/resumo:', e && e.code ? e.code : e);
      return;
    }
    if (!r) return;
    raiz.hidden = false;
    document.body.classList.add('tem-abertura');
    raiz.style.setProperty('--uc-primary', String(r.cor_primaria || '#2E7D32'));
    // Não lança: a falha do orçamento fica nele (aviso no console e a seção
    // fora da página), e o resto segue abaixo.
    montarOrcamento(r);
    try { renderAnalises(r); } catch (e) { console.warn('[CGT] abertura análises:', e); }
    logosNoHero(r);
    fatosNoHero(r);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
