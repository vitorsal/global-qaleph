/* quando-cartoes.js: a opção "cartões" do gráfico do cartão "Quando?" da
   versão final do orçamento (prévia local, ?orcamento=final&quando=cartoes;
   07/10/2026). No lugar das áreas empilhadas, que ligavam cinco exercícios
   discretos com rampas e somavam cinco camadas difíceis de comparar, a
   resposta vem em duas peças, sem eixo e sem linha entre anos:
     1. A faixa de 100%: o total aprovado dividido por exercício, cada
        segmento na largura da parte do ano, com "2027 · 27%" dentro quando
        cabe e embaixo quando não cabe (2026 tem 2%).
     2. Um cartão por exercício (lista ul/li, não botões): o ano, o valor
        grande, a parte do total, uma barrinha com os temas e o Comitê
        Gestor, o acumulado e um selo quando o ano tem marco.
   A cor segue a forma de ênfase: todo exercício em cinza neutro, e o acento
   da página só no patamar, isto é, os exercícios que ficam a até 10% do
   maior (com os dados da GAIA, 2027 a 2029, 79% do total), na faixa e no
   filete de cima do cartão. Uma rampa por ordem de ano gastaria a cor numa
   ordem que a posição e o rótulo já dão, e seria verde como a rampa dos
   temas, que a página inteira usa para tema. O patamar não exige anos
   vizinhos: com um ano zerado entre dois quase iguais, o acento só no
   maior faria um parecer bem maior que o outro; a chave sobre a faixa,
   que nomeia o patamar, só aparece quando ele é contínuo. O maior
   exercício ganha só o selo "maior exercício": 2027 e 2028 diferem em
   menos de 1%, e um acento só no maior faria 2027 parecer à frente de
   2028. Com um exercício só com valor, a faixa (uma barra de 100%) não diz
   nada e sai; ficam os cartões.
   A barrinha de cada cartão está na escala do maior exercício, não em
   100%: assim 2026 (só o Comitê Gestor) aparece pequeno, como é, e não
   como uma barra cheia de cinza do tamanho da de 2027. A barra mede a
   parte do ano no trilho com os vãos dentro dela, então a escala vale ao
   pixel. Os temas usam o primeiro tom da rampa (o de mais contraste com o
   papel nos dois temas e o mais distante do cinza do Comitê Gestor), e a
   legenda diz "os quatro temas", porque a tabela abaixo dá esse tom ao
   tema 1; o acento ao lado do cinza não passaria no validador do skill
   dataviz.
   Tudo sai do ctx (anos, valores, contagens, nomes); os textos são medidos
   na régua do cartão para escolher colunas, tamanho do número e rótulos.
   Sem biblioteca. */
