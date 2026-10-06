/* ======================================================================
   orcamento-fluxo.js: proposta B, "Fluxo do dinheiro", para a secao do
   orcamento da abertura publica da Rede GAIA. So a previa local carrega
   este arquivo; a abertura escolhe por `?orcamento=fluxo`.

   O que desenha, no lugar dos KPIs (com as secoes Comite Gestor e Valores
   por Tema de producao escondidas):
     1. a cabeca: numero-heroi do total, leitura em texto, quatro medidas
        e a composicao por rubrica;
     2. o diagrama de fluxo (Sankey em SVG, curvas de Bezier a mao): a Rede
        a esquerda, os quatro temas e o Comite Gestor no meio, as quatro
        rubricas a direita; seletor de exercicio (Total, 2026..2030) por
        botoes; passar, focar ou fixar um no destaca as fitas ligadas.
        Abaixo de 640px de largura util o diagrama vira vertical;
     3. o Comite Gestor por instituicao (seis cartoes, com a tabela por
        exercicio);
     4. os quatro temas (valor, rubricas, exercicios, e os PPGs por
        instituicao: o nome do PPG abre a caixa de orcamento dele).

   Regras: HTML e SVG sem biblioteca; cores de dado pela API (COR_RUBRICA,
   SERIE_COR, cor de cada IES); fundo e texto so por token; todo elemento
   interativo e <button>; sem onclick em linha; sem animacao continua.
   ====================================================================== */
