/* quando-linhas.js: a opção "linhas" do gráfico do cartão "Quando?" da versão
   final do orçamento (prévia local, 07/10/2026; entra por
   ?orcamento=final&quando=linhas). Companheira de quando-linhas.css.

   Uma linha por exercício, em HTML e CSS, sem SVG, pensada primeiro para o
   celular. À esquerda, o ano; no meio, a barra do exercício, empilhada por
   tema e Comitê Gestor na ordem da legenda; à direita, o valor do ano e,
   sob ele, a parte do total. Sob a barra, uma linha discreta com o acumulado
   ao fim do exercício; nos anos em que só o Comitê Gestor tem valor, ou em
   que não há valor nenhum, isso vem escrito, e o maior exercício ganha uma
   etiqueta pequena.

   Por que assim: o gráfico de áreas ligava cinco exercícios discretos com
   rampas (de um ano ao outro parecia haver um crescimento contínuo que não
   existe), as cinco faixas empilhadas eram difíceis de comparar e o
   acumulado pedia um segundo gráfico. Aqui cada exercício é uma barra
   própria, todas na mesma escala (a do maior exercício, que enche o trilho
   claro ao fundo), e o acumulado vai em texto na mesma linha: um gráfico só
   responde "quando?". O tema 1 encosta no início de toda barra, para o mesmo
   tema se comparar de um ano ao outro; o Comitê Gestor fecha a barra.

   No desktop, cada linha é uma grade de três colunas alinhadas (ano, barra,
   valor). Quando a barra ficaria curta demais, ou a nota de algum ano não
   caberia numa linha sob ela (celular, tablet estreito), a linha vira três:
   o ano e o valor, a barra na largura toda e o acumulado. A decisão e os
   formatos saem da largura real dos textos (ctx.medir), não de um ponto de
   quebra fixo. Passar o ponteiro num segmento, ou tocar nele, mostra a dica
   e realça a mesma série em todos os anos; na legenda, o realce vem sem a
   dica. O segmento estreito demais para o dedo (o Comitê Gestor no último
   ano tem poucos pixels) ganha um alvo invisível de 24px. Tudo sai do ctx:
   nenhum ano, valor, nome ou contagem fixo aqui. */
