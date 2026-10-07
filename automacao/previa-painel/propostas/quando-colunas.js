/* quando-colunas.js: a opção "colunas" do gráfico do cartão "Quando?" na
   versão final do orçamento (prévia local, 07/10/2026). Entra por
   ?orcamento=final&quando=colunas e se registra em
   window.CGT_ORC_QUANDO_EXTRA.colunas; o cartão chama a função com o
   contexto dele (ctx) e desenha o que ela devolve.

   Por que colunas: os exercícios são valores discretos, um por ano. As
   áreas empilhadas ligavam um ano ao seguinte com rampas, e de 2026 para
   2027 parecia haver um crescimento contínuo que não existe. Aqui cada
   exercício é uma coluna própria, empilhada por tema e Comitê Gestor na
   ordem da pilha do cartão (Comitê Gestor na base, tema 1 no topo): lida de
   cima para baixo, a coluna repete a ordem da legenda. O total de cada
   exercício vai sobre a coluna; o do maior, em negrito.

   Sem eixo dos valores: toda coluna traz o próprio total escrito, e o
   valor de cada parte está na dica e na tabela. Um eixo com grade só
   repetiria os totais e tomaria largura das colunas. O acumulado deixa de
   ser um segundo gráfico: vira uma fileira discreta de percentuais sob os
   anos, alinhada às colunas. Sob o eixo, uma nota só onde ela explica algo
   (o exercício em que só o Comitê Gestor tem valor e o maior exercício),
   e só quando cabe sem encostar em outra; a do Comitê vem primeiro, porque
   a coluna pequena e cinza é o que o leitor não entende sozinho. A medida
   do cartão repete esse fato para o caso de a nota não caber.

   Ao passar o ponteiro ou tocar: numa parte da coluna, a dica da parte, e
   a mesma série acesa nos outros anos (para comparar um tema ao longo do
   tempo, o que a pilha sozinha não deixa); no resto da banda do ano, o
   resumo do exercício, com a coluna dele acesa; num percentual do
   acumulado, as colunas que ele soma.

   Tudo sai do ctx: anos, séries, totais, formatadores e a régua de texto.
   Nenhum valor, ano, nome ou contagem fixo no código. */
