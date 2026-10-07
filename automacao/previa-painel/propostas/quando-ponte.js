/* quando-ponte.js: a opção "ponte" do gráfico do cartão Quando? (prévia
   local, 07/10/2026; entra por ?orcamento=final&quando=ponte). Companheiro
   de quando-ponte.css.

   Uma ponte do acumulado (o "waterfall" dos relatórios financeiros), num
   gráfico só e com um eixo só, no lugar dos dois que o cartão tinha (as
   áreas empilhadas e a linha do acumulado):
     - cada exercício é uma coluna que flutua do acumulado do ano anterior
       ao acumulado dele: a altura é o orçamento do ano, escrito em cima
       ("+16,62 mi"); o maior exercício só ganha o rótulo em negrito e um
       traço sob o ano, porque os anos do platô diferem por menos de 1% e
       nenhum realce pode fazer um parecer muito maior que o outro;
     - o topo de cada coluna é o acumulado: um fio tracejado o leva até a
       coluna seguinte, e ele vai escrito sob o ano ("acum. 56%");
     - cada coluna tem duas partes, os temas juntos e, embaixo, o Comitê
       Gestor, no cinza que ele tem no resto da seção;
     - a última coluna, "Total", sobe do zero até o total aprovado;
     - um fio pontilhado discreto marca a metade do total, só quando o
       rótulo dele acha lugar sem tocar outro texto nem uma coluna.
   Colunas, e não áreas: os exercícios são valores discretos, e uma rampa
   entre dois anos inventaria um crescimento que não existe. Sem eixo de
   valores: toda coluna traz o próprio valor, e o acumulado vai escrito.
   Tudo sai de ctx (anos, valores, nomes e os formatadores do cartão);
   nenhum valor, ano ou nome é fixo aqui. Registra-se em
   window.CGT_ORC_QUANDO_EXTRA.ponte. */