(function () {
  'use strict';

  window.CGT_ABERTURA_VARIANTES_EXTRA = window.CGT_ABERTURA_VARIANTES_EXTRA || {};
  window.CGT_ABERTURA_VARIANTES_EXTRA.orcamento = window.CGT_ABERTURA_VARIANTES_EXTRA.orcamento || {};

  /* As quatro rubricas, na ordem em que aparecem na coluna da direita
     (da maior para a menor no total): a ordem e fixa em todos os
     exercicios, para a cor e a posicao seguirem a rubrica e nao o valor. */
  const RUBRICAS = [
    { chave: 'bolsas', nome: 'Bolsas', curto: 'Bolsas' },
    { chave: 'missoes_trabalho', nome: 'Missões de trabalho', curto: 'Missões' },
    { chave: 'manutencao_projetos', nome: 'Manutenção de projetos', curto: 'Manutenção' },
    { chave: 'acoes_institucionais', nome: 'Ações institucionais', curto: 'Ações' },
  ];
  const LARGURA_VERTICAL = 640;

  window.CGT_ABERTURA_VARIANTES_EXTRA.orcamento['fluxo'] = function (r, api, raiz) {
    raiz.classList.add('orc-fluxo');
    const m = modelo(r, api);
    raiz.innerHTML = htmlCabeca(m, r, api)
      + htmlFluxo(m, api)
      + htmlComite(m, api)
      + htmlTemas(m, r, api)
      + htmlFonte(r, api);
    ligarFluxo(raiz, m, api);
    ligarAbreFecha(raiz);
    ligarPpgs(raiz, r, api);
  };

  /* ---------- Utilidades ---------- */

  function soma(lista) { return (lista || []).reduce(function (s, x) { return s + x; }, 0); }
  function pct(v, t) { return t > 0 ? (v / t * 100).toFixed(1).replace('.', ',') + '%' : '0%'; }
  function f1(n) { return Math.round(n * 10) / 10; }
  function lista(nomes) {
    const l = nomes.slice();
    if (l.length <= 1) return l.join('');
    const ultimo = l.pop();
    return l.join(', ') + ' e ' + ultimo;
  }

  /* ---------- O modelo: valores por destino, rubrica e exercicio ---------- */

  function modelo(r, api) {
    const num = api.num;
    const anos = (r.anos || []).map(Number);
    const serie = function (rubricas, chave) {
      const l = api.linhaRubrica(rubricas, chave);
      return anos.map(function (_, i) { return l && l.valores ? num(l.valores[i]) : 0; });
    };
    const zeros = function () { return anos.map(function () { return 0; }); };

    const temas = (r.temas || []).slice().sort(function (a, b) { return num(a.numero) - num(b.numero); });
    const meio = temas.map(function (t, i) {
      const por = {};
      RUBRICAS.forEach(function (rb) { por[rb.chave] = serie(t.rubricas, rb.chave); });
      const porAno = anos.map(function (_, k) { return RUBRICAS.reduce(function (s, rb) { return s + por[rb.chave][k]; }, 0); });
      const n = t.numero != null ? t.numero : i + 1;
      return { id: 'tema-' + n, tipo: 'tema', tag: 'Tema ' + n, curto: 'T' + n, nome: t.tema,
        cor: api.SERIE_COR[i % api.SERIE_COR.length], tema: t, por: por, porAno: porAno, total: soma(porAno) };
    });

    const porC = {};
    RUBRICAS.forEach(function (rb) { porC[rb.chave] = zeros(); });
    const instituicoes = ((r.comite && r.comite.instituicoes) || []).map(function (inst) {
      const por = {};
      RUBRICAS.forEach(function (rb) {
        por[rb.chave] = serie(inst.rubricas, rb.chave);
        por[rb.chave].forEach(function (v, k) { porC[rb.chave][k] += v; });
      });
      const porAno = anos.map(function (_, k) { return RUBRICAS.reduce(function (s, rb) { return s + por[rb.chave][k]; }, 0); });
      const tot = api.linhaRubrica(inst.rubricas, 'Total');
      return { ies: inst.ies, papel: inst.papel, por: por, porAno: porAno,
        total: tot ? num(tot.total) : soma(porAno),
        presentes: RUBRICAS.filter(function (rb) { return !!api.linhaRubrica(inst.rubricas, rb.chave); }) };
    });
    const comitePorAno = anos.map(function (_, k) { return RUBRICAS.reduce(function (s, rb) { return s + porC[rb.chave][k]; }, 0); });
    const comite = { id: 'comite', tipo: 'comite', tag: 'Comitê Gestor', curto: 'CG', nome: 'Comitê Gestor',
      cor: null, por: porC, porAno: comitePorAno, total: soma(comitePorAno), instituicoes: instituicoes };

    const destinos = meio.concat([comite]);
    const rubricas = RUBRICAS.map(function (rb) {
      const porAno = anos.map(function (_, k) { return destinos.reduce(function (s, d) { return s + d.por[rb.chave][k]; }, 0); });
      return { id: rb.chave, tipo: 'rubrica', chave: rb.chave, nome: rb.nome, curto: rb.curto,
        cor: api.COR_RUBRICA[rb.chave] || '#999', porAno: porAno, total: soma(porAno) };
    });
    const porAno = anos.map(function (_, k) { return destinos.reduce(function (s, d) { return s + d.porAno[k]; }, 0); });
    const totalCalc = soma(porAno);
    const total = num(r.resumo && r.resumo.total) || totalCalc;

    const corIes = {};
    (r.ies || []).forEach(function (i) { corIes[i.sigla] = i.cor || '#999'; });
    const ies = (r.ies || []).slice().sort(function (a, b) { return num(a.ordem) - num(b.ordem); });

    return {
      anos: anos, temas: meio, comite: comite, destinos: destinos, rubricas: rubricas,
      porAno: porAno, total: total, totalCalc: totalCalc,
      totalTemas: soma(meio.map(function (t) { return t.total; })),
      corIes: corIes, ies: ies,
      ppgsDe: function (t) {
        return (r.ppgs || []).filter(function (p) { return Array.isArray(p.temas) && p.temas.indexOf(t.tema) !== -1; });
      },
    };
  }

  /** Uma vista do fluxo: o total (k = -1) ou um exercicio (k = indice em anos). */
  function vista(m, k) {
    const val = function (o) { return k < 0 ? o.total : o.porAno[k]; };
    const nos = {};
    const rede = { id: 'rede', tipo: 'rede', nome: 'Rede GAIA', tag: 'Rede', curto: 'Rede', col: 0, valor: 0, cor: null };
    nos.rede = rede;
    const meio = [], rub = [], zerados = [];
    m.destinos.forEach(function (d) {
      const no = { id: d.id, tipo: d.tipo, nome: d.nome, tag: d.tag, curto: d.curto, cor: d.cor, col: 1, valor: val(d), fonte: d };
      nos[d.id] = no;
      if (no.valor > 0) meio.push(no); else zerados.push(no);
    });
    m.rubricas.forEach(function (rb) {
      const no = { id: rb.id, tipo: 'rubrica', nome: rb.nome, tag: rb.curto, curto: rb.curto, cor: rb.cor, col: 2, valor: val(rb), fonte: rb };
      nos[rb.id] = no;
      if (no.valor > 0) rub.push(no); else zerados.push(no);
    });
    rede.valor = soma(meio.map(function (n) { return n.valor; }));
    const links = [];
    meio.forEach(function (d) {
      links.push({ s: rede, t: d, valor: d.valor });
      rub.forEach(function (rb) {
        const v = k < 0 ? soma(d.fonte.por[rb.id]) : d.fonte.por[rb.id][k];
        if (v > 0) links.push({ s: d, t: rb, valor: v });
      });
    });
    links.forEach(function (l, i) { l.i = i; });
    return { k: k, ano: k < 0 ? null : m.anos[k], rede: rede, meio: meio, rub: rub, zerados: zerados, links: links, nos: nos, total: rede.valor };
  }

  /* ---------- 1. A cabeca ---------- */

  function htmlCabeca(m, r, api) {
    const esc = api.esc, fmtCompacto = api.fmtCompacto, fmtMoeda = api.fmtMoeda, fmtInt = api.fmtInt;
    const anos = m.anos;
    const periodo = anos.length ? anos[0] + ' a ' + anos[anos.length - 1] : '';
    const totTemas = m.totalTemas, totComite = m.comite.total;
    const bolsas = m.rubricas.filter(function (x) { return x.chave === 'bolsas'; })[0];
    const maiorRub = m.rubricas.slice().sort(function (a, b) { return b.total - a.total; })[0];
    const porCem = function (v) { return Math.round(v / m.total * 100); };
    let iMaior = 0;
    m.porAno.forEach(function (v, i) { if (v > m.porAno[iMaior]) iMaior = i; });
    const nPpgs = (r.ppgs || []).length;
    const nIes = (r.ies || []).length;
    const bolsasRede = (((r.analises || {}).bolsas || {}).grupos || []).filter(function (g) { return g.chave === 'rede'; })[0];
    const cotas = bolsasRede ? api.num(bolsasRede.cotas) : 0;

    const leitura = 'De cada R$ 100, R$ ' + porCem(totTemas) + ' vão para os quatro temas e R$ ' + porCem(totComite)
      + ' para o Comitê Gestor. ' + (maiorRub ? maiorRub.nome + ' é a maior rubrica: R$ ' + porCem(maiorRub.total) + ' de cada R$ 100.' : '');

    const tile = function (cor, rot, val, sub) {
      return '<div class="of-tile" style="--of-cor:' + esc(cor) + '">'
        + '<span class="of-tile-rot">' + esc(rot) + '</span>'
        + '<span class="of-tile-val">' + esc(val) + '</span>'
        + '<span class="of-tile-sub">' + esc(sub) + '</span></div>';
    };
    const tiles = tile('var(--of-acento)', 'Quatro temas', fmtCompacto(totTemas), pct(totTemas, m.total) + ' do total · ' + api.plural(nPpgs, 'programa', 'programas'))
      + tile('var(--of-comite)', 'Comitê Gestor', fmtCompacto(totComite), pct(totComite, m.total) + ' do total · ' + api.plural(m.comite.instituicoes.length || nIes, 'instituição', 'instituições'))
      + (bolsas ? tile(bolsas.cor, 'Bolsas', fmtCompacto(bolsas.total), pct(bolsas.total, m.total) + ' do total' + (cotas ? ' · ' + api.plural(cotas, 'cota', 'cotas') : '')) : '')
      + tile('var(--mapa-detalhe)', 'Maior exercício: ' + (anos[iMaior] || ''), fmtCompacto(m.porAno[iMaior] || 0), pct(m.porAno[iMaior] || 0, m.total) + ' do total');

    const pilha = '<div class="of-pilha" role="img" aria-label="' + esc('Composição por rubrica: ' + m.rubricas.map(function (x) { return x.nome + ' ' + fmtCompacto(x.total) + ' (' + pct(x.total, m.total) + ')'; }).join('; ')) + '">'
      + m.rubricas.map(function (x) {
        return '<i style="flex-basis:' + (x.total / m.total * 100).toFixed(2) + '%;background:' + esc(x.cor) + '"><span class="of-sr">' + esc(x.nome + ' ' + pct(x.total, m.total)) + '</span></i>';
      }).join('') + '</div>'
      + '<ul class="of-legenda-rub" aria-label="Rubricas">' + m.rubricas.map(function (x) {
        return '<li><i style="background:' + esc(x.cor) + '"></i><span class="of-leg-nome">' + esc(x.nome) + '</span>'
          + '<span class="of-leg-val">' + esc(fmtCompacto(x.total)) + '</span><span class="of-leg-pct">' + esc(pct(x.total, m.total)) + '</span></li>';
      }).join('') + '</ul>';

    return '<div class="of-cabeca">'
      + '<div class="of-hero">'
      + '<p class="of-hero-rot">Orçamento aprovado · ' + esc(periodo) + '</p>'
      + '<p class="of-heroi">' + esc(fmtCompacto(m.total)) + '</p>'
      + '<p class="of-hero-sub">' + esc(fmtMoeda(m.total)) + ' em ' + esc(api.plural(anos.length, 'exercício', 'exercícios')) + ', ' + esc(periodo) + '</p>'
      + '<p class="of-hero-leitura">' + esc(leitura) + '</p>'
      + '</div>'
      + '<div class="of-tiles">' + tiles + '</div>'
      + '<div class="of-composicao"><p class="of-sub-rot">Composição por rubrica, ' + esc(periodo) + '</p>' + pilha + '</div>'
      + '</div>';
  }

  /* ---------- 2. O fluxo ---------- */

  function htmlFluxo(m, api) {
    const esc = api.esc, fmtCompacto = api.fmtCompacto;
    const maxAno = Math.max.apply(null, m.porAno.concat([1]));
    const botoes = [-1].concat(m.anos.map(function (_, i) { return i; })).map(function (k) {
      const rot = k < 0 ? 'Total' : String(m.anos[k]);
      const sub = k < 0 ? m.anos[0] + ' a ' + m.anos[m.anos.length - 1] : '';
      const v = k < 0 ? m.total : m.porAno[k];
      const barra = k < 0 ? 100 : (v / maxAno * 100);
      return '<button type="button" class="of-ano" data-ano="' + k + '" aria-pressed="' + (k < 0 ? 'true' : 'false') + '"'
        + ' aria-label="' + esc((k < 0 ? 'Total, ' + sub : 'Exercício ' + rot) + ': ' + fmtCompacto(v) + (k < 0 ? '' : ', ' + pct(v, m.total) + ' do total')) + '">'
        + '<span class="of-ano-rot">' + esc(rot) + (sub ? ' <small>' + esc(sub) + '</small>' : '') + '</span>'
        + '<span class="of-ano-val">' + esc(fmtCompacto(v)) + '</span>'
        + '<span class="of-ano-barra" aria-hidden="true"><i style="width:' + barra.toFixed(1) + '%"></i></span>'
        + '</button>';
    }).join('');
    return '<section class="of-bloco of-fluxo" aria-labelledby="of-fluxo-tit">'
      + '<div class="of-bloco-cab"><h2 class="of-h2" id="of-fluxo-tit">Para onde vai o dinheiro</h2>'
      + '<p class="of-medida">Da Rede para os quatro temas e o Comitê Gestor, e deles para as rubricas. A largura de cada fita é o valor; passe o mouse, toque ou use o teclado num destino ou numa rubrica para destacar os fluxos ligados a ele, e clique para fixar.</p></div>'
      + '<div class="of-anos" role="group" aria-label="Exercício">' + botoes + '</div>'
      + '<p class="of-nota-ano" aria-live="polite"></p>'
      + '<div class="of-diagrama"></div>'
      + '<div class="of-legenda" aria-label="Destinos e rubricas da vista"></div>'
      + '<p class="of-leitura" aria-live="polite"></p>'
      + '</section>';
  }

  function ligarFluxo(raiz, m, api) {
    const secao = raiz.querySelector('.of-fluxo');
    const area = secao.querySelector('.of-diagrama');
    const legenda = secao.querySelector('.of-legenda');
    const leitura = secao.querySelector('.of-leitura');
    const notaAno = secao.querySelector('.of-nota-ano');
    const esc = api.esc, fmtCompacto = api.fmtCompacto, fmtMoeda = api.fmtMoeda;

    let v = vista(m, -1);
    let fixo = null;        // o no' fixado por clique: id
    let larguraAnterior = -1;

    function corDe(no) {
      if (no.cor) return no.cor;
      const cs = getComputedStyle(raiz);
      if (no.tipo === 'comite') return (cs.getPropertyValue('--of-comite') || '#6D6A66').trim();
      return (cs.getPropertyValue('--mapa-nome') || '#1a1a1a').trim();
    }
    function nomeVista() { return v.k < 0 ? m.anos[0] + ' a ' + m.anos[m.anos.length - 1] : 'exercício ' + v.ano; }
    function rotuloNo(no) {
      return (no.tag && no.tag !== no.nome ? no.tag + ', ' : '') + no.nome + ': ' + fmtCompacto(no.valor) + ', ' + pct(no.valor, v.total)
        + (v.k < 0 ? ' do total' : ' de ' + v.ano) + '. Destacar os fluxos.';
    }

    /* O desenho, em pixels reais da largura atual: nada escala, os rotulos
       em HTML ficam exatamente onde os nos estao. */
    function desenhar() {
      const Wc = Math.max(280, Math.floor(area.clientWidth));
      larguraAnterior = Wc;
      const vertical = Wc < LARGURA_VERTICAL;
      raiz.classList.toggle('of-vertical', vertical);

      const nt = vertical ? 12 : 14;
      const gap = vertical ? 8 : 26;
      const laneTop = vertical ? 48 : 46;
      const degrau = 40;      // vertical: a segunda linha de rotulos das rubricas
      const laneBottom = vertical ? 8 + degrau + 44 : 0;
      let B, D, largura, altura, offB;
      if (!vertical) {
        const Hp = Wc >= 1000 ? 520 : 460;
        const rotuloDir = Wc >= 1000 ? 200 : 170;
        B = Hp;
        D = [0, Math.round((Wc - rotuloDir - nt) / 2 - nt / 2), Wc - rotuloDir - nt];
        largura = Wc; altura = laneTop + Hp; offB = laneTop;
      } else {
        const L = 132;
        B = Wc;
        D = [laneTop, laneTop + nt + L, laneTop + 2 * (nt + L)];
        largura = Wc; altura = laneTop + 3 * nt + 2 * L + laneBottom; offB = 0;
      }
      const xy = function (b, d) { return vertical ? f1(b) + ',' + f1(d) : f1(d) + ',' + f1(offB + b); };

      const cols = [[v.rede], v.meio, v.rub];
      cols.forEach(function (l, c) {
        const g = c === 0 ? 0 : gap;
        const util = B - g * Math.max(0, l.length - 1);
        const escala = v.total > 0 ? util / v.total : 0;
        let b = 0;
        l.forEach(function (no) {
          no.tam = Math.max(no.valor * escala, 2);
          no.b0 = b; no.b1 = b + no.tam; no.d0 = D[c]; no.d1 = D[c] + nt;
          b += no.tam + g;
        });
      });
      // Fitas: na saida ordenadas pelo destino, na chegada pela origem, para
      // nao se cruzarem a toa.
      const escala = v.total > 0 ? (B - gap * Math.max(0, v.meio.length - 1)) / v.total : 0;
      const porNo = {};
      v.links.forEach(function (l) {
        (porNo[l.s.id] = porNo[l.s.id] || { out: [], in: [] }).out.push(l);
        (porNo[l.t.id] = porNo[l.t.id] || { out: [], in: [] }).in.push(l);
      });
      Object.keys(porNo).forEach(function (id) {
        const no = v.nos[id];
        const escalaNo = no.valor > 0 ? no.tam / no.valor : 0;
        let b = no.b0;
        porNo[id].out.sort(function (a, c) { return a.t.b0 - c.t.b0; }).forEach(function (l) { l.sb0 = b; l.sb1 = b + l.valor * escalaNo; b = l.sb1; });
        b = no.b0;
        porNo[id].in.sort(function (a, c) { return a.s.b0 - c.s.b0; }).forEach(function (l) { l.tb0 = b; l.tb1 = b + l.valor * escalaNo; b = l.tb1; });
      });
      void escala;

      let defs = '', fitas = '', nos = '', ticks = '';
      v.links.forEach(function (l) {
        const mid = (l.s.d1 + l.t.d0) / 2;
        const d = 'M' + xy(l.sb0, l.s.d1) + ' C' + xy(l.sb0, mid) + ' ' + xy(l.tb0, mid) + ' ' + xy(l.tb0, l.t.d0)
          + ' L' + xy(l.tb1, l.t.d0) + ' C' + xy(l.tb1, mid) + ' ' + xy(l.sb1, mid) + ' ' + xy(l.sb1, l.s.d1) + ' Z';
        const c0 = l.s.tipo === 'rede' ? corDe(l.t) : corDe(l.s);
        const c1 = corDe(l.t);
        const gid = 'of-g-' + l.i;
        defs += '<linearGradient id="' + gid + '" gradientUnits="userSpaceOnUse" '
          + (vertical ? 'x1="0" x2="0" y1="' + f1(l.s.d1) + '" y2="' + f1(l.t.d0) + '"' : 'y1="0" y2="0" x1="' + f1(l.s.d1) + '" x2="' + f1(l.t.d0) + '"')
          + '><stop offset="0" stop-color="' + esc(c0) + '"/><stop offset="1" stop-color="' + esc(c1) + '"/></linearGradient>';
        const titulo = (l.s.tipo === 'rede' ? 'Rede para ' + l.t.nome : l.s.tag + ' para ' + l.t.nome) + ': ' + fmtMoeda(l.valor)
          + ' (' + pct(l.valor, l.s.valor) + ' de ' + (l.s.tipo === 'rede' ? 'tudo' : l.s.tag) + ')';
        fitas += '<path class="of-fita" data-fita="' + l.i + '" d="' + d + '" fill="url(#' + gid + ')"><title>' + esc(titulo) + '</title></path>';
      });
      [v.rede].concat(v.meio, v.rub).forEach(function (no) {
        const x = vertical ? no.b0 : no.d0, y = vertical ? no.d0 : offB + no.b0;
        const w = vertical ? no.tam : nt, h = vertical ? nt : no.tam;
        const cls = 'of-no-svg' + (no.tipo === 'rede' ? ' of-no-rede' : no.tipo === 'comite' ? ' of-no-comite' : '');
        nos += '<rect class="' + cls + '" data-no="' + no.id + '" x="' + f1(x) + '" y="' + f1(y) + '" width="' + f1(w) + '" height="' + f1(h) + '" rx="2"'
          + (no.cor ? ' fill="' + esc(no.cor) + '"' : '') + '><title>' + esc(no.nome + ': ' + fmtMoeda(no.valor) + ' (' + pct(no.valor, v.total) + ')') + '</title></rect>';
        if (vertical && no.col === 2) {
          const i = v.rub.indexOf(no);
          const cx = (no.b0 + no.b1) / 2, y0 = no.d1, y1 = no.d1 + 6 + (i % 2 ? degrau : 0);
          ticks += '<line class="of-tick" x1="' + f1(cx) + '" x2="' + f1(cx) + '" y1="' + f1(y0) + '" y2="' + f1(y1) + '"/>';
        }
      });
      const tituloSvg = 'Diagrama de fluxo do orçamento, ' + nomeVista() + ': da Rede (' + fmtCompacto(v.total) + ') para '
        + v.meio.map(function (n) { return n.nome; }).join(', ') + ', e deles para ' + v.rub.map(function (n) { return n.nome; }).join(', ')
        + '. Os valores estão nos rótulos e na leitura abaixo.';
      area.innerHTML = '<svg class="of-svg" width="' + largura + '" height="' + altura + '" viewBox="0 0 ' + largura + ' ' + altura + '" role="img" aria-label="' + esc(tituloSvg) + '" focusable="false">'
        + '<defs>' + defs + '</defs><g class="of-fitas">' + fitas + '</g><g class="of-ticks">' + ticks + '</g><g class="of-nos">' + nos + '</g></svg>'
        + '<div class="of-rotulos"></div>';
      area.style.height = altura + 'px';

      /* Os rotulos, em HTML por cima do SVG: botoes de verdade. */
      const rot = area.querySelector('.of-rotulos');
      const bloco = function (cls, html, estilo) {
        const d = document.createElement('div');
        d.className = cls; d.innerHTML = html; d.setAttribute('style', estilo);
        rot.appendChild(d);
        return d;
      };
      const botao = function (no, cls, html, estilo) {
        const b = document.createElement('button');
        b.type = 'button'; b.className = 'of-no ' + cls; b.setAttribute('data-no', no.id);
        b.setAttribute('aria-pressed', fixo === no.id ? 'true' : 'false');
        b.setAttribute('aria-label', rotuloNo(no));
        b.style.setProperty('--of-cor', corDe(no));
        b.innerHTML = html; b.setAttribute('style', b.getAttribute('style') + ';' + estilo);
        rot.appendChild(b);
        return b;
      };
      const valorHtml = function (no, semPct) {
        return '<span class="of-no-val">' + esc(fmtCompacto(no.valor)) + (semPct ? '' : ' <small>' + esc(pct(no.valor, v.total)) + '</small>') + '</span>';
      };

      if (!vertical) {
        bloco('of-rot-rede', '<span class="of-rot-cab">Rede GAIA</span><span class="of-rot-val">' + esc(fmtCompacto(v.total)) + ' <small>' + esc(nomeVista()) + '</small></span>', 'left:0;top:0');
        bloco('of-rot-col', 'Temas e Comitê Gestor', 'left:' + (D[1] + nt + 8) + 'px;top:0');
        bloco('of-rot-col', 'Rubricas', 'left:' + (D[2] + nt + 10) + 'px;top:0');
        v.meio.forEach(function (no) {
          botao(no, 'of-no-meio', '<span class="of-no-tag">' + esc(no.tag) + '</span>'
            + (no.tag !== no.nome ? '<span class="of-no-nome">' + esc(no.nome) + '</span>' : '') + valorHtml(no),
            'left:' + (D[1] + nt + 8) + 'px;top:' + f1(offB + (no.b0 + no.b1) / 2) + 'px;max-width:' + Math.max(150, D[2] - D[1] - nt - 60) + 'px');
        });
        v.rub.forEach(function (no) {
          botao(no, 'of-no-rub', '<span class="of-no-nome">' + esc(no.nome) + '</span>' + valorHtml(no),
            'left:' + (D[2] + nt + 10) + 'px;top:' + f1(offB + (no.b0 + no.b1) / 2) + 'px;width:' + (largura - D[2] - nt - 10) + 'px');
        });
      } else {
        bloco('of-rot-rede', '<span class="of-rot-cab">Rede GAIA</span><span class="of-rot-val">' + esc(fmtCompacto(v.total)) + ' <small>' + esc(nomeVista()) + '</small></span>', 'left:0;top:0');
        // Pilula com sigla e valor; se, medida, nao couber na largura do no'
        // (mais a folga do intervalo), fica so' a sigla: o valor esta no chip.
        const pilulas = [];
        v.meio.forEach(function (no) {
          const b = botao(no, 'of-no-meio of-no-pilula', '<span class="of-no-tag">' + esc(no.curto) + '</span>' + valorHtml(no, true),
            'left:' + f1((no.b0 + no.b1) / 2) + 'px;top:' + f1(no.d0 + nt / 2) + 'px');
          pilulas.push([b, no.tam + gap - 2]);
        });
        pilulas.forEach(function (par) {
          if (par[0].offsetWidth > par[1]) {
            const val = par[0].querySelector('.of-no-val');
            if (val) val.remove();
          }
          // Centrada no no', mas sem vazar da area (o primeiro e o ultimo).
          const w = par[0].offsetWidth, centro = parseFloat(par[0].style.left);
          par[0].style.left = f1(Math.max(0, Math.min(largura - w, centro - w / 2))) + 'px';
          par[0].style.transform = 'translateY(-50%)';
        });
        const feitos = [];
        v.rub.forEach(function (no, i) {
          const b = botao(no, 'of-no-rub of-no-base', '<span class="of-no-nome">' + esc(no.curto) + '</span>' + valorHtml(no, true),
            'left:0;top:' + f1(no.d1 + 8 + (i % 2 ? degrau : 0)) + 'px');
          feitos.push([b, (no.b0 + no.b1) / 2]);
        });
        // Centrado no no', mas dentro da area: o rotulo de um no' estreito na
        // ponta encosta na borda em vez de vazar.
        feitos.forEach(function (par) {
          const w = par[0].offsetWidth;
          let esq = par[1] - w / 2;
          esq = Math.max(0, Math.min(largura - w, esq));
          par[0].style.left = f1(esq) + 'px';
        });
      }

      legenda.innerHTML = v.meio.concat(v.rub).map(function (no) {
        return '<button type="button" class="of-chip" data-no="' + no.id + '" aria-pressed="' + (fixo === no.id ? 'true' : 'false') + '"'
          + ' aria-label="' + esc(rotuloNo(no)) + '" style="--of-cor:' + esc(corDe(no)) + '"><i aria-hidden="true"></i>'
          + '<span>' + esc(no.tag !== no.nome && no.tipo === 'tema' ? no.tag + ' · ' + no.nome : no.nome) + '</span><b>' + esc(fmtCompacto(no.valor)) + '</b></button>';
      }).join('');

      aplicar(fixo ? { no: fixo } : null, true);
    }

    /* Os conjuntos ligados a um no' ou a uma fita. */
    function ligados(sel) {
      const fitas = {}, nos = {};
      if (!sel) return null;
      if (sel.fita != null) {
        const l = v.links[sel.fita];
        if (!l) return null;
        fitas[l.i] = true; nos[l.s.id] = true; nos[l.t.id] = true;
        return { fitas: fitas, nos: nos };
      }
      const no = v.nos[sel.no];
      if (!no || no.valor <= 0) return null;
      if (no.tipo === 'rede') return null;
      nos[no.id] = true; nos.rede = true;
      if (no.col === 1) {
        v.links.forEach(function (l) { if (l.s === no || l.t === no) { fitas[l.i] = true; nos[l.s.id] = true; nos[l.t.id] = true; } });
      } else {
        v.links.forEach(function (l) { if (l.t === no) { fitas[l.i] = true; nos[l.s.id] = true; } });
        v.links.forEach(function (l) { if (l.s.tipo === 'rede' && nos[l.t.id]) fitas[l.i] = true; });
      }
      return { fitas: fitas, nos: nos };
    }

    function aplicar(sel, soLeitura) {
      const lig = ligados(sel);
      area.querySelectorAll('.of-fita').forEach(function (p) {
        const on = lig && lig.fitas[Number(p.getAttribute('data-fita'))];
        p.classList.toggle('of-on', !!(lig && on));
        p.classList.toggle('of-off', !!(lig && !on));
      });
      area.querySelectorAll('.of-no-svg').forEach(function (n) {
        n.classList.toggle('of-off', !!(lig && !lig.nos[n.getAttribute('data-no')]));
      });
      secao.querySelectorAll('.of-no, .of-chip').forEach(function (b) {
        const id = b.getAttribute('data-no');
        b.classList.toggle('of-dim', !!(lig && !lig.nos[id]));
        b.classList.toggle('of-on', !!(lig && sel && sel.no === id));
        b.setAttribute('aria-pressed', fixo === id ? 'true' : 'false');
      });
      if (soLeitura !== false) leitura.textContent = textoLeitura(fixo ? { no: fixo } : null);
    }

    function textoLeitura(sel) {
      const no = sel && sel.no ? v.nos[sel.no] : null;
      if (no && no.valor > 0 && no.tipo !== 'rede') {
        const partes = [];
        if (no.col === 1) {
          v.links.filter(function (l) { return l.s === no; }).sort(function (a, b) { return b.valor - a.valor; })
            .forEach(function (l) { partes.push(l.t.nome + ' ' + fmtCompacto(l.valor) + ' (' + pct(l.valor, no.valor) + ')'); });
          return 'Em destaque: ' + (no.tag !== no.nome ? no.tag + ', ' : '') + no.nome + ': ' + fmtMoeda(no.valor) + ', ' + pct(no.valor, v.total)
            + (v.k < 0 ? ' do total' : ' de ' + v.ano) + '. Vai para ' + lista(partes) + '.';
        }
        v.links.filter(function (l) { return l.t === no; }).sort(function (a, b) { return b.valor - a.valor; })
          .forEach(function (l) { partes.push(l.s.tag + ' ' + fmtCompacto(l.valor) + ' (' + pct(l.valor, no.valor) + ')'); });
        return 'Em destaque: ' + no.nome + ': ' + fmtMoeda(no.valor) + ', ' + pct(no.valor, v.total)
          + (v.k < 0 ? ' do total' : ' de ' + v.ano) + '. Vem de ' + lista(partes) + '.';
      }
      const temasV = v.meio.filter(function (n) { return n.tipo === 'tema'; });
      const somaTemas = soma(temasV.map(function (n) { return n.valor; }));
      const comiteV = v.nos.comite ? v.nos.comite.valor : 0;
      return (v.k < 0 ? 'Total, ' + nomeVista() + ': ' + fmtMoeda(m.total) : 'Exercício ' + v.ano + ': ' + fmtMoeda(v.total) + ', ' + pct(v.total, m.total) + ' do total')
        + '. ' + (temasV.length ? api.plural(temasV.length, 'tema recebe', 'temas recebem') + ' ' + fmtCompacto(somaTemas) + ' (' + pct(somaTemas, v.total) + ')' : 'Nenhum tema tem valor')
        + ' e o Comitê Gestor ' + fmtCompacto(comiteV) + ' (' + pct(comiteV, v.total) + '). Por rubrica: '
        + lista(v.rub.map(function (n) { return n.nome + ' ' + fmtCompacto(n.valor) + ' (' + pct(n.valor, v.total) + ')'; })) + '.';
    }

    function textoNotaAno() {
      if (!v.zerados.length) return '';
      const nomes = v.zerados.map(function (n) { return n.tipo === 'tema' ? n.tag : n.nome; });
      const comQuem = v.meio.map(function (n) { return n.nome; });
      return 'Sem valor em ' + v.ano + ': ' + lista(nomes) + '. ' + (comQuem.length === 1 ? 'Só ' + comQuem[0] + ' tem recurso neste exercício, em '
        + lista(v.rub.map(function (n) { return n.nome.toLowerCase(); })) + '.' : '');
    }

    function escolherAno(k) {
      v = vista(m, k);
      if (fixo && (!v.nos[fixo] || v.nos[fixo].valor <= 0)) fixo = null;
      secao.querySelectorAll('.of-ano').forEach(function (b) { b.setAttribute('aria-pressed', Number(b.getAttribute('data-ano')) === k ? 'true' : 'false'); });
      notaAno.textContent = textoNotaAno();
      notaAno.hidden = !notaAno.textContent;
      desenhar();
    }

    /* Eventos, delegados na secao: pilulas, rotulos, chips e os nos do SVG. */
    const noDe = function (alvo) {
      const el = alvo && alvo.closest ? alvo.closest('[data-no], [data-fita]') : null;
      if (!el || !secao.contains(el)) return null;
      if (el.hasAttribute('data-fita')) return { fita: Number(el.getAttribute('data-fita')) };
      return { no: el.getAttribute('data-no') };
    };
    secao.addEventListener('mouseover', function (e) {
      const s = noDe(e.target);
      if (s) aplicar(s, false);
    });
    secao.addEventListener('mouseout', function (e) {
      const s = noDe(e.target);
      if (s) aplicar(fixo ? { no: fixo } : null, false);
    });
    secao.addEventListener('focusin', function (e) { const s = noDe(e.target); if (s) aplicar(s, false); });
    secao.addEventListener('focusout', function (e) { const s = noDe(e.target); if (s) aplicar(fixo ? { no: fixo } : null, false); });
    secao.addEventListener('click', function (e) {
      const ano = e.target.closest ? e.target.closest('.of-ano') : null;
      if (ano && secao.contains(ano)) { escolherAno(Number(ano.getAttribute('data-ano'))); return; }
      const s = noDe(e.target);
      if (s && s.no != null) {
        fixo = fixo === s.no ? null : s.no;
        aplicar(fixo ? { no: fixo } : null);
        return;
      }
      if (fixo && area.contains(e.target)) { fixo = null; aplicar(null); }
    });
    secao.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && fixo) { fixo = null; aplicar(null); }
    });

    // Redesenha quando a largura muda (e quando o tema muda, pela cor do
    // Comite Gestor e da Rede, que vem de token).
    const redesenhar = function () { if (Math.floor(area.clientWidth) !== larguraAnterior) desenhar(); };
    if ('ResizeObserver' in window) new ResizeObserver(redesenhar).observe(area);
    else window.addEventListener('resize', redesenhar);
    if ('MutationObserver' in window) {
      new MutationObserver(function () { desenhar(); }).observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
    }

    escolherAno(-1);
  }

  /* ---------- 3. Comite Gestor por instituicao ---------- */

  function htmlComite(m, api) {
    const esc = api.esc, fmtCompacto = api.fmtCompacto, fmtMoeda = api.fmtMoeda;
    const c = m.comite;
    const insts = c.instituicoes.slice().sort(function (a, b) { return b.total - a.total; });
    if (!insts.length) return '';
    const maxTot = Math.max.apply(null, insts.map(function (i) { return i.total; }).concat([1]));
    const porRub = RUBRICAS.map(function (rb) { return { rb: rb, total: soma(c.por[rb.chave]) }; }).filter(function (x) { return x.total > 0; });
    const sub = porRub.map(function (x) { return x.rb.curto + ' ' + fmtCompacto(x.total); }).join(' · ');

    const cartao = function (inst, idx) {
      const cor = m.corIes[inst.ies] || '#999';
      const barras = inst.presentes.map(function (rb) {
        const v = soma(inst.por[rb.chave]);
        return '<li><span class="of-barra-rot"><i style="background:' + esc(api.COR_RUBRICA[rb.chave]) + '"></i>' + esc(rb.curto) + '</span>'
          + '<span class="of-barra-val">' + esc(fmtCompacto(v)) + '</span>'
          + '<span class="of-barra-trilho"><i style="width:' + (v / maxTot * 100).toFixed(1) + '%;background:' + esc(api.COR_RUBRICA[rb.chave]) + '"></i></span></li>';
      }).join('');
      const idTab = 'of-inst-anos-' + idx;
      // Exercicios nas linhas, rubricas nas colunas: cabe num terco da
      // largura com os centavos. O "R$" fica no cabecalho, nao em cada celula.
      const reais = function (x) { return x ? fmtMoeda(x).replace('R$ ', '') : '0'; };
      const tabela = '<div class="of-rolagem"><table class="of-tabela"><caption>' + esc(inst.ies + ', por exercício e rubrica, em reais') + '</caption>'
        + '<thead><tr><th scope="col">Ano</th>' + inst.presentes.map(function (rb) { return '<th scope="col">' + esc(rb.curto) + '</th>'; }).join('') + '<th scope="col">Total</th></tr></thead><tbody>'
        + m.anos.map(function (a, k) {
          return '<tr><th scope="row">' + esc(a) + '</th>' + inst.presentes.map(function (rb) { return '<td>' + esc(reais(inst.por[rb.chave][k])) + '</td>'; }).join('')
            + '<td>' + esc(reais(inst.porAno[k])) + '</td></tr>';
        }).join('')
        + '<tr class="of-tabela-total"><th scope="row">Total</th>' + inst.presentes.map(function (rb) { return '<td>' + esc(reais(soma(inst.por[rb.chave]))) + '</td>'; }).join('')
        + '<td>' + esc(reais(inst.total)) + '</td></tr>'
        + '</tbody></table></div>';
      return '<article class="of-cartao of-inst" style="--of-cor:' + esc(cor) + '">'
        + '<header class="of-inst-cab"><span class="of-inst-sigla">' + esc(inst.ies) + '</span>'
        + '<span class="of-inst-papel">' + esc(inst.papel === 'coordenadora' ? 'Coordenadora' : 'Associada') + '</span>'
        + '<span class="of-inst-total">' + esc(fmtCompacto(inst.total)) + ' <small>' + esc(pct(inst.total, c.total)) + '</small></span></header>'
        + '<ul class="of-barras">' + barras + '</ul>'
        + '<button type="button" class="of-toggle" aria-expanded="false" aria-controls="' + idTab + '">Por exercício</button>'
        + '<div id="' + idTab + '" class="of-dobra" hidden>' + tabela + '</div>'
        + '</article>';
    };
    return '<section class="of-bloco of-comite" aria-labelledby="of-comite-tit">'
      + '<div class="of-bloco-cab"><h2 class="of-h2" id="of-comite-tit">Comitê Gestor por instituição</h2>'
      + '<p class="of-medida">' + esc(fmtMoeda(c.total)) + ' (' + esc(pct(c.total, m.total)) + ' do total) em ' + esc(api.plural(insts.length, 'instituição', 'instituições')) + ': ' + esc(sub) + '. As barras estão na mesma escala em todos os cartões.</p></div>'
      + '<div class="of-grade-inst">' + insts.map(cartao).join('') + '</div>'
      + '</section>';
  }

  /* ---------- 4. Os quatro temas e seus programas ---------- */

  function htmlTemas(m, r, api) {
    const esc = api.esc, fmtCompacto = api.fmtCompacto, fmtMoeda = api.fmtMoeda, fmtInt = api.fmtInt, num = api.num;
    if (!m.temas.length) return '';
    const anosTema = m.anos.map(function (a, i) { return { ano: a, i: i }; }).filter(function (x) {
      return m.temas.some(function (t) { return t.porAno[x.i] > 0; });
    });
    const maxAnoTema = Math.max.apply(null, m.temas.map(function (t) { return Math.max.apply(null, t.porAno); }).concat([1]));
    const coordenadora = (m.ies.filter(function (i) { return i.papel === 'coordenadora'; })[0] || {}).sigla;
    const ordemIes = {};
    m.ies.forEach(function (i, k) { ordemIes[i.sigla] = k; });

    const cartao = function (t, idx) {
      const ppgs = m.ppgsDe(t.tema);
      const porInst = {};
      ppgs.forEach(function (p) { (porInst[p.ies] = porInst[p.ies] || []).push(p); });
      const siglas = Object.keys(porInst).sort(function (a, b) { return (ordemIes[a] != null ? ordemIes[a] : 99) - (ordemIes[b] != null ? ordemIes[b] : 99); });
      const rubs = RUBRICAS.map(function (rb) { return { rb: rb, total: soma(t.por[rb.chave]) }; }).filter(function (x) { return x.total > 0; });
      const pilha = '<div class="of-pilha of-pilha-tema" role="img" aria-label="' + esc('Por rubrica: ' + rubs.map(function (x) { return x.rb.nome + ' ' + fmtCompacto(x.total) + ' (' + pct(x.total, t.total) + ')'; }).join('; ')) + '">'
        + rubs.map(function (x) { return '<i style="flex-basis:' + (x.total / t.total * 100).toFixed(2) + '%;background:' + esc(api.COR_RUBRICA[x.rb.chave]) + '"></i>'; }).join('') + '</div>'
        + '<ul class="of-legenda-rub of-legenda-mini">' + rubs.map(function (x) {
          return '<li><i style="background:' + esc(api.COR_RUBRICA[x.rb.chave]) + '"></i><span class="of-leg-nome">' + esc(x.rb.curto) + '</span><span class="of-leg-val">' + esc(fmtCompacto(x.total)) + '</span><span class="of-leg-pct">' + esc(pct(x.total, t.total)) + '</span></li>';
        }).join('') + '</ul>';
      const anos = '<div class="of-anos-mini" role="img" aria-label="' + esc('Por exercício: ' + anosTema.map(function (x) { return x.ano + ' ' + fmtCompacto(t.porAno[x.i]); }).join('; ')) + '">'
        + anosTema.map(function (x) {
          const v = t.porAno[x.i];
          return '<div class="of-ano-mini"><span class="of-ano-mini-col"><i style="height:' + Math.max(2, v / maxAnoTema * 44).toFixed(0) + 'px;background:' + esc(t.cor) + '"></i></span>'
            + '<span class="of-ano-mini-rot">' + esc(x.ano) + '</span><span class="of-ano-mini-val">' + esc(fmtCompacto(v)) + '</span></div>';
        }).join('') + '</div>';
      const meta = [
        t.tema.coordenador ? 'Coordenação: ' + t.tema.coordenador : '',
        api.plural((t.tema.ies_participantes || []).length, 'instituição', 'instituições'),
        api.plural(ppgs.length, 'programa', 'programas'),
      ].filter(Boolean).join(' · ');
      const extra = [
        (t.tema.ods || []).length ? api.plural((t.tema.ods || []).length, 'ODS', 'ODS') : '',
        (t.tema.politicas || []).length ? api.plural((t.tema.politicas || []).length, 'política pública', 'políticas públicas') : '',
        num(t.tema.acoes) ? api.plural(num(t.tema.acoes), 'ação', 'ações') : '',
        num(t.tema.indicadores) ? api.plural(num(t.tema.indicadores), 'indicador', 'indicadores') : '',
      ].filter(Boolean).join(' · ');
      const idLista = 'of-tema-ppgs-' + idx;
      const listaPpgs = siglas.map(function (sigla) {
        const l = porInst[sigla];
        return '<div class="of-inst-bloco">'
          + '<div class="of-inst-bloco-cab"><i style="background:' + esc(m.corIes[sigla] || '#999') + '"></i><span>' + esc(sigla) + '</span>'
          + (sigla === coordenadora ? '<em>coordenadora</em>' : '') + '<small>' + esc(api.plural(l.length, 'PPG', 'PPGs')) + '</small></div>'
          + '<ul class="of-ppgs">' + l.map(function (p) {
            const nc = api.corNota(p.nota);
            const i = (r.ppgs || []).indexOf(p);
            const nome = p.orcamento && i >= 0
              ? '<button type="button" class="of-ppg-btn" data-ppg="' + i + '" aria-haspopup="dialog" aria-label="' + esc(p.ppg + ', nota ' + (p.nota || 'sem nota') + ': abrir o orçamento do programa') + '">' + esc(p.ppg) + '</button>'
              : '<span class="of-ppg-nome">' + esc(p.ppg) + '</span>';
            return '<li><span class="of-nota" style="background:' + esc(nc.bg) + ';color:' + esc(nc.text) + '" title="' + esc('Nota ' + (p.nota || '')) + '">' + esc(p.nota || '·') + '<span class="of-sr">' + esc(' nota') + '</span></span>' + nome + '</li>';
          }).join('') + '</ul></div>';
      }).join('');
      return '<article class="of-cartao of-tema" style="--of-cor:' + esc(t.cor) + '">'
        + '<header class="of-tema-cab"><span class="of-tema-tag"><i></i>' + esc(t.tag) + '</span>'
        + '<h3 class="of-tema-nome">' + esc(t.nome) + '</h3>'
        + '<p class="of-tema-meta">' + esc(meta) + '</p></header>'
        + '<div class="of-tema-num"><span class="of-tema-total">' + esc(fmtCompacto(t.total)) + '</span>'
        + '<span class="of-tema-pct">' + esc(pct(t.total, m.total)) + ' do total · ' + esc(pct(t.total, m.totalTemas)) + ' dos temas · ' + esc(fmtMoeda(t.total)) + '</span></div>'
        + pilha + anos
        + (extra ? '<p class="of-tema-extra">' + esc(extra) + '</p>' : '')
        + '<button type="button" class="of-toggle of-toggle-ppgs" aria-expanded="false" aria-controls="' + idLista + '">Ver os ' + esc(api.plural(ppgs.length, 'programa', 'programas')) + '</button>'
        + '<div id="' + idLista + '" class="of-dobra of-ppgs-wrap" hidden>' + listaPpgs + '</div>'
        + '</article>';
    };
    const nota = (r.ppgs_orcamento && r.ppgs_orcamento.nota) || '';
    return '<section class="of-bloco of-temas" aria-labelledby="of-temas-tit">'
      + '<div class="of-bloco-cab"><h2 class="of-h2" id="of-temas-tit">Os quatro temas e seus programas</h2>'
      + '<p class="of-medida">' + esc(fmtMoeda(m.totalTemas)) + ' (' + esc(pct(m.totalTemas, m.total)) + ' do total), de ' + esc(anosTema.length ? anosTema[0].ano + ' a ' + anosTema[anosTema.length - 1].ano : '') + ', em ' + esc(fmtInt((r.ppgs || []).length)) + ' programas de pós-graduação. O nome do programa abre o orçamento dele.</p></div>'
      + '<div class="of-grade-temas">' + m.temas.map(cartao).join('') + '</div>'
      + (nota ? '<p class="of-nota-rateio">' + esc(nota) + '</p>' : '')
      + '</section>';
  }

  function htmlFonte(r, api) {
    const fonte = (r.ppgs_orcamento && r.ppgs_orcamento.fonte) || '';
    return '<p class="of-fonte"><i class="fi fi-rr-info" aria-hidden="true"></i><span>Valores aprovados na proposta, por exercício e rubrica; a execução ainda não é pública.'
      + (fonte ? ' Fonte: ' + api.esc(fonte) + '.' : '') + '</span></p>';
  }

  /* ---------- Abre e fecha (tabelas por exercicio, listas de PPGs) ---------- */

  function ligarAbreFecha(raiz) {
    raiz.querySelectorAll('.of-toggle').forEach(function (b) {
      b.addEventListener('click', function () {
        const alvo = document.getElementById(b.getAttribute('aria-controls'));
        if (!alvo) return;
        const aberto = b.getAttribute('aria-expanded') === 'true';
        b.setAttribute('aria-expanded', aberto ? 'false' : 'true');
        alvo.hidden = aberto;
        if (b.classList.contains('of-toggle-ppgs')) {
          b.textContent = (aberto ? 'Ver os ' : 'Ocultar os ') + b.textContent.replace(/^(Ver|Ocultar) os /, '');
        }
      });
    });
  }

  function ligarPpgs(raiz, r, api) {
    raiz.querySelectorAll('.of-ppg-btn').forEach(function (b) {
      b.addEventListener('click', function () {
        const p = (r.ppgs || [])[Number(b.getAttribute('data-ppg'))];
        if (p) api.abrirPopupPpg(r, p, b);
      });
    });
  }
})();