(function () {
  'use strict';
  window.CGT_ORC_QUANDO_EXTRA = window.CGT_ORC_QUANDO_EXTRA || {};

  /* As medidas fixas do desenho, em px. */
  const VAO = 2;          // o vão na cor do papel entre as partes de uma coluna
  const RAIO = 4;         // o topo da coluna arredonda; a base fica reta, no eixo
  const FRACAO = 0.58;    // a coluna toma 58% da banda do exercício; o resto é ar
  const COL_MAX = 78;     // e não passa disto, para não pesar na tela larga
  const COL_MIN = 6;      // nem mais fina que isto, com muitos anos numa caixa estreita
  const ALVO_MIN = 10;    // a parte fina demais ganha um alvo de 10px para a dica
  const ESMAECE = 0.45;   // a opacidade do que sai de foco enquanto a dica está aberta
  /** O corpo das letras, em px, igual ao CSS (o "P" é o da tela estreita, .oqc-p). */
  const CORPO = { total: 13, totalP: 12, ano: 13, anoP: 12, nota: 12, acum: 12 };
  /** O passo entre duas linhas de nota empilhadas. */
  const ENTRELINHA = 15;
  /** O espaço sem quebra, por código: no fonte ele seria invisível. */
  const NBSP = String.fromCharCode(160);
  /** O rótulo do acumulado, em versal como os rótulos da seção ("POR
      RUBRICA"); a versal vai no texto, para a régua medir o que se vê. */
  const ROT_ACUM = 'ACUMULADO AO FIM DO ANO';

  /** A caixa de um texto pela linha de base, como o navegador a mede na
      Inter: sobe 0,97 do corpo e desce 0,25. */
  function caixaDe(x, y, w, corpo, ancora) {
    const x1 = ancora === 'start' ? x : ancora === 'end' ? x - w : x - w / 2;
    return { x1: x1, x2: x1 + w, y1: y - corpo * 0.97, y2: y + corpo * 0.25 };
  }
  function colide(a, b, folga) {
    return a.x1 < b.x2 + folga && a.x2 > b.x1 - folga && a.y1 < b.y2 && a.y2 > b.y1;
  }
  /** Um retângulo com os dois cantos de cima arredondados (o topo da
      coluna) e os de baixo retos; com r = 0, o retângulo simples. */
  function caminho(f1, x, y, w, h, r) {
    r = Math.max(0, Math.min(r, w / 2, h));
    if (r < 0.5) return 'M' + f1(x) + ',' + f1(y) + 'H' + f1(x + w) + 'V' + f1(y + h) + 'H' + f1(x) + 'Z';
    return 'M' + f1(x) + ',' + f1(y + h) + 'V' + f1(y + r)
      + 'A' + f1(r) + ',' + f1(r) + ' 0 0 1 ' + f1(x + r) + ',' + f1(y)
      + 'H' + f1(x + w - r)
      + 'A' + f1(r) + ',' + f1(r) + ' 0 0 1 ' + f1(x + w) + ',' + f1(y + r)
      + 'V' + f1(y + h) + 'Z';
  }

  window.CGT_ORC_QUANDO_EXTRA['colunas'] = function (ctx) {
    const esc = ctx.esc, f1 = ctx.f1, medir = ctx.medir, num = ctx.num;
    const anos = ctx.anos || [];
    const n = ctx.n || anos.length;
    const porAno = ctx.porAno || [];
    const legenda = ctx.legendaSeries || [];
    const pilha = ctx.pilha || [];
    // Como a coluna se divide: por tema, e Comitê Gestor quando há. Sem
    // temas, a coluna é toda do Comitê e não há o que dividir; com uma
    // série só, nada se empilha.
    const porQuem = ctx.nTemas ? 'por tema' + (ctx.temComite ? ' e Comitê Gestor' : '') : 'todo do Comitê Gestor';
    const empilha = legenda.length > 1;

    /** O percentual escrito sem enganar nas pontas: uma parte que existe
        não vira "0%", e uma que ainda não é o todo não vira "100%" (um
        acumulado de 99,6% arredondado pareceria o orçamento inteiro um ano
        antes da hora). No meio, o arredondamento do cartão. */
    function pctTxt(parte, todo, curto) {
      if (!(parte > 0) || !(todo > 0)) return ctx.fmtPct(0);
      if (parte >= todo) return ctx.fmtPct(100);
      const p = ctx.pc(parte, todo);
      if (p < 0.5) return curto ? '<1%' : 'menos de 1%';
      if (p >= 99.5) return ctx.fmtPct(99);
      return ctx.fmtPct(ctx.pct(parte, todo));
    }
    // O acumulado ao fim de cada ano, em percentual do acumulado final: só
    // o ano em que ele se completa dá 100%, e no meio a conta é a mesma do
    // destaque do cartão.
    const pcts = porAno.map(function (o) { return pctTxt(o.acumulado, ctx.acumFinal, true); });

    /** Só o Comitê Gestor tem valor no exercício (e há temas na proposta,
        senão a nota não diria nada). */
    function soComite(i) {
      return !!(ctx.nTemas && ctx.temComite && (ctx.soComite || []).indexOf(anos[i]) >= 0);
    }
    /** A posição da série na legenda: a classe que liga as partes da mesma
        série de um ano a outro, para o realce sob o ponteiro. */
    function idxSerie(sr) {
      const k = legenda.findIndex(function (s) { return s.chave === sr.chave; });
      return k >= 0 ? k : legenda.length + pilha.indexOf(sr);
    }
    /** As notas sob o ano, em ordem de preferência: cada uma é uma lista de
        linhas, e vale a primeira que couber (a regra está em porNota). */
    function notasDe(i) {
      if (n < 2) return [];
      if (soComite(i)) return [['só o Comitê Gestor'], ['só o', 'Comitê Gestor']];
      if (i === ctx.iMax) return [['maior exercício'], ['maior']];
      return [];
    }
    function dica(linhas) { return esc(linhas.filter(Boolean).join('|')); }
    /** O resumo do exercício: o total, a parte dele no orçamento e o acumulado. */
    function dicaAno(i) {
      const o = porAno[i];
      return dica([
        String(anos[i]),
        // O exercício zerado diz isso em palavras, não "R$ 0,00, 0%".
        o.total > 0 ? ctx.fmtCompacto(o.total) + ', ' + pctTxt(o.total, ctx.total) + ' do orçamento' : 'Sem valor neste exercício',
        soComite(i) ? 'Só o Comitê Gestor tem valor' : '',
        // No primeiro ano o acumulado é o próprio total: a linha só repetiria.
        i > 0 && o.acumulado > 0 ? 'Acumulado: ' + ctx.fmtCompacto(o.acumulado) + ' (' + pcts[i] + ')' : '',
      ]);
    }

    // A legenda acima do gráfico, na ordem da pilha lida de cima para baixo.
    const legendaHtml = '<ul class="orc-legenda oqc-legenda" aria-label="Legenda do gráfico">'
      + legenda.map(function (sr) { return '<li>' + ctx.swatchTom(sr.tom) + esc(sr.curto) + '</li>'; }).join('')
      + '</ul>';

    let medida = 'O orçamento de cada exercício, ' + porQuem + ', com o total sobre cada coluna e o acumulado ao fim do ano.';
    const anosSoCG = anos.filter(function (_, i) { return soComite(i); });
    if (anosSoCG.length) {
      const iT = ctx.iPrimeiroTemas;
      // "os temas entram em" só quando os anos só do Comitê vêm antes deles.
      const antes = iT >= 0 && anosSoCG.every(function (a) { return a < anos[iT]; });
      // O ano preso à palavra de antes (espaço sem quebra): no celular ele
      // não desce sozinho para a última linha.
      medida += ' Em' + NBSP + ctx.listar(anosSoCG.map(String)) + ' só o Comitê Gestor tem valor' + (antes ? '; os temas entram em' + NBSP + anos[iT] + '.' : '.');
    }

    function desenhar(w, caixa) {
      const alvo = caixa && caixa.querySelector('.oqc-grafico');
      if (!alvo) return;
      if (!n || !(ctx.maxAno > 0)) { alvo.innerHTML = ''; return; }
      const W = Math.max(240, Math.floor(w));
      const estreito = W < 480;
      const p = estreito ? ' oqc-p' : '';
      const corpoTotal = estreito ? CORPO.totalP : CORPO.total;
      const corpoAno = estreito ? CORPO.anoP : CORPO.ano;
      function clsTotal(i) { return 'oqc-total' + p + (i === ctx.iMax ? ' oqc-max' : ''); }
      function clsAno(i) { return 'oqc-ano' + p + (i === ctx.iMax ? ' oqc-max' : ''); }
      function dentro(x, wt) { return Math.max(wt / 2 + 1, Math.min(W - wt / 2 - 1, x)); }

      // 1. Uma banda por exercício, na largura toda (sem eixo à esquerda).
      //    A coluna assenta em pixel inteiro, para as bordas ficarem nítidas;
      //    o centro dela guia todos os textos do ano.
      const banda = W / n;
      const colW = Math.max(COL_MIN, Math.min(COL_MAX, Math.round(banda * FRACAO)));
      const xCol = anos.map(function (_, i) { return Math.round(banda * (i + 0.5) - colW / 2); });
      const centro = xCol.map(function (x) { return x + colW / 2; });

      // 2. O total sobre cada coluna, num formato só para todas: "R$ 16,62 mi"
      //    quando o mais largo cabe na banda com folga; senão "16,62 mi".
      function rotulosTotal(curto) { return porAno.map(function (o) { return o.total > 0 ? ctx.compacto(o.total, curto) : '0'; }); }
      function maisLargo(lista) { return lista.reduce(function (m, s, i) { return Math.max(m, medir(s, clsTotal(i))); }, 0); }
      let totais = rotulosTotal(false);
      if (maisLargo(totais) > banda - 12) totais = rotulosTotal(true);

      // 3. As alturas: o espaço do total acima da coluna mais alta, a área
      //    das colunas, e sob o eixo o ano, as notas e o acumulado.
      const hPlot = W >= 640 ? 230 : W >= 480 ? 205 : 180;
      const topo = Math.ceil(corpoTotal * 0.97 + 8 + 3);
      const y0 = topo + hPlot;
      const kY = hPlot / ctx.maxAno;
      const yAno = y0 + 8 + Math.round(corpoAno * 0.97);

      // Muitos anos numa caixa estreita: os anos e os percentuais pulam de
      // tantos em tantos, sempre com o último à vista.
      const wAno = anos.reduce(function (m, a, i) { return Math.max(m, medir(String(a), clsAno(i))); }, 0);
      let passoAno = 1;
      while (passoAno < n && wAno + 6 > banda * passoAno) passoAno++;
      function anoVisivel(i) { return (n - 1 - i) % passoAno === 0; }
      const wPct = pcts.reduce(function (m, s) { return Math.max(m, medir(s, 'oqc-acum')); }, 0);
      let passoPct = 1;
      while (passoPct < n && wPct + 8 > banda * passoPct) passoPct++;

      // As notas, a do Comitê antes da do maior (o negrito já marca o maior,
      // e o ano só do Comitê é o que a coluna sozinha não explica): vale o
      // primeiro formato que cabe na banda do ano sem encostar na nota da
      // banda vizinha. Se nenhum couber, o mais estreito pode passar da
      // banda em até 30% dela, sem nunca ficar sob a coluna vizinha e ainda
      // a 14px das outras notas: no celular (caixa de 340 a 366px), "só o /
      // Comitê Gestor" sob o primeiro ano encosta na margem do gráfico e
      // avança uns 10px para dentro, em vez de sumir. O que não cabe nem
      // assim fica de fora (a medida e a dica dizem), e o ano cujo rótulo
      // pulou não ganha nota solta.
      const notas = anos.map(function () { return []; });
      const ocupadas = [];
      function porNota(i, alcance) {
        const cands = notasDe(i);
        // O vão entre as colunas vizinhas: a nota não passa para baixo delas
        // (1px de tolerância, o arredondamento das colunas ao pixel, para a
        // nota da direita valer o mesmo que a da esquerda).
        const lim1 = i > 0 ? xCol[i - 1] + colW - 1 : 0;
        const lim2 = i < n - 1 ? xCol[i + 1] + 1 : W;
        for (let c = 0; c < cands.length; c++) {
          const larg = cands[c].reduce(function (m, l) { return Math.max(m, medir(l, 'oqc-nota')); }, 0);
          if (larg > banda * alcance - 4) continue;
          const x = dentro(centro[i], larg);
          const faixa = { x1: x - larg / 2, x2: x + larg / 2 };
          if (faixa.x1 < lim1 || faixa.x2 > lim2) continue;
          if (ocupadas.some(function (q) { return faixa.x1 < q.x2 + 14 && faixa.x2 > q.x1 - 14; })) continue;
          ocupadas.push(faixa);
          notas[i] = cands[c];
          return true;
        }
        return false;
      }
      anos.map(function (_, i) { return i; })
        .filter(function (i) { return anoVisivel(i) && notasDe(i).length; })
        .sort(function (a, b) { return (soComite(b) ? 1 : 0) - (soComite(a) ? 1 : 0) || a - b; })
        .forEach(function (i) { if (!porNota(i, 1)) porNota(i, 1.3); });
      const nLinhas = notas.reduce(function (m, l) { return Math.max(m, l.length); }, 0);
      const yNota = yAno + 18;
      const yFimNotas = nLinhas ? yNota + ENTRELINHA * (nLinhas - 1) : yAno;
      // O acumulado é um bloco à parte: bem afastado das notas, o rótulo
      // numa linha própria e os percentuais logo abaixo dele.
      const yAcumRot = yFimNotas + 34;
      const yAcum = yAcumRot + 18;
      const H = Math.ceil(yAcum + CORPO.acum * 0.25 + 4);
      // O alvo da banda do ano desce até as notas; abaixo começa o do acumulado.
      const yFimBanda = Math.round(yFimNotas + 7);

      // 4. Os totais, do mais importante ao menos (o maior, o último, o
      //    primeiro, os outros): um total que tocaria outro ou uma coluna
      //    vizinha fica só na dica. Com os dados da proposta, cabem todos.
      const postos = anos.map(function (_, i) {
        return { x1: xCol[i], x2: xCol[i] + colW, y1: y0 - porAno[i].total * kY, y2: y0 };
      });
      function prioridade(i) { return i === ctx.iMax ? 0 : i === n - 1 ? 1 : i === 0 ? 2 : 3; }
      const rotulos = [];
      anos.map(function (_, i) { return i; })
        .sort(function (a, b) { return prioridade(a) - prioridade(b) || a - b; })
        .forEach(function (i) {
          const wt = medir(totais[i], clsTotal(i));
          const x = dentro(centro[i], wt);
          const y = y0 - porAno[i].total * kY - 8;
          const c = caixaDe(x, y, wt, corpoTotal, 'middle');
          if (postos.some(function (q, j) { return j !== i && colide(c, q, 6); })) return;
          postos.push(c);
          rotulos[i] = { x: x, y: y };
        });

      // 5. O realce sob o ponteiro, regra por série e por exercício (as
      //    quantidades vêm dos dados): a parte de uma série acende a mesma
      //    série nos outros anos; a banda do ano acende a coluna dele; o
      //    percentual do acumulado acende as colunas que ele soma.
      const S = '#orcamento-proposta.orc-final .orc-quando-colunas.orc-dica-on';
      let regras = S + ':has(.oqc-banda.orc-dica-ativa) .oqc-col:not(:has(> .oqc-banda.orc-dica-ativa)) .oqc-seg{opacity:' + ESMAECE + '}';
      legenda.forEach(function (_, k) {
        regras += S + ':has(.oqc-seg.oqc-s' + k + '.orc-dica-ativa) .oqc-seg:not(.oqc-s' + k + '){opacity:' + ESMAECE + '}';
      });
      anos.forEach(function (_, k) {
        regras += S + ':has(.oqc-cel.oqc-c' + k + '.orc-dica-ativa) .oqc-col:not(.oqc-a' + k + ') .oqc-seg{opacity:' + ESMAECE + '}';
      });

      let s = '<style>' + regras + '</style>';
      // A linha de base de ponta a ponta, logo abaixo das colunas.
      s += '<line class="oqc-base" x1="0" x2="' + W + '" y1="' + (y0 + 0.5) + '" y2="' + (y0 + 0.5) + '"></line>';

      // 6. As colunas: cada uma num grupo, com a banda do ano por trás (o
      //    alvo do resumo), as partes, o total, o ano e as notas. A coluna
      //    sabe de quais acumulados faz parte (oqc-aK, de K = ela em diante).
      anos.forEach(function (a, i) {
        const o = porAno[i];
        const b1 = banda * i;
        let classes = 'oqc-col';
        for (let k = i; k < n; k++) classes += ' oqc-a' + k;
        let g = '<g class="' + classes + '">'
          + '<rect class="oqc-alvo oqc-banda" x="' + f1(b1) + '" y="0" width="' + f1(banda) + '" height="' + yFimBanda + '" data-dica="' + dicaAno(i) + '"></rect>';
        // As partes de baixo para cima. Cada uma cede o vão de 2px à de
        // baixo, e a altura total da coluna fica exata; a parte fina demais
        // mantém 1px à vista (o valor exato está na dica e na tabela).
        const partes = [];
        let base = 0;
        pilha.forEach(function (sr) {
          const v = num((sr.valores || [])[i]);
          if (!(v > 0)) return;
          partes.push({ sr: sr, v: v, yA: y0 - (base + v) * kY, yB: y0 - base * kY, sobre: base > 0 });
          base += v;
        });
        partes.forEach(function (pt, j) {
          const noTopo = j === partes.length - 1;
          const yB = pt.yB - (pt.sobre ? VAO : 0);
          const yA = Math.min(pt.yA, yB - 1);
          const h = yB - yA;
          pt.d = caminho(f1, xCol[i], yA, colW, h, noTopo ? RAIO : 0);
          // O fio de 1px por dentro da borda: o tom mais perto do papel lê
          // contra ele (o mesmo fio das amostras e barras da seção).
          pt.fio = h >= 3 ? caminho(f1, xCol[i] + 0.5, yA + 0.5, colW - 1, h - 1, noTopo ? RAIO - 0.5 : 0) : '';
          // O alvo é a fatia inteira da pilha, com o vão; a fina ganha 10px.
          let a1 = pt.yA, a2 = pt.yB;
          if (a2 - a1 < ALVO_MIN) { const m = (a1 + a2) / 2; a1 = m - ALVO_MIN / 2; a2 = m + ALVO_MIN / 2; }
          pt.a1 = a1; pt.a2 = a2;
        });
        // As fatias de alvo menor por último: o alvo delas, maior que a
        // marca, fica por cima do das vizinhas.
        partes.slice().sort(function (p1, p2) { return (p2.a2 - p2.a1) - (p1.a2 - p1.a1); }).forEach(function (pt) {
          g += '<g class="oqc-seg oqc-s' + idxSerie(pt.sr) + '" data-dica="'
            + dica([pt.sr.curto, a + ': ' + ctx.fmtCompacto(pt.v), pctTxt(pt.v, o.total) + ' do exercício']) + '">'
            + '<rect class="oqc-alvo" x="' + f1(xCol[i] - 3) + '" y="' + f1(pt.a1) + '" width="' + (colW + 6) + '" height="' + f1(pt.a2 - pt.a1) + '"></rect>'
            + '<path class="oqc-cor ' + esc(pt.sr.tom) + '" d="' + pt.d + '"></path>'
            + (pt.fio ? '<path class="oqc-fio" d="' + pt.fio + '"></path>' : '')
            + '</g>';
        });
        const r = rotulos[i];
        if (r) g += '<text class="' + clsTotal(i) + '" x="' + f1(r.x) + '" y="' + f1(r.y) + '" text-anchor="middle">' + esc(totais[i]) + '</text>';
        if (anoVisivel(i)) {
          const wa = medir(String(a), clsAno(i));
          g += '<text class="' + clsAno(i) + '" x="' + f1(dentro(centro[i], wa)) + '" y="' + yAno + '" text-anchor="middle">' + esc(a) + '</text>';
        }
        notas[i].forEach(function (l, j) {
          const wl = medir(l, 'oqc-nota');
          g += '<text class="oqc-nota" x="' + f1(dentro(centro[i], wl)) + '" y="' + (yNota + ENTRELINHA * j) + '" text-anchor="middle">' + esc(l) + '</text>';
        });
        s += g + '</g>';
      });

      // 7. O acumulado: o rótulo à esquerda, numa linha própria, e um
      //    percentual sob cada coluna, na tinta secundária e sem negrito,
      //    para não disputar com os totais. Na caixa estreita demais para o
      //    rótulo inteiro, fica a primeira palavra.
      const rotAcum = medir(ROT_ACUM, 'oqc-acum-rot') <= W - 2 ? ROT_ACUM : ROT_ACUM.split(' ')[0];
      const yCel = yAcum - 16;
      s += '<g class="oqc-fileira"><text class="oqc-acum-rot" x="0" y="' + yAcumRot + '">' + esc(rotAcum) + '</text>';
      anos.forEach(function (a, i) {
        const o = porAno[i];
        // As linhas curtas, como as do resumo do ano: perto da borda, a dica
        // estreita e uma linha longa quebraria em duas.
        s += '<g class="oqc-cel oqc-c' + i + '" data-dica="'
          + dica(['Acumulado ao fim de ' + a].concat(o.acumulado > 0 ? [ctx.fmtCompacto(o.acumulado), pcts[i] + ' do orçamento'] : ['Ainda sem valor'])) + '">'
          + '<rect class="oqc-alvo" x="' + f1(banda * i) + '" y="' + yCel + '" width="' + f1(banda) + '" height="' + (H - yCel) + '"></rect>';
        if ((n - 1 - i) % passoPct === 0) {
          const wp = medir(pcts[i], 'oqc-acum');
          s += '<text class="oqc-acum" x="' + f1(dentro(centro[i], wp)) + '" y="' + yAcum + '" text-anchor="middle">' + esc(pcts[i]) + '</text>';
        }
        s += '</g>';
      });
      s += '</g>';

      const descricao = 'Orçamento por exercício, em colunas' + (empilha ? ' empilhadas ' : ', ') + porQuem + ': '
        + anos.map(function (a, i) { return a + ', ' + (porAno[i].total > 0 ? ctx.fmtCompacto(porAno[i].total) : 'sem valor'); }).join('; ')
        + '. Acumulado ao fim de ' + anos[n - 1] + ': ' + ctx.fmtCompacto(ctx.acumFinal) + '. Os valores exatos estão na tabela abaixo.';
      alvo.innerHTML = '<svg class="oqc-svg" viewBox="0 0 ' + W + ' ' + H + '" width="' + W + '" height="' + H + '" role="img" aria-label="' + esc(descricao) + '">' + s + '</svg>';
      ctx.ligarDicas(caixa);
    }

    return {
      corpo: legendaHtml + '<div class="oqc-grafico"></div>',
      desenhar: desenhar,
      medida: medida,
    };
  };
})();