(function () {
  'use strict';
  window.CGT_ORC_QUANDO_EXTRA = window.CGT_ORC_QUANDO_EXTRA || {};

  /** A caixa de um texto como o navegador a mede: Inter sobe cerca de uma
      altura de fonte acima da linha de base e desce um quarto dela. */
  function caixaDe(x, y, w, ancora, fs) {
    const x1 = ancora === 'end' ? x - w : (ancora === 'start' ? x : x - w / 2);
    return { x1: x1, x2: x1 + w, y1: y - fs, y2: y + fs * 0.25 };
  }
  /** Duas caixas se tocam, com a folga pedida em cada eixo. */
  function tocam(a, b, fx, fy) {
    return a.x1 < b.x2 + fx && a.x2 > b.x1 - fx && a.y1 < b.y2 + fy && a.y2 > b.y1 - fy;
  }
  /** Uma parte de coluna. Só a ponta do dado (o topo) é arredondada; a
      base fica reta, colada ao acumulado de onde a coluna sai. */
  function forma(x0, x1, yA, yB, arredondar, classe) {
    const h = yB - yA;
    if (!(h > 0)) return '';
    const r = arredondar ? Math.min(4, h / 2, (x1 - x0) / 2) : 0;
    if (!r) return '<rect class="' + classe + '" x="' + x0 + '" y="' + yA + '" width="' + (x1 - x0) + '" height="' + h + '"></rect>';
    return '<path class="' + classe + '" d="M' + x0 + ',' + yB + 'V' + (yA + r)
      + 'A' + r + ',' + r + ' 0 0 1 ' + (x0 + r) + ',' + yA + 'H' + (x1 - r)
      + 'A' + r + ',' + r + ' 0 0 1 ' + x1 + ',' + (yA + r) + 'V' + yB + 'Z"></path>';
  }

  window.CGT_ORC_QUANDO_EXTRA['ponte'] = function (ctx) {
    const esc = ctx.esc, medir = ctx.medir;
    const n = ctx.n;
    const porAno = ctx.porAno;
    const final = ctx.acumFinal;
    const temCG = !!ctx.temComite;
    const temTemas = ctx.nTemas > 0;
    const nomeCG = ctx.cgSerie ? ctx.cgSerie.nome : 'Comitê Gestor';

    /* ---------- As colunas: os exercícios e o total ---------- */
    // A base de um exercício é o acumulado do anterior (e não acumulado
    // menos total): assim o topo de uma coluna e a base da seguinte caem
    // no mesmo pixel, e o fio entre elas fica reto.
    const colunas = porAno.map(function (o, i) {
      return {
        total: false, i: i, rotulo: String(o.ano),
        base: i ? porAno[i - 1].acumulado : 0, topo: o.acumulado,
        valor: o.total, temas: o.temas, cg: temCG ? o.cg : 0,
      };
    });
    colunas.push({ total: true, i: n, rotulo: 'Total', base: 0, topo: final, valor: final, temas: 0, cg: 0 });
    const nb = colunas.length;

    /* ---------- Os números ---------- */
    // A ponte inteira numa unidade só: milhões, ou mil quando o total fica
    // abaixo de um milhão (aí sem casas, como o fmtCompacto da página).
    const emMi = final >= 1e6;
    const UNIDADE = emMi ? ' mi' : ' mil';
    function emUnidade(v, casas) {
      const c = emMi ? casas : 0;
      return (v / (emMi ? 1e6 : 1e3)).toLocaleString('pt-BR', { minimumFractionDigits: c, maximumFractionDigits: c });
    }
    function pctDoTotal(v) { return ctx.pct(v, final); }
    // Os formatos dos rótulos, do mais completo ao mais curto. Vale o
    // primeiro em que todo rótulo de exercício cabe na faixa dele e nenhum
    // texto toca outro: no celular cai o "R$" do total, depois uma casa
    // (no total também, junto com os degraus: "+6,0 mi" ao lado de
    // "21,39 mi" parece uma soma que não fecha), depois o sinal e, só no
    // fim, a unidade dos degraus (o total sempre a mantém). O sinal sai
    // antes da unidade porque o degrau já mostra que o ano soma; sem a
    // unidade, "16,6" não diz quanto. No celular de 360px, é o sinal que
    // abre espaço entre o último exercício e o total, que dividem a linha.
    const NIVEIS = [
      { casas: 2, sinal: true, unidade: true, rs: true },
      { casas: 2, sinal: true, unidade: true, rs: false },
      { casas: 1, sinal: true, unidade: true, rs: false },
      { casas: 1, sinal: false, unidade: true, rs: false },
      { casas: 1, sinal: false, unidade: false, rs: false },
    ];
    function textoAno(v, nv) {
      // Um exercício com valor que arredonda a zero na unidade da ponte
      // ("+0,0 mi") pareceria vazio: ele vai como menos que o menor valor
      // que o formato escreve ("< 0,1 mi"); o valor exato fica na dica.
      const casas = emMi ? nv.casas : 0;
      if (v > 0 && Math.round((v / (emMi ? 1e6 : 1e3)) * Math.pow(10, casas)) === 0) {
        const menor = Math.pow(10, -casas).toLocaleString('pt-BR', { minimumFractionDigits: casas, maximumFractionDigits: casas });
        return '< ' + menor + (nv.unidade ? UNIDADE : '');
      }
      return (nv.sinal ? '+' : '') + emUnidade(v, nv.casas) + (nv.unidade ? UNIDADE : '');
    }
    function textoTotal(v, nv) { return (nv.rs ? 'R$ ' : '') + emUnidade(v, nv.casas) + UNIDADE; }

    /* ---------- A dica de cada coluna ---------- */
    /** O dinheiro não se parte na dica: "R$" e a unidade ficam presos ao
        número. A dica tem no máximo 260px, e no celular a linha dos temas e
        do Comitê quebra; com espaço comum, o "R$" ficava sozinho no fim de
        uma linha e o número ia para a seguinte. */
    function inteiro(s) { return String(s).replace(/R\$ /g, 'R$\u00a0').replace(/ (mil|mi)\b/g, '\u00a0$1'); }
    function dicaDe(c) { return inteiro(textoDica(c)); }
    function textoDica(c) {
      if (c.total) return ['Total aprovado', ctx.fmtMoeda(c.valor), ctx.periodoTxt].join('|');
      let partes;
      if (c.temas > 0 && c.cg > 0) partes = 'Temas ' + ctx.fmtCompacto(c.temas) + ' e ' + nomeCG + ' ' + ctx.fmtCompacto(c.cg);
      else if (c.cg > 0) partes = 'Só o ' + nomeCG;
      else if (c.temas > 0) partes = temCG ? 'Só os temas' : 'Temas ' + ctx.fmtCompacto(c.temas);
      else partes = 'Sem valor neste exercício';
      return [
        c.rotulo,
        'No exercício: ' + ctx.fmtMoeda(c.valor),
        partes,
        'Acumulado: ' + ctx.fmtCompacto(c.topo) + ' (' + ctx.fmtPct(pctDoTotal(c.topo)) + ' do total)',
      ].join('|');
    }

    /* ---------- O desenho, na largura real da caixa ---------- */
    function svgPonte(W) {
      const banda = W / nb;
      // Colunas finas (até 24px): o resto da faixa é ar, e o fio entre
      // elas fica comprido o bastante para ler como degrau.
      const colW = Math.max(8, Math.min(24, Math.round(banda * 0.42)));
      const hPlot = W >= 700 ? 240 : (W >= 480 ? 220 : 180);
      const k = hPlot / final;
      // A linha de base em y = hPlot; o que subir acima de zero empurra o
      // desenho para baixo no fim (dy).
      const y0 = hPlot;
      function Y(v) { return Math.round(y0 - v * k); }
      colunas.forEach(function (c, j) {
        c.x = banda * (j + 0.5);
        c.x0 = Math.round(c.x - colW / 2);
        c.x1 = c.x0 + colW;
        c.yBase = c.total ? y0 : Y(c.base);
        c.yTopo = Y(c.topo);
        c.caixa = { x1: c.x0, x2: c.x1, y1: c.yTopo, y2: c.yBase };
      });
      const caixasColunas = colunas.filter(function (c) { return c.yBase > c.yTopo; }).map(function (c) { return c.caixa; });

      // Os fios do acumulado: do topo de uma coluna à base da seguinte.
      const fios = [];
      for (let j = 0; j < nb - 1; j++) {
        const a = colunas[j], b = colunas[j + 1];
        const xA = a.x1 + 3, xB = b.x0 - 3;
        if (xB - xA >= 4) fios.push({ xA: xA, xB: xB, y: a.yTopo + 0.5 });
      }

      /* Os rótulos de valor, num nível de formato: em cima de cada coluna,
         centrados nela e presos à largura do desenho. */
      function rotulosNo(nv) {
        const lista = [];
        colunas.forEach(function (c) {
          if (!(c.valor > 0)) return; // o exercício sem valor fica sem rótulo; a dica e a tabela o dizem
          const classe = c.total ? 'oqp-total-val' : 'oqp-val' + (c.i === ctx.iMax ? ' oqp-val-max' : '');
          const fs = c.total ? 14 : 12;
          const texto = c.total ? textoTotal(c.valor, nv) : textoAno(c.valor, nv);
          const w = medir(texto, classe);
          const x = Math.max(w / 2 + 1, Math.min(W - w / 2 - 1, c.x));
          const y = c.yTopo - (c.total ? 8 : 7);
          lista.push({ c: c, texto: texto, classe: classe, w: w, x: x, y: y, fs: fs, ancora: 'middle', caixa: caixaDe(x, y, w, 'middle', fs) });
        });
        return lista;
      }
      // Dois rótulos na mesma altura (o último exercício e o total, que
      // terminam no mesmo acumulado) pedem 8px entre si: com 4px, "+11,8 mi"
      // e "62,39 mi" se liam como um texto só.
      function nivelServe(lista) {
        for (let a = 0; a < lista.length; a++) {
          if (!lista[a].c.total && lista[a].w > banda - 6) return false;
          for (let b = a + 1; b < lista.length; b++) if (tocam(lista[a].caixa, lista[b].caixa, 8, 2)) return false;
          for (let j = 0; j < caixasColunas.length; j++) if (tocam(lista[a].caixa, caixasColunas[j], 1, 1)) return false;
        }
        return true;
      }
      let rotulos = null;
      for (let q = 0; q < NIVEIS.length && !rotulos; q++) {
        const tentativa = rotulosNo(NIVEIS[q]);
        if (nivelServe(tentativa)) rotulos = tentativa;
      }
      if (!rotulos) {
        // Nem o formato mais curto cabe (largura muito estreita): o rótulo
        // que tocar outro sobe acima dele.
        rotulos = rotulosNo(NIVEIS[NIVEIS.length - 1]);
        rotulos.forEach(function (r, a) {
          for (let volta = 0; volta < 12; volta++) {
            const outra = rotulos.slice(0, a).find(function (p) { return tocam(r.caixa, p.caixa, 4, 2); });
            if (!outra) break;
            r.y = outra.caixa.y1 - 2 - r.fs * 0.25 - 0.5;
            r.caixa = caixaDe(r.x, r.y, r.w, r.ancora, r.fs);
          }
        });
      }

      // A metade do total: um fio pontilhado da borda esquerda até a coluna
      // do exercício em que o acumulado passa da metade, onde ele some atrás
      // dela. Parar ali diz "a metade chega neste ano" e não corre paralelo
      // aos fios dos degraus seguintes. O rótulo vai na primeira posição
      // livre sobre o fio (no começo ou no fim dele, acima ou abaixo); sem
      // lugar para o rótulo, nada de fio solto.
      let metade = null;
      const cruza = colunas.find(function (c) { return !c.total && c.topo >= final / 2 && c.yBase > c.yTopo; }) || null;
      const ymMetade = Math.round(y0 - (final / 2) * k);
      // O fio não pode atravessar um rótulo de valor (com os dados de outra
      // rede, um degrau pode terminar logo abaixo da metade).
      const fioLivre = cruza && !rotulos.some(function (r) {
        return r.caixa.x1 < cruza.x0 && r.caixa.y1 - 2 < ymMetade + 1 && r.caixa.y2 + 2 > ymMetade;
      });
      if (n > 1 && cruza && fioLivre) {
        const ym = ymMetade;
        const xFim = cruza.x0;
        const texto = 'metade do total';
        const w = medir(texto, 'oqp-metade');
        const ocupadas = rotulos.map(function (r) { return r.caixa; }).concat(caixasColunas).concat(fios.map(function (f) {
          return { x1: f.xA, x2: f.xB, y1: f.y - 1, y2: f.y + 1 };
        }));
        const lugares = [
          { x: 1, y: ym - 5, ancora: 'start' },
          { x: xFim - 4, y: ym - 5, ancora: 'end' },
          { x: 1, y: ym + 15, ancora: 'start' },
          { x: xFim - 4, y: ym + 15, ancora: 'end' },
        ];
        for (let q = 0; q < lugares.length && !metade; q++) {
          const l = lugares[q];
          const cx = caixaDe(l.x, l.y, w, l.ancora, 12);
          if (cx.x1 < 0 || cx.x2 > xFim) continue;
          if (ocupadas.some(function (o) { return tocam(cx, o, 4, 2); })) continue;
          metade = { ym: ym, xFim: xFim, texto: texto, x: l.x, y: l.y, ancora: l.ancora, caixa: cx };
        }
      }

      // Sob a base: o ano (o maior em negrito, com um traço) e o acumulado.
      const comMarca = n > 1 && ctx.iMax >= 0;
      const yAno = y0 + 18;
      const yMarca = y0 + 24.5;
      const yAcum = y0 + (comMarca ? 41 : 36);
      /** Numa linha de textos, fica cada um que não toca o último que ficou
          (só com muitos exercícios numa caixa estreita algum sai; a dica e a
          tabela seguem com todos). */
      function ralear(lista) {
        const ficam = [];
        lista.forEach(function (t) {
          if (!ficam.length || !tocam(ficam[ficam.length - 1].caixa, t.caixa, 6, 0)) ficam.push(t);
        });
        return ficam;
      }
      const anosRot = ralear(colunas.map(function (c) {
        const forte = c.total || c.i === ctx.iMax;
        const classe = 'oqp-ano' + (forte ? ' oqp-ano-forte' : '');
        const w = medir(c.rotulo, classe);
        const x = Math.max(w / 2 + 1, Math.min(W - w / 2 - 1, c.x));
        return { c: c, texto: c.rotulo, classe: classe, w: w, x: x, caixa: caixaDe(x, yAno, w, 'middle', 12.5) };
      }));
      // O traço do maior exercício só vai sob um ano que está escrito.
      const comTraco = comMarca && anosRot.some(function (a) { return a.c.i === ctx.iMax && !a.c.total; });
      // O acumulado: "acum." em toda célula quando cabe; senão só na
      // primeira, que serve de cabeça da linha; e, se nem assim, uma linha
      // de legenda embaixo. Só sob os anos que estão escritos, para cada
      // percentual ficar sob o ano dele.
      const anosCols = colunas.filter(function (c) { return !c.total; });
      const anosVisiveis = anosRot.filter(function (a) { return !a.c.total; }).map(function (a) { return a.c; });
      function celulas(modo) {
        return anosVisiveis.map(function (c, i) {
          const texto = (modo === 'todos' || (modo === 'primeiro' && i === 0) ? 'acum. ' : '') + ctx.fmtPct(pctDoTotal(c.topo));
          const w = medir(texto, 'oqp-acum');
          const x = Math.max(w / 2 + 1, Math.min(W - w / 2 - 1, c.x));
          return { texto: texto, w: w, x: x, caixa: caixaDe(x, yAcum, w, 'middle', 12) };
        });
      }
      function linhaServe(lista, todasNaFaixa) {
        for (let i = 0; i < lista.length; i++) {
          if (todasNaFaixa && lista[i].w > banda - 8) return false;
          if (i && tocam(lista[i - 1].caixa, lista[i].caixa, 6, 0)) return false;
        }
        return true;
      }
      let acum = celulas('todos');
      let legendaAcum = false;
      if (!linhaServe(acum, true)) {
        acum = celulas('primeiro');
        if (!linhaServe(acum, false)) {
          acum = ralear(celulas('nenhum'));
          legendaAcum = true;
        }
      }
      const yLegAcum = yAcum + 17;
      const TEXTO_LEG_ACUM = 'acumulado até o ano, em % do total';

      // A altura: do texto mais alto ao mais baixo, com folga.
      const topos = rotulos.map(function (r) { return r.caixa.y1; }).concat(colunas.map(function (c) { return c.yTopo; }));
      if (metade) topos.push(metade.caixa.y1);
      const minTopo = Math.min.apply(null, topos);
      const dy = Math.ceil(3 - minTopo);
      const fundo = (legendaAcum ? yLegAcum : yAcum) + 12 * 0.25;
      const H = Math.ceil(fundo + dy + 4);

      /* ---------- O SVG ---------- */
      let s = '';
      // Fundo (sem ponteiro): a metade, os fios, a base.
      s += '<g class="oqp-fundo">';
      if (metade) s += '<line class="oqp-metade-linha" x1="1" x2="' + ctx.f1(metade.xFim) + '" y1="' + (metade.ym + 0.5) + '" y2="' + (metade.ym + 0.5) + '"></line>';
      fios.forEach(function (f) {
        s += '<line class="oqp-fio" x1="' + ctx.f1(f.xA) + '" x2="' + ctx.f1(f.xB) + '" y1="' + f.y + '" y2="' + f.y + '"></line>';
      });
      s += '<line class="oqp-base" x1="0" x2="' + W + '" y1="' + (y0 + 0.5) + '" y2="' + (y0 + 0.5) + '"></line>';
      s += '</g>';
      // As colunas: cada uma num grupo com a dica e um alvo do tamanho da
      // faixa inteira (o ponteiro acha o ano sem mirar a coluna fina).
      colunas.forEach(function (c, j) {
        s += '<g class="oqp-col' + (c.total ? ' oqp-col-total' : '') + '" data-dica="' + esc(dicaDe(c)) + '">'
          + '<rect class="oqp-alvo" x="' + ctx.f1(banda * j) + '" y="' + (-dy) + '" width="' + ctx.f1(banda) + '" height="' + H + '"></rect>';
        if (c.total) {
          s += forma(c.x0, c.x1, c.yTopo, c.yBase, true, 'oqp-seg oqp-seg-total');
        } else {
          const h = c.yBase - c.yTopo;
          if (h <= 0) {
            // Exercício sem valor: um traço no nível do acumulado.
            s += '<line class="oqp-zero" x1="' + c.x0 + '" x2="' + c.x1 + '" y1="' + (c.yTopo + 0.5) + '" y2="' + (c.yTopo + 0.5) + '"></line>';
          } else if (c.temas > 0 && c.cg > 0 && h >= 7) {
            // O Comitê Gestor embaixo e os temas em cima, com o vão de 2px
            // na cor do papel; a parte pequena guarda 2px para não sumir
            // (o valor exato fica na dica e na tabela).
            const meio = Math.min(c.yBase - 3, Math.max(c.yTopo + 3, Math.round(y0 - (c.base + c.cg) * k)));
            s += forma(c.x0, c.x1, meio + 1, c.yBase, false, 'oqp-seg oqp-seg-cg orc-tom-cg');
            s += forma(c.x0, c.x1, c.yTopo, meio - 1, true, 'oqp-seg oqp-seg-temas');
          } else {
            // Uma parte só (ou a coluna baixa demais para duas): a cor da maior.
            const doTemas = c.temas > 0 && c.temas >= c.cg;
            s += forma(c.x0, c.x1, c.yTopo, c.yBase, true, doTemas ? 'oqp-seg oqp-seg-temas' : 'oqp-seg oqp-seg-cg orc-tom-cg');
          }
        }
        s += '</g>';
      });
      // Os textos por cima de tudo, sem ponteiro (o alvo da faixa responde).
      s += '<g class="oqp-textos">';
      rotulos.forEach(function (r) {
        s += '<text class="' + r.classe + ' oqp-halo" x="' + ctx.f1(r.x) + '" y="' + ctx.f1(r.y) + '" text-anchor="middle">' + esc(r.texto) + '</text>';
      });
      if (metade) {
        s += '<text class="oqp-metade oqp-halo" x="' + ctx.f1(metade.x) + '" y="' + ctx.f1(metade.y) + '" text-anchor="' + metade.ancora + '">' + esc(metade.texto) + '</text>';
      }
      anosRot.forEach(function (a) {
        s += '<text class="' + a.classe + '" x="' + ctx.f1(a.x) + '" y="' + yAno + '" text-anchor="middle">' + esc(a.texto) + '</text>';
      });
      if (comTraco) {
        const cm = colunas[ctx.iMax];
        s += '<line class="oqp-marca" x1="' + ctx.f1(cm.x - 10) + '" x2="' + ctx.f1(cm.x + 10) + '" y1="' + yMarca + '" y2="' + yMarca + '"></line>';
      }
      acum.forEach(function (a) {
        s += '<text class="oqp-acum" x="' + ctx.f1(a.x) + '" y="' + yAcum + '" text-anchor="middle">' + esc(a.texto) + '</text>';
      });
      if (legendaAcum) {
        s += '<text class="oqp-acum" x="1" y="' + yLegAcum + '">' + esc(TEXTO_LEG_ACUM) + '</text>';
      }
      s += '</g>';

      const descricao = 'Orçamento por exercício, somado até o total aprovado: '
        + anosCols.map(function (c) {
          return c.rotulo + ', ' + ctx.fmtCompacto(c.valor) + ' no ano e ' + ctx.fmtPct(pctDoTotal(c.topo)) + ' do total no acumulado';
        }).join('; ')
        + '; total aprovado, ' + ctx.fmtCompacto(final) + '. Os valores exatos estão na tabela abaixo.';
      return '<svg class="oqp-svg" viewBox="0 0 ' + W + ' ' + H + '" width="' + W + '" height="' + H + '" role="img" aria-label="' + esc(descricao) + '">'
        + '<g transform="translate(0,' + dy + ')">' + s + '</g></svg>';
    }

    /* ---------- O cartão ---------- */
    const itens = [];
    if (temTemas) itens.push('<li><span class="orc-sw oqp-sw-temas" aria-hidden="true"></span>Temas</li>');
    if (temCG) itens.push('<li>' + ctx.swatchTom('orc-tom-cg') + esc(nomeCG) + '</li>');
    itens.push('<li><span class="orc-sw oqp-sw-total" aria-hidden="true"></span>Total</li>');
    const corpo = '<ul class="orc-legenda oqp-legenda" aria-label="Legenda do gráfico">' + itens.join('') + '</ul>'
      + '<div class="oqp-grafico"></div>';

    function desenhar(w, caixa) {
      const alvo = caixa && caixa.querySelector('.oqp-grafico');
      if (!alvo) return;
      alvo.innerHTML = svgPonte(Math.max(280, Math.floor(w)));
      ctx.ligarDicas(caixa);
    }

    // Os exercícios só do Comitê Gestor (a primeira coluna cinza) ganham uma
    // frase na medida: no gráfico, eles são o degrau baixo sem verde.
    const soCG = temTemas && temCG && ctx.soComite.length && ctx.iPrimeiroTemas >= 0
      ? ' Em ' + ctx.listar(ctx.soComite.map(String)) + ', só o ' + nomeCG + ' tem valor.'
      : '';
    return {
      corpo: corpo,
      desenhar: desenhar,
      medida: 'Como os exercícios somam o total aprovado: cada degrau é o orçamento de um ano, e o topo dele, o acumulado até ali.' + soCG,
    };
  };
})();
