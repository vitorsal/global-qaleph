/* bolsas-balanca.js: proposta "balanca" (cotas x verba: quem custa o que)
   para o painel "Para onde vão as bolsas?" da abertura pública da rede
   (prévia local, 20/10/2026).

   A forma: para cada modalidade do recorte, um par de barras finas na MESMA
   escala percentual, de 0 a 100% do recorte. A barra de cima é a parte das
   cotas (cor cheia da modalidade) e a de baixo é a parte da verba (um tom
   mais escuro da mesma cor no tema claro; no escuro, um tom mais claro, para
   a barra não sumir no cartão). Os números ficam na ponta de cada barra
   (percentual e absoluto) e o valor médio por cota acompanha o nome. A
   revelação é a assimetria: capacitação tem fatia de cotas bem maior que a
   de verba, o doutorado sanduíche faz o caminho inverso e o professor
   visitante sênior custa caro por cota.

   Escolhi o par de barras, e não o slopegraph de duas colunas, porque no
   dado real há modalidades a menos de 2 pontos percentuais umas das outras
   (professor visitante sênior e pós-doutorado ficam abaixo de 1,5% na Rede):
   no slopegraph os rótulos das duas pontas colidiriam; no par de barras cada
   modalidade tem a própria linha e nenhum rótulo disputa espaço. Eixo duplo
   não existe aqui: as duas medidas são percentuais do mesmo recorte, numa
   escala só.

   Tudo vem de r.analises.bolsas (o doc publico/resumo); nada é lido de
   coleção e nenhum número é fixado no código. Barras em HTML e CSS, sem
   biblioteca. A cor é SEMPRE da chave da modalidade (via custom properties
   em bolsas-balanca.css), nunca do índice: a mesma modalidade tem a mesma
   cor em todo recorte. Registrada em
   window.CGT_ABERTURA_VARIANTES_EXTRA.bolsas.balanca; entra por
   ?bolsas=balanca na prévia local. Em produção nada disto é carregado. */