(function () {
  'use strict';
  window.CGT_ORC_QUANDO_EXTRA = window.CGT_ORC_QUANDO_EXTRA || {};

  /** O patamar: os exercícios a até 10% do maior (vizinhos dele ou não). */
  const PATAMAR = 0.9;
  /** A faixa: altura, vão de papel entre segmentos, largura mínima de um
      segmento (o ano de 0,1% ainda aparece) e a folga mínima do rótulo de
      cada lado dentro dele (com menos, o rótulo passa a duas linhas ou vai
      para baixo da faixa). A altura é a da faixa por rubrica do cartão 1
      (28px), para as duas faixas da seção terem o mesmo peso; a de duas
      linhas guarda 6px de cada lado do bloco de texto (24,2px). */
  const ALTURA = 28;
  const ALTURA2 = 38; // a faixa com o rótulo em duas linhas (ano sobre o percentual)
  const VAO = 2;
  const MIN_SEG = 3;
  const FOLGA = 3;
  /** O espaço entre o ano e "· 27%" no rótulo (um tspan com dx, para a
      régua medir as duas partes sem depender do espaço do SVG). */
  const SEP = 4;
  /** O alvo do ponteiro: nunca menor que 24px. */
  const ALVO = 24;
  /** O fim do dado arredondado (só à direita; a base fica reta). */
  const RAIO = 4;
  /** A barrinha de cada cartão: o vão de papel entre as partes (o mesmo
      gap do CSS de .oqk-trilho) e o menor resto de trilho que vale
      desenhar; abaixo disso o resto seria um toco solto depois do vão. */
  const VAO_B = 2;
  const MIN_SOBRA = 6;
  /** O tamanho do número de cada cartão, do maior ao menor: com o "R$"
      enquanto cabe, sem ele no cartão estreito. */
  const VARIANTES = [
    { cls: 'oqk-vg', rs: true },
    { cls: 'oqk-vm', rs: true },
    { cls: 'oqk-vm', rs: false },
    { cls: 'oqk-vp', rs: false },
  ];

  /** Luminância relativa de [r, g, b] (0 a 255). */
  function luminancia(rgb) {
    const c = rgb.map(function (v) {
      v = v / 255;
      return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
    });
    return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
  }
  /** "#2E7D32", "#abc" ou "rgb(46, 125, 50)" em [r, g, b]; null se não ler. */
  function lerCor(s) {
    s = String(s || '').trim();
    let m = /^#([0-9a-f]{3})$/i.exec(s);
    if (m) return m[1].split('').map(function (h) { return parseInt(h + h, 16); });
    m = /^#([0-9a-f]{6})$/i.exec(s);
    if (m) return [0, 2, 4].map(function (k) { return parseInt(m[1].slice(k, k + 2), 16); });
    m = /^rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)/i.exec(s);
    if (m) return [Number(m[1]), Number(m[2]), Number(m[3])];
    return null;
  }
  /** A tinta do rótulo sobre o acento claro: branco quando lê 4,5:1, senão
      o quase-preto da página (a cor da rede muda de rede para rede). */
  function tintaSobre(rgb) {
    return 1.05 / (luminancia(rgb) + 0.05) >= 4.5 ? '#ffffff' : '#1a1a1a';
  }
  /** Um retângulo com só os cantos da direita arredondados (o fim do dado). */
  function caminho(x, y, w, h, r) {
    const f = function (v) { return (Math.round(v * 10) / 10).toString(); };
    r = Math.max(0, Math.min(r, w / 2, h / 2));
    if (!r) return 'M' + f(x) + ' ' + f(y) + 'H' + f(x + w) + 'V' + f(y + h) + 'H' + f(x) + 'Z';
    return 'M' + f(x) + ' ' + f(y) + 'H' + f(x + w - r)
      + 'A' + f(r) + ' ' + f(r) + ' 0 0 1 ' + f(x + w) + ' ' + f(y + r)
      + 'V' + f(y + h - r)
      + 'A' + f(r) + ' ' + f(r) + ' 0 0 1 ' + f(x + w - r) + ' ' + f(y + h)
      + 'H' + f(x) + 'Z';
  }

  window.CGT_ORC_QUANDO_EXTRA['cartoes'] = function (ctx) {
    const esc = ctx.esc, num = ctx.num, medir = ctx.medir, f1 = ctx.f1;
    const porAno = ctx.porAno, anos = ctx.anos, n = ctx.n;
    // A largura da faixa sai da soma dos exercícios, para as partes fecharem
    // a faixa; os percentuais escritos são os do cartão (ctx.pctAnos), os
    // mesmos da tabela e do destaque.
    const somaAnos = porAno.reduce(function (s, o) { return s + Math.max(0, num(o.total)); }, 0);

    // As duas partes da barrinha de cada cartão: os temas e o Comitê Gestor.
    // No cartão estreito, a chave usa a primeira palavra do nome ("Comitê");
    // a legenda acima dos cartões traz o nome inteiro. A parte dos temas usa
    // o tom do tema 1 (o da rampa mais distante do cinza do Comitê), que a
    // tabela logo abaixo dá ao tema 1: a legenda diz "os quatro temas", para
    // ninguém ler a barra como só o primeiro.
    const multi = ctx.nTemas > 1;
    const partes = [];
    if (ctx.nTemas > 0) {
      partes.push({
        nome: multi ? 'Temas' : 'Tema',
        legenda: multi ? 'Os ' + ctx.extenso(ctx.nTemas, 'tema', 'temas') : 'Tema',
        tom: (ctx.series[0] && ctx.series[0].tom) || 'orc-tom-1',
        de: function (o) { return num(o.temas); },
      });
    }
    if (ctx.temComite && ctx.cgSerie) {
      partes.push({ nome: ctx.cgSerie.nome, legenda: ctx.cgSerie.nome, tom: ctx.cgSerie.tom, de: function (o) { return num(o.cg); } });
    }
    partes.forEach(function (p) { p.curto = String(p.nome).split(' ')[0]; });
    const comChave = partes.length >= 2;

    // O patamar (ver o cabeçalho): todo exercício a até 10% do maior, vizinho
    // dele ou não. Nada é destacado quando ele cobre todos os exercícios com
    // valor: aí o orçamento é plano e não há o que separar.
    const comValor = porAno.filter(function (o) { return num(o.total) > 0; }).length;
    const pat = (function () {
      if (n < 2 || ctx.iMax < 0 || !(ctx.maxAno > 0)) return null;
      const lim = ctx.maxAno * PATAMAR;
      const altos = porAno.filter(function (o) { return num(o.total) >= lim; }).map(function (o) { return o.i; });
      if (!altos.length || altos.length >= comValor) return null;
      const a = altos[0], b = altos[altos.length - 1];
      const soma = altos.reduce(function (s, i) { return s + num(porAno[i].total); }, 0);
      return { altos: altos, a: a, b: b, n: altos.length, contiguo: b - a + 1 === altos.length, soma: soma, pct: ctx.pct(soma, ctx.total) };
    })();
    function noPatamar(i) { return !!pat && pat.altos.indexOf(i) >= 0; }
    const faixaPatamar = !pat ? ''
      : pat.contiguo ? (pat.n > 1 ? anos[pat.a] + ' a ' + anos[pat.b] : String(anos[pat.a]))
        : ctx.listar(pat.altos.map(function (i) { return String(anos[i]); }));
    const margemPatamar = Math.round((1 - PATAMAR) * 100) + '%';
    // A faixa só existe com dois exercícios com valor ou mais: com um, seria
    // uma barra de 100% que só repete o cartão.
    const temFaixa = comValor >= 2;

    /** A parte do exercício no total, escrita: "27%"; um ano com valor que o
        arredondamento levaria a 0% fica "<1%", para não parecer vazio. */
    function pctTxt(o) {
      const p = ctx.pctAnos[o.i];
      return p === 0 && num(o.total) > 0 ? '<1%' : ctx.fmtPct(p);
    }
    function pctAcum(o) { return ctx.pct(o.acumulado, ctx.acumFinal); }
    /** A dica de um exercício (segmento da faixa e cartão): os valores exatos. */
    function dica(o) {
      const linhas = [String(o.ano), ctx.fmtMoeda(o.total) + ', ' + pctTxt(o) + ' do total'];
      if (comChave) partes.forEach(function (p) { linhas.push(p.nome + ': ' + ctx.fmtMoeda(p.de(o))); });
      linhas.push('Acumulado: ' + ctx.fmtMoeda(o.acumulado) + ' (' + ctx.fmtPct(pctAcum(o)) + ')');
      return linhas.join('|');
    }

    /* ---------- 1. A faixa de 100% ---------- */
    function svgFaixa(W) {
      const com = porAno.filter(function (o) { return num(o.total) > 0; });
      const k = com.length;
      if (!k || !(somaAnos > 0)) return '';
      // As larguras: a parte de cada ano no que sobra dos vãos; o ano
      // minúsculo fica com MIN_SEG e os outros repartem o resto.
      const disp = W - VAO * (k - 1);
      const minimo = com.map(function (o) { return disp * num(o.total) / somaAnos < MIN_SEG; });
      const fixo = minimo.filter(Boolean).length * MIN_SEG;
      const somaLivre = com.reduce(function (s, o, j) { return s + (minimo[j] ? 0 : num(o.total)); }, 0);
      let x = 0;
      const segs = com.map(function (o, j) {
        const w = minimo[j] ? MIN_SEG : (disp - fixo) * num(o.total) / (somaLivre || 1);
        const s = { o: o, i: o.i, x: x, w: w, acento: noPatamar(o.i) };
        x += w + VAO;
        return s;
      });
      // O rótulo "2027 · 27%" numa linha, dentro do segmento quando cabe. Se
      // um segmento não o comporta numa linha mas comporta o ano sobre o
      // percentual, a faixa inteira passa a duas linhas (mais alta), para o
      // rótulo ficar dentro; o que nem assim cabe (o ano de 2%) vai para
      // baixo da faixa, numa linha.
      segs.forEach(function (s) {
        s.ano = String(s.o.ano);
        s.pctSo = pctTxt(s.o);
        s.pct = '· ' + s.pctSo;
        s.wAno = medir(s.ano, 'oqk-seg-ano');
        s.wRot = s.wAno + SEP + medir(s.pct, 'oqk-seg-pct');
        s.cabe1 = s.wRot + 2 * FOLGA <= s.w;
        s.cabe2 = Math.max(s.wAno, medir(s.pctSo, 'oqk-seg-pct')) + 2 * FOLGA <= s.w;
      });
      const duas = segs.some(function (s) { return !s.cabe1 && s.cabe2; });
      segs.forEach(function (s) { s.dentro = duas ? s.cabe2 : s.cabe1; });
      const alt = duas ? ALTURA2 : ALTURA;
      // Os de fora: sob o segmento, presos à faixa, numa linha só. Um rótulo
      // que tocaria outro não desce em escada (longe do segmento, ele vira
      // ruído): fica sem rótulo na faixa, e o valor dele segue no cartão do
      // ano, na dica e na tabela.
      const fora = [];
      segs.filter(function (s) { return !s.dentro; }).forEach(function (s) {
        const x1 = Math.max(1, Math.min(W - 1 - s.wRot, s.x + s.w / 2 - s.wRot / 2));
        if (fora.some(function (q) { return x1 < q.x2 + 12 && x1 + s.wRot > q.x1 - 12; })) { s.semRotulo = true; return; }
        fora.push({ x1: x1, x2: x1 + s.wRot });
        s.foraX = x1;
      });
      // A chave do patamar sobre a faixa, quando ele junta dois anos ou mais
      // em seguida (uma chave sobre anos salteados abraçaria o ano de fora).
      const temChave = !!pat && pat.n >= 2 && pat.contiguo;
      const yS = temChave ? 24 : 0;
      const yB = yS + alt;
      const yFora = yB + 16;
      const H = fora.length ? yFora + 5 : yB;
      // As linhas de base que centram o texto de 12px (altura de maiúscula
      // de 8,7px): uma linha; ou duas, a 15,5px uma da outra (a caixa de uma
      // linha do Inter tem 14,5px: as duas não se tocam).
      const yMeio = yS + alt / 2 + 4.3;
      const y1 = yS + (alt - 24.2) / 2 + 8.7, y2 = y1 + 15.5;

      function rotulo(s, x, y, classe, ancora) {
        return '<text class="oqk-rot ' + classe + '" x="' + f1(x) + '" y="' + f1(y) + '"' + (ancora ? ' text-anchor="' + ancora + '"' : '') + '>'
          + '<tspan class="oqk-seg-ano">' + esc(s.ano) + '</tspan>'
          + '<tspan class="oqk-seg-pct" dx="' + SEP + '">' + esc(s.pct) + '</tspan></text>';
      }
      function rotulo2(s, classe) {
        const cx = f1(s.x + s.w / 2);
        return '<text class="oqk-rot ' + classe + '" text-anchor="middle">'
          + '<tspan class="oqk-seg-ano" x="' + cx + '" y="' + f1(y1) + '">' + esc(s.ano) + '</tspan>'
          + '<tspan class="oqk-seg-pct" x="' + cx + '" y="' + f1(y2) + '">' + esc(s.pctSo) + '</tspan></text>';
      }
      function grupo(s) {
        const ultimo = s === segs[segs.length - 1];
        const r = ultimo ? RAIO : 0;
        let g = '<g class="oqk-seg-g' + (s.acento ? ' oqk-seg-g-acento' : '') + '" data-ano="' + s.i + '" data-dica="' + esc(dica(s.o)) + '">'
          + '<path class="oqk-seg ' + (s.acento ? 'oqk-seg-acento' : 'oqk-seg-neutro') + '" d="' + caminho(s.x, yS, s.w, alt, r) + '"></path>';
        // O fio de 1px por dentro do cinza claro: a borda dele lê contra o papel.
        if (!s.acento && s.w > 2) g += '<path class="oqk-fio" d="' + caminho(s.x + 0.5, yS + 0.5, s.w - 1, alt - 1, Math.max(0, r - 0.5)) + '"></path>';
        const tinta = s.acento ? 'oqk-rot-acento' : 'oqk-rot-neutro';
        if (s.dentro) {
          g += duas ? rotulo2(s, tinta) : rotulo(s, s.x + s.w / 2, yMeio, tinta, 'middle');
        } else if (!s.semRotulo) {
          g += rotulo(s, s.foraX, yFora, 'oqk-rot-fora', '');
        }
        // O alvo do ponteiro: o segmento, alargado até 24px no ano estreito,
        // e o rótulo de fora, quando há.
        const cx = s.x + s.w / 2;
        const ax1 = Math.max(0, Math.min(s.x, cx - ALVO / 2));
        const ax2 = Math.min(W, Math.max(s.x + s.w, cx + ALVO / 2));
        g += '<rect class="oqk-alvo" x="' + f1(ax1) + '" y="' + f1(yS) + '" width="' + f1(ax2 - ax1) + '" height="' + alt + '"></rect>';
        if (!s.dentro && !s.semRotulo) {
          g += '<rect class="oqk-alvo" x="' + f1(s.foraX - 2) + '" y="' + f1(yFora - 14) + '" width="' + f1(s.wRot + 4) + '" height="18"></rect>';
        }
        return g + '</g>';
      }
      // Os largos primeiro: o estreito vem por cima e o alvo alargado dele vale.
      let corpo = segs.slice().sort(function (a, b) { return b.w - a.w; }).map(grupo).join('');

      if (temChave) {
        const sa = segs.find(function (s) { return s.i === pat.a; });
        const sb = segs.find(function (s) { return s.i === pat.b; });
        const x1 = sa.x, x2 = sb.x + sb.w;
        // O rótulo mais completo que cabe no vão da chave, com as pernas dela
        // dos dois lados; senão o mais curto, centrado e preso à faixa.
        const resto = [
          '· ' + ctx.fmtCompacto(pat.soma) + ' · ' + ctx.fmtPct(pat.pct) + ' do total',
          '· ' + ctx.fmtPct(pat.pct) + ' do total',
          '· ' + ctx.fmtPct(pat.pct),
        ];
        const wFaixa = medir(faixaPatamar, 'oqk-seg-ano');
        let escolha = null;
        for (let j = 0; j < resto.length; j++) {
          const w = wFaixa + SEP + medir(resto[j], 'oqk-seg-pct');
          if (w + 2 * 22 <= x2 - x1) { escolha = { t: resto[j], w: w }; break; }
        }
        if (!escolha) {
          const t = resto[resto.length - 1];
          escolha = { t: t, w: wFaixa + SEP + medir(t, 'oqk-seg-pct') };
        }
        const tx1 = Math.max(1, Math.min(W - 1 - escolha.w, (x1 + x2) / 2 - escolha.w / 2));
        const tx2 = tx1 + escolha.w;
        const yL = 13, yLinha = 8.5, yPe = yS - 3;
        // As classes oqk-patamar*, não oqk-chave*: oqk-chave é a chave de
        // cada cartão (a lista dl), com regras de grade que não são da faixa.
        let g = '<g class="oqk-patamar" data-dica="' + esc(faixaPatamar + '|' + ctx.fmtMoeda(pat.soma) + ', ' + ctx.fmtPct(pat.pct) + ' do total|Os exercícios a até ' + margemPatamar + ' do maior') + '">';
        if (tx1 - 8 - x1 > 6) g += '<path class="oqk-patamar-linha" d="M' + f1(x1 + 0.5) + ' ' + yPe + 'V' + yLinha + 'H' + f1(tx1 - 8) + '"></path>';
        if (x2 - tx2 - 8 > 6) g += '<path class="oqk-patamar-linha" d="M' + f1(x2 - 0.5) + ' ' + yPe + 'V' + yLinha + 'H' + f1(tx2 + 8) + '"></path>';
        g += '<text class="oqk-patamar-txt" x="' + f1(tx1) + '" y="' + yL + '">'
          + '<tspan class="oqk-seg-ano">' + esc(faixaPatamar) + '</tspan>'
          + '<tspan class="oqk-seg-pct" dx="' + SEP + '">' + esc(escolha.t) + '</tspan></text>';
        const hx1 = Math.min(x1, tx1), hx2 = Math.max(x2, tx2);
        g += '<rect class="oqk-alvo" x="' + f1(hx1) + '" y="0" width="' + f1(hx2 - hx1) + '" height="' + (yS - 2) + '"></rect></g>';
        corpo += g;
      }

      const descricao = 'Parte de cada exercício no total de ' + ctx.fmtCompacto(ctx.total) + ': '
        + porAno.map(function (o) { return o.ano + ', ' + ctx.fmtCompacto(o.total) + ' (' + pctTxt(o) + ')'; }).join('; ')
        + (pat ? '. Em destaque, ' + faixaPatamar + ', com ' + ctx.fmtPct(pat.pct) + ' do total.' : '.');
      return '<svg class="oqk-svg" viewBox="0 0 ' + W + ' ' + f1(H) + '" width="' + W + '" height="' + f1(H) + '" role="img" aria-label="' + esc(descricao) + '">'
        + corpo + '</svg>';
    }

    /* ---------- 2. Os cartões por exercício ---------- */
    function partesValor(o) {
      // O exercício sem valor: "R$ 0", não "R$ 0,00" ao lado de "R$ 16,62 mi".
      if (!(num(o.total) > 0)) return { rs: true, numero: '0', unid: '' };
      const p = ctx.partesCompacto(o.total);
      return {
        rs: /^R\$\s/.test(p.numero),
        numero: p.numero.replace(/^R\$\s*/, ''),
        unid: String(p.unidade || '').trim(),
      };
    }
    /** O valor em três partes; os espaços entre elas não aparecem (a linha é
        flex) mas ficam no texto, para o leitor de tela dizer "R$ 16,62 mi". */
    function valorHtml(o, v) {
      const p = partesValor(o);
      return '<p class="oqk-valor">'
        + (v.rs && p.rs ? '<span class="oqk-vsub oqk-vmoeda">R$</span> ' : '')
        + '<span class="oqk-vnum ' + v.cls + '">' + esc(p.numero) + '</span>'
        + (p.unid ? ' <span class="oqk-vsub oqk-vunid">' + esc(p.unid) + '</span>' : '')
        + '</p>';
    }
    /** A barrinha (na escala do maior exercício), a chave com os valores das
        duas partes e o acumulado. */
    function compHtml(o, trilho, curta) {
      let barra = '';
      if (ctx.maxAno > 0 && partes.length) {
        const vis = partes.filter(function (p) { return p.de(o) > 0; });
        const tot = num(o.total);
        const fr = Math.max(0, Math.min(1, tot / ctx.maxAno));
        // A barra do ano mede fr do trilho, com os vãos dentro dela: as partes
        // repartem essa medida menos os vãos (em porcentagem pura, os vãos
        // somariam 2 a 4px e a escala sairia torta). O resto do trilho, depois
        // de mais um vão, mostra a escala (o maior exercício enche o trilho);
        // um resto menor que MIN_SOBRA seria um toco solto e fica de fora.
        const vaos = VAO_B * Math.max(0, vis.length - 1);
        const sobra = trilho * (1 - fr) - (vis.length ? VAO_B : 0);
        barra = '<div class="oqk-trilho" aria-hidden="true">'
          + vis.map(function (p, j) {
            const base = 'calc((100% * ' + fr.toFixed(5) + ' - ' + vaos + 'px) * ' + (p.de(o) / tot).toFixed(5) + ')';
            return '<span class="oqk-b ' + p.tom + (j === vis.length - 1 ? ' oqk-b-fim' : '') + '" style="flex:0 1 ' + base + '"></span>';
          }).join('')
          + (sobra >= MIN_SOBRA ? '<span class="oqk-sobra"></span>' : '')
          + '</div>';
      }
      const chave = comChave ? '<dl class="oqk-chave">' + partes.map(function (p) {
        return '<div><dt class="oqk-k-rot">' + esc(curta ? p.curto : p.nome) + '</dt><dd class="oqk-k-val">' + esc(ctx.compacto(p.de(o), true)) + '</dd></div>';
      }).join('') + '</dl>' : '';
      return '<div class="oqk-comp">' + barra + chave
        + '<p class="oqk-acum">acumulado ' + esc(ctx.fmtPct(pctAcum(o))) + '</p></div>';
    }
    /** Os selos do exercício ("só o Comitê Gestor", "entram os temas", "maior
        exercício", "último exercício"), os mesmos marcos do gráfico de áreas.
        "Maior exercício" sai quando outro ano empata com ele no centavo. */
    const empateNoMaior = porAno.some(function (o) { return o.i !== ctx.iMax && Math.abs(num(o.total) - ctx.maxAno) < 0.005; });
    function selosHtml(o) {
      const lista = (ctx.marcos(o.i, true) || []).filter(function (t) { return !(empateNoMaior && t === 'maior exercício'); });
      if (!lista.length) return '';
      return '<p class="oqk-selos">' + lista.map(function (t) {
        const max = o.i === ctx.iMax && t === 'maior exercício';
        return '<span class="oqk-selo' + (max ? ' oqk-selo-max' : '') + '">' + esc(t) + '</span>';
      }).join(' ') + '</p>';
    }
    function cartao(o, a) {
      const i = o.i;
      const span = a.span(i);
      const classes = 'oqk-cartao' + (noPatamar(i) ? ' oqk-acento' : '') + (a.largo(i) ? ' oqk-largo' : '');
      return '<li class="' + classes + '" data-ano="' + i + '" data-dica="' + esc(dica(o)) + '"' + (span > 1 ? ' style="grid-column:span ' + span + '"' : '') + '>'
        + '<div class="oqk-topo">'
        + '<p class="oqk-ano">' + esc(o.ano) + '</p>'
        + valorHtml(o, a.valor)
        + '<p class="oqk-parte"><b>' + esc(pctTxt(o)) + '</b> do total</p>'
        + '</div>'
        + compHtml(o, a.trilho, a.chaveCurta)
        + selosHtml(o)
        + '</li>';
    }

    /* As larguras que o cartão pede, medidas na régua com o CSS de cada texto. */
    function largValor(v) {
      return porAno.reduce(function (m, o) {
        const p = partesValor(o);
        return Math.max(m, (v.rs && p.rs ? medir('R$', 'oqk-vsub') + 4 : 0)
          + medir(p.numero, 'oqk-vnum ' + v.cls)
          + (p.unid ? 3 + medir(p.unid, 'oqk-vsub') : 0));
      }, 0);
    }
    function largChave(curta) {
      if (!comChave) return 0;
      return porAno.reduce(function (m, o) {
        return partes.reduce(function (mm, p) {
          return Math.max(mm, medir(curta ? p.curto : p.nome, 'oqk-k-rot') + 10 + medir(ctx.compacto(p.de(o), true), 'oqk-k-val'));
        }, m);
      }, 0);
    }
    function largSelos() {
      return porAno.reduce(function (m, o) {
        return (ctx.marcos(o.i, true) || []).reduce(function (mm, t) { return Math.max(mm, medir(t, 'oqk-selo') + 18); }, m);
      }, 0);
    }
    function largLinhas() {
      return porAno.reduce(function (m, o) {
        return Math.max(m, medir(pctTxt(o) + ' do total', 'oqk-parte') + 4,
          medir('acumulado ' + ctx.fmtPct(pctAcum(o)), 'oqk-acum'));
      }, 0);
    }

    /** O arranjo dos cartões numa largura: quantas colunas (todas numa fila
        quando o número cabe a 24px com o "R$"; senão 3 ou 2), o tamanho do
        número e quem ocupa a fila inteira. Fila incompleta não sobra: com
        um cartão a mais, o primeiro toma a fila e põe a barrinha à direita,
        alinhada à última coluna; com dois ou mais, os primeiros dividem a
        primeira fila. A barrinha tem a mesma largura em todo cartão, para a
        escala do maior exercício valer de um cartão ao outro. */
    function arranjo(W) {
      const vao = W >= 760 ? 16 : 12;
      const larg = function (c) { return (W - (c - 1) * vao) / c; };
      // O piso de um cartão: o número no menor tamanho, a chave com o nome
      // curto, o selo mais largo e as linhas de texto.
      const piso = Math.ceil(Math.max(largValor(VARIANTES[VARIANTES.length - 1]), largChave(true), largSelos(), largLinhas())) + 2;
      const confortavel = Math.max(piso, Math.ceil(largValor(VARIANTES[1])) + 2);
      // Fora da fila única, 3 ou 2 colunas só com a chave de nome inteiro:
      // a chave curta fica para manter todos os anos numa fila; com 3
      // colunas apertadas no celular, 2 leem melhor.
      const cheio = Math.max(piso, Math.ceil(largChave(false)) + 2);
      let c = 1;
      if (n > 1 && larg(n) >= confortavel) c = n;
      else if (n > 3 && larg(3) >= cheio) c = 3;
      else if (n > 1 && larg(2) >= piso) c = 2;
      const resto = c > 1 ? n % c : 0;
      let cols = c, spanN = 1, nPrim = 0, spanP = 1;
      if (resto >= 2) { cols = c * resto; spanN = resto; nPrim = resto; spanP = c; }
      else if (resto === 1) { nPrim = 1; spanP = c; }
      const largoUm = c === 1 && W >= 2 * piso + vao;
      const tile = c === 1 ? (largoUm ? (W - vao) / 2 : W) : larg(c);
      let valor = VARIANTES[VARIANTES.length - 1];
      for (let k = 0; k < VARIANTES.length; k++) {
        if (largValor(VARIANTES[k]) + 2 <= tile) { valor = VARIANTES[k]; break; }
      }
      return {
        vao: vao, cols: cols, trilho: tile, valor: valor, chaveCurta: largChave(false) + 2 > tile,
        span: function (i) { return i < nPrim ? spanP : spanN; },
        largo: function (i) { return c === 1 ? largoUm : (resto === 1 && i === 0); },
      };
    }
    function montarCartoes(lista, W) {
      const a = arranjo(W);
      lista.style.gridTemplateColumns = 'repeat(' + a.cols + ', minmax(0, 1fr))';
      lista.style.setProperty('--oqk-trilho', Math.floor(a.trilho) + 'px');
      lista.style.setProperty('--oqk-vao', a.vao + 'px');
      lista.innerHTML = porAno.map(function (o) { return cartao(o, a); }).join('');
    }

    /* ---------- O realce ligado: o ponteiro num ano (segmento ou cartão)
       acende o outro e apaga os demais segmentos da faixa ---------- */
    function ligarRealce(caixa) {
      if (caixa._oqkRealce) return;
      caixa._oqkRealce = true;
      const opt = { signal: ctx.sinal };
      function marcar(ano) {
        if (ano === caixa._oqkAtivo) return;
        caixa._oqkAtivo = ano;
        caixa.querySelectorAll('.oqk-ligado').forEach(function (e) { e.classList.remove('oqk-ligado'); });
        const faixa = caixa.querySelector('.oqk-faixa');
        if (faixa) faixa.classList.toggle('oqk-ligado-on', ano != null);
        if (ano != null) caixa.querySelectorAll('[data-ano="' + ano + '"]').forEach(function (e) { e.classList.add('oqk-ligado'); });
      }
      function sob(ev) {
        const alvo = ev.target && ev.target.closest ? ev.target.closest('[data-ano]') : null;
        marcar(alvo && caixa.contains(alvo) ? alvo.getAttribute('data-ano') : null);
      }
      caixa.addEventListener('pointermove', sob, opt);
      caixa.addEventListener('pointerdown', sob, opt);
      caixa.addEventListener('pointerleave', function (ev) { if (ev.pointerType === 'mouse') marcar(null); }, opt);
      document.addEventListener('pointerdown', function (ev) { if (!caixa.contains(ev.target)) marcar(null); }, opt);
    }

    function desenhar(w, caixa) {
      const W = Math.max(240, Math.floor(w));
      const faixa = caixa.querySelector('.oqk-faixa');
      if (faixa) {
        // A tinta do rótulo sobre o acento no tema claro sai da cor da rede
        // (no escuro o acento é a cor clareada e a tinta é sempre escura).
        try {
          const rgb = lerCor(getComputedStyle(ctx.raiz).getPropertyValue('--uc-primary'));
          if (rgb) faixa.style.setProperty('--oqk-acento-ink-claro', tintaSobre(rgb));
        } catch (e) { /* fica a tinta padrão do CSS */ }
        faixa.classList.remove('oqk-ligado-on');
        faixa.innerHTML = svgFaixa(W);
      }
      const lista = caixa.querySelector('.oqk-anos');
      if (lista) montarCartoes(lista, W);
      caixa._oqkAtivo = null;
      ctx.ligarDicas(caixa);
      ligarRealce(caixa);
    }

    // O esqueleto: as duas peças com cabeçalho; a faixa e os cartões são
    // desenhados na largura real (os cartões já vêm num arranjo padrão, para
    // a lista existir mesmo antes do primeiro desenho).
    const legenda = comChave
      ? '<ul class="orc-legenda oqk-legenda" aria-label="Legenda das barras de cada exercício">'
        + partes.map(function (p) { return '<li>' + ctx.swatchTom(p.tom) + esc(p.legenda) + '</li>'; }).join('') + '</ul>'
      : '';
    const padrao = {
      vao: 16, cols: n, trilho: 140, valor: VARIANTES[1], chaveCurta: false,
      span: function () { return 1; }, largo: function () { return false; },
    };
    const corpo = (temFaixa
      ? '<div class="oqk-bloco">'
        + '<div class="oqk-cab"><p class="orc-rotulo">Parte de cada exercício no total</p>'
        + '<p class="oqk-total">Total <b>' + esc(ctx.fmtCompacto(ctx.total)) + '</b></p></div>'
        + '<div class="oqk-faixa"></div>'
        + '</div>'
      : '')
      + '<div class="oqk-bloco">'
      + '<div class="oqk-cab"><p class="orc-rotulo">Orçamento de cada exercício</p>' + legenda + '</div>'
      + '<ul class="oqk-anos" aria-label="Orçamento por exercício">'
      + porAno.map(function (o) { return cartao(o, padrao); }).join('')
      + '</ul>'
      + '</div>';
    const comPartes = comChave ? ', com a parte ' + (multi ? 'dos temas' : 'do tema') + ' e a do ' + ctx.cgSerie.nome + '.' : '.';

    return {
      corpo: corpo,
      desenhar: desenhar,
      medida: temFaixa
        ? 'Como o total aprovado se distribui pelos exercícios, e o orçamento de cada ano' + comPartes
        : 'O orçamento de cada exercício' + comPartes,
    };
  };
})();