(function () {
  'use strict';
  window.CGT_ORC_QUANDO_EXTRA = window.CGT_ORC_QUANDO_EXTRA || {};

  /** O vão entre as colunas da grade (o mesmo de --oql-vao no CSS). */
  const VAO = 16;
  /** O vão entre as peças da linha do acumulado (o gap de .oql-nota no CSS). */
  const VAO_NOTA = 6;
  /** O que a etiqueta "maior exercício" ocupa além do texto: a margem, o
      recuo dos dois lados, o ponto e o vão do ponto (todos do CSS). */
  const ETIQUETA_EXTRA = 2 + 7 + 8 + 6 + 5;
  /** A barra mais curta que ainda lê bem na grade de três colunas; abaixo
      disso a linha empilha, e a barra toma a largura toda. */
  const BARRA_MIN = 280;
  /** A folga das medidas: arredondamento e o subpixel da fonte. */
  const FOLGA = 4;
  /** A largura mínima do alvo do ponteiro de um segmento (o piso de toque). */
  const ALVO = 24;
  /** O resto de trilho depois de uma barra quase cheia: abaixo disto (em px)
      ele lê como falha de desenho depois da ponta arredondada, não como a
      diferença para o maior exercício, e some (a classe oql-sem-sobra). */
  const MIN_SOBRA = 6;

  window.CGT_ORC_QUANDO_EXTRA['linhas'] = function (ctx) {
    const esc = ctx.esc, num = ctx.num, medir = ctx.medir;
    const fmtCompacto = ctx.fmtCompacto, fmtMoeda = ctx.fmtMoeda, fmtPct = ctx.fmtPct, pct = ctx.pct;
    const porAno = Array.isArray(ctx.porAno) ? ctx.porAno : [];
    const n = porAno.length;
    const series = (ctx.legendaSeries || []).filter(Boolean);
    // A escala de todas as barras é o maior exercício: ele enche o trilho, e
    // um ano curto lê curto contra a mesma régua.
    const escala = num(ctx.maxAno) > 0 ? num(ctx.maxAno) : 1;
    // A base dos percentuais é o total da seção, a mesma do destaque e dos
    // outros cartões: o mesmo fato tem o mesmo número em toda parte.
    const base = num(ctx.total) > 0 ? num(ctx.total) : (num(ctx.acumFinal) || 1);
    const soComite = (ctx.soComite || []).map(num);
    // "Só o Comitê Gestor" só faz sentido quando a rede tem temas: sem eles,
    // todo exercício seria só do Comitê, e a nota não diria nada.
    const marcaSoComite = ctx.nTemas > 0 && !!ctx.temComite;
    const TXT_SO_COMITE = 'só o Comitê Gestor';
    const TXT_SEM_VALOR = 'sem valor no exercício';
    const TXT_MAIOR = 'maior exercício';

    /** A barra vai em percentual da largura dela, com três casas: a posição
        e o comprimento exatos em qualquer largura, sem medir o trilho. */
    function emPct(v) { return (Math.max(0, Math.min(1, v / escala)) * 100).toFixed(3); }
    /** A dica separa as linhas por "|": um nome com a barra não pode quebrá-la. */
    function semBarra(s) { return String(s).replace(/\|/g, '/'); }
    /** O valor do ano: o compacto da seção; o exercício sem valor diz "R$ 0",
        não "R$ 0,00", que destoa dos "R$ 16,62 mi" da coluna. */
    function textoValor(v) { return v > 0 ? fmtCompacto(v) : 'R$ 0'; }

    /* ---------- Os dados de cada linha ---------- */
    const linhas = porAno.map(function (o, i) {
      // Os segmentos na ordem da legenda (temas 1 a N, depois o Comitê
      // Gestor), cada um com o que já vem antes dele na barra.
      const segs = [];
      let antes = 0;
      series.forEach(function (sr) {
        const v = num((sr.valores || [])[i]);
        if (!(v > 0)) return;
        segs.push({ sr: sr, v: v, x: antes });
        antes += v;
      });
      const total = num(o.total);
      const acum = num(o.acumulado);
      return {
        i: i,
        ano: String(o.ano),
        total: total,
        segs: segs,
        pctAno: Array.isArray(ctx.pctAnos) && ctx.pctAnos[i] != null ? ctx.pctAnos[i] : pct(total, base),
        acum: acum,
        pctAcum: pct(acum, base),
        // O acumulado só diz algo com mais de um exercício, depois que ele
        // sai do zero e a partir do segundo ano com valor: com um ano só,
        // antes do primeiro valor ou no primeiro (em que o acumulado é o
        // próprio ano), repetiria o valor e a parte do total que já estão à
        // direita (ou "R$ 0,00, 0%").
        comAcum: n > 1 && acum > 0 && Math.abs(acum - total) > 0.5,
        // A anotação do ano: o que ele tem de particular. Um ano só do
        // Comitê Gestor tem valor, então as duas nunca se somam.
        anot: !(total > 0) ? TXT_SEM_VALOR
          : (marcaSoComite && soComite.indexOf(num(o.ano)) >= 0 ? TXT_SO_COMITE : ''),
        maior: n > 1 && i === ctx.iMax,
      };
    });

    /* ---------- Os textos ---------- */
    function textoPct(l) { return fmtPct(l.pctAno) + ' do total'; }
    /** O acumulado ao fim do ano: o longo ("acumulado R$ 34,67 mi, 56% do
        total") e o curto, para a tela estreita ("acumulado R$ 34,67 mi (56%)"). */
    function textoAcum(l, curto) {
      return 'acumulado ' + fmtCompacto(l.acum) + (curto ? ' (' + fmtPct(l.pctAcum) + ')' : ', ' + fmtPct(l.pctAcum) + ' do total');
    }
    /** A linha discreta sob a barra: o acumulado sempre no começo (alinhado
        ao início da barra em todos os anos) e, depois dele, o que o ano tem
        de particular. O ponto separador só aparece quando a anotação segue o
        acumulado na mesma linha (`junto`); senão ela começa a linha de baixo
        (a classe oql-nota-quebra, no desenhar), e nenhum ponto fica solto nem
        falta entre duas peças lado a lado. O ponto é só visual: a vírgula
        oculta separa as peças para o leitor de tela. */
    function notaHtml(l, curto, junto) {
      let s = '';
      if (l.comAcum) s += '<span class="oql-nota-txt">' + esc(textoAcum(l, curto)) + '</span>';
      if (l.anot) {
        if (s) s += (junto ? '<span class="oql-sep" aria-hidden="true">·</span>' : '') + '<span class="orc-sr">, </span>';
        s += '<span class="oql-nota-anot">' + esc(l.anot) + '</span>';
      }
      if (l.maior) s += (s ? '<span class="orc-sr">, </span>' : '') + '<span class="oql-chip">' + esc(TXT_MAIOR) + '</span>';
      return s;
    }
    /** A largura do acumulado seguido da anotação, com o ponto e os vãos do
        CSS: cabe numa linha, o ponto entra; não cabe, a anotação desce. */
    function largAteAnot(l, curto) {
      let w = l.comAcum ? medir(textoAcum(l, curto), 'oql-nota-txt') : 0;
      if (l.anot) w += (w ? 2 * VAO_NOTA + medir('·', 'oql-sep') : 0) + medir(l.anot, 'oql-nota-anot');
      return w;
    }
    /** A largura da nota inteira numa linha só, com as mesmas peças e vãos do CSS. */
    function largNota(l, curto) {
      let w = largAteAnot(l, curto);
      if (l.maior) w += (w ? VAO_NOTA : 0) + medir(TXT_MAIOR, 'oql-chip') + ETIQUETA_EXTRA;
      return w;
    }

    /* ---------- O HTML ---------- */
    /** A barra de um ano: o trilho (o maior exercício) ao fundo, no CSS, e
        um segmento por série com valor. O segmento é a faixa do ponteiro
        inteira (mais alta que a tinta, com o vão de 2px dentro dela); a
        tinta é o filho. Para o leitor de tela, a barra é uma imagem com a
        composição do ano em percentuais; os valores estão no texto da linha
        e na tabela. */
    function barraHtml(l) {
      const rotulo = l.segs.length
        ? 'Composição de ' + l.ano + ': ' + l.segs.map(function (s) { return s.sr.curto + ' ' + fmtPct(pct(s.v, l.total)); }).join(', ') + '.'
        : l.ano + ': sem valor.';
      return '<div class="oql-barra" role="img" aria-label="' + esc(rotulo) + '">'
        + l.segs.map(function (s, k) {
          const fim = k === l.segs.length - 1;
          const dica = semBarra(s.sr.curto) + '|' + l.ano + ': ' + fmtMoeda(s.v) + '|' + fmtPct(pct(s.v, l.total)) + ' do exercício';
          return '<span class="oql-seg ' + esc(s.sr.tom) + (fim ? ' oql-seg-fim' : '') + '"'
            + ' data-serie="' + esc(s.sr.chave) + '"'
            + ' style="left:' + emPct(s.x) + '%;width:' + emPct(s.v) + '%"'
            + ' data-dica="' + esc(dica) + '">'
            + '<span class="oql-tinta"></span></span>';
        }).join('')
        + '</div>';
    }
    /* Uma linha por ano. A ordem no DOM é a da leitura em voz alta (ano,
       valor, parte do total, composição, acumulado); a grade do CSS põe
       cada peça no lugar dela, no desktop e no celular. As vírgulas ocultas
       separam as peças para o leitor de tela. */
    function itemHtml(l) {
      return '<li class="oql-item' + (l.maior ? ' oql-maior' : '') + '" data-i="' + l.i + '">'
        + '<span class="oql-ano">' + esc(l.ano) + '<span class="orc-sr">: </span></span>'
        + '<span class="oql-total">' + esc(textoValor(l.total)) + '<span class="orc-sr">, </span></span>'
        + '<span class="oql-pct">' + esc(textoPct(l)) + '<span class="orc-sr">.</span></span>'
        + barraHtml(l)
        + '<p class="oql-nota">' + notaHtml(l, false, true) + '</p>'
        + '</li>';
    }
    const legenda = '<ul class="orc-legenda oql-legenda" aria-label="Legenda das barras">' + series.map(function (sr) {
      return '<li data-serie="' + esc(sr.chave) + '">' + ctx.swatchTom(sr.tom) + esc(sr.curto) + '</li>';
    }).join('') + '</ul>';
    const corpo = '<div class="oql">'
      + legenda
      + '<ol class="oql-lista" aria-label="' + esc('Orçamento por exercício' + (ctx.periodoTxt ? ', ' + ctx.periodoTxt : '')) + '">'
      + linhas.map(itemHtml).join('')
      + '</ol></div>';

    /** O subtítulo do cartão, dito do que a rede tem: temas e Comitê Gestor,
        só temas ou só o Comitê; e o acumulado só quando há mais de um ano. */
    function textoMedida() {
      const acum = n > 1 ? ' e o acumulado ao fim de cada ano' : '';
      if (ctx.nTemas) {
        return 'O orçamento ' + (n > 1 ? 'de cada exercício' : 'do exercício') + ', por tema'
          + (ctx.temComite ? ' e Comitê Gestor' : '') + (acum ? ',' + acum : '') + '.';
      }
      return 'O orçamento ' + (ctx.temComite ? 'do Comitê Gestor ' : '') + (n > 1 ? 'em cada exercício' : 'no exercício') + acum + '.';
    }

    /* ---------- O realce da série ---------- */
    /** Ponteiro sobre um segmento (ou sobre um item da legenda): a mesma
        série fica inteira em todos os anos e as outras esmaecem, para seguir
        um tema de um exercício ao outro. Sai quando o ponteiro do mouse deixa
        a caixa, num toque fora dela ou na rolagem (como a dica). Liga uma
        vez por caixa; os ouvintes caem com o sinal do cartão. */
    function ligarRealce(caixa, raizOpcao) {
      if (caixa._oqlRealce) return;
      caixa._oqlRealce = true;
      let atual = '';
      function realcar(chave) {
        if (chave === atual) return;
        atual = chave;
        raizOpcao.classList.toggle('oql-realce', !!chave);
        raizOpcao.querySelectorAll('[data-serie]').forEach(function (el) {
          el.classList.toggle('oql-mesma', !!chave && el.getAttribute('data-serie') === chave);
        });
      }
      caixa.addEventListener('pointerover', function (ev) {
        const alvo = ev.target && ev.target.closest ? ev.target.closest('[data-serie]') : null;
        realcar(alvo && raizOpcao.contains(alvo) ? (alvo.getAttribute('data-serie') || '') : '');
      }, { signal: ctx.sinal });
      // O toque também "sai" da caixa ao levantar o dedo: aí o realce fica,
      // junto com a dica, até o próximo toque.
      caixa.addEventListener('pointerleave', function (ev) { if (ev.pointerType === 'mouse') realcar(''); }, { signal: ctx.sinal });
      document.addEventListener('pointerdown', function (ev) { if (!caixa.contains(ev.target)) realcar(''); }, { signal: ctx.sinal });
      window.addEventListener('scroll', function () { realcar(''); }, { passive: true, signal: ctx.sinal });
    }

    /* ---------- O alvo dos segmentos estreitos ---------- */
    /** Um segmento com menos de ALVO px de largura é difícil de acertar com o
        mouse e quase impossível com o dedo (o Comitê Gestor do último ano tem
        poucos pixels). Ele ganha um alvo invisível de ALVO px (o ::after do
        CSS, por --oql-alvo-x e --oql-alvo-w): o último segmento da barra
        cresce para a direita, sobre o trilho vazio, sem tirar alvo de
        ninguém; os do meio crescem para os dois lados, por cima dos
        vizinhos. O alvo nunca passa das pontas da barra (nada vaza para a
        coluna do valor nem para fora do cartão). A tinta não muda. */
    function ajustarAlvos(raizOpcao) {
      const umaBarra = raizOpcao.querySelector('.oql-barra');
      const larg = umaBarra ? umaBarra.getBoundingClientRect().width : 0;
      raizOpcao.querySelectorAll('.oql-item').forEach(function (li) {
        const l = linhas[Number(li.getAttribute('data-i'))];
        const els = li.querySelectorAll('.oql-seg');
        els.forEach(function (el, k) {
          const s = l ? l.segs[k] : null;
          const x = s ? (s.x / escala) * larg : 0;
          const w = s ? (s.v / escala) * larg : 0;
          const fino = !!s && larg > 0 && w < ALVO;
          el.classList.toggle('oql-seg-fino', fino);
          if (!fino) {
            el.style.removeProperty('--oql-alvo-x');
            el.style.removeProperty('--oql-alvo-w');
            return;
          }
          const z = Math.min(ALVO, larg);
          let ini = k === els.length - 1 ? x : x + w / 2 - z / 2;
          ini = Math.max(0, Math.min(larg - z, ini));
          el.style.setProperty('--oql-alvo-x', (ini - x).toFixed(1) + 'px');
          el.style.setProperty('--oql-alvo-w', z.toFixed(1) + 'px');
        });
      });
    }

    /** O trilho de cada barra: some quando o resto dele, depois da ponta,
        fica abaixo de MIN_SOBRA px (2028 é 0,6% menor que 2027: 4px de
        trilho depois da ponta arredondada pareciam um defeito). */
    function ajustarSobras(raizOpcao) {
      const umaBarra = raizOpcao.querySelector('.oql-barra');
      const larg = umaBarra ? umaBarra.getBoundingClientRect().width : 0;
      raizOpcao.querySelectorAll('.oql-item').forEach(function (li) {
        const l = linhas[Number(li.getAttribute('data-i'))];
        const barra = li.querySelector('.oql-barra');
        if (!l || !barra) return;
        const sobra = larg > 0 && l.total > 0 ? (1 - Math.min(1, l.total / escala)) * larg : Infinity;
        barra.classList.toggle('oql-sem-sobra', sobra < MIN_SOBRA);
      });
    }

    /* ---------- O desenho na largura real ---------- */
    /** Mede os textos, escolhe a grade (três colunas) ou as linhas
        empilhadas, fixa as colunas do ano e do valor (iguais em todas as
        linhas, para alinhar) e escolhe o formato da nota. A grade só vale
        quando a barra fica longa o bastante e a nota de todo ano cabe numa
        linha sob ela (no formato longo ou no curto): nota quebrada em uns
        anos e não em outros desalinha o ritmo das linhas, e aí empilhar lê
        melhor. Empilhado, o formato longo quando cabe em todos os anos; senão
        o curto. No ano em que nem assim a nota cabe, a anotação segue o
        acumulado com o ponto se os dois couberem juntos, ou desce para a
        linha de baixo; a etiqueta quebra sozinha (é uma pílula, não pede
        ponto). Mexe só nos próprios elementos da opção. */
    function desenhar(w, caixa) {
      const raizOpcao = caixa.querySelector('.oql');
      if (!raizOpcao) return;
      const maiorDe = function (lista) { return lista.reduce(function (m, v) { return Math.max(m, v); }, 0); };
      const largAno = Math.ceil(maiorDe(linhas.map(function (l) { return medir(l.ano, 'oql-ano'); }))) + 2;
      const largVal = Math.ceil(maiorDe(linhas.map(function (l) {
        return Math.max(medir(textoValor(l.total), 'oql-total'), medir(textoPct(l), 'oql-pct'));
      }))) + 2;
      const barraGrade = w - largAno - largVal - 2 * VAO;
      function cabe(l, curto, larg) { return largNota(l, curto) + FOLGA <= larg; }
      function cabeTudo(curto, larg) { return linhas.every(function (l) { return cabe(l, curto, larg); }); }
      let empilhado = true, curto = false;
      if (barraGrade >= BARRA_MIN) {
        if (cabeTudo(false, barraGrade)) empilhado = false;
        else if (cabeTudo(true, barraGrade)) { empilhado = false; curto = true; }
      }
      // A nota ocupa a coluna da barra na grade, e a largura toda empilhada.
      const largDisp = empilhado ? w : barraGrade;
      if (empilhado) curto = !cabeTudo(false, largDisp);
      raizOpcao.classList.toggle('oql-empilhado', empilhado);
      raizOpcao.style.setProperty('--oql-col-ano', largAno + 'px');
      raizOpcao.style.setProperty('--oql-col-val', largVal + 'px');
      raizOpcao.querySelectorAll('.oql-item').forEach(function (li) {
        const l = linhas[Number(li.getAttribute('data-i'))];
        const nota = li.querySelector('.oql-nota');
        if (!l || !nota) return;
        const junto = !(l.comAcum && l.anot) || largAteAnot(l, curto) + FOLGA <= largDisp;
        nota.innerHTML = notaHtml(l, curto, junto);
        nota.classList.toggle('oql-nota-quebra', !junto);
      });
      ajustarSobras(raizOpcao);
      ajustarAlvos(raizOpcao);
      ctx.ligarDicas(caixa);
      ligarRealce(caixa, raizOpcao);
    }

    return {
      corpo: corpo,
      desenhar: desenhar,
      medida: textoMedida(),
    };
  };
})();