(function () {
  'use strict';
  window.CGT_ABERTURA_VARIANTES_EXTRA = window.CGT_ABERTURA_VARIANTES_EXTRA || {};
  window.CGT_ABERTURA_VARIANTES_EXTRA.bolsas = window.CGT_ABERTURA_VARIANTES_EXTRA.bolsas || {};

  /**
   * Texto branco ou tinta sobre uma cor de fundo, pela luminância: o selo da
   * caixa de informação herda a cor da modalidade, e sobre menta, laranja,
   * coral e azul o branco não passa de 4,5:1; a tinta passa.
   */
  function textoSobre(cor) {
    const s = String(cor || '').trim();
    let r, g, b;
    let m = /^#([0-9a-f]{6})$/i.exec(s);
    if (m) {
      const n = parseInt(m[1], 16);
      r = (n >> 16) & 255; g = (n >> 8) & 255; b = n & 255;
    } else {
      m = /^rgba?\(\s*(\d+)[,\s]+(\d+)[,\s]+(\d+)/i.exec(s);
      if (!m) return '#ffffff';
      r = +m[1]; g = +m[2]; b = +m[3];
    }
    const l = (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
    return l > 0.5 ? '#1a1a1a' : '#ffffff';
  }

  window.CGT_ABERTURA_VARIANTES_EXTRA.bolsas['balanca'] = function (r, api, raiz) {
    const esc = api.esc, num = api.num, fmtInt = api.fmtInt, plural = api.plural;
    const fmtCompacto = api.fmtCompacto;

    const b = (r.analises && r.analises.bolsas) || {};
    const grupos = b.grupos || [];
    raiz.classList.add('ab-bolsas-balanca');
    if (!grupos.length) { raiz.innerHTML = ''; return; }

    // O período da linha da fonte, como a produção monta: os anos das
    // próprias cotas e, na falta deles, os exercícios do orçamento.
    const anosB = (b.anos && b.anos.length) ? b.anos : (r.anos || []);
    const periodo = anosB.length ? ', ' + anosB[0] + ' a ' + anosB[anosB.length - 1] : '';

    /** "70%"; abaixo de 1%, uma casa ("0,2%"), para a fatia não virar zero. */
    function fmtPct(x) {
      const n = num(x);
      if (n > 0 && n < 1) return n.toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 }) + '%';
      return Math.round(n).toLocaleString('pt-BR') + '%';
    }

    /**
     * As fatias de cada modalidade do recorte: % das cotas, % da verba, a
     * diferença entre as duas (a assimetria, em pontos percentuais) e o
     * valor médio por cota. Itera o que vier no dado: as modalidades variam
     * por grupo.
     */
    function fatias(g) {
      return (g.modalidades || []).map(function (m) {
        const pCotas = num(g.cotas) ? (num(m.cotas) / num(g.cotas)) * 100 : 0;
        const pVerba = num(g.valor) ? (num(m.valor) / num(g.valor)) * 100 : 0;
        return {
          chave: m.chave, nome: m.nome, cotas: num(m.cotas), valor: num(m.valor),
          pCotas: pCotas, pVerba: pVerba, dif: pVerba - pCotas,
          medio: num(m.cotas) ? num(m.valor) / num(m.cotas) : 0,
        };
      });
    }

    /* ---------- A moldura: filtro, legenda e o cartão padrão ---------- */

    // O filtro de recorte da produção: chave tema-N vira "Tema N", com o
    // nome completo no title e no rótulo acessível.
    const filtro = '<div class="ab-filtro" role="group" aria-label="Recorte das bolsas">'
      + grupos.map(function (g, i) {
        const rot = g.chave.indexOf('tema-') === 0 ? 'Tema ' + g.chave.slice(5) : g.nome;
        const a11y = rot === g.nome ? '' : ' aria-label="' + esc(rot + ': ' + g.nome) + '"';
        return '<button type="button" class="ab-filtro-btn" data-grupo="' + esc(g.chave) + '" aria-pressed="'
          + (i === 0 ? 'true' : 'false') + '" title="' + esc(g.nome) + '"' + a11y + '>' + esc(rot) + '</button>';
      }).join('') + '</div>';

    // A legenda das duas barras, em tinta neutra de propósito: ela diz o
    // PAPEL de cada barra do par (cheia em cima, tom alterado embaixo), sem
    // insinuar a cor de nenhuma modalidade.
    const legenda = '<ul class="bal-legenda" aria-label="Legenda das duas barras de cada modalidade">'
      + '<li><span class="bal-amostra bal-amostra-cotas" aria-hidden="true"></span>parte das cotas</li>'
      + '<li><span class="bal-amostra bal-amostra-verba" aria-hidden="true"></span>parte da verba</li>'
      + '</ul>';

    raiz.innerHTML = api.painel({
      id: 'painel-bolsas',
      classe: 'ab-painel-largo',
      tag: 'Bolsas',
      icone: '<i class="fi fi-rr-graduation-cap" aria-hidden="true"></i>',
      titulo: 'Para onde vão as bolsas?',
      medida: 'Cada modalidade em duas barras na mesma escala, de 0 a 100% do recorte: a parte das cotas e a parte da verba. Barras desencontradas mostram quem custa mais, ou menos, do que o tamanho em cotas sugere.',
      filtroHtml: filtro,
      corpo: legenda + '<div id="bal-grafico"></div>'
        + api.slotInfo('Passe o mouse, toque ou navegue com Tab pelas modalidades para ver cotas, verba e valor médio por cota.'),
      destaque: null,
      extraHtml: '<div id="bal-destaque"></div>',
      fonte: 'Cotas de bolsa da proposta aprovada, por instância de alocação (tema ou Comitê Gestor)' + periodo + '.',
    });

    const graf = raiz.querySelector('#bal-grafico');
    const slot = raiz.querySelector('.ab-info-slot');
    const info = slot ? slot.querySelector('.ab-info') : null;
    const dica = slot ? slot.querySelector('.ab-info-dica') : null;
    const dest = raiz.querySelector('#bal-destaque');
    if (!graf || !slot || !info || !dest) return;

    let fixa = null;          // a fila com a caixa fixada por clique, Enter ou espaço
    let fatiasAtuais = [];    // as fatias do recorte em tela, na ordem das filas
    let lista = null;         // a <ul> das filas do recorte em tela

    /* ---------- O desenho de um recorte ---------- */

    /** Uma das duas barras do par: prefixo, trilho de 0 a 100% e o número na ponta. */
    function linhaBarra(tipo, pct, valorTxt) {
      const w = Math.max(0, Math.min(100, num(pct)));
      return '<div class="bal-barra bal-barra-' + tipo + '" aria-hidden="true">'
        + '<span class="bal-prefixo">' + tipo + '</span>'
        + '<span class="bal-trilho"><span class="bal-fill' + (w > 0 ? '' : ' bal-zero') + '" style="width:' + w.toFixed(2) + '%"></span></span>'
        + '<span class="bal-valor">' + esc(valorTxt) + '</span>'
        + '</div>';
    }

    /** A fila de uma modalidade: nome, valor médio por cota e o par de barras. */
    function filaHtml(f, i) {
      const rotuloA11y = f.nome + ': ' + plural(f.cotas, 'cota', 'cotas') + ', ' + fmtPct(f.pCotas)
        + ' das cotas do recorte; ' + fmtCompacto(f.valor) + ', ' + fmtPct(f.pVerba)
        + ' da verba; valor médio de ' + fmtCompacto(f.medio) + ' por cota.';
      return '<li class="bal-item">'
        + '<div class="bal-fila" role="button" tabindex="0" data-chave="' + esc(f.chave) + '" data-i="' + i
        + '" aria-label="' + esc(rotuloA11y) + '">'
        + '<div class="bal-topo"><span class="bal-nome">' + esc(f.nome) + '</span>'
        + '<span class="bal-medio">' + esc(fmtCompacto(f.medio) + ' por cota') + '</span></div>'
        + linhaBarra('cotas', f.pCotas, fmtPct(f.pCotas) + ' · ' + plural(f.cotas, 'cota', 'cotas'))
        + linhaBarra('verba', f.pVerba, fmtPct(f.pVerba) + ' · ' + fmtCompacto(f.valor))
        + '</div></li>';
    }

    /** O destaque lateral: o total do recorte e a maior assimetria do dado. */
    function destaqueDo(g, fs) {
      let frase = '';
      if (fs.length) {
        let topo = fs[0];
        fs.forEach(function (f) { if (Math.abs(f.dif) > Math.abs(topo.dif)) topo = f; });
        frase = topo.nome + ' pesa ' + (topo.dif >= 0 ? 'mais' : 'menos') + ' na verba do que nas cotas: '
          + fmtPct(topo.pCotas) + ' das cotas e ' + (topo.dif < 0 ? 'só ' : '') + fmtPct(topo.pVerba)
          + ' da verba, ' + fmtCompacto(topo.medio) + ' por cota.';
      }
      const medioG = num(g.cotas) ? num(g.valor) / num(g.cotas) : 0;
      return api.destaque({
        icone: 'fi-rr-graduation-cap',
        numero: fmtInt(g.cotas),
        unidade: ' ' + (num(g.cotas) === 1 ? 'cota' : 'cotas'),
        texto: fmtCompacto(g.valor) + (g.chave === 'rede' ? ' em toda a Rede' : ' no recorte ' + g.nome)
          + ', média de ' + fmtCompacto(medioG) + ' por cota. ' + frase,
      });
    }

    function desenhar(g) {
      fechar();
      fatiasAtuais = fatias(g);
      const cab = '<p class="ab-grafico-titulo">' + esc(g.nome) + '</p>';
      graf.innerHTML = fatiasAtuais.length
        ? cab + '<ul class="bal-lista" aria-label="'
          + esc('Modalidades de bolsa do recorte ' + g.nome + ': parte das cotas e parte da verba, em percentual do recorte')
          + '">' + fatiasAtuais.map(filaHtml).join('') + '</ul>'
        : cab + '<p class="ab-nota">Sem cotas de bolsa neste recorte.</p>';
      lista = graf.querySelector('.bal-lista');
      dest.innerHTML = destaqueDo(g, fatiasAtuais);
      ligarFilas();
    }

    /* ---------- A caixa de informação (o padrão de ligarCaixaInfo) ----------
       A caixa padrão da API escreve a frase dos temas do plano de ação, que
       não serve aos números das bolsas: aqui vale a MESMA gramática de
       interação (passar ou focar mostra; clique, Enter ou espaço fixam; Esc,
       clique fora ou o botão de fechar fecham), com o conteúdo próprio e as
       mesmas classes .ab-info-* do CSS da casa. */

    /** A cor da fila, resolvida do CSS (pintura pela chave da modalidade). */
    function corDe(fEl) {
      try {
        const v = getComputedStyle(fEl).getPropertyValue('--bal-cor').trim();
        if (v) return v;
      } catch (e) { /* sem estilo computado: fica o verde de ação */ }
      return 'var(--uc-primary)';
    }

    function conteudoInfo(f, cor) {
      let leitura;
      if (Math.abs(f.dif) < 1) leitura = 'Cotas e verba quase na mesma proporção.';
      else if (f.dif > 0) leitura = 'Pesa mais na verba do que nas cotas.';
      else leitura = 'Pesa menos na verba do que nas cotas.';
      return '<div class="ab-info-cab"><span class="ab-info-selo" style="background:' + esc(cor)
        + ';color:' + textoSobre(cor) + '">' + esc(plural(f.cotas, 'cota', 'cotas')) + '</span>'
        + '<b>' + esc(f.nome) + '</b>'
        + '<button type="button" class="ab-info-fechar" aria-label="Fechar">&times;</button></div>'
        + '<p class="ab-info-linha">Cotas: <b>' + esc(fmtInt(f.cotas)) + '</b>, ' + esc(fmtPct(f.pCotas)) + ' das cotas do recorte.</p>'
        + '<p class="ab-info-linha">Verba: <b>' + esc(fmtCompacto(f.valor)) + '</b>, ' + esc(fmtPct(f.pVerba)) + ' da verba do recorte.</p>'
        + '<p class="ab-info-linha">Valor médio: <b>' + esc(fmtCompacto(f.medio)) + '</b> por cota. ' + esc(leitura) + '</p>';
    }

    function mostrar(fEl) {
      const f = fatiasAtuais[num(fEl.getAttribute('data-i'))];
      if (!f) return;
      graf.querySelectorAll('.bal-fila').forEach(function (x) { x.classList.toggle('ab-ativa', x === fEl); });
      if (lista) lista.classList.add('bal-tem-ativa');
      const cor = corDe(fEl);
      info.innerHTML = conteudoInfo(f, cor);
      info.style.borderLeftColor = cor;
      info.classList.toggle('ab-fixa', fixa === fEl);
      info.hidden = false;
      if (dica) dica.hidden = true;
      info.querySelector('.ab-info-fechar').addEventListener('click', function (e) { e.stopPropagation(); fechar(); });
    }

    function fechar() {
      fixa = null;
      info.hidden = true;
      info.classList.remove('ab-fixa');
      if (dica) dica.hidden = false;
      graf.querySelectorAll('.bal-fila').forEach(function (x) { x.classList.remove('ab-ativa'); });
      if (lista) lista.classList.remove('bal-tem-ativa');
    }

    /** Clique, toque, Enter ou espaço: fixa a caixa nesta fila, ou fecha se já estava fixa nela. */
    function alternar(fEl) {
      if (fixa === fEl) { fechar(); return; }
      fixa = fEl;
      mostrar(fEl);
    }

    function ligarFilas() {
      graf.querySelectorAll('.bal-fila').forEach(function (f) {
        f.addEventListener('mouseenter', function () { if (!fixa) mostrar(f); });
        f.addEventListener('mouseleave', function () { if (!fixa) fechar(); });
        f.addEventListener('focus', function () { if (!fixa) mostrar(f); });
        f.addEventListener('blur', function () { if (!fixa) fechar(); });
        f.addEventListener('click', function (e) { e.stopPropagation(); alternar(f); });
        // A fila não é <button>: Enter e espaço chamam a mesma função do clique.
        f.addEventListener('keydown', function (e) {
          if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); alternar(f); }
        });
      });
    }

    // A proposta roda uma vez por carga da página: os dois ouvintes de
    // documento não se acumulam.
    document.addEventListener('click', function (e) {
      if (fixa && !graf.contains(e.target) && !slot.contains(e.target)) fechar();
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && !info.hidden) fechar();
    });

    /* ---------- O filtro de recorte e o primeiro desenho ---------- */

    raiz.querySelectorAll('.ab-filtro-btn').forEach(function (btn) {
      btn.addEventListener('click', function () {
        raiz.querySelectorAll('.ab-filtro-btn').forEach(function (x) {
          x.setAttribute('aria-pressed', x === btn ? 'true' : 'false');
        });
        const g = grupos.find(function (x) { return x.chave === btn.getAttribute('data-grupo'); });
        if (g) desenhar(g);
      });
    });

    desenhar(grupos[0]);
  };
})();
